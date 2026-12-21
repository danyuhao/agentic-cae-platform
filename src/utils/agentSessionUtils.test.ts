import test from 'node:test';
import assert from 'node:assert/strict';
import {
  appendInterventionMessage,
  appendUserMessage,
  branchSession,
  buildAgentReplyText,
  countCodeLines,
  createInitialSessions,
  detectMentionDraft,
  filterMentionCandidates,
  formatFullTimestamp,
  formatWorkedLabel,
  insertMentionHandle,
  parseAgentMention,
  resolveAgentRoute,
  validateInterventionRoute
} from './agentSessionUtils';
import { INITIAL_DIGITAL_EMPLOYEES } from '../data/mockData';

test('formatWorkedLabel matches Linear Workbench copy', () => {
  assert.equal(formatWorkedLabel(1), 'Worked for 1 second');
  assert.equal(formatWorkedLabel(13), 'Worked for 13 seconds');
  assert.equal(formatWorkedLabel(60), 'Worked for 1 minute');
  assert.equal(formatWorkedLabel(480), 'Worked for 8 minutes');
});

test('countCodeLines counts lines without trailing-newline artifact', () => {
  assert.equal(countCodeLines('a\nb\nc'), 3);
  assert.equal(countCodeLines('single'), 1);
  assert.equal(countCodeLines('a\nb\n'), 2);
});

test('formatFullTimestamp produces Linear aria-label shape', () => {
  const ts = formatFullTimestamp(new Date(2026, 11, 10, 11, 13, 22));
  assert.equal(ts, 'Thu Dec 10, 2026, 11:13:22');
});

test('createInitialSessions builds Workbench replica sessions', () => {
  const sessions = createInitialSessions();
  assert.equal(sessions.length, 3);

  const gaussian = sessions[0];
  assert.equal(gaussian.status, 'working');
  assert.equal(gaussian.delegatedTo, 'Shim-Agent');
  // 复刻 CUT-8 会话：agent 计划含行内代码反引号 + Worked 块 + 折叠代码块
  assert.equal(gaussian.messages[1].text.includes('`Σ₂ᴅ = J @ Σ_cam @ J.T`'), true);
  assert.equal(gaussian.messages[3].worked?.seconds, 13);
  assert.equal(gaussian.messages[3].codeBlock?.language, 'Python');
  assert.equal(countCodeLines(gaussian.messages[3].codeBlock!.code) > 30, true);
  // 事件流：created / navigated 存在
  assert.equal(gaussian.messages.some(m => m.eventKind === 'created'), true);
  assert.equal(gaussian.messages.some(m => m.eventKind === 'navigated'), true);

  const shim = sessions[1];
  assert.equal(shim.status, 'done');
  assert.equal(shim.messages[1].worked?.seconds, 480); // → 'Worked for 8 minutes'
  assert.equal(shim.messages.some(m => m.eventKind === 'delivered'), true);
});

test('branchSession forks messages up to the branch point', () => {
  const sessions = createInitialSessions();
  const source = sessions[0];
  const branchFrom = source.messages[3]; // 第四个消息（agent + worked）

  const { sessions: next, branchedId } = branchSession(sessions, source.id, branchFrom.id);
  assert.ok(branchedId);
  const branch = next.find(s => s.id === branchedId)!;
  assert.equal(branch.messages.length, 4);
  assert.equal(branch.title.startsWith('分支 · '), true);
  // 插入在源会话之后
  assert.equal(next.indexOf(branch), next.indexOf(source) + 1);
  // 源会话未被修改
  assert.equal(source.messages.length, 9);
  // 消息 id 已重生成（避免 React key 冲突）
  assert.equal(branch.messages[0].id.endsWith('-br'), true);
});

test('branchSession returns null for unknown ids', () => {
  const sessions = createInitialSessions();
  assert.equal(branchSession(sessions, 'nope', 'x').branchedId, null);
  assert.equal(branchSession(sessions, sessions[0].id, 'nope').branchedId, null);
});

test('appendUserMessage stamps Linear-style labels', () => {
  const msg = appendUserMessage('继续推进');
  assert.equal(msg.role, 'user');
  assert.equal(msg.authorName, '余浩');
  assert.equal(msg.timestampLabel, 'just now');
  assert.match(msg.fullTimestamp, /^[A-Z][a-z]{2} [A-Z][a-z]{2} \d{1,2}, \d{4}, \d{2}:\d{2}:\d{2}$/);
});

test('resolveAgentRoute defaults to Intake-Agent without @mention', () => {
  const route = resolveAgentRoute('我想给电池包做一个快速热评估', INITIAL_DIGITAL_EMPLOYEES);
  assert.equal(route.agentId, 'agent-intake');
  assert.equal(route.agentName, 'Intake-Agent');
  assert.equal(route.category, 'service_edit');
  assert.equal(route.mentioned, false);
});

test('resolveAgentRoute honors @mention over the default', () => {
  const route = resolveAgentRoute('@test-runner 帮忙跑电池包回归', INITIAL_DIGITAL_EMPLOYEES);
  assert.equal(route.agentId, 'agent-test-runner');
  assert.equal(route.category, 'simulation_run');
  assert.equal(route.mentioned, true);

  const wf = resolveAgentRoute('@Workflow-Agent 编排一下热电耦合', INITIAL_DIGITAL_EMPLOYEES);
  assert.equal(wf.agentId, 'agent-workflow-arch');
  assert.equal(wf.category, 'workflow_edit');
});

test('resolveAgentRoute ignores unknown mention tokens', () => {
  const route = resolveAgentRoute('@unknown 你好', INITIAL_DIGITAL_EMPLOYEES);
  assert.equal(route.agentId, 'agent-intake');
  assert.equal(route.mentioned, false);
});

test('parseAgentMention matches handle tokens case-insensitively', () => {
  const m = parseAgentMention('请 @Review-Gate 看一下这个 PR', INITIAL_DIGITAL_EMPLOYEES);
  assert.equal(m?.agentId, 'agent-review-gate');
  assert.equal(parseAgentMention('没有提及', INITIAL_DIGITAL_EMPLOYEES), null);
});

test('detectMentionDraft recognizes @ typing state', () => {
  const d = detectMentionDraft('帮我 @te', 9);
  assert.ok(d);
  assert.equal(d.query, 'te');
  assert.equal(d.start, 3);
  // '@' 在文本开头
  const d2 = detectMentionDraft('@shim 生成', 5);
  assert.equal(d2?.query, 'shim');
  // email 形态（'@' 前非空白）不算 mention
  assert.equal(detectMentionDraft('a@b', 3), null);
  // token 含空格后不再是输入态（caret 越过空格）
  assert.equal(detectMentionDraft('@te 跑回归', 7), null);
});

test('filterMentionCandidates filters by handle prefix or name', () => {
  const roster = INITIAL_DIGITAL_EMPLOYEES;
  assert.equal(filterMentionCandidates('', roster).length, roster.length);
  const t = filterMentionCandidates('test', roster);
  assert.equal(t.length, 1);
  assert.equal(t[0].id, 'agent-test-runner');
  const shim = filterMentionCandidates('shim', roster);
  assert.equal(shim[0].id, 'agent-shim-builder');
});

test('insertMentionHandle replaces draft with full handle', () => {
  const draft = detectMentionDraft('帮我 @te', 9)!;
  const res = insertMentionHandle('帮我 @te', draft, '@test-runner');
  assert.equal(res.text, '帮我 @test-runner ');
  assert.equal(res.caret, res.text.length);
});

test('buildAgentReplyText embeds workspace context', () => {
  const reply = buildAgentReplyText({
    agentName: 'Workflow-Agent',
    workspaceName: '个人研发空间 · Y',
    gitRepo: 'git@internal:cae/shims.git',
    dbSchema: 'exp_motor_v2',
    taskCode: 'CAE-105',
    prompt: '创建热电耦合工作流'
  });
  assert.equal(reply.includes('CAE-105'), true);
  assert.equal(reply.includes('exp_motor_v2'), true);
});

test('validateInterventionRoute：Review 禁直通降级，其余允许', () => {
  const review = validateInterventionRoute('agent-review-gate');
  assert.equal(review.allowed, false);
  assert.equal(
    review.degradeReason,
    'Review 只查代码质量（只读），直通将降级为 Intake 转派检视请求'
  );
  assert.equal(validateInterventionRoute('agent-shim-builder').allowed, true);
  assert.equal(validateInterventionRoute('agent-test-runner').allowed, true);
  assert.equal(validateInterventionRoute('agent-intake').allowed, true);
});

test('appendInterventionMessage：前缀约定挂介入徽章 + baseVersion', () => {
  const correction = appendInterventionMessage('纠错：v2 边界条件未覆盖 320A 峰值电流', 'v2');
  assert.equal(correction?.intervention?.kind, 'correction');
  assert.equal(correction?.intervention?.baseVersion, 'v2');
  assert.equal(correction?.role, 'user');

  const override = appendInterventionMessage('改判：指定垫片路由合并', 'v1');
  assert.equal(override?.intervention?.kind, 'override');

  assert.equal(appendInterventionMessage('普通消息没有徽章', 'v1'), null);
});
