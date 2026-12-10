import {
  WorkflowContract,
  ServiceContract,
  HostProfile,
  WorkflowRunRecord,
  ToolHealthMetric,
  AuditRecord,
  AgentProposal
} from '../types';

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
  const messages: HomeInboxItem[] = [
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

