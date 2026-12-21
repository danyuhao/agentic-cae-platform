import {
  WorkflowContract,
  ServiceContract,
  HostProfile,
  WorkflowRunRecord,
  ToolHealthMetric,
  AuditRecord,
  AgentProposal,
  CheckItem,
  DigitalTask,
  InterventionRecord,
  LeadItem
} from '../types';
import { state7Label } from './requirementUtils';

export type SlotState = 'running' | 'idle' | 'cold' | 'queued';

export interface ApiSlotDetail {
  slotId: string;
  state: SlotState;
  hostId: string;
  hostName: string;
  os: 'windows' | 'linux' | 'k8s';
  runtimeConcurrency: 'concurrent' | 'exclusive';
  runId?: string;
  moduleName?: string;
  progress?: number;
  note: string;
}

export interface ApiPivotRow {
  id: string;
  kind: 'workflow' | 'service';
  name: string;
  endpoint: string;
  version: string;
  domain: string;
  contractStatus: string;
  serviceDependencies: string[];
  runningCount: number;
  idleCount: number;
  coldCount: number;
  queuedCount: number;
  availableTokens: number;
  totalTokens: number;
  licenseKey: string;
  bottleneckNote: string | null;
  hostIds: string[];
  hostSummary: string;
  throughput24h: number;
  avgLatencyMs: number;
  slots: ApiSlotDetail[];
  workflowRef?: WorkflowContract;
  serviceRef?: ServiceContract;
}

export interface HostPivotRow {
  hostId: string;
  hostName: string;
  os: 'windows' | 'linux';
  hostClass: string;
  state: HostProfile['state'];
  runtimeConcurrency: 'concurrent' | 'exclusive';
  cpuUsed: number;
  cpuTotal: number;
  memUsed: number;
  memTotal: number;
  availableTokens: number;
  totalTokens: number;
  tokenKey: string;
  boundServiceNames: string[];
  activeRunIds: string[];
  currentRunningJobId?: string;
}

export interface HomeInboxItem {
  id: string;
  group: 'attention' | 'in_progress' | 'completed' | 'message';
  code: string;
  title: string;
  subtitle: string;
  roleTag: 'maintainer' | 'engineer';
  statusLabel: string;
  tone: 'amber' | 'rose' | 'indigo' | 'emerald' | 'neutral';
  progress?: number;
  metaRight: string;
  targetTab: string;
  actionLabel: string;
  artifactId?: string;
  workflowId?: string;
  /** 用户消息类条目（Linear 通知形态：actor + 动作 + 消息摘要 + 相对时间） */
  actorKind?: 'human' | 'agent';
  actorName?: string;
  message?: string;
  timeAgo?: string;
}

export interface HomeWorkbenchData {
  needsAttention: HomeInboxItem[];
  inProgress: HomeInboxItem[];
  completed: HomeInboxItem[];
  /** 用户（工程师/数字员工）发来的消息通知 —— Linear inbox 的核心形态 */
  messages: HomeInboxItem[];
  summary: {
    totalApis: number;
    totalRunningSlots: number;
    totalIdleSlots: number;
    totalColdSlots: number;
    totalQueued: number;
    readyHosts: number;
    busyHosts: number;
    coldHosts: number;
    totalHosts: number;
    pendingProposalsCount: number;
    denyCount: number;
  };
}

interface BuildPivotInput {
  workflows: WorkflowContract[];
  services: ServiceContract[];
  hosts: HostProfile[];
  workflowRuns: WorkflowRunRecord[];
  toolHealthMetrics: ToolHealthMetric[];
}

export function buildApiPivotRows({
  workflows,
  services,
  hosts,
  workflowRuns,
  toolHealthMetrics
}: BuildPivotInput): ApiPivotRow[] {
  const serviceRows: ApiPivotRow[] = services.map(svc => {
    const matchedHosts = hosts.filter(h =>
      h.installedTools.some(t => t.tool === svc.tool)
    );

    const metric = toolHealthMetrics.find(m => m.toolId === svc.tool);
    const activeNodeRuns: Array<{ wfName: string; nodeLabel: string; progress: number; wfId: string }> = [];

    workflows.forEach(wf => {
      wf.nodes.forEach(node => {
        if (node.serviceId === svc.service && (node.status === 'running' || node.status === 'preparing')) {
          activeNodeRuns.push({
            wfName: wf.name.split(' (')[0],
            nodeLabel: node.label,
            progress: node.progress || 0,
            wfId: wf.id
          });
        }
      });
    });

    const slots: ApiSlotDetail[] = [];

    if (svc.tier === 'inline') {
      const inlineRunning = activeNodeRuns.length;
      if (inlineRunning > 0) {
        activeNodeRuns.forEach((ar, idx) => {
          slots.push({
            slotId: `${svc.service}-k8s-run-${idx}`,
            state: 'running',
            hostId: 'k8s-mesh-pool',
            hostName: 'k8s-inline-worker',
            os: 'k8s',
            runtimeConcurrency: 'concurrent',
            runId: ar.wfId,
            moduleName: `${ar.wfName} · ${ar.nodeLabel}`,
            progress: ar.progress,
            note: '无状态容器池实时执行中'
          });
        });
      }
      slots.push({
        slotId: `${svc.service}-k8s-idle-pool`,
        state: 'idle',
        hostId: 'k8s-mesh-pool',
        hostName: 'k8s-inline-worker (Replicas: 4)',
        os: 'k8s',
        runtimeConcurrency: 'concurrent',
        note: '轻量算子池热待命，0ms 调度'
      });

      return {
        id: `svc:${svc.service}`,
        kind: 'service',
        name: svc.service,
        endpoint: `POST /api/v1/services/${svc.service}/run`,
        version: svc.version,
        domain: svc.domain,
        contractStatus: svc.status,
        serviceDependencies: [svc.tool],
        runningCount: inlineRunning,
        idleCount: 4,
        coldCount: 0,
        queuedCount: 0,
        availableTokens: 99,
        totalTokens: 99,
        licenseKey: 'open-source',
        bottleneckNote: null,
        hostIds: ['k8s-mesh-pool'],
        hostSummary: 'k8s-inline-worker (x4)',
        throughput24h: metric ? 42 : 18,
        avgLatencyMs: metric?.latencyMs ?? 4,
        slots,
        serviceRef: svc
      };
    }

    let runningCount = 0;
    let idleCount = 0;
    let coldCount = 0;
    let availableTokens = 0;
    let totalTokens = 0;

    matchedHosts.forEach((h, hIdx) => {
      availableTokens += h.licenseBinding.availableTokens;
      totalTokens += h.licenseBinding.totalTokens;

      const nodeRunForSvc = activeNodeRuns[hIdx];
      const hostHasActiveSvc =
        (h.state === 'busy' && h.currentRunningJobId) ||
        Boolean(nodeRunForSvc) ||
        (h.id === 'ec2-cae-win-01' && svc.service === 'maxwell-em-service' && Boolean(h.currentRunningJobId));

      if (h.state === 'scaled_to_zero') {
        coldCount += 1;
        slots.push({
          slotId: `${svc.service}-${h.id}`,
          state: 'cold',
          hostId: h.id,
          hostName: h.name,
          os: h.os,
          runtimeConcurrency: h.policies.runtimeConcurrency,
          note: '闲时缩容保盘 (EBS + ENI 锁定，约 45s 唤醒)'
        });
      } else if (hostHasActiveSvc) {
        runningCount += 1;
        slots.push({
          slotId: `${svc.service}-${h.id}`,
          state: 'running',
          hostId: h.id,
          hostName: h.id,
          os: h.os,
          runtimeConcurrency: h.policies.runtimeConcurrency,
          runId: h.currentRunningJobId || nodeRunForSvc?.wfId || 'job-active',
          moduleName: nodeRunForSvc ? `${nodeRunForSvc.wfName} · ${nodeRunForSvc.nodeLabel}` : '独占计算作业运行中',
          progress: nodeRunForSvc?.progress ?? (h.state === 'busy' ? 68 : 45),
          note:
            h.policies.runtimeConcurrency === 'exclusive'
              ? 'exclusive 独占锁执行中，不可同机混部'
              : 'concurrent 混部运行中'
        });

        // Concurrent hosts with remaining CPU & tokens still expose an idle slot
        const freeCpu = h.resources.cpu.total - h.resources.cpu.used;
        if (
          h.policies.runtimeConcurrency === 'concurrent' &&
          freeCpu >= svc.resources.cpu &&
          h.licenseBinding.availableTokens > 0
        ) {
          idleCount += 1;
          slots.push({
            slotId: `${svc.service}-${h.id}-spare`,
            state: 'idle',
            hostId: h.id,
            hostName: h.id,
            os: h.os,
            runtimeConcurrency: h.policies.runtimeConcurrency,
            note: `同机余量就绪 (${freeCpu}C 空闲 / ${h.licenseBinding.availableTokens} Token)`
          });
        }
      } else {
        idleCount += 1;
        slots.push({
          slotId: `${svc.service}-${h.id}`,
          state: 'idle',
          hostId: h.id,
          hostName: h.id,
          os: h.os,
          runtimeConcurrency: h.policies.runtimeConcurrency,
          note: `热备就绪，0s 立即派发 (${h.resources.cpu.total - h.resources.cpu.used}C 可用)`
        });
      }
    });

    const hasExclusiveLock = matchedHosts.some(
      h => h.state === 'busy' && h.policies.runtimeConcurrency === 'exclusive'
    );
    const bottleneckNote =
      availableTokens === 0 && matchedHosts.length > 0
        ? 'License Token 耗尽'
        : hasExclusiveLock && idleCount === 0
        ? 'exclusive 独占占满'
        : coldCount > 0 && idleCount === 0
        ? '仅剩缩容冷备节点'
        : null;

    return {
      id: `svc:${svc.service}`,
      kind: 'service',
      name: svc.service,
      endpoint: `POST /api/v1/services/${svc.service}/run`,
      version: svc.version,
      domain: svc.domain,
      contractStatus: svc.status,
      serviceDependencies: [svc.tool],
      runningCount,
      idleCount,
      coldCount,
      queuedCount: 0,
      availableTokens,
      totalTokens,
      licenseKey: svc.resources.license,
      bottleneckNote,
      hostIds: matchedHosts.map(h => h.id),
      hostSummary:
        matchedHosts.length > 0
          ? matchedHosts.map(h => h.id).join(', ')
          : '未绑定宿主机',
      throughput24h: metric ? Math.max(6, Math.round(metric.activeInstances * 7 + runningCount * 3)) : 8,
      avgLatencyMs: metric?.latencyMs ?? 24,
      slots,
      serviceRef: svc
    };
  });

  const workflowRows: ApiPivotRow[] = workflows.map(wf => {
    const depServiceIds = Array.from(new Set(wf.nodes.map(n => n.serviceId)));
    const depServices = services.filter(s => depServiceIds.includes(s.service));
    const depToolIds = depServices.map(s => s.tool);
    const matchedHosts = hosts.filter(h =>
      h.installedTools.some(t => depToolIds.includes(t.tool))
    );

    const matchingRuns = workflowRuns.filter(r => r.workflowId === wf.id);
    const liveNodeRunning = wf.nodes.some(n => n.status === 'running' || n.status === 'preparing');
    const runningRuns = matchingRuns.filter(r => r.status === 'running');
    const queuedRuns = matchingRuns.filter(r => r.status === 'queued');

    const slots: ApiSlotDetail[] = [];

    if (liveNodeRunning) {
      const activeNode = wf.nodes.find(n => n.status === 'running' || n.status === 'preparing');
      slots.push({
        slotId: `${wf.id}-live-canvas`,
        state: 'running',
        hostId: 'ec2-cae-win-01',
        hostName: 'ec2-cae-win-01 / linux-hpc-fluent-01',
        os: 'linux',
        runtimeConcurrency: 'concurrent',
        runId: 'run-live-canvas',
        moduleName: `${wf.module} (${activeNode?.label || '执行中'})`,
        progress: activeNode?.progress ?? 50,
        note: 'Temporal Durable 工作流画布实时实例'
      });
    }

    runningRuns.forEach(run => {
      slots.push({
        slotId: `${wf.id}-${run.runId}`,
        state: 'running',
        hostId: 'linux-hpc-fluent-01',
        hostName: 'linux-hpc-fluent-01',
        os: 'linux',
        runtimeConcurrency: 'concurrent',
        runId: run.runId,
        moduleName: run.moduleName,
        progress: 62,
        note: `Temporal Run · 迭代 ${run.iterationCount}`
      });
    });

    queuedRuns.forEach(run => {
      slots.push({
        slotId: `${wf.id}-${run.runId}`,
        state: 'queued',
        hostId: 'scheduler-queue',
        hostName: '装箱调度队列',
        os: 'windows',
        runtimeConcurrency: 'exclusive',
        runId: run.runId,
        moduleName: run.moduleName,
        note: '等待宿主机 License / 独占锁释放'
      });
    });

    const readyHosts = matchedHosts.filter(h => h.state === 'ready');
    const coldHosts = matchedHosts.filter(h => h.state === 'scaled_to_zero');

    readyHosts.forEach(h => {
      slots.push({
        slotId: `${wf.id}-idle-${h.id}`,
        state: 'idle',
        hostId: h.id,
        hostName: h.id,
        os: h.os,
        runtimeConcurrency: h.policies.runtimeConcurrency,
        note: `可承接上游/下游求解阶段 (${h.resources.cpu.total - h.resources.cpu.used}C 空闲)`
      });
    });

    coldHosts.forEach(h => {
      slots.push({
        slotId: `${wf.id}-cold-${h.id}`,
        state: 'cold',
        hostId: h.id,
        hostName: h.name,
        os: h.os,
        runtimeConcurrency: h.policies.runtimeConcurrency,
        note: '冷备宿主机 (Scaled-to-Zero)'
      });
    });

    const totalAvailTokens = matchedHosts.reduce((acc, h) => acc + h.licenseBinding.availableTokens, 0);
    const totalCapTokens = matchedHosts.reduce((acc, h) => acc + h.licenseBinding.totalTokens, 0);

    const runningCount = (liveNodeRunning ? 1 : 0) + runningRuns.length;
    const idleCount = readyHosts.length;
    const coldCount = coldHosts.length;
    const queuedCount = queuedRuns.length;

    return {
      id: `wf:${wf.id}`,
      kind: 'workflow',
      name: wf.name.split(' (')[0],
      endpoint: wf.publishedApi.endpoint,
      version: wf.version,
      domain: wf.couplingType || 'multiphysics',
      contractStatus: wf.status,
      serviceDependencies: depServiceIds,
      runningCount,
      idleCount,
      coldCount,
      queuedCount,
      availableTokens: totalAvailTokens,
      totalTokens: totalCapTokens,
      licenseKey: wf.publishedApi.tokenRequirement.split(' ')[0] || 'Bearer JWT',
      bottleneckNote: queuedCount > 0 ? `${queuedCount} 个作业排队等待资源` : null,
      hostIds: matchedHosts.map(h => h.id),
      hostSummary: `${matchedHosts.length} 台宿主机链路`,
      throughput24h: Math.max(matchingRuns.length * 4, 4),
      avgLatencyMs: 38,
      slots,
      workflowRef: wf
    };
  });

  return [...workflowRows, ...serviceRows];
}

export function buildHostPivotRows({
  hosts,
  services,
  workflowRuns
}: {
  hosts: HostProfile[];
  services: ServiceContract[];
  workflowRuns: WorkflowRunRecord[];
}): HostPivotRow[] {
  return hosts.map(h => {
    const boundServices = services
      .filter(s => h.installedTools.some(t => t.tool === s.tool))
      .map(s => s.service);

    const activeRuns = workflowRuns
      .filter(r => r.status === 'running')
      .slice(0, h.state === 'busy' || h.currentRunningJobId ? 1 : 0)
      .map(r => r.runId);

    if (h.currentRunningJobId && !activeRuns.includes(h.currentRunningJobId)) {
      activeRuns.unshift(h.currentRunningJobId);
    }

    return {
      hostId: h.id,
      hostName: h.name,
      os: h.os,
      hostClass: h.hostClass,
      state: h.state,
      runtimeConcurrency: h.policies.runtimeConcurrency,
      cpuUsed: h.resources.cpu.used,
      cpuTotal: h.resources.cpu.total,
      memUsed: h.resources.memGiB.used,
      memTotal: h.resources.memGiB.total,
      availableTokens: h.licenseBinding.availableTokens,
      totalTokens: h.licenseBinding.totalTokens,
      tokenKey: h.licenseBinding.tokenKey,
      boundServiceNames: boundServices,
      activeRunIds: activeRuns,
      currentRunningJobId: h.currentRunningJobId
    };
  });
}

/** 静态同事消息（Linear inbox 实测形态：actor + 动作 + 消息摘要 + 相对时间）。
 *  抽出为模块级常量，供 buildHomeInboxData 与侧栏邮件列表共用。 */
export const INBOX_STATIC_MESSAGES: HomeInboxItem[] = [
  {
    id: 'msg-01',
    group: 'message',
    code: 'MSG-01',
    title: '余浩 回复了 CAE-104',
    subtitle: '边界条件建议先用固定支承跑一版，载荷谱数据我下午同步到对象存储，跑完把云图链接发我。',
    roleTag: 'engineer',
    statusLabel: '新消息',
    tone: 'neutral',
    metaRight: '3min',
    targetTab: 'my-issues',
    actionLabel: '查看关联任务',
    actorKind: 'human',
    actorName: '余浩',
    message: '边界条件建议先用固定支承跑一版，载荷谱数据我下午同步到对象存储，跑完把云图链接发我。',
    timeAgo: '3min'
  },
  {
    id: 'msg-02',
    group: 'message',
    code: 'MSG-02',
    title: '余浩 委托给数字员工 mesh-01',
    subtitle: '收到：本周内完成曲面后视镜网格收敛性验证，先出 3 组网格密度的对比表，完成后直接提 PR。',
    roleTag: 'engineer',
    statusLabel: '新消息',
    tone: 'neutral',
    metaRight: '1h',
    targetTab: 'my-issues',
    actionLabel: '查看关联任务',
    actorKind: 'human',
    actorName: '余浩',
    message: '收到：本周内完成曲面后视镜网格收敛性验证，先出 3 组网格密度的对比表，完成后直接提 PR。',
    timeAgo: '1h'
  },
  {
    id: 'msg-03',
    group: 'message',
    code: 'MSG-03',
    title: '数字员工 mesh-01 汇报完成',
    subtitle: '网格收敛性验证已完成：3 组密度误差分别 5.1% / 2.3% / 1.8%，PR #14 已提待检视。',
    roleTag: 'engineer',
    statusLabel: '新消息',
    tone: 'neutral',
    metaRight: '8d',
    targetTab: 'my-issues',
    actionLabel: '查看关联任务',
    actorKind: 'agent',
    actorName: 'mesh-01',
    message: '网格收敛性验证已完成：3 组密度误差分别 5.1% / 2.3% / 1.8%，PR #14 已提待检视。',
    timeAgo: '8d'
  }
];

export function buildHomeInboxData({
  proposals,
  auditLogs,
  workflowRuns,
  workflows,
  hosts,
  apiRows
}: {
  proposals: AgentProposal[];
  auditLogs: AuditRecord[];
  workflowRuns: WorkflowRunRecord[];
  workflows: WorkflowContract[];
  hosts: HostProfile[];
  apiRows: ApiPivotRow[];
}): HomeWorkbenchData {
  const needsAttention: HomeInboxItem[] = [];
  const inProgress: HomeInboxItem[] = [];
  const completed: HomeInboxItem[] = [];

  // 1. Pending agent proposals -> maintainer attention
  proposals
    .filter(p => p.status === 'pending_review')
    .forEach(p => {
      needsAttention.push({
        id: `attn-prop-${p.id}`,
        group: 'attention',
        code: `GATE-${p.id.slice(-3).toUpperCase()}`,
        title: `Agent 微服务封装提案待审批：${p.generatedContract.service}`,
        subtitle: `基于手册 ${p.toolName} ${p.generatedContract.version.startsWith('v') ? p.generatedContract.version : `v${p.generatedContract.version}`} · 沙箱单测 ${p.testSuites.filter(t => t.status === 'pass').length}/${p.testSuites.length} 通过`,
        roleTag: 'maintainer',
        statusLabel: '待审批',
        tone: 'amber',
        metaRight: p.generatedTimestamp.slice(11, 16) || '待审',
        targetTab: 'service-lifecycle',
        actionLabel: '进入门禁审批'
      });
    });

  // 2. Queued workflow runs waiting on resources / license
  workflowRuns
    .filter(r => r.status === 'queued')
    .forEach(r => {
      needsAttention.push({
        id: `attn-queue-${r.runId}`,
        group: 'attention',
        code: r.runId.slice(-6).toUpperCase(),
        title: `作业排队等待装箱：${r.workflowName.split(' (')[0]}`,
        subtitle: `模组 ${r.moduleId} · 等待宿主机 License / 独占释放`,
        roleTag: 'engineer',
        statusLabel: '排队中',
        tone: 'amber',
        metaRight: r.createdAt.slice(11, 16) || '排队',
        targetTab: 'capacity',
        actionLabel: '查看装箱调度'
      });
    });

  // 3. Recent PEP DENY events -> maintainer security attention
  const denies = auditLogs.filter(l => l.decision === 'DENY');
  if (denies.length > 0) {
    const latestDeny = denies[0];
    needsAttention.push({
      id: `attn-deny-${latestDeny.id}`,
      group: 'attention',
      code: `PEP-${denies.length}`,
      title: `Sidecar PEP 拦截越权调用 (${denies.length} 条未处置告警)`,
      subtitle: `最新拦截：${latestDeny.subject} → ${latestDeny.resource}`,
      roleTag: 'maintainer',
      statusLabel: '已拦截',
      tone: 'rose',
      metaRight: latestDeny.timestamp.slice(11, 16) || '告警',
      targetTab: 'mesh-security',
      actionLabel: '审计拦截链'
    });
  }

  // 4. Live workflow canvas progress + running workflow runs
  const primaryWf = workflows[0];
  if (primaryWf) {
    const completedNodes = primaryWf.nodes.filter(n => n.status === 'completed').length;
    const activeNode = primaryWf.nodes.find(n => n.status === 'running' || n.status === 'preparing');
    const overallPct = Math.round(
      primaryWf.nodes.reduce((sum, n) => sum + (n.progress || 0), 0) / Math.max(primaryWf.nodes.length, 1)
    );

    inProgress.push({
      id: `prog-live-${primaryWf.id}`,
      group: 'in_progress',
      code: 'RUN-LIVE',
      title: primaryWf.name,
      subtitle: activeNode
        ? `当前节点 ${activeNode.label} (${activeNode.progress || 0}%) · 已完成 ${completedNodes}/${primaryWf.nodes.length} 步`
        : `当前已完成 ${completedNodes}/${primaryWf.nodes.length} 个物理场节点 · 就绪可继续`,
      roleTag: 'engineer',
      statusLabel: activeNode ? '求解中' : '进行中',
      tone: 'indigo',
      progress: overallPct,
      metaRight: `${overallPct}%`,
      targetTab: 'workflows',
      actionLabel: '打开编排画布',
      workflowId: primaryWf.id
    });
  }

  workflowRuns
    .filter(r => r.status === 'running')
    .forEach(r => {
      inProgress.push({
        id: `prog-run-${r.runId}`,
        group: 'in_progress',
        code: r.runId.slice(-6).toUpperCase(),
        title: `${r.workflowName.split(' (')[0]} · ${r.moduleId}`,
        subtitle: `Temporal 迭代第 ${r.iterationCount} 轮 · 占用 ${r.peakMetrics?.cpuCoresUsed ?? 32}C`,
        roleTag: 'engineer',
        statusLabel: 'Temporal 执行中',
        tone: 'indigo',
        progress: 62,
        metaRight: `${r.durationSeconds}s`,
        targetTab: 'workflows',
        actionLabel: '查看运行详情',
        workflowId: r.workflowId
      });
    });

  // 5. Completed workflow runs
  workflowRuns
    .filter(r => r.status === 'completed')
    .slice(0, 4)
    .forEach(r => {
      const tempText = r.peakMetrics?.maxTempC !== undefined ? `温升 ${r.peakMetrics.maxTempC}°C` : '';
      const stressText = r.peakMetrics?.maxStressMpa !== undefined ? `应力 ${r.peakMetrics.maxStressMpa} MPa` : '';
      const metricSummary = [tempText, stressText].filter(Boolean).join(' · ') || `迭代 ${r.iterationCount} 轮`;

      completed.push({
        id: `done-${r.runId}`,
        group: 'completed',
        code: r.runId.slice(-6).toUpperCase(),
        title: `${r.workflowName.split(' (')[0]}`,
        subtitle: `${r.moduleName} · ${metricSummary}`,
        roleTag: 'engineer',
        statusLabel: '已收敛归档',
        tone: 'emerald',
        progress: 100,
        metaRight: r.createdAt.slice(5, 16),
        targetTab: 'workflows',
        actionLabel: r.outputArtifactId ? '预览产物' : '打开流',
        artifactId: r.outputArtifactId,
        workflowId: r.workflowId
      });
    });

  const totalRunningSlots = apiRows.reduce((acc, r) => acc + r.runningCount, 0);
  const totalIdleSlots = apiRows.reduce((acc, r) => acc + r.idleCount, 0);
  const totalColdSlots = apiRows.reduce((acc, r) => acc + r.coldCount, 0);
  const totalQueued = apiRows.reduce((acc, r) => acc + r.queuedCount, 0);

  // 6. Human/agent messages —— 通知 = actor + 动作 + 消息摘要 + 相对时间（Linear inbox 实测形态）
  const messages: HomeInboxItem[] = INBOX_STATIC_MESSAGES;

  return {
    needsAttention,
    inProgress,
    completed,
    messages,
    summary: {
      totalApis: apiRows.length,
      totalRunningSlots,
      totalIdleSlots,
      totalColdSlots,
      totalQueued,
      readyHosts: hosts.filter(h => h.state === 'ready').length,
      busyHosts: hosts.filter(h => h.state === 'busy').length,
      coldHosts: hosts.filter(h => h.state === 'scaled_to_zero').length,
      totalHosts: hosts.length,
      pendingProposalsCount: proposals.filter(p => p.status === 'pending_review').length,
      denyCount: denies.length
    }
  };
}

export interface GlobalApiOverviewSummary {
  workflowCount: number;
  serviceCount: number;
  inlineActiveCount: number;
  functionsInDesignCount: number;
  totalRunningSlots: number;
  totalIdleSlots: number;
  totalColdSlots: number;
  totalQueued: number;
  constrainedCount: number;
}

export function buildGlobalApiSummary(
  apiRows: ApiPivotRow[],
  functionsInDesignCount = 3
): GlobalApiOverviewSummary {
  const workflowRows = apiRows.filter(r => r.kind === 'workflow');
  const serviceRows = apiRows.filter(r => r.kind === 'service');
  const inlineActiveCount = serviceRows.filter(
    r => r.serviceRef?.tier === 'inline'
  ).length;

  return {
    workflowCount: workflowRows.length,
    serviceCount: serviceRows.length,
    inlineActiveCount,
    functionsInDesignCount,
    totalRunningSlots: apiRows.reduce((acc, r) => acc + r.runningCount, 0),
    totalIdleSlots: apiRows.reduce((acc, r) => acc + r.idleCount, 0),
    totalColdSlots: apiRows.reduce((acc, r) => acc + r.coldCount, 0),
    totalQueued: apiRows.reduce((acc, r) => acc + r.queuedCount, 0),
    constrainedCount: apiRows.filter(
      r => Boolean(r.bottleneckNote) || r.queuedCount > 0
    ).length
  };
}

// ===== Inbox 五分类（IA-Design §5：越界告警置顶 / 决策点 / 需求线索 / Agent 报告 / 同事消息）=====
export type InboxCategory = 'boundary' | 'decision' | 'lead' | 'report' | 'message';

export interface InboxCategoryItem {
  id: string;
  category: InboxCategory;
  title: string;
  subtitle: string;
  metaRight: string;
  /** 指针跳转目标（IA-Design §5：Inbox 只装指针） */
  targetTab: string;
  targetTaskId?: string;
  actionLabel: string;
  tone: HomeInboxItem['tone'];
}

/** 决策点四件事（G1 待签 / G2 待批 / 解除阻塞）从七态推导 */
export function decisionLabelForTask(task: DigitalTask): string | null {
  if (task.state7 === 'pending-sign') return 'G1 需求签字';
  if (task.state7 === 'pending-approval') return 'G2 发布放行';
  if (task.state7 === 'blocked') return '解除阻塞（核心任务）';
  return null;
}

export function buildInboxCategories({
  digitalTasks,
  leadItems,
  interventionRecords,
  checkItems
}: {
  digitalTasks: DigitalTask[];
  leadItems: LeadItem[];
  interventionRecords: InterventionRecord[];
  checkItems: CheckItem[];
}): InboxCategoryItem[] {
  const items: InboxCategoryItem[] = [];

  // 1. 越界告警（置顶）：触线检查项（拦截动作含升级至人）的待命告警
  checkItems
    .filter(c => c.enabled && c.action.includes('升级至人'))
    .forEach(c => {
      items.push({
        id: `boundary-${c.id}`,
        category: 'boundary',
        title: `${c.id} 触线告警待命`,
        subtitle: c.trigger,
        metaRight: '置顶',
        targetTab: 'service-lifecycle',
        actionLabel: '查看门禁看板',
        tone: 'rose'
      });
    });

  // 2. 决策点：四件只有人能做的事
  digitalTasks.forEach(t => {
    const label = decisionLabelForTask(t);
    if (!label) return;
    items.push({
      id: `decision-${t.id}`,
      category: 'decision',
      title: `${label}：${t.title}`,
      subtitle: `${t.code} · ${state7Label(t.state7)} · 返工 ${t.reworkCount} 轮`,
      metaRight: t.updatedLabel,
      targetTab: 'my-issues',
      targetTaskId: t.id,
      actionLabel: '前往处理',
      tone: 'amber'
    });
  });

  // 3. 需求线索（候选材料，未转化）
  leadItems
    .filter(l => l.status === 'pending')
    .forEach(l => {
      items.push({
        id: `lead-${l.id}`,
        category: 'lead',
        title: l.summary,
        subtitle: `${l.sourceChannel} · Intake 草案待转化`,
        metaRight: l.createdLabel,
        targetTab: 'home',
        actionLabel: '转化为需求',
        tone: 'indigo'
      });
    });

  // 4. Agent 报告：直通门禁失败 / 排查材料整理好了
  interventionRecords
    .filter(iv => iv.gateResult === 'failed')
    .forEach(iv => {
      const task = digitalTasks.find(t => t.id === iv.taskId);
      items.push({
        id: `report-${iv.id}`,
        category: 'report',
        title: `直通导致的门禁失败（${iv.id}）`,
        subtitle: `${task?.code ?? iv.taskId} · baseVersion=${iv.baseVersion} · 已计入度量`,
        metaRight: iv.createdLabel,
        targetTab: 'my-issues',
        targetTaskId: iv.taskId,
        actionLabel: '查看介入记录',
        tone: 'rose'
      });
    });

  return items;
}

/** 五分类固定顺序（越界告警置顶）与白话名 */
export const INBOX_CATEGORY_META: Array<{ key: InboxCategory; label: string }> = [
  { key: 'boundary', label: '越界告警' },
  { key: 'decision', label: '决策点' },
  { key: 'lead', label: '需求线索' },
  { key: 'report', label: 'Agent 报告' },
  { key: 'message', label: '同事消息' }
];

/**
 * 相对时间标签 → 分钟数（用于 inbox 扁平列表按时间排序，12-11 拍板）。
 * 支持 'just now' / '3min' / '18m ago' / '1h' / '2h ago' / '1d ago' / '8d' / 'HH:MM'。
 * 无法解析的标签返回 Infinity（排最后）。
 */
export function parseTimeLabelMinutes(label: string): number {
  const s = label.trim().toLowerCase();
  if (s === 'just now') return 0;
  const m = s.match(/^(\d+)\s*(?:m|min)(?:\s*ago)?$/);
  if (m) return Number(m[1]);
  const h = s.match(/^(\d+)\s*h(?:\s*ago)?$/);
  if (h) return Number(h[1]) * 60;
  const d = s.match(/^(\d+)\s*d(?:\s*ago)?$/);
  if (d) return Number(d[1]) * 1440;
  const clock = s.match(/^(\d{1,2}):(\d{2})$/);
  if (clock) return Number(clock[1]) * 60 + Number(clock[2]);
  return Infinity;
}

// ===== Inbox 邮件列表（12-11 拍板：侧栏 panel 不分类，直接扁平邮件列表，
//       对齐 Linear 实测——panel = 列表、主区 = 详情）=====
export interface InboxMailItem {
  id: string;
  /** 邮件标题（actor + 动作形态，如「CAE-104 等待 G2 发布放行」） */
  title: string;
  /** 摘要一行 */
  subtitle: string;
  timeLabel: string;
  tone: 'rose' | 'amber' | 'indigo' | 'neutral';
  targetTab: string;
  targetTaskId?: string;
  /** 头像语义（人 / agent / 系统告警） */
  actorKind: 'human' | 'agent' | 'system';
  actorName: string;
}

/** 扁平邮件列表：不分类，按「待处理优先 → 同事消息 → 线索与报告」混排 */
export function buildInboxMailList({
  digitalTasks,
  leadItems,
  interventionRecords
}: {
  digitalTasks: DigitalTask[];
  leadItems: LeadItem[];
  interventionRecords: InterventionRecord[];
}): InboxMailItem[] {
  const items: InboxMailItem[] = [];

  // 1. 待处理通知：决策点（G1/G2/解除阻塞）
  digitalTasks.forEach(t => {
    const label = decisionLabelForTask(t);
    if (!label) return;
    items.push({
      id: `mail-decision-${t.id}`,
      title: `${t.code} ${label}`,
      subtitle: t.title,
      timeLabel: t.updatedLabel,
      tone: 'amber',
      targetTab: 'my-issues',
      targetTaskId: t.id,
      actorKind: 'system',
      actorName: 'Gate'
    });
  });

  // 2. 同事消息（静态 mock，与 HomeWorkstation 同源）
  INBOX_STATIC_MESSAGES.forEach(m => {
    items.push({
      id: `mail-${m.id}`,
      title: m.title,
      subtitle: m.subtitle,
      timeLabel: m.timeAgo ?? m.metaRight,
      tone: 'neutral',
      targetTab: m.targetTab,
      actorKind: m.actorKind === 'agent' ? 'agent' : 'human',
      actorName: m.actorName ?? '?'
    });
  });

  // 3. Agent 报告：直通门禁失败（计入度量的越界上报）
  interventionRecords
    .filter(iv => iv.gateResult === 'failed')
    .forEach(iv => {
      const task = digitalTasks.find(t => t.id === iv.taskId);
      items.push({
        id: `mail-report-${iv.id}`,
        title: `直通门禁失败（${iv.id}）`,
        subtitle: `${task?.code ?? iv.taskId} · baseVersion=${iv.baseVersion} · 已计入度量`,
        timeLabel: iv.createdLabel,
        tone: 'rose',
        targetTab: 'my-issues',
        targetTaskId: iv.taskId,
        actorKind: 'agent',
        actorName: iv.targetAgent
      });
    });

  // 4. 需求线索（Intake 挖掘，未转化）
  leadItems
    .filter(l => l.status === 'pending')
    .forEach(l => {
      items.push({
        id: `mail-lead-${l.id}`,
        title: `需求线索：${l.summary}`,
        subtitle: `${l.sourceChannel} · Intake 草案待转化`,
        timeLabel: l.createdLabel,
        tone: 'indigo',
        targetTab: 'home',
        actorKind: 'agent',
        actorName: 'Intake'
      });
    });

  return items;
}


// ===== 统一扁平通知列表（12-11 拍板：侧栏 panel = 唯一 master 列表，
//       主区 = 详情，两份列表冗余合并；类型用 label 徽章 + icon 区分，
//       默认按时间排序）=====
export type InboxIconKind = 'gate' | 'alert' | 'pr' | 'check' | 'clock' | 'bot' | 'human' | 'lead';

export interface InboxFlatEntry {
  id: string;
  title: string;
  subtitle: string;
  timeLabel: string;
  /** 相对时间分钟数（排序用，Infinity = 无时间语义排最后） */
  minutes: number;
  /** 类型 label 徽章文字与配色（不分类，徽章区分） */
  label: string;
  labelCls: string;
  iconKind: InboxIconKind;
  actorName?: string;
  /** 详情选中映射（master-detail）：有值则可选中渲染详情 */
  entryKind?: 'pr' | 'task' | 'item';
  entryId?: string;
  /** filter tabs 归组 */
  group: 'attention' | 'messages' | 'updates';
  /** 需求线索的行内转化按钮 id */
  leadId?: string;
}

export function buildInboxFlatList({
  digitalTasks,
  leadItems,
  interventionRecords,
  gitPrs,
  proposals,
  auditLogs,
  workflowRuns,
  workflows,
  hosts,
  apiRows
}: {
  digitalTasks: DigitalTask[];
  leadItems: LeadItem[];
  interventionRecords: InterventionRecord[];
  gitPrs: Array<{
    id: string;
    title: string;
    authorAgent: string;
    repo: string;
    branch: string;
    diffStats: { additions: number; deletions: number };
    updatedLabel: string;
    status: string;
  }>;
  proposals: AgentProposal[];
  auditLogs: AuditRecord[];
  workflowRuns: WorkflowRunRecord[];
  workflows: WorkflowContract[];
  hosts: HostProfile[];
  apiRows: ApiPivotRow[];
}): InboxFlatEntry[] {
  const list: InboxFlatEntry[] = [];
  const inbox = buildHomeInboxData({ proposals, auditLogs, workflowRuns, workflows, hosts, apiRows });
  const messages = inbox.messages ?? [];

  // 1. 决策点（G1/G2/解除阻塞）→ task 详情
  digitalTasks.forEach(t => {
    const label = decisionLabelForTask(t);
    if (!label) return;
    list.push({
      id: `flat-decision-${t.id}`,
      title: `${label}：${t.title}`,
      subtitle: `${t.code} · ${state7Label(t.state7)} · 返工 ${t.reworkCount} 轮`,
      timeLabel: t.updatedLabel,
      minutes: parseTimeLabelMinutes(t.updatedLabel),
      label: '决策',
      labelCls: 'bg-[#f2c94c]/20 text-[#f2c94c]',
      iconKind: 'gate',
      entryKind: 'task',
      entryId: t.id,
      group: 'attention'
    });
  });

  // 2. 待检视 PR
  gitPrs
    .filter(p => p.status === 'pending_review')
    .forEach(pr => {
      list.push({
        id: `flat-pr-${pr.id}`,
        title: pr.title,
        subtitle: `${pr.authorAgent} · ${pr.repo}@${pr.branch} (+${pr.diffStats.additions} -${pr.diffStats.deletions})`,
        timeLabel: pr.updatedLabel,
        minutes: parseTimeLabelMinutes(pr.updatedLabel),
        label: 'PR',
        labelCls: 'bg-[#5e6ad2]/20 text-[#8b95e8]',
        iconKind: 'pr',
        entryKind: 'pr',
        entryId: pr.id,
        group: 'attention'
      });
    });

  // 3. 待验收任务 → task 详情
  digitalTasks
    .filter(t => t.status === 'in_review')
    .forEach(task => {
      list.push({
        id: `flat-review-${task.id}`,
        title: task.title,
        subtitle: `${task.code} · ${task.executionSummary}`,
        timeLabel: task.updatedLabel,
        minutes: parseTimeLabelMinutes(task.updatedLabel),
        label: '验收',
        labelCls: 'bg-[#4cb782]/20 text-[#4cb782]',
        iconKind: 'check',
        entryKind: 'task',
        entryId: task.id,
        group: 'attention'
      });
    });

  // 4. 平台 triage（提案审批 / 排队 / 拦截告警）
  inbox.needsAttention.forEach(item => {
    list.push({
      id: `flat-${item.id}`,
      title: item.title,
      subtitle: `${item.code} · ${item.subtitle}`,
      timeLabel: item.metaRight,
      minutes: parseTimeLabelMinutes(item.metaRight),
      label: '平台',
      labelCls: 'bg-[#f2994a]/20 text-[#f2994a]',
      iconKind: item.tone === 'rose' ? 'alert' : 'clock',
      entryKind: 'item',
      entryId: item.id,
      group: 'attention'
    });
  });

  // 5. 同事消息
  messages.forEach(m => {
    list.push({
      id: `flat-${m.id}`,
      title: m.title,
      subtitle: m.subtitle,
      timeLabel: m.timeAgo ?? m.metaRight,
      minutes: parseTimeLabelMinutes(m.timeAgo ?? m.metaRight),
      label: '消息',
      labelCls: 'bg-white/[0.06] text-[#9a9aa2]',
      iconKind: m.actorKind === 'agent' ? 'bot' : 'human',
      actorName: m.actorName,
      entryKind: 'item',
      entryId: m.id,
      group: 'messages'
    });
  });

  // 6. 近期动态（编排进度 / 血缘归档）
  [...inbox.inProgress, ...inbox.completed].forEach(item => {
    list.push({
      id: `flat-${item.id}`,
      title: item.title,
      subtitle: `${item.code} · ${item.subtitle}`,
      timeLabel: item.metaRight,
      minutes: parseTimeLabelMinutes(item.metaRight),
      label: '动态',
      labelCls: 'bg-white/[0.06] text-[#9a9aa2]',
      iconKind: item.group === 'completed' ? 'check' : 'clock',
      entryKind: 'item',
      entryId: item.id,
      group: 'updates'
    });
  });

  // 7. Agent 报告：直通门禁失败 → task 详情
  interventionRecords
    .filter(iv => iv.gateResult === 'failed')
    .forEach(iv => {
      const task = digitalTasks.find(t => t.id === iv.taskId);
      list.push({
        id: `flat-report-${iv.id}`,
        title: `直通导致的门禁失败（${iv.id}）`,
        subtitle: `${task?.code ?? iv.taskId} · baseVersion=${iv.baseVersion} · 已计入度量`,
        timeLabel: iv.createdLabel,
        minutes: parseTimeLabelMinutes(iv.createdLabel),
        label: '报告',
        labelCls: 'bg-[#e5484d]/20 text-[#e5484d]',
        iconKind: 'bot',
        entryKind: 'task',
        entryId: iv.taskId,
        group: 'attention'
      });
    });

  // 8. 需求线索（Intake 挖掘，行内转化按钮）
  leadItems
    .filter(l => l.status === 'pending')
    .forEach(l => {
      list.push({
        id: `flat-lead-${l.id}`,
        title: l.summary,
        subtitle: `${l.sourceChannel} · Intake 草案待转化`,
        timeLabel: l.createdLabel,
        minutes: parseTimeLabelMinutes(l.createdLabel),
        label: '线索',
        labelCls: 'bg-[#8b95e8]/20 text-[#8b95e8]',
        iconKind: 'lead',
        group: 'updates',
        leadId: l.id
      });
    });

  // 默认按时间排序（新的在前；无时间语义的排最后）
  return list.sort((a, b) => a.minutes - b.minutes);
}
