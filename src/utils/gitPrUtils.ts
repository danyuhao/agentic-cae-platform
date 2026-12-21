import { GitPrReviewItem, GitPrFile, GitPrFileCategory } from '../types';
import { parseTimeLabelMinutes } from './inventoryUtils';

/** GitHub PR state（Linear 分组头实测「Open 1 ⌄」：按 PR state 分组，不按 review 决策） */
export type GitPrState = 'open' | 'merged';

export const GIT_PR_STATE_META: Array<{
  key: GitPrState;
  label: string;
  dotColor: string;
}> = [
  { key: 'open', label: 'Open', dotColor: '#27a66b' },
  { key: 'merged', label: 'Merged', dotColor: '#a371f7' }
];

/** review 决策 → GitHub state：approved = merged；pending_review/changes_requested = open（退回仍 open） */
export function resolveGitPrState(status: GitPrReviewItem['status']): GitPrState {
  return status === 'approved' ? 'merged' : 'open';
}

/** 单 PR 行 icon 颜色（Grouping=None 平铺时也要随 state 着色） */
export function resolveGitPrStateColor(status: GitPrReviewItem['status']): string {
  return GIT_PR_STATE_META.find(m => m.key === resolveGitPrState(status))!.dotColor;
}

/** 侧栏 Reviews 聚类 filter（Linear：To review 默认 / Created，实测为胶囊 segmented pills） */
export type GitPrPanelFilter = 'to_review' | 'created';

export const GIT_PR_PANEL_FILTERS: Array<{ key: GitPrPanelFilter; label: string }> = [
  { key: 'to_review', label: '待我检视' },
  { key: 'created', label: '我发起的' }
];

/**
 * 按 panel filter 过滤（对接 GitHub PR state 语义）：
 * 待我检视 = 全部 open PR（pending_review + changes_requested——退回只是 open 内的子组标记，
 * PR 仍 open；Linear「To review」= open reviews 实测同款）。
 * 我发起的 = 全部（mock 无 mine 概念）。
 */
export function filterGitPrsByPanel(prs: GitPrReviewItem[], panel: GitPrPanelFilter): GitPrReviewItem[] {
  if (panel === 'to_review') return prs.filter(p => resolveGitPrState(p.status) === 'open');
  return prs;
}

/** 按 GitHub state 分组（固定顺序 Open → Merged，空组跳过；Linear「Open 1 ⌄」实测） */
export function groupGitPrsByState(
  prs: GitPrReviewItem[]
): Array<{ key: GitPrState; label: string; dotColor: string; items: GitPrReviewItem[] }> {
  return GIT_PR_STATE_META.map(meta => ({
    ...meta,
    items: prs.filter(p => resolveGitPrState(p.status) === meta.key)
  })).filter(g => g.items.length > 0);
}

/**
 * Display options（Linear 标题行右侧 sliders icon，aria-label="Display options" 实测；
 * 菜单内容 12-16 用户截图实测：Grouping=Status / Sub-grouping=No grouping / Ordering /
 * Closed reviews=Past week / Show drafts / Show snoozed reviews / Badge count=All /
 * Display properties chips。截图之外不臆造——数据支撑不了的项常驻禁用标注）。
 */
export type GitPrOrdering = 'updated' | 'created';
export type GitPrGrouping = 'state' | 'none';

export const GIT_PR_ORDERING_OPTIONS: Array<{ key: GitPrOrdering; label: string }> = [
  { key: 'updated', label: '最近更新' },
  { key: 'created', label: '最早创建' }
];

/** Linear 截图实测选项文案：Status / No grouping */
export const GIT_PR_GROUPING_OPTIONS: Array<{ key: GitPrGrouping; label: string }> = [
  { key: 'state', label: 'Status' },
  { key: 'none', label: 'No grouping' }
];

/** review 决策白话 label（Status details / 行内 chip 用） */
export const GIT_PR_STATUS_LABEL: Record<GitPrReviewItem['status'], string> = {
  pending_review: '待检视',
  changes_requested: '退回',
  approved: '已合并'
};

/**
 * Display properties chips（Linear 截图实测 12 枚，顺序照抄）：
 * supported=true 的行属性可真实渲染；false 的 mock 无字段，常驻禁用标注。
 */
export type GitPrDisplayProp =
  | 'repository'
  | 'id'
  | 'author'
  | 'reviewers'
  | 'stateDates'
  | 'githubTeam'
  | 'labels'
  | 'statusDetails'
  | 'agentActivity'
  | 'quick'
  | 'risk'
  | 'sla';

export const GIT_PR_DISPLAY_PROPS: Array<{
  key: GitPrDisplayProp;
  label: string;
  supported: boolean;
}> = [
  { key: 'repository', label: 'Repository', supported: true },
  { key: 'id', label: 'ID', supported: true },
  { key: 'author', label: 'Author', supported: true },
  { key: 'reviewers', label: 'Reviewers', supported: true },
  { key: 'stateDates', label: 'Opened / Merged / Closed', supported: true },
  { key: 'githubTeam', label: 'GitHub team', supported: false },
  { key: 'labels', label: 'Labels', supported: false },
  { key: 'statusDetails', label: 'Status details', supported: true },
  { key: 'agentActivity', label: 'Agent & bot activity', supported: true },
  { key: 'quick', label: 'Quick to review', supported: true },
  { key: 'risk', label: 'Risk', supported: false },
  { key: 'sla', label: 'SLA', supported: false }
];

/**
 * 行属性解析（按固定 chips 顺序输出 enabled ∩ supported 的属性行）：
 * stateDates 显示 state 名（mock 无日期字段）；quick 仅 filesChanged ≤ 3 时出现。
 */
export function resolveGitPrRowProps(
  pr: GitPrReviewItem,
  enabled: ReadonlySet<GitPrDisplayProp>
): Array<{ key: GitPrDisplayProp; text: string }> {
  const out: Array<{ key: GitPrDisplayProp; text: string }> = [];
  for (const meta of GIT_PR_DISPLAY_PROPS) {
    if (!meta.supported || !enabled.has(meta.key)) continue;
    let text: string | null = null;
    switch (meta.key) {
      case 'repository':
        text = pr.repo.split('/').pop() ?? pr.repo;
        break;
      case 'id':
        text = `#${pr.prNumber}`;
        break;
      case 'author':
        text = pr.author;
        break;
      case 'reviewers':
        text = pr.reviewers.join(', ');
        break;
      case 'stateDates':
        text = resolveGitPrState(pr.status) === 'merged' ? 'Merged' : 'Open';
        break;
      case 'statusDetails':
        text = GIT_PR_STATUS_LABEL[pr.status];
        break;
      case 'agentActivity':
        text = pr.authorAgent;
        break;
      case 'quick':
        text = pr.diffStats.filesChanged <= 3 ? 'Quick to review' : null;
        break;
      default:
        text = null;
    }
    if (text) out.push({ key: meta.key, text });
  }
  return out;
}

/**
 * 排序：updated = 相对时间升序（最近在前，复用 parseTimeLabelMinutes）；
 * created = prNumber 降序（创建时间 mock 代理——编号大 = 新）。
 */
export function sortGitPrs(prs: GitPrReviewItem[], ordering: GitPrOrdering): GitPrReviewItem[] {
  const copy = [...prs];
  if (ordering === 'updated') {
    copy.sort((a, b) => parseTimeLabelMinutes(a.updatedLabel) - parseTimeLabelMinutes(b.updatedLabel));
  } else {
    copy.sort((a, b) => b.prNumber - a.prNumber);
  }
  return copy;
}

/**
 * 快捷过滤器（Linear「Add Filter…」下拉实测 14 维：Status/Merge status/Checks/Has conflicts/Size/
 * Quick to review/Author/Passed to me/Reviewers/GitHub team reviewers/Approved by/Approvals/
 * Changes requested by/Decision；本 mock 数据可支持 5 维，其余 UI 常驻但禁用并标注）。
 */
export interface GitPrQuickFilters {
  status: GitPrState | null;
  hasConflicts: boolean;
  author: string | null;
  reviewer: string | null;
  /** Quick to review：小 PR（mock 推导规则 filesChanged ≤ 3） */
  quick: boolean;
}

export const DEFAULT_GIT_PR_QUICK_FILTERS: GitPrQuickFilters = {
  status: null,
  hasConflicts: false,
  author: null,
  reviewer: null,
  quick: false
};

export function applyGitPrQuickFilters(
  prs: GitPrReviewItem[],
  filters: GitPrQuickFilters
): GitPrReviewItem[] {
  return prs.filter(p => {
    if (filters.status && resolveGitPrState(p.status) !== filters.status) return false;
    if (filters.hasConflicts && !p.hasConflicts) return false;
    if (filters.author && p.author !== filters.author) return false;
    if (filters.reviewer && !p.reviewers.includes(filters.reviewer)) return false;
    if (filters.quick && p.diffStats.filesChanged > 3) return false;
    return true;
  });
}

/** 激活过滤器计数（filter 按钮角标） */
export function countActiveGitPrFilters(f: GitPrQuickFilters): number {
  return [f.status !== null, f.hasConflicts, f.author !== null, f.reviewer !== null, f.quick].filter(
    Boolean
  ).length;
}

/** 过滤器下拉可选值来源（Author/Reviewers 从真实数据取唯一值） */
export function resolveGitPrFilterOptions(prs: GitPrReviewItem[]): {
  authors: string[];
  reviewers: string[];
} {
  const authors = [...new Set(prs.map(p => p.author))];
  const reviewers = [...new Set(prs.flatMap(p => p.reviewers))];
  return { authors, reviewers };
}

/** 文件分类固定顺序（Linear Properties：Implementation / Tests / Documentation / Assets） */
export const GIT_PR_FILE_CATEGORY_META: Array<{ key: GitPrFileCategory; label: string }> = [
  { key: 'implementation', label: 'Implementation' },
  { key: 'tests', label: 'Tests' },
  { key: 'documentation', label: 'Documentation' },
  { key: 'assets', label: 'Assets' }
];

/** Properties 文件分类统计：按固定顺序汇总每类文件数与 +/-（空类跳过） */
export function resolveGitPrFileBreakdown(
  files: GitPrFile[]
): Array<{ key: GitPrFileCategory; label: string; count: number; additions: number; deletions: number }> {
  return GIT_PR_FILE_CATEGORY_META.map(meta => {
    const inCat = files.filter(f => f.category === meta.key);
    return {
      ...meta,
      count: inCat.length,
      additions: inCat.reduce((acc, f) => acc + f.additions, 0),
      deletions: inCat.reduce((acc, f) => acc + f.deletions, 0)
    };
  }).filter(b => b.count > 0);
}

/** Overview Activity 默认展示条数（Linear「Show N events」折叠同款：默认 3，其余折叠） */
export function resolveGitPrVisibleActivity<T>(events: T[], expanded: boolean, defaultCount = 3): T[] {
  return expanded ? events : events.slice(0, defaultCount);
}

/**
 * 检视人指派 toggle（Linear Reviewers 行实测：可增删 reviewer，空态 Not requested）。
 * 纯函数保证增删幂等——重复点击同一人即移除，不产生重复项。
 */
export function toggleReviewer(reviewers: string[], name: string): string[] {
  if (reviewers.includes(name)) {
    return reviewers.filter(r => r !== name);
  }
  return [...reviewers, name];
}

/**
 * 冲突文件列表（右栏 Conflicts 定位、Diff 红色标记共享同一数据依据）。
 * 只读字段，不派生——conflicted 由 mock/数据源标注。
 */
export function resolveConflictedFiles(files: GitPrFile[]): GitPrFile[] {
  return files.filter(f => f.conflicted);
}

/**
 * 检视人候选池（Linear Reviewers 行实测可加人）。
 * 候选人 = 全量 PR reviewers ∪ author 去重——只用 mock 已有名字，不臆造新人。
 */
export function resolveReviewerCandidates(prs: GitPrReviewItem[]): string[] {
  return Array.from(new Set(prs.flatMap(p => [...p.reviewers, p.author])));
}

/**
 * 可关联 issue 候选池（Linear「+ Link issue」实测同款）。
 * 候选 = 全量 PR linkedIssueLabel 去重（排除 null）——只用 mock 已有 issue 号，不臆造。
 */
export function resolveLinkedIssueCandidates(prs: GitPrReviewItem[]): string[] {
  return Array.from(
    new Set(prs.map(p => p.linkedIssueLabel).filter((l): l is string => Boolean(l)))
  );
}

/**
 * Activity 事件 icon 映射（Linear review-status.html 实测：时间线每事件一枚 icon）。
 * action 为自由文本，按关键词归类；命中不了兜底 'default'（圆点），不为未知动作硬造 icon。
 */
export type GitPrActivityIconKey =
  | 'open'
  | 'gate_pass'
  | 'gate_fail'
  | 'push'
  | 'commit'
  | 'validate'
  | 'sync'
  | 'conflict'
  | 'changes'
  | 'comment'
  | 'default';

export function resolveGitPrActivityIcon(action: string): GitPrActivityIconKey {
  const a = action.toLowerCase();
  if (a.includes('opened')) return 'open';
  if (action.includes('签字通过') || action.includes('放行通过')) return 'gate_pass';
  if (action.includes('退回') || action.includes('阻塞')) return 'gate_fail';
  if (a.includes('pushed')) return 'push';
  if (a.includes('committed')) return 'commit';
  if (a.includes('commented')) return 'comment';
  if (a.includes('requested changes')) return 'changes';
  if (a.includes('conflict')) return 'conflict';
  if (a.includes('validation') || action.includes('校验') || action.includes('门禁')) return 'validate';
  if (a.includes('synced') || action.includes('同步')) return 'sync';
  return 'default';
}
