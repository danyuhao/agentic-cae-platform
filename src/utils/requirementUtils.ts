import type {
  BaselineStatus,
  CheckItem,
  DigitalTask,
  GithubIssueRef,
  RequirementState7,
  RequirementTicket,
  TaskQuota,
  TaskStatus,
  TaskTier
} from '../types';

/**
 * 需求线（issue）七态状态机的纯函数逻辑（docs/IA-Design.md §3）。
 * 视图只读渲染，所有判定集中在此层。
 */

export const STATE7_SEQUENCE: RequirementState7[] = [
  'draft',
  'pending-sign',
  'executing',
  'blocked',
  'pending-approval',
  'delivered',
  'cancelled'
];

export function state7Label(state: RequirementState7): string {
  const map: Record<RequirementState7, string> = {
    draft: '草稿',
    'pending-sign': '待签',
    executing: '执行中',
    blocked: '阻塞',
    'pending-approval': '待批',
    delivered: '已交付',
    cancelled: '取消'
  };
  return map[state];
}

/** 七态徽章配色（沿用 linear 暗色体系，避免新增 hex 族） */
export function state7BadgeColor(state: RequirementState7): string {
  const map: Record<RequirementState7, string> = {
    draft: '#5e636e',
    'pending-sign': '#f2c94c',
    executing: '#5e6ad2',
    blocked: '#e5484d',
    'pending-approval': '#f2994a',
    delivered: '#4cb782',
    cancelled: '#5e636e'
  };
  return map[state];
}

/** 旧看板状态 → 七态的迁移映射（兼容期使用） */
export function mapLegacyStatus(status: TaskStatus): RequirementState7 {
  const map: Record<TaskStatus, RequirementState7> = {
    backlog: 'draft',
    in_progress: 'executing',
    in_review: 'pending-approval',
    done: 'delivered'
  };
  return map[status];
}

/** 真实代码仓血缘显示：cae/business-apps#104 */
export function ghRefLabel(github: GithubIssueRef): string {
  return `${github.repo}#${github.number}`;
}

/** 短徽标：gh#104 */
export function ghShortLabel(github: GithubIssueRef): string {
  return `gh#${github.number}`;
}

export function quotaPercent(quota: TaskQuota): { machine: number; token: number } {
  return {
    machine: quota.machineHours > 0 ? Math.round((quota.usedMachineHours / quota.machineHours) * 100) : 0,
    token: quota.tokens > 0 ? Math.round((quota.usedTokens / quota.tokens) * 100) : 0
  };
}

/** 80% 预警线（IA-Design §3.1：算力或 token 任一触线即预警） */
export function isQuotaWarning(quota: TaskQuota): boolean {
  const p = quotaPercent(quota);
  return p.machine >= 80 || p.token >= 80;
}

/** 彻底超支 → 任务自动冻结 */
export function isQuotaExceeded(quota: TaskQuota): boolean {
  return quota.usedMachineHours >= quota.machineHours || quota.usedTokens >= quota.tokens;
}

/** 返工上限：轻量 ≤5 轮 / 核心 ≤3 轮 */
export function reworkLimit(tier: TaskTier): number {
  return tier === 'light' ? 5 : 3;
}

export function isReworkExceeded(tier: TaskTier, count: number): boolean {
  return count >= reworkLimit(tier);
}

/** 未关闭的澄清型需求单数量（G1 阻塞条件） */
export function openClarifyCount(tickets: RequirementTicket[], taskId: string): number {
  return tickets.filter(t => t.taskId === taskId && t.kind === 'clarify' && t.status === 'open').length;
}

export interface GateCheck {
  ok: boolean;
  reasons: string[];
}

/** G1 签字前置：存在未关闭澄清单则提示数量 */
export function checkG1Signable(tickets: RequirementTicket[], taskId: string): GateCheck {
  const n = openClarifyCount(tickets, taskId);
  return n === 0
    ? { ok: true, reasons: [] }
    : { ok: false, reasons: [`还有 ${n} 条澄清型需求单未关闭`] };
}

/** G2 放行前置：正式基线必须已补签（准基线不过 G2） */
export function checkG2Approvable(baseline: BaselineStatus): GateCheck {
  return baseline === 'official'
    ? { ok: true, reasons: [] }
    : { ok: false, reasons: ['正式基线未补签（当前为准基线或无基线）'] };
}

/** 门禁等待指示文案（Devin「agent 等待下一步指示」形态） */
export function gateWaitingLabel(state: RequirementState7): string | null {
  if (state === 'pending-sign') return '等待 G1 需求签字';
  if (state === 'pending-approval') return '等待 G2 发布放行';
  return null;
}

/** 检查项册：按触发时机排序的稳定展示副本 */
export function sortedCheckItems(items: CheckItem[]): CheckItem[] {
  return [...items].sort((a, b) => a.id.localeCompare(b.id));
}
