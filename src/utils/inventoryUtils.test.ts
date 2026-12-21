import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_WORKFLOWS,
  INITIAL_SERVICES,
  INITIAL_HOSTS,
  INITIAL_WORKFLOW_RUNS,
  INITIAL_TOOL_HEALTH,
  INITIAL_PROPOSALS,
  INITIAL_AUDIT_LOGS,
  INITIAL_GIT_PRS
} from '../data/mockData';
import {
  buildApiPivotRows,
  buildHostPivotRows,
  buildHomeInboxData,
  buildGlobalApiSummary,
  buildInboxCategories,
  buildInboxMailList,
  buildInboxFlatList,
  decisionLabelForTask,
  INBOX_CATEGORY_META,
  INBOX_STATIC_MESSAGES,
  parseTimeLabelMinutes
} from './inventoryUtils';
import {
  INITIAL_DIGITAL_TASKS,
  INITIAL_LEAD_ITEMS,
  INITIAL_INTERVENTION_RECORDS,
  INITIAL_CHECK_ITEMS
} from '../data/mockData';

test('buildApiPivotRows aggregates workflow and service APIs with live running/idle/cold counts', () => {
  const rows = buildApiPivotRows({
    workflows: INITIAL_WORKFLOWS,
    services: INITIAL_SERVICES,
    hosts: INITIAL_HOSTS,
    workflowRuns: INITIAL_WORKFLOW_RUNS,
    toolHealthMetrics: INITIAL_TOOL_HEALTH
  });

  const workflowRows = rows.filter(r => r.kind === 'workflow');
  const serviceRows = rows.filter(r => r.kind === 'service');

  assert.equal(workflowRows.length, INITIAL_WORKFLOWS.length);
  assert.equal(serviceRows.length, INITIAL_SERVICES.length);

  const abaqus = serviceRows.find(r => r.name === 'abaqus-thermal-stress-service');
  assert.ok(abaqus, 'Expected abaqus-thermal-stress-service in pivot');
  assert.ok(abaqus.runningCount >= 1, 'Expected busy host to contribute running slot');
  assert.ok(abaqus.coldCount >= 1, 'Expected scaled_to_zero host to contribute cold slot');
  assert.ok(abaqus.slots.length >= 2);

  const inline = serviceRows.find(r => r.name === 'inline-mesh-interpolator');
  assert.ok(inline, 'Expected inline-mesh-interpolator in pivot');
  assert.equal(inline.idleCount, 4);
  assert.equal(inline.coldCount, 0);
});

test('buildHostPivotRows maps bound services and host states cleanly', () => {
  const hostRows = buildHostPivotRows({
    hosts: INITIAL_HOSTS,
    services: INITIAL_SERVICES,
    workflowRuns: INITIAL_WORKFLOW_RUNS
  });

  assert.equal(hostRows.length, INITIAL_HOSTS.length);
  const win01 = hostRows.find(h => h.hostId === 'ec2-cae-win-01');
  assert.ok(win01);
  assert.ok(win01.boundServiceNames.includes('maxwell-em-service'));
  assert.ok(win01.boundServiceNames.includes('abaqus-thermal-stress-service'));

  const idle03 = hostRows.find(h => h.hostId === 'ec2-cae-win-idle-03');
  assert.ok(idle03);
  assert.equal(idle03.state, 'scaled_to_zero');
});

test('buildHomeInboxData populates attention, in-progress, completed groups and summary metrics', () => {
  const apiRows = buildApiPivotRows({
    workflows: INITIAL_WORKFLOWS,
    services: INITIAL_SERVICES,
    hosts: INITIAL_HOSTS,
    workflowRuns: INITIAL_WORKFLOW_RUNS,
    toolHealthMetrics: INITIAL_TOOL_HEALTH
  });

  const inbox = buildHomeInboxData({
    proposals: INITIAL_PROPOSALS,
    auditLogs: INITIAL_AUDIT_LOGS,
    workflowRuns: INITIAL_WORKFLOW_RUNS,
    workflows: INITIAL_WORKFLOWS,
    hosts: INITIAL_HOSTS,
    apiRows
  });

  assert.ok(inbox.needsAttention.length >= 2, 'Expected pending proposal + queued/DENY attention items');
  assert.ok(inbox.inProgress.length >= 1, 'Expected live workflow progress');
  assert.ok(inbox.completed.length >= 1, 'Expected completed runs');
  assert.ok(inbox.messages.length >= 3, 'Expected mocked human/agent message notifications');
  assert.ok(inbox.messages.every(m => m.actorKind && m.actorName && m.message), 'Message items must carry actor + message payload');
  assert.equal(inbox.summary.totalHosts, INITIAL_HOSTS.length);
  assert.equal(inbox.summary.totalApis, apiRows.length);
  assert.ok(inbox.summary.totalRunningSlots >= 1);
  assert.ok(inbox.summary.totalIdleSlots >= 1);
});

test('buildGlobalApiSummary aggregates workflow, service, and in-design function counts', () => {
  const apiRows = buildApiPivotRows({
    workflows: INITIAL_WORKFLOWS,
    services: INITIAL_SERVICES,
    hosts: INITIAL_HOSTS,
    workflowRuns: INITIAL_WORKFLOW_RUNS,
    toolHealthMetrics: INITIAL_TOOL_HEALTH
  });
  const summary = buildGlobalApiSummary(apiRows, 3);
  assert.equal(summary.workflowCount, INITIAL_WORKFLOWS.length);
  assert.equal(summary.serviceCount, INITIAL_SERVICES.length);
  assert.equal(summary.functionsInDesignCount, 3);
  assert.ok(summary.totalRunningSlots >= 1);
  assert.ok(summary.totalIdleSlots >= 1);
});

test('decisionLabelForTask 从七态推导决策点四件事', () => {
  const t = INITIAL_DIGITAL_TASKS[0];
  const mk = (s: typeof t.state7) => ({ ...t, state7: s });
  assert.equal(decisionLabelForTask(mk('pending-sign')), 'G1 需求签字');
  assert.equal(decisionLabelForTask(mk('pending-approval')), 'G2 发布放行');
  assert.equal(decisionLabelForTask(mk('blocked')), '解除阻塞（核心任务）');
  assert.equal(decisionLabelForTask(mk('executing')), null);
  assert.equal(decisionLabelForTask(mk('draft')), null);
});

test('buildInboxCategories 组装五分类且越界告警置顶', () => {
  const items = buildInboxCategories({
    digitalTasks: INITIAL_DIGITAL_TASKS,
    leadItems: INITIAL_LEAD_ITEMS,
    interventionRecords: INITIAL_INTERVENTION_RECORDS,
    checkItems: INITIAL_CHECK_ITEMS
  });

  // 越界告警：启用的触线检查项（CHK-001/002/005 拦截动作含升级至人）
  const boundary = items.filter(i => i.category === 'boundary');
  assert.equal(boundary.length, 3);
  assert.equal(boundary[0].metaRight, '置顶');

  // 决策点：mock 里 pending-approval（task-104）+ pending-sign（task-102）共 2 条
  const decision = items.filter(i => i.category === 'decision');
  assert.equal(decision.length, 2);
  assert.equal(decision.some(d => d.title.startsWith('G2 发布放行')), true);
  assert.equal(decision.some(d => d.title.startsWith('G1 需求签字')), true);

  // 需求线索：pending 的 2 条（lead-001/002）
  const leads = items.filter(i => i.category === 'lead');
  assert.equal(leads.length, 2);
  assert.equal(leads.every(l => l.actionLabel === '转化为需求'), true);

  // Agent 报告：iv-002 gateResult=failed 1 条
  const reports = items.filter(i => i.category === 'report');
  assert.equal(reports.length, 1);
  assert.equal(reports[0].title, '直通导致的门禁失败（iv-002）');
  assert.equal(reports[0].subtitle.includes('baseVersion=v1'), true);
});

test('INBOX_CATEGORY_META 五分类顺序固定且越界告警置顶', () => {
  assert.deepEqual(
    INBOX_CATEGORY_META.map(m => m.key),
    ['boundary', 'decision', 'lead', 'report', 'message']
  );
  assert.equal(INBOX_CATEGORY_META[0].label, '越界告警');
});

test('parseTimeLabelMinutes 解析各形态相对时间', () => {
  assert.equal(parseTimeLabelMinutes('just now'), 0);
  assert.equal(parseTimeLabelMinutes('3min'), 3);
  assert.equal(parseTimeLabelMinutes('18m ago'), 18);
  assert.equal(parseTimeLabelMinutes('45m ago'), 45);
  assert.equal(parseTimeLabelMinutes('1h'), 60);
  assert.equal(parseTimeLabelMinutes('20h ago'), 1200);
  assert.equal(parseTimeLabelMinutes('1d ago'), 1440);
  assert.equal(parseTimeLabelMinutes('8d'), 11520);
  assert.equal(parseTimeLabelMinutes('14:32'), 14 * 60 + 32);
  assert.equal(parseTimeLabelMinutes('待命'), Infinity);
});

test('buildInboxMailList 扁平混排：决策点优先，同事消息居中，报告与线索殿后', () => {
  const items = buildInboxMailList({
    digitalTasks: INITIAL_DIGITAL_TASKS,
    leadItems: INITIAL_LEAD_ITEMS,
    interventionRecords: INITIAL_INTERVENTION_RECORDS
  });

  // 决策点 2 条（pending-approval task-104 + pending-sign task-102）在最前
  assert.equal(items[0].tone, 'amber');
  assert.equal(items[1].tone, 'amber');
  assert.equal(items.filter(i => i.actorKind === 'system').length, 2);

  // 同事消息 3 条紧随其后（静态 mock 与 HomeWorkstation 同源）
  const mails = items.filter(i => i.id.startsWith('mail-msg-'));
  assert.equal(mails.length, INBOX_STATIC_MESSAGES.length);
  assert.equal(mails[0].title, '余浩 回复了 CAE-104');

  // Agent 报告 1 条（iv-002 直通门禁失败）
  const reports = items.filter(i => i.id.startsWith('mail-report-'));
  assert.equal(reports.length, 1);
  assert.equal(reports[0].tone, 'rose');
  assert.equal(reports[0].targetTaskId, 'task-104');

  // 需求线索 2 条（pending）
  const leads = items.filter(i => i.id.startsWith('mail-lead-'));
  assert.equal(leads.length, 2);
  assert.equal(leads.every(l => l.tone === 'indigo'), true);

  // 顺序断言：mail-decision 在 mail-msg 前，mail-msg 在 mail-report/mail-lead 前
  const firstMsgIdx = items.findIndex(i => i.id.startsWith('mail-msg-'));
  const lastDecisionIdx = items.map(i => i.id).lastIndexOf('mail-decision-task-102');
  assert.ok(firstMsgIdx > lastDecisionIdx);
});

test('INBOX_STATIC_MESSAGES 与 buildHomeInboxData 消息同源', () => {
  const inbox = buildHomeInboxData({
    proposals: INITIAL_PROPOSALS,
    auditLogs: INITIAL_AUDIT_LOGS,
    workflowRuns: INITIAL_WORKFLOW_RUNS,
    workflows: INITIAL_WORKFLOWS,
    hosts: INITIAL_HOSTS,
    apiRows: buildApiPivotRows({
      workflows: INITIAL_WORKFLOWS,
      services: INITIAL_SERVICES,
      hosts: INITIAL_HOSTS,
      workflowRuns: INITIAL_WORKFLOW_RUNS,
      toolHealthMetrics: INITIAL_TOOL_HEALTH
    })
  });
  assert.equal(inbox.messages.length, INBOX_STATIC_MESSAGES.length);
  assert.equal(inbox.messages[0].id, 'msg-01');
});


test('buildInboxFlatList 统一扁平列表：类型徽章 + icon 区分，默认按时间排序', () => {
  const apiRows = buildApiPivotRows({
    workflows: INITIAL_WORKFLOWS,
    services: INITIAL_SERVICES,
    hosts: INITIAL_HOSTS,
    workflowRuns: INITIAL_WORKFLOW_RUNS,
    toolHealthMetrics: INITIAL_TOOL_HEALTH
  });
  const items = buildInboxFlatList({
    digitalTasks: INITIAL_DIGITAL_TASKS,
    leadItems: INITIAL_LEAD_ITEMS,
    interventionRecords: INITIAL_INTERVENTION_RECORDS,
    gitPrs: INITIAL_GIT_PRS,
    proposals: INITIAL_PROPOSALS,
    auditLogs: INITIAL_AUDIT_LOGS,
    workflowRuns: INITIAL_WORKFLOW_RUNS,
    workflows: INITIAL_WORKFLOWS,
    hosts: INITIAL_HOSTS,
    apiRows
  });

  // 8 类来源齐全：决策/PR/验收/平台/消息/动态/报告/线索
  const labels = new Set(items.map(i => i.label));
  assert.ok(labels.has('决策'));
  assert.ok(labels.has('PR'));
  assert.ok(labels.has('验收'));
  assert.ok(labels.has('平台'));
  assert.ok(labels.has('消息'));
  assert.ok(labels.has('动态'));
  assert.ok(labels.has('报告'));
  assert.ok(labels.has('线索'));

  // 决策点 2 条（task-104 G2 + task-102 G1），均有 entryKind/entryId 详情映射
  const decisions = items.filter(i => i.label === '决策');
  assert.equal(decisions.length, 2);
  assert.ok(decisions.every(d => d.entryKind === 'task' && d.entryId));

  // 默认按时间排序：minutes 单调不减
  for (let i = 1; i < items.length; i++) {
    assert.ok(items[i].minutes >= items[i - 1].minutes);
  }

  // 最新条目是 3min 的同事消息（余浩 回复了 CAE-104）
  assert.equal(items[0].minutes, 3);
  assert.equal(items[0].label, '消息');

  // 报告条目（iv-002 直通门禁失败）映射到 task-104
  const report = items.find(i => i.label === '报告');
  assert.equal(report?.entryKind, 'task');
  assert.equal(report?.entryId, 'task-104');

  // 线索条目带 leadId（行内转化按钮）
  const leads = items.filter(i => i.label === '线索');
  assert.equal(leads.length, 2);
  assert.ok(leads.every(l => l.leadId));
});
