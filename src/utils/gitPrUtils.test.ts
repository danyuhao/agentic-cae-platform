import { test } from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_GIT_PRS } from '../data/mockData';
import {
  resolveGitPrState,
  filterGitPrsByPanel,
  groupGitPrsByState,
  sortGitPrs,
  applyGitPrQuickFilters,
  countActiveGitPrFilters,
  resolveGitPrFilterOptions,
  resolveGitPrFileBreakdown,
  resolveGitPrVisibleActivity,
  resolveGitPrActivityIcon,
  toggleReviewer,
  resolveConflictedFiles,
  resolveReviewerCandidates,
  resolveLinkedIssueCandidates,
  resolveGitPrRowProps,
  GIT_PR_DISPLAY_PROPS,
  DEFAULT_GIT_PR_QUICK_FILTERS,
  GitPrDisplayProp
} from './gitPrUtils';
import { parseTimeLabelMinutes } from './inventoryUtils';

test('resolveGitPrState：approved=merged，pending/changes_requested=open（GitHub 语义）', () => {
  assert.equal(resolveGitPrState('approved'), 'merged');
  assert.equal(resolveGitPrState('pending_review'), 'open');
  assert.equal(resolveGitPrState('changes_requested'), 'open');
});

test('filterGitPrsByPanel：to_review = 全部 open PR，created = 全部', () => {
  const toReview = filterGitPrsByPanel(INITIAL_GIT_PRS, 'to_review');
  // GitHub open 语义：pending_review(2) + changes_requested(1)，approved=merged 排除
  assert.equal(toReview.length, 3);
  assert.ok(toReview.every(p => resolveGitPrState(p.status) === 'open'));
  const created = filterGitPrsByPanel(INITIAL_GIT_PRS, 'created');
  assert.equal(created.length, INITIAL_GIT_PRS.length);
});

test('sortGitPrs：updated = 相对时间升序，created = prNumber 降序', () => {
  const updated = sortGitPrs(INITIAL_GIT_PRS, 'updated');
  const minutes = updated.map(p => parseTimeLabelMinutes(p.updatedLabel));
  assert.deepEqual(minutes, [...minutes].sort((a, b) => a - b));
  // created = prNumber 降序（新 PR 在前）
  const created = sortGitPrs(INITIAL_GIT_PRS, 'created');
  const nums = created.map(p => p.prNumber);
  assert.deepEqual(nums, [...nums].sort((a, b) => b - a));
  // 不修改原数组
  assert.notEqual(updated, INITIAL_GIT_PRS);
});

test('groupGitPrsByState：固定 Open → Merged 顺序，空组跳过', () => {
  const groups = groupGitPrsByState(INITIAL_GIT_PRS);
  // 当前 mock 全部 open（无 approved），Merged 空组跳过
  assert.deepEqual(groups.map(g => g.key), ['open']);
  assert.equal(groups[0].items.length, 3);
  assert.equal(groups.reduce((acc, g) => acc + g.items.length, 0), INITIAL_GIT_PRS.length);
});

test('applyGitPrQuickFilters：五维过滤逐项生效', () => {
  const all = INITIAL_GIT_PRS;
  // Has conflicts：只有 pr-138
  const conflicts = applyGitPrQuickFilters(all, { ...DEFAULT_GIT_PR_QUICK_FILTERS, hasConflicts: true });
  assert.deepEqual(conflicts.map(p => p.id), ['pr-138']);
  // Quick to review：filesChanged ≤ 3 → pr-145(2) + pr-138(3)
  const quick = applyGitPrQuickFilters(all, { ...DEFAULT_GIT_PR_QUICK_FILTERS, quick: true });
  assert.deepEqual(quick.map(p => p.id).sort(), ['pr-138', 'pr-145']);
  // Author：余浩 = 全部
  const byAuthor = applyGitPrQuickFilters(all, { ...DEFAULT_GIT_PR_QUICK_FILTERS, author: '余浩' });
  assert.equal(byAuthor.length, 3);
  // Reviewers：redguardtoo 只在 pr-142
  const byReviewer = applyGitPrQuickFilters(all, { ...DEFAULT_GIT_PR_QUICK_FILTERS, reviewer: 'redguardtoo' });
  assert.deepEqual(byReviewer.map(p => p.id), ['pr-142']);
  // Status 维度：open = 3（全部 open），merged = 0
  const open = applyGitPrQuickFilters(all, { ...DEFAULT_GIT_PR_QUICK_FILTERS, status: 'open' });
  assert.equal(open.length, 3);
  const merged = applyGitPrQuickFilters(all, { ...DEFAULT_GIT_PR_QUICK_FILTERS, status: 'merged' });
  assert.equal(merged.length, 0);
});

test('countActiveGitPrFilters 只数激活维度', () => {
  assert.equal(countActiveGitPrFilters(DEFAULT_GIT_PR_QUICK_FILTERS), 0);
  assert.equal(
    countActiveGitPrFilters({ ...DEFAULT_GIT_PR_QUICK_FILTERS, hasConflicts: true, quick: true }),
    2
  );
  assert.equal(
    countActiveGitPrFilters({ ...DEFAULT_GIT_PR_QUICK_FILTERS, status: 'open', author: '余浩' }),
    2
  );
});

test('resolveGitPrFilterOptions：Author/Reviewers 从真实数据取唯一值', () => {
  const opts = resolveGitPrFilterOptions(INITIAL_GIT_PRS);
  assert.deepEqual(opts.authors, ['余浩']);
  assert.ok(opts.reviewers.includes('redguardtoo') && opts.reviewers.includes('TooChaos'));
  assert.equal(new Set(opts.reviewers).size, opts.reviewers.length);
});

test('resolveGitPrRowProps：按固定 chips 顺序输出 enabled∩supported，quick 仅小 PR', () => {
  const pr142 = INITIAL_GIT_PRS.find(p => p.id === 'pr-142')!; // 4 个文件
  const pr145 = INITIAL_GIT_PRS.find(p => p.id === 'pr-145')!; // 2 个文件
  const enabled = new Set<GitPrDisplayProp>([
    'repository',
    'id',
    'quick',
    'githubTeam', // 不支持，必须被忽略
    'agentActivity'
  ]);
  const props = resolveGitPrRowProps(pr142, enabled);
  // 顺序与 meta 固定顺序一致：repository → id → agentActivity（githubTeam 被剔除、quick 超阈值不出现）
  assert.deepEqual(
    props.map(p => p.key),
    ['repository', 'id', 'agentActivity']
  );
  assert.equal(props.find(p => p.key === 'id')!.text, `#${pr142.prNumber}`);
  // 小 PR 出 quick 徽章
  const quickProps = resolveGitPrRowProps(pr145, new Set(['quick']));
  assert.deepEqual(quickProps, [{ key: 'quick', text: 'Quick to review' }]);
  // 空 enabled 集 → 空输出
  assert.deepEqual(resolveGitPrRowProps(pr145, new Set()), []);
  // meta 顺序固定（截图实测顺序）
  assert.deepEqual(GIT_PR_DISPLAY_PROPS.map(m => m.key).slice(0, 4), [
    'repository',
    'id',
    'author',
    'reviewers'
  ]);
});

test('resolveGitPrFileBreakdown 分类求和与 diffStats 一致', () => {
  INITIAL_GIT_PRS.forEach(pr => {
    const breakdown = resolveGitPrFileBreakdown(pr.files);
    const countSum = breakdown.reduce((acc, b) => acc + b.count, 0);
    const addSum = breakdown.reduce((acc, b) => acc + b.additions, 0);
    const delSum = breakdown.reduce((acc, b) => acc + b.deletions, 0);
    assert.equal(countSum, pr.diffStats.filesChanged, `${pr.id} 文件数不一致`);
    assert.equal(addSum, pr.diffStats.additions, `${pr.id} additions 不一致`);
    assert.equal(delSum, pr.diffStats.deletions, `${pr.id} deletions 不一致`);
    // 固定顺序
    const order = ['implementation', 'tests', 'documentation', 'assets'];
    assert.deepEqual(
      breakdown.map(b => b.key).sort((a, b2) => order.indexOf(a) - order.indexOf(b2)),
      breakdown.map(b => b.key)
    );
  });
});

test('mock PR 完整性：新字段非空且 activity/files 至少一条', () => {
  INITIAL_GIT_PRS.forEach(pr => {
    assert.ok(pr.baseBranch.length > 0 && pr.author.length > 0, `${pr.id} 缺分支/作者`);
    assert.ok(pr.files.length > 0, `${pr.id} 无文件行`);
    assert.ok(pr.activity.length > 0, `${pr.id} 无 Activity 事件`);
    assert.ok(pr.reviewers.length > 0, `${pr.id} 无视检人`);
    // Activity 首条必须是 Opened（Linear 实测：Opened by 开头）
    assert.match(pr.activity[0].action, /Opened/);
  });
});

test('resolveGitPrVisibleActivity 默认 3 条，展开回全部', () => {
  const pr = INITIAL_GIT_PRS.find(p => p.id === 'pr-142')!;
  assert.equal(resolveGitPrVisibleActivity(pr.activity, false).length, 3);
  assert.equal(resolveGitPrVisibleActivity(pr.activity, true).length, pr.activity.length);
  // 不足 3 条时回全部（合成夹具，不依赖 mock PR 事件数——12-16 补 G1/G2 决策事件后条数可变）
  const tiny = pr.activity.slice(0, 2);
  assert.equal(resolveGitPrVisibleActivity(tiny, false).length, tiny.length);
});

test('toggleReviewer 增删幂等：重复点击即移除，不产生重复项', () => {
  const base = ['余浩', 'TooChaos'];
  // 添加新检视人
  const added = toggleReviewer(base, 'redguardtoo');
  assert.deepEqual(added, ['余浩', 'TooChaos', 'redguardtoo']);
  // 重复点击已存在的人 = 移除
  const removed = toggleReviewer(added, 'redguardtoo');
  assert.deepEqual(removed, base);
  // 添加已存在的人返回移除后的列表，不重复追加
  const dup = toggleReviewer(base, '余浩');
  assert.deepEqual(dup, ['TooChaos']);
  assert.equal(dup.filter(r => r === '余浩').length, 0);
});

test('resolveConflictedFiles 只回标 conflicted 的文件（右栏 Conflicts 定位与 Diff 红标共享）', () => {
  // pr-138：summary 明示 docs/contracts 冲突 → docs/contracts/abaqus-fields.md 已标注
  const pr138 = INITIAL_GIT_PRS.find(p => p.id === 'pr-138')!;
  const conflicted = resolveConflictedFiles(pr138.files);
  assert.equal(conflicted.length, 1);
  assert.equal(conflicted[0].path, 'docs/contracts/abaqus-fields.md');
  // 无冲突 PR 回空数组
  const pr142 = INITIAL_GIT_PRS.find(p => p.id === 'pr-142')!;
  assert.equal(resolveConflictedFiles(pr142.files).length, 0);
});

test('resolveReviewerCandidates 候选池 = 全量 PR reviewers ∪ author 去重（只用 mock 已有名字）', () => {
  const candidates = resolveReviewerCandidates(INITIAL_GIT_PRS);
  // 候选池必须覆盖三个 PR 的所有 reviewer 与 author
  assert.ok(candidates.includes('余浩'));
  assert.ok(candidates.includes('redguardtoo'));
  assert.ok(candidates.includes('TooChaos'));
  // 去重：每个名字只出现一次
  assert.equal(candidates.length, new Set(candidates).size);
});

test('resolveLinkedIssueCandidates 候选池 = 全量 PR linkedIssueLabel 去重排除空（Link issue 实测）', () => {
  const candidates = resolveLinkedIssueCandidates(INITIAL_GIT_PRS);
  assert.ok(candidates.includes('CUT-112'));
  assert.ok(candidates.includes('CUT-98'));
  // 去重 + 排除空（pr-145 无 linkedIssueLabel）
  assert.equal(candidates.length, new Set(candidates).size);
  assert.ok(candidates.every(l => typeof l === 'string' && l.length > 0));
});

test('resolveGitPrActivityIcon 按动作关键词归类，未知动作兜底 default', () => {
  // mock 全量动作覆盖：每条真实 action 都必须映射到非 default 的专属 icon
  const allActions = INITIAL_GIT_PRS.flatMap(p => p.activity.map(e => e.action));
  for (const action of allActions) {
    assert.notEqual(
      resolveGitPrActivityIcon(action),
      'default',
      `action "${action}" 应有专属 icon`
    );
  }
  // 关键词命中断言
  assert.equal(resolveGitPrActivityIcon('Opened this review'), 'open');
  assert.equal(resolveGitPrActivityIcon('G1 需求签字通过'), 'gate_pass');
  assert.equal(resolveGitPrActivityIcon('G2 发布放行退回'), 'gate_fail');
  assert.equal(resolveGitPrActivityIcon('pushed 3 commits'), 'push');
  assert.equal(resolveGitPrActivityIcon('committed'), 'commit');
  assert.equal(resolveGitPrActivityIcon('requested changes'), 'changes');
  assert.equal(resolveGitPrActivityIcon('commented'), 'comment');
  assert.equal(resolveGitPrActivityIcon('reported merge conflicts'), 'conflict');
  assert.equal(resolveGitPrActivityIcon('requested contract validation'), 'validate');
  assert.equal(resolveGitPrActivityIcon('synced with openfoam-aero-opt v2312 manual'), 'sync');
  // 未知动作兜底
  assert.equal(resolveGitPrActivityIcon('some random action'), 'default');
});
