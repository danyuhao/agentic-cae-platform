import React, { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { buildApiPivotRows, buildHomeInboxData, HomeInboxItem } from '../../utils/inventoryUtils';
import {
  Activity,
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  GitPullRequest,
  ServerCog
} from 'lucide-react';

export const HomeWorkstation: React.FC = () => {
  const {
    proposals,
    auditLogs,
    workflowRuns,
    workflows,
    services,
    hosts,
    toolHealthMetrics,
    artifacts,
    digitalTasks,
    gitPrs,
    currentWorkspace,
    setActiveTab,
    setSelectedWorkflow,
    setSelectedArtifactForModal,
    setSelectedTaskId,
    setActiveNavId,
    setApisSubTab
  } = useApp();

  const [inboxFilter, setInboxFilter] = useState<'all' | 'attention' | 'updates'>('all');

  const apiRows = useMemo(
    () =>
      buildApiPivotRows({
        workflows,
        services,
        hosts,
        workflowRuns,
        toolHealthMetrics
      }),
    [workflows, services, hosts, workflowRuns, toolHealthMetrics]
  );

  const inbox = useMemo(
    () =>
      buildHomeInboxData({
        proposals,
        auditLogs,
        workflowRuns,
        workflows,
        hosts,
        apiRows
      }),
    [proposals, auditLogs, workflowRuns, workflows, hosts, apiRows]
  );

  const reviewTasks = digitalTasks.filter(t => t.status === 'in_review');
  const pendingPrs = gitPrs.filter(p => p.status === 'pending_review');

  const handleItemAction = (item: HomeInboxItem) => {
    if (item.workflowId) {
      const targetWf = workflows.find(w => w.id === item.workflowId);
      if (targetWf) setSelectedWorkflow(targetWf);
    }
    if (item.artifactId) {
      const art = artifacts.find(a => a.id === item.artifactId) || artifacts[0];
      if (art) {
        setSelectedArtifactForModal(art);
        return;
      }
    }
    setActiveTab(item.targetTab);
  };

  const renderToneIcon = (tone: HomeInboxItem['tone'], group: HomeInboxItem['group']) => {
    if (group === 'completed') {
      return <CheckCircle2 className="w-[15px] h-[15px] text-[#27a66b] shrink-0" strokeWidth={1.6} />;
    }
    if (tone === 'rose') {
      return <AlertCircle className="w-[15px] h-[15px] text-[#e57373] shrink-0" strokeWidth={1.6} />;
    }
    return <Clock className="w-[15px] h-[15px] text-[#e59325] shrink-0" strokeWidth={1.6} />;
  };

  const triageItems = inbox.needsAttention;
  const recentUpdates = [...inbox.inProgress, ...inbox.completed];

  const attentionCount = pendingPrs.length + triageItems.length + reviewTasks.length;

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#121316]">
      {/* Clean Linear Inbox Header */}
      <div className="px-8 py-4 border-b border-white/[0.06] flex flex-wrap items-center justify-between gap-4 shrink-0">
        <div>
          <h1 className="text-[16px] font-medium text-[#f7f8f8] tracking-tight">
            Inbox · 研发检视与待办收件箱
          </h1>
          <p className="text-[12px] text-[#8a8f98] mt-0.5">
            当前空间：{currentWorkspace.name} · 聚焦数字员工代码仓 PR 检视、门禁提案与 PEP 安全告警
          </p>
        </div>

        <div className="flex items-center gap-1 text-[12px]">
          {[
            { id: 'all', label: `全部消息 (${attentionCount + recentUpdates.length})` },
            { id: 'attention', label: `需我裁决 (${attentionCount})` },
            { id: 'updates', label: `动态同步 (${recentUpdates.length})` }
          ].map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setInboxFilter(tab.id as any)}
              className={`px-2.5 py-1 rounded-[6px] transition-colors cursor-pointer ${
                inboxFilter === tab.id
                  ? 'bg-white/[0.08] text-[#f7f8f8] font-medium'
                  : 'text-[#8a8f98] hover:text-[#d0d6e0] hover:bg-white/[0.03]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Centered Borderless Inbox Stream */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-[960px] mx-auto px-8 lg:px-12 py-8 space-y-9">
          {(inboxFilter === 'all' || inboxFilter === 'attention') && (
            <section className="space-y-2">
              <div className="py-1 text-[12px] font-medium text-[#8a8f98] flex items-center justify-between">
                <span>待检视代码 PR 与平台待裁决 ({attentionCount})</span>
                <button
                  type="button"
                  onClick={() => setActiveTab('my-issues')}
                  className="text-[12px] text-[#8a8f98] hover:text-[#f7f8f8] flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <span>打开 My Issues</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>

              <div className="divide-y divide-white/[0.05] border-y border-white/[0.06]">
                {/* Digital Employee Git PRs Pending Review */}
                {pendingPrs.map(pr => (
                  <button
                    key={pr.id}
                    type="button"
                    onClick={() => {
                      setActiveNavId('service-lifecycle');
                      setActiveTab('service-lifecycle');
                    }}
                    className="w-full min-h-[48px] px-2 -mx-2 py-2.5 rounded-[6px] hover:bg-white/[0.03] transition-colors flex items-center justify-between gap-4 text-left cursor-pointer group"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <span className="font-mono text-[12px] text-[#5e636e] w-16 shrink-0">
                        PR #{pr.prNumber}
                      </span>
                      <GitPullRequest className="w-[15px] h-[15px] text-[#7c87e6] shrink-0" strokeWidth={1.6} />
                      <div className="min-w-0 flex-1">
                        <span className="text-[14px] font-medium text-[#d0d6e0] group-hover:text-[#f7f8f8] truncate block">
                          {pr.title}
                        </span>
                        <span className="text-[12px] text-[#8a8f98] truncate block">
                          {pr.authorAgent} · {pr.repo}@{pr.branch} (+{pr.diffStats.additions} -{pr.diffStats.deletions})
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-[12px] text-[#e59325] font-mono">待检视</span>
                      <span className="text-[12px] text-[#8a8f98] group-hover:text-[#f7f8f8] flex items-center gap-1">
                        <span>检视 PR</span>
                        <ArrowRight className="w-3 h-3" />
                      </span>
                    </div>
                  </button>
                ))}

                {/* Pending Digital Employee Reviews */}
                {reviewTasks.map(task => (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => {
                      setSelectedTaskId(task.id);
                      setActiveTab('my-issues');
                    }}
                    className="w-full min-h-[48px] px-2 -mx-2 py-2.5 rounded-[6px] hover:bg-white/[0.03] transition-colors flex items-center justify-between gap-4 text-left cursor-pointer group"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <span className="font-mono text-[12px] text-[#5e636e] w-16 shrink-0">
                        {task.code}
                      </span>
                      <Clock className="w-[15px] h-[15px] text-[#27a66b] shrink-0" strokeWidth={1.6} />
                      <div className="min-w-0 flex-1">
                        <span className="text-[14px] font-medium text-[#d0d6e0] group-hover:text-[#f7f8f8] truncate block">
                          {task.title}
                        </span>
                        <span className="text-[12px] text-[#8a8f98] truncate block">
                          {task.executionSummary}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-[12px] text-[#27a66b] font-mono">待验收</span>
                      <span className="text-[12px] text-[#5e636e] font-mono">{task.updatedLabel}</span>
                    </div>
                  </button>
                ))}

                {/* Platform Triage Items */}
                {triageItems.map(item => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleItemAction(item)}
                    className="w-full min-h-[48px] px-2 -mx-2 py-2.5 rounded-[6px] hover:bg-white/[0.03] transition-colors flex items-center justify-between gap-4 text-left cursor-pointer group"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <span className="font-mono text-[12px] text-[#5e636e] w-16 shrink-0">
                        {item.code}
                      </span>
                      {renderToneIcon(item.tone, item.group)}
                      <div className="min-w-0 flex-1">
                        <span className="text-[14px] font-medium text-[#d0d6e0] group-hover:text-[#f7f8f8] truncate block">
                          {item.title}
                        </span>
                        <span className="text-[12px] text-[#8a8f98] truncate block">
                          {item.subtitle}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span
                        className={`text-[12px] font-mono ${
                          item.tone === 'rose' ? 'text-[#e57373]' : 'text-[#e59325]'
                        }`}
                      >
                        {item.metaRight}
                      </span>
                      <span className="text-[12px] text-[#8a8f98] group-hover:text-[#f7f8f8] flex items-center gap-1">
                        <span>{item.actionLabel}</span>
                        <ArrowRight className="w-3 h-3" />
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {(inboxFilter === 'all' || inboxFilter === 'updates') && (
            <section className="space-y-2">
              <div className="py-1 text-[12px] font-medium text-[#8a8f98]">
                近期平台与血缘动态 ({recentUpdates.length})
              </div>

              <div className="divide-y divide-white/[0.05] border-y border-white/[0.06]">
                {recentUpdates.map(item => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleItemAction(item)}
                    className="w-full min-h-[44px] px-2 -mx-2 py-2.5 rounded-[6px] hover:bg-white/[0.03] transition-colors flex items-center justify-between gap-4 text-left cursor-pointer group"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <span className="font-mono text-[12px] text-[#5e636e] w-16 shrink-0">
                        {item.code}
                      </span>
                      {renderToneIcon(item.tone, item.group)}
                      <span className="text-[14px] font-normal text-[#d0d6e0] group-hover:text-[#f7f8f8] truncate">
                        {item.title}
                      </span>
                      <span className="hidden lg:inline text-[12px] text-[#5e636e] truncate">
                        {item.subtitle}
                      </span>
                    </div>
                    <span className="text-[12px] font-mono text-[#8a8f98] shrink-0">
                      {item.metaRight}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>

      {/* Bottom Lightweight Inventory Waterline Strip */}
      <div className="border-t border-white/[0.06] bg-[#101114]/70 grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-white/[0.06] shrink-0">
        <div className="px-8 py-3.5 flex items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 text-[12px] text-[#8a8f98]">
              <Activity className="w-3.5 h-3.5 text-[#7c87e6]" />
              <span className="font-medium text-[#d0d6e0]">对外 API 运行态水位</span>
              <span className="font-mono text-[#5e636e]">· {inbox.summary.totalApis} 个已发布 API</span>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-[12px] font-mono tabular-nums">
              <span className="text-[#7c87e6]">{inbox.summary.totalRunningSlots} 运行中</span>
              <span className="text-[#27a66b]">{inbox.summary.totalIdleSlots} 空闲槽位</span>
              <span className="text-[#8a8f98]">{inbox.summary.totalColdSlots} 休眠冷备</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setApisSubTab('pivot');
              setActiveNavId('apis');
              setActiveTab('registry');
            }}
            className="text-[12px] text-[#8a8f98] hover:text-[#f7f8f8] flex items-center gap-1 cursor-pointer transition-colors shrink-0"
          >
            <span>APIs 全局视图</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        <div className="px-8 py-3.5 flex items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 text-[12px] text-[#8a8f98]">
              <ServerCog className="w-3.5 h-3.5 text-[#27a66b]" />
              <span className="font-medium text-[#d0d6e0]">宿主机与算力底座</span>
              <span className="font-mono text-[#5e636e]">· {inbox.summary.totalHosts} 台物理/云主机</span>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-[12px] font-mono tabular-nums">
              <span className="text-[#27a66b]">{inbox.summary.readyHosts} 就绪</span>
              <span className="text-[#e59325]">{inbox.summary.busyHosts} 满载</span>
              <span className="text-[#8a8f98]">{inbox.summary.coldHosts} Cold</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setActiveNavId('ops-tasks');
              setActiveTab('capacity');
            }}
            className="text-[12px] text-[#8a8f98] hover:text-[#f7f8f8] flex items-center gap-1 cursor-pointer transition-colors shrink-0"
          >
            <span>任务与主机</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      </div>
    </div>
  );
};
