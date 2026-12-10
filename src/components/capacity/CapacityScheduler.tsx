import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { JobRequest, BinPackStep } from '../../types';
import { RealTimeResourceChart } from './RealTimeResourceChart';
import { Play, Power, ArrowRight } from 'lucide-react';

export const CapacityScheduler: React.FC = () => {
  const {
    hosts,
    setHosts,
    runBinPackingSimulation,
    addAuditLog,
    workflowRuns,
    workflows,
    setSelectedWorkflow,
    setActiveTab,
    setActiveNavId,
    capacitySubTab,
    setCapacitySubTab
  } = useApp();

  const activeOpsTab = capacitySubTab;
  const setActiveOpsTab = (tab: 'resources' | 'tasks') => {
    setCapacitySubTab(tab);
    setActiveNavId('ops-capacity');
  };
  const [taskStatusFilter, setTaskStatusFilter] = useState<'all' | 'running' | 'queued' | 'completed'>('all');
  const [selectedHostId, setSelectedHostId] = useState<string>(hosts[0]?.id || '');
  const [jobForm, setJobForm] = useState<JobRequest>({
    id: 'job-req-001',
    name: 'Abaqus 热应力非线性分析作业',
    tool: 'abaqus-mech-solver',
    version: '2024.HF3',
    requiredCpu: 16,
    requiredMemGiB: 64,
    requiredGpu: false,
    requiredToken: 'abaqus-token',
    tokenCount: 2,
    requestedBy: 'user:y67655@gmail.com',
    targetModule: 'DriveMotor-Model-800V',
    priority: 'high'
  });

  const [packingSteps, setPackingSteps] = useState<BinPackStep[] | null>(null);

  const selectedHost = hosts.find(h => h.id === selectedHostId) || hosts[0];

  const handleRunScheduler = () => {
    const steps = runBinPackingSimulation(jobForm);
    setPackingSteps(steps);

    const winnerId = steps[steps.length - 1]?.passedCandidateIds[0];
    if (winnerId) {
      addAuditLog({
        subject: 'control:capacity-scheduler',
        role: 'Scheduler-Engine',
        action: 'schedule:binpack_dispatch',
        resource: `host:${winnerId}`,
        decision: 'ALLOW',
        decisionTimeMs: 4.8,
        failMode: 'normal',
        details: `装箱成功：作业 [${jobForm.name}] 成功派发至主机 [${winnerId}]，占用 ${jobForm.requiredCpu}C / ${jobForm.requiredMemGiB}GiB 与 ${jobForm.tokenCount} License Token`
      });
    } else {
      addAuditLog({
        subject: 'control:capacity-scheduler',
        role: 'Scheduler-Engine',
        action: 'schedule:queue_wait',
        resource: 'queue:global-cae-tasks',
        decision: 'ALLOW',
        decisionTimeMs: 3.2,
        failMode: 'normal',
        details: `装箱排队：所有候选主机资源或 License 不足，作业 [${jobForm.name}] 进入任务队列排号`
      });
    }
  };

  const toggleScaleToZero = (hostId: string) => {
    setHosts(prev =>
      prev.map(h => {
        if (h.id === hostId) {
          const isZero = h.state === 'scaled_to_zero';
          const newState = isZero ? 'ready' : 'scaled_to_zero';
          addAuditLog({
            subject: 'control:capacity-manager',
            role: 'Cloud-ASG-Orchestrator',
            action: isZero ? 'scale:wake_from_zero' : 'scale:scale_to_zero',
            resource: `host:${h.id}`,
            decision: 'ALLOW',
            decisionTimeMs: 2.1,
            failMode: 'normal',
            details: isZero
              ? `冷启动唤醒主机 [${h.id}]，恢复计算资源 (保留 EBS 与固定 ENI 锁定)`
              : `闲时回收 (缩容到零)：主机 [${h.id}] 关机停机，但锁定保留 EBS 盘与固定 ENI，确保 node-locked License 绑定不失效`
          });
          return {
            ...h,
            state: newState,
            lastHeartbeat: isZero ? '刚刚 (mTLS 就绪)' : '关机停机保盘 (EBS/ENI锁定中)'
          };
        }
        return h;
      })
    );
  };

  const readyCount = hosts.filter(h => h.state === 'ready').length;
  const zeroCount = hosts.filter(h => h.state === 'scaled_to_zero').length;

  const runningTasksCount = workflowRuns.filter(r => r.status === 'running').length;
  const queuedTasksCount = workflowRuns.filter(r => r.status === 'queued').length;
  const filteredTasks = workflowRuns.filter(r =>
    taskStatusFilter === 'all' ? true : r.status === taskStatusFilter
  );

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden">
      {/* Edge-to-Edge Header */}
      <div className="px-8 pt-4 border-b border-white/[0.06] flex flex-col gap-3 shrink-0">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <h1 className="text-[15px] font-medium text-[#e5e5ee] tracking-tight whitespace-nowrap">
              资源与任务监控
            </h1>
            <span className="text-white/20" aria-hidden="true">·</span>
            <span className="text-xs text-white/45 truncate">
              Host Profile 资源水线、License 账本与 Temporal 作业队列监控
            </span>
          </div>

          <div className="flex items-center gap-2 text-xs text-white/50 font-mono tabular-nums whitespace-nowrap">
            <span>{hosts.length} 节点</span>
            <span className="text-white/20" aria-hidden="true">·</span>
            <span className="text-[#27a66b]">{readyCount} 就绪</span>
            <span className="text-white/20" aria-hidden="true">·</span>
            <span>{runningTasksCount} 运行作业</span>
            {queuedTasksCount > 0 && (
              <>
                <span className="text-white/20" aria-hidden="true">·</span>
                <span className="text-[#e59325]">{queuedTasksCount} 排队</span>
              </>
            )}
          </div>
        </div>

        <div role="tablist" aria-label="资源与任务视图" className="flex items-center gap-5 text-[13px]">
          <button
            type="button"
            role="tab"
            aria-selected={activeOpsTab === 'resources'}
            onClick={() => setActiveOpsTab('resources')}
            className={`pb-2.5 border-b-2 -mb-px transition-colors cursor-pointer whitespace-nowrap ${
              activeOpsTab === 'resources'
                ? 'border-[#5e6ad2] text-[#e5e5ee] font-medium'
                : 'border-transparent text-[#9a9aa2] hover:text-[#e5e5ee]'
            }`}
          >
            宿主机资源与装箱调度
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeOpsTab === 'tasks'}
            onClick={() => setActiveOpsTab('tasks')}
            className={`pb-2.5 border-b-2 -mb-px transition-colors cursor-pointer whitespace-nowrap ${
              activeOpsTab === 'tasks'
                ? 'border-[#5e6ad2] text-[#e5e5ee] font-medium'
                : 'border-transparent text-[#9a9aa2] hover:text-[#e5e5ee]'
            }`}
          >
            运行任务与排队监控 ({workflowRuns.length})
          </button>
        </div>
      </div>

      {activeOpsTab === 'tasks' ? (
        <div className="flex-1 overflow-y-auto">
          <div className="max-w-[1040px] mx-auto px-8 lg:px-12 py-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1 text-[12px]">
                {[
                  { id: 'all', label: `全部 (${workflowRuns.length})` },
                  { id: 'running', label: `运行中 (${runningTasksCount})` },
                  { id: 'queued', label: `排队中 (${queuedTasksCount})` },
                  { id: 'completed', label: '已完成' }
                ].map(tab => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setTaskStatusFilter(tab.id as any)}
                    className={`px-2.5 py-1 rounded-[5px] transition-colors cursor-pointer whitespace-nowrap ${
                      taskStatusFilter === tab.id
                        ? 'bg-white/[0.075] text-[#e5e5ee] font-medium'
                        : 'text-[#9a9aa2] hover:text-[#e5e5ee] hover:bg-white/[0.035]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <span className="text-[12px] text-[#9a9aa2]">
                实时追踪 Temporal Durable 仿真作业资源占用与队列阻塞状态
              </span>
            </div>

            <div className="border-y border-white/[0.06]">
              <div className="grid grid-cols-12 px-2 py-2.5 border-b border-white/[0.06] text-[11px] font-medium text-[#9a9aa2]">
                <div className="col-span-2">Run ID</div>
                <div className="col-span-4">工作流与关联模组</div>
                <div className="col-span-2">状态</div>
                <div className="col-span-2 font-mono">资源 / 迭代</div>
                <div className="col-span-2 text-right">操作</div>
              </div>
              <div className="divide-y divide-white/[0.05]">
                {filteredTasks.map(run => (
                  <div
                    key={run.runId}
                    className="grid grid-cols-12 items-center px-2 py-3.5 text-[12px] hover:bg-white/[0.035] transition-colors"
                  >
                    <div className="col-span-2 font-mono text-[#9a9aa2] truncate pr-2">
                      {run.runId}
                    </div>
                    <div className="col-span-4 min-w-0 pr-3">
                      <div className="text-[#e5e5ee] font-medium truncate">{run.workflowName}</div>
                      <div className="text-[11px] text-[#9a9aa2] truncate mt-0.5">
                        {run.moduleName} · {run.triggeredBy}
                      </div>
                    </div>
                    <div className="col-span-2 font-mono text-[11px]">
                      <span
                        className={
                          run.status === 'running'
                            ? 'text-[#7c87e6]'
                            : run.status === 'queued'
                            ? 'text-[#e59325]'
                            : run.status === 'completed'
                            ? 'text-[#27a66b]'
                            : 'text-[#e57373]'
                        }
                      >
                        {run.status.toUpperCase()}
                      </span>
                    </div>
                    <div className="col-span-2 font-mono tabular-nums text-[11px] text-[#9a9aa2]">
                      {run.peakMetrics?.cpuCoresUsed ?? 32}C · {run.iterationCount} iter · {run.durationSeconds}s
                    </div>
                    <div className="col-span-2 flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          const wf = workflows.find(w => w.id === run.workflowId);
                          if (wf) setSelectedWorkflow(wf);
                          setActiveTab('workflows');
                          setActiveNavId('workflows');
                        }}
                        className="text-[12px] text-[#9a9aa2] hover:text-[#e5e5ee] flex items-center gap-1 cursor-pointer"
                      >
                        <span>调测流</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : (
      /* Edge-to-Edge Split Pane (Linear issue-list + detail split) */
      <div className="flex-1 flex overflow-hidden">
        {/* Left: Flat Telemetry + Linear-style Host Rows */}
        <div className="w-[54%] border-r border-white/[0.06] overflow-y-auto">
          <RealTimeResourceChart selectedHost={selectedHost} />

          <div>
            <div className="px-8 py-3 border-b border-white/[0.06] flex items-center justify-between text-xs bg-[#13131c]/50">
              <span className="font-medium text-white/75">Host Profile 主机池</span>
              <span className="text-[11px] text-white/35">点击行切换监控目标</span>
            </div>

            <div className="divide-y divide-white/[0.06]">
              {hosts.map(h => {
                const isSelected = selectedHost.id === h.id;
                const stateText =
                  h.state === 'ready' ? 'Ready' : h.state === 'busy' ? 'Busy' : 'Scaled-to-Zero';
                const dotClass =
                  h.state === 'ready'
                    ? 'bg-[#27a66b]'
                    : h.state === 'busy'
                    ? 'bg-[#e59325]'
                    : 'bg-white/30';

                return (
                  <div
                    key={h.id}
                    onClick={() => setSelectedHostId(h.id)}
                    className={`px-8 py-4 cursor-pointer transition-colors relative ${
                      isSelected
                        ? 'bg-[#181a22]'
                        : 'hover:bg-white/[0.035]'
                    }`}
                  >
                    {isSelected && (
                      <div className="absolute left-0 top-0 bottom-0 w-0.5 bg-[#5e6ad2]" />
                    )}

                    <div className="flex items-center justify-between gap-3 mb-2">
                      <div className="min-w-0 flex items-baseline gap-2">
                        <span className="font-medium text-[13px] text-[#e5e5ee] truncate">{h.name}</span>
                        <span className="text-[11px] font-mono text-white/40 whitespace-nowrap">
                          {h.id} · {h.os}
                        </span>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <span className="flex items-center gap-1.5 text-[11px] text-white/60 font-mono">
                          <span className={`w-1.5 h-1.5 rounded-full ${dotClass}`} />
                          <span>{stateText}</span>
                        </span>

                        <button
                          onClick={e => {
                            e.stopPropagation();
                            toggleScaleToZero(h.id);
                          }}
                          title={
                            h.state === 'scaled_to_zero'
                              ? '唤醒冷启动主机'
                              : '闲时缩容到零 (停机保盘+保固定ENI)'
                          }
                          aria-label={h.state === 'scaled_to_zero' ? '唤醒冷启动主机' : '闲时缩容到零'}
                          className="p-1 rounded text-white/45 hover:text-white hover:bg-white/[0.06] cursor-pointer transition-colors"
                        >
                          <Power className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Compact Flat Resource Metrics */}
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[11px] font-mono text-white/55">
                      <span className="tabular-nums">
                        CPU <span className="text-white/85">{h.resources.cpu.used}/{h.resources.cpu.total}C</span>
                      </span>
                      <span className="tabular-nums">
                        MEM <span className="text-white/85">{h.resources.memGiB.used}/{h.resources.memGiB.total}G</span>
                      </span>
                      <span className="tabular-nums">
                        License <span className="text-white/85">{h.licenseBinding.availableTokens}/{h.licenseBinding.totalTokens}</span>
                      </span>
                      <span className="text-white/40 truncate">
                        {h.policies.runtimeConcurrency} · {h.installedTools.map(t => t.tool).join(', ')}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Flat nTop-Style Bin-Packing Inspector */}
        <div className="w-[46%] bg-[#13131c] overflow-y-auto px-8 py-6 flex flex-col justify-between space-y-6">
          <div className="space-y-5">
            <div className="pb-3 border-b border-white/[0.06] flex items-center justify-between gap-3">
              <div>
                <h2 className="text-[13px] font-medium text-[#e5e5ee]">
                  装箱调度算法演练
                </h2>
                <p className="text-[11px] text-white/45 mt-0.5">
                  设定作业载荷与 License 需求，跟踪 5 级过滤轨迹
                </p>
              </div>

              <button
                onClick={handleRunScheduler}
                className="linear-btn-secondary px-3 py-1.5 rounded-md text-xs font-medium text-white flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
              >
                <Play className="w-3 h-3 fill-current text-white/75" />
                <span>执行装箱决策</span>
              </button>
            </div>

            {/* Clean Hairline Form (no outer rounded container) */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="text-[11px] text-white/45 block mb-1">目标仿真工具</label>
                <select
                  value={jobForm.tool}
                  onChange={e => setJobForm({ ...jobForm, tool: e.target.value })}
                  className="w-full bg-[#13131c] border border-white/[0.08] focus:border-[#5e6ad2]/70 rounded-md px-2.5 py-1.5 text-white/90 font-mono text-xs focus:outline-none cursor-pointer"
                >
                  <option value="abaqus-mech-solver">Abaqus 2024.HF3 (结构求解)</option>
                  <option value="maxwell-em-solver">Maxwell 2024.2 (电磁求解)</option>
                  <option value="fluent-thermal-solver">Fluent 2024.1 (流体热场求解)</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] text-white/45 block mb-1">CPU 核心需求</label>
                <input
                  type="number"
                  value={jobForm.requiredCpu}
                  onChange={e => setJobForm({ ...jobForm, requiredCpu: Number(e.target.value) })}
                  className="w-full bg-[#13131c] border border-white/[0.08] focus:border-[#5e6ad2]/70 rounded-md px-2.5 py-1.5 text-white/90 font-mono tabular-nums text-xs focus:outline-none"
                />
              </div>

              <div>
                <label className="text-[11px] text-white/45 block mb-1">内存需求 (GiB)</label>
                <input
                  type="number"
                  value={jobForm.requiredMemGiB}
                  onChange={e => setJobForm({ ...jobForm, requiredMemGiB: Number(e.target.value) })}
                  className="w-full bg-[#13131c] border border-white/[0.08] focus:border-[#5e6ad2]/70 rounded-md px-2.5 py-1.5 text-white/90 font-mono tabular-nums text-xs focus:outline-none"
                />
              </div>

              <div>
                <label className="text-[11px] text-white/45 block mb-1">License Token 需求</label>
                <input
                  type="number"
                  value={jobForm.tokenCount}
                  onChange={e => setJobForm({ ...jobForm, tokenCount: Number(e.target.value) })}
                  className="w-full bg-[#13131c] border border-white/[0.08] focus:border-[#5e6ad2]/70 rounded-md px-2.5 py-1.5 text-white/90 font-mono tabular-nums text-xs focus:outline-none"
                />
              </div>
            </div>

            {/* Flat Step-by-Step Decision Trace List */}
            {packingSteps ? (
              <div className="divide-y divide-white/[0.06] border-t border-white/[0.06]">
                {packingSteps.map(step => (
                  <div key={step.step} className="py-3 text-xs space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-white/90">{step.title}</span>
                      <span
                        className={`text-[11px] font-mono tabular-nums ${
                          step.passedCandidateIds.length > 0 ? 'text-[#27a66b]' : 'text-[#e5484d]'
                        }`}
                      >
                        通过 {step.passedCandidateIds.length} 台
                      </span>
                    </div>

                    <div className="text-[11px] text-white/45">{step.rule}</div>

                    <div className="font-mono text-[11px] text-white/75 bg-[#13131c] px-2.5 py-1.5 rounded border border-white/[0.04]">
                      {step.detail}
                    </div>

                    {step.rejectedCandidateIds.length > 0 && (
                      <div className="space-y-0.5 pt-0.5">
                        {step.rejectedCandidateIds.map(rej => (
                          <div key={rej.id} className="text-[11px] text-[#e5484d]/85 font-mono">
                            [排除 {rej.id}] {rej.reason}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-10 text-center border-t border-white/[0.06] text-xs text-white/40">
                点击「执行装箱决策」查看 5 级过滤决策轨迹
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-white/[0.06] text-[11px] text-white/35 flex items-center justify-between">
            <span>闲时缩容保 EBS / 固定 ENI</span>
            <span className="font-mono">Bin-Packing v2.0</span>
          </div>
        </div>
      </div>
      )}
    </div>
  );
};
