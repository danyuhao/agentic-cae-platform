import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_WORKFLOWS,
  INITIAL_SERVICES,
  INITIAL_HOSTS,
  INITIAL_WORKFLOW_RUNS,
  INITIAL_TOOL_HEALTH,
  INITIAL_PROPOSALS,
  INITIAL_AUDIT_LOGS
} from '../data/mockData';
import {
  buildApiPivotRows,
  buildHostPivotRows,
  buildHomeInboxData,
  buildGlobalApiSummary
} from './inventoryUtils';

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

