import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_DIGITAL_TASKS, INITIAL_WORKFLOWS } from '../data/mockData';
import { filterAndSortTasks, resolveLiveTaskExecution } from './taskUtils';

test('filterAndSortTasks filters by status tab, time window, and sorts chronologically', () => {
  const inProgress = filterAndSortTasks({
    tasks: INITIAL_DIGITAL_TASKS,
    statusTab: 'in_progress',
    timeSort: 'updated_desc',
    delegateFilter: 'all',
    searchQuery: ''
  });

  assert.equal(inProgress.length, 2);
  assert.ok(inProgress[0].updatedMinutesAgo <= inProgress[1].updatedMinutesAgo);

  const last24h = filterAndSortTasks({
    tasks: INITIAL_DIGITAL_TASKS,
    statusTab: 'all',
    timeSort: 'last_24h',
    delegateFilter: 'all',
    searchQuery: ''
  });
  assert.ok(last24h.every(t => t.updatedMinutesAgo <= 24 * 60));

  const unassigned = filterAndSortTasks({
    tasks: INITIAL_DIGITAL_TASKS,
    statusTab: 'all',
    timeSort: 'updated_desc',
    delegateFilter: 'unassigned',
    searchQuery: ''
  });
  assert.equal(unassigned.length, 1);
  assert.equal(unassigned[0].code, 'CAE-101');
});

test('filterAndSortTasks gateFilter：G1 待签 / G2 待批 = state7 过滤（12-16 队列并入 Issues）', () => {
  const g1 = filterAndSortTasks({
    tasks: INITIAL_DIGITAL_TASKS,
    statusTab: 'all',
    timeSort: 'updated_desc',
    delegateFilter: 'all',
    searchQuery: '',
    gateFilter: 'g1'
  });
  assert.ok(g1.length > 0);
  assert.ok(g1.every(t => t.state7 === 'pending-sign'));

  const g2 = filterAndSortTasks({
    tasks: INITIAL_DIGITAL_TASKS,
    statusTab: 'all',
    timeSort: 'updated_desc',
    delegateFilter: 'all',
    searchQuery: '',
    gateFilter: 'g2'
  });
  assert.ok(g2.length > 0);
  assert.ok(g2.every(t => t.state7 === 'pending-approval'));

  // 缺省 gateFilter = 'all'，不过滤（向后兼容既有调用）
  const all = filterAndSortTasks({
    tasks: INITIAL_DIGITAL_TASKS,
    statusTab: 'all',
    timeSort: 'updated_desc',
    delegateFilter: 'all',
    searchQuery: ''
  });
  assert.equal(all.length, INITIAL_DIGITAL_TASKS.length);
});

test('resolveLiveTaskExecution reads live Temporal workflow node progress for simulation task detail', () => {
  const simTask = INITIAL_DIGITAL_TASKS.find(t => t.code === 'CAE-103');
  assert.ok(simTask);

  const exec = resolveLiveTaskExecution(simTask, INITIAL_WORKFLOWS);
  assert.equal(exec.sessionState, 'running');
  assert.ok(exec.progress > 0 && exec.progress <= 100);
  assert.match(exec.summary, /Temporal/);
});
