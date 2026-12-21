import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  checkG1Signable,
  checkG2Approvable,
  gateWaitingLabel,
  ghRefLabel,
  ghShortLabel,
  isQuotaExceeded,
  isQuotaWarning,
  isReworkExceeded,
  mapLegacyStatus,
  openClarifyCount,
  quotaPercent,
  reworkLimit,
  sortedCheckItems,
  state7Label
} from './requirementUtils';
import type { CheckItem, RequirementTicket, TaskQuota } from '../types';

const quota = (m: number, t: number, um: number, ut: number): TaskQuota => ({
  machineHours: m,
  tokens: t,
  usedMachineHours: um,
  usedTokens: ut
});

test('state7Label 覆盖全部七态', () => {
  assert.equal(state7Label('draft'), '草稿');
  assert.equal(state7Label('pending-sign'), '待签');
  assert.equal(state7Label('executing'), '执行中');
  assert.equal(state7Label('blocked'), '阻塞');
  assert.equal(state7Label('pending-approval'), '待批');
  assert.equal(state7Label('delivered'), '已交付');
  assert.equal(state7Label('cancelled'), '取消');
});

test('mapLegacyStatus 兼容映射', () => {
  assert.equal(mapLegacyStatus('backlog'), 'draft');
  assert.equal(mapLegacyStatus('in_progress'), 'executing');
  assert.equal(mapLegacyStatus('in_review'), 'pending-approval');
  assert.equal(mapLegacyStatus('done'), 'delivered');
});

test('github 血缘长短徽标', () => {
  const gh = { repo: 'cae/business-apps', number: 104, url: 'https://x', state: 'open' as const };
  assert.equal(ghRefLabel(gh), 'cae/business-apps#104');
  assert.equal(ghShortLabel(gh), 'gh#104');
});

test('quotaPercent 计算与零除保护', () => {
  assert.deepEqual(quotaPercent(quota(40, 2_000_000, 31, 1_630_000)), { machine: 78, token: 82 });
  assert.deepEqual(quotaPercent(quota(0, 0, 0, 0)), { machine: 0, token: 0 });
});

test('80% 预警线：任一维度触线即预警', () => {
  assert.equal(isQuotaWarning(quota(40, 2_000_000, 31, 1_630_000)), true); // token 82%
  assert.equal(isQuotaWarning(quota(40, 2_000_000, 32, 1_000_000)), true); // machine 80%
  assert.equal(isQuotaWarning(quota(60, 3_000_000, 44, 2_280_000)), false); // 73%/76%
});

test('超支冻结判定', () => {
  assert.equal(isQuotaExceeded(quota(10, 100, 10, 50)), true);
  assert.equal(isQuotaExceeded(quota(10, 100, 5, 100)), true);
  assert.equal(isQuotaExceeded(quota(10, 100, 9, 99)), false);
});

test('返工上限分级：轻量 5 轮 / 核心 3 轮', () => {
  assert.equal(reworkLimit('light'), 5);
  assert.equal(reworkLimit('core'), 3);
  assert.equal(isReworkExceeded('light', 5), true);
  assert.equal(isReworkExceeded('light', 4), false);
  assert.equal(isReworkExceeded('core', 3), true);
  assert.equal(isReworkExceeded('core', 2), false);
});

const ticket = (id: string, kind: 'clarify' | 'change', status: 'open' | 'closed'): RequirementTicket => ({
  id,
  kind,
  taskId: 'task-102',
  title: id,
  detail: '',
  status,
  createdLabel: ''
});

test('openClarifyCount 只统计未关闭的澄清型', () => {
  const tickets = [
    ticket('a', 'clarify', 'open'),
    ticket('b', 'clarify', 'closed'),
    ticket('c', 'change', 'open'),
    { ...ticket('d', 'clarify', 'open'), taskId: 'task-other' }
  ];
  assert.equal(openClarifyCount(tickets, 'task-102'), 1);
});

test('G1 前置：未关闭澄清单阻塞并提示数量', () => {
  const blocked = [ticket('a', 'clarify', 'open'), ticket('b', 'clarify', 'open')];
  const check = checkG1Signable(blocked, 'task-102');
  assert.equal(check.ok, false);
  assert.deepEqual(check.reasons, ['还有 2 条澄清型需求单未关闭']);
  assert.equal(checkG1Signable([ticket('a', 'clarify', 'closed')], 'task-102').ok, true);
});

test('G2 前置：正式基线必须已补签', () => {
  assert.equal(checkG2Approvable('official').ok, true);
  const provisional = checkG2Approvable('provisional');
  assert.equal(provisional.ok, false);
  assert.deepEqual(provisional.reasons, ['正式基线未补签（当前为准基线或无基线）']);
  assert.equal(checkG2Approvable('none').ok, false);
});

test('门禁等待指示只在待签/待批出现', () => {
  assert.equal(gateWaitingLabel('pending-sign'), '等待 G1 需求签字');
  assert.equal(gateWaitingLabel('pending-approval'), '等待 G2 发布放行');
  assert.equal(gateWaitingLabel('executing'), null);
  assert.equal(gateWaitingLabel('blocked'), null);
});

test('sortedCheckItems 按 id 稳定排序', () => {
  const items: CheckItem[] = [
    { id: 'CHK-003', trigger: '', logic: '', action: '', source: '', enabled: true },
    { id: 'CHK-001', trigger: '', logic: '', action: '', source: '', enabled: true },
    { id: 'CHK-002', trigger: '', logic: '', action: '', source: '', enabled: true }
  ];
  assert.deepEqual(sortedCheckItems(items).map(i => i.id), ['CHK-001', 'CHK-002', 'CHK-003']);
});
