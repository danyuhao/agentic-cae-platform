import React, { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Code2,
  FileDiff,
  GitBranch,
  GitCommit,
  GitMerge,
  GitPullRequest,
  Play,
  RefreshCw,
  RotateCcw,
  Search,
  Server,
  ShieldCheck,
  Terminal
} from 'lucide-react';
import { ShimMicroserviceViewer } from './ShimMicroserviceViewer';

type PrFilter = 'all' | 'pending_review' | 'approved' | 'changes_requested';
type ReviewDetailTab = 'diff' | 'checks' | 'contract';

export const ServiceLifecycleManager: React.FC = () => {
  const {
    currentWorkspace,
    setWorkspaceModalMode,
    gitPrs,
    approveGitPr,
    requestChangesGitPr,
    triggerAgentGitPrSync,
    lifecycleServices,
    runContractValidation,
    runSandboxTest,
    setActiveTab,
    setApisSubTab,
    setDocumentsSubTab,
    setActiveNavId
  } = useApp();

  const [selectedPrId, setSelectedPrId] = useState<string>(gitPrs[0]?.id || 'pr-142');
  const [filter, setFilter] = useState<PrFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [detailTab, setDetailTab] = useState<ReviewDetailTab>('diff');
  const [showShimViewer, setShowShimViewer] = useState(false);

  const selectedPr = gitPrs.find(p => p.id === selectedPrId) || gitPrs[0];

  const linkedLifecycle = useMemo(() => {
    if (!selectedPr?.linkedLifecycleId) return undefined;
    return lifecycleServices.find(item => item.id === selectedPr.linkedLifecycleId);
  }, [selectedPr, lifecycleServices]);

  const filteredPrs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return gitPrs.filter(pr => {
      if (filter !== 'all' && pr.status !== filter) return false;
      if (!q) return true;
      return (
        pr.title.toLowerCase().includes(q) ||
        pr.repo.toLowerCase().includes(q) ||
        pr.authorAgent.toLowerCase().includes(q) ||
        `#${pr.prNumber}`.includes(q)
      );
    });
  }, [gitPrs, filter, searchQuery]);

  const pendingCount = gitPrs.filter(p => p.status === 'pending_review').length;
  const approvedCount = gitPrs.filter(p => p.status === 'approved').length;
  const changesCount = gitPrs.filter(p => p.status === 'changes_requested').length;

  const handleTriggerSync = () => {
    const created = triggerAgentGitPrSync();
    setSelectedPrId(created.id);
    setFilter('all');
    setDetailTab('diff');
  };

  const renderStatusDot = (status: 'pending_review' | 'approved' | 'changes_requested') => {
    if (status === 'approved') {
      return <span className="w-2 h-2 rounded-full bg-[#27a66b] shrink-0" title="已合并发布" />;
    }
    if (status === 'changes_requested') {
      return <span className="w-2 h-2 rounded-full bg-[#e57373] shrink-0" title="已退回修改" />;
    }
    return <span className="w-2 h-2 rounded-full bg-[#e59325] shrink-0" title="待检视" />;
  };

  const renderStatusLabel = (status: 'pending_review' | 'approved' | 'changes_requested') => {
    if (status === 'approved') {
      return <span className="text-[12px] font-mono text-[#27a66b]">已合并发布</span>;
    }
    if (status === 'changes_requested') {
      return <span className="text-[12px] font-mono text-[#e57373]">已退回数字员工</span>;
    }
    return <span className="text-[12px] font-mono text-[#e59325]">待研发检视</span>;
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#13131c]">
      {/* Top Bar: Git Repo Binding + Agent PR Sync */}
      <div className="px-8 py-4 border-b border-white/[0.06] flex flex-wrap items-center justify-between gap-4 shrink-0">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-[16px] font-medium text-[#e5e5ee] tracking-tight">
              微服务与函数检视 · Git Reviews
            </h1>
            <span className="text-[12px] font-mono text-[#9a9aa2] tabular-nums">
              {pendingCount} 待检视 · {approvedCount} 已合并
            </span>
          </div>
          <p className="text-[12px] text-[#9a9aa2] mt-0.5">
            代码在本地 IDE 与 Git 仓开发，数字员工自动同步提交 6-Hook 微服务与函数算子 PR，研发人员在此完成 Diff 检视与准入冻结。
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <button
            type="button"
            onClick={() => setWorkspaceModalMode('git')}
            className="px-2.5 py-1.5 rounded-[6px] bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.06] text-[12px] text-[#e5e5ee] flex items-center gap-2 cursor-pointer transition-colors whitespace-nowrap"
          >
            <GitBranch className="w-3.5 h-3.5 text-[#9a9aa2] shrink-0" />
            <span className="font-mono max-w-[200px] truncate">
              {currentWorkspace.gitRepo.repoName.replace(/^git@internal:/, '').replace(/\.git$/, '')}
            </span>
            <span className="text-[#5e636e]">·</span>
            <span className="font-mono text-[#9a9aa2]">{currentWorkspace.gitRepo.branch}</span>
          </button>

          <button
            type="button"
            onClick={handleTriggerSync}
            className="linear-btn-primary px-3 py-1.5 rounded-[6px] text-[12px] font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>同步代码仓 / 触发 Agent PR</span>
          </button>
        </div>
      </div>

      {/* Main Split View: PR Queue + Selected PR Review Workbench */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* Left Queue */}
        <div className="w-[320px] border-r border-white/[0.06] bg-[#13131c]/60 flex flex-col shrink-0 overflow-hidden">
          <div className="p-3 border-b border-white/[0.06] space-y-2.5 shrink-0">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#5e636e] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="搜索 #PR、代码仓或数字员工..."
                aria-label="搜索 PR 检视队列"
                className="w-full bg-[#191a23] border border-white/[0.07] rounded-[6px] pl-8 pr-3 py-1.5 text-[12px] text-[#e5e5ee] placeholder-[#5e636e] focus:outline-none focus:border-white/[0.16]"
              />
            </div>

            <div className="flex items-center gap-1 text-[11px]">
              {[
                { id: 'all' as const, label: `全部 (${gitPrs.length})` },
                { id: 'pending_review' as const, label: `待检视 (${pendingCount})` },
                { id: 'approved' as const, label: `已合并 (${approvedCount})` },
                { id: 'changes_requested' as const, label: `退回 (${changesCount})` }
              ].map(tab => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`px-2 py-1 rounded-[5px] transition-colors cursor-pointer whitespace-nowrap ${
                    filter === tab.id
                      ? 'bg-white/[0.09] text-[#e5e5ee] font-medium'
                      : 'text-[#9a9aa2] hover:text-[#e5e5ee] hover:bg-white/[0.035]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-white/[0.04]">
            {filteredPrs.length === 0 ? (
              <div className="px-4 py-8 text-center text-[12px] text-[#5e636e]">
                当前筛选下暂无代码 PR
              </div>
            ) : (
              filteredPrs.map(pr => {
                const isSelected = selectedPr?.id === pr.id;
                return (
                  <button
                    key={pr.id}
                    type="button"
                    onClick={() => {
                      setSelectedPrId(pr.id);
                      setShowShimViewer(false);
                    }}
                    className={`w-full px-4 py-3 text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-white/[0.06]'
                        : 'hover:bg-white/[0.035]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <div className="flex items-center gap-2 min-w-0">
                        {renderStatusDot(pr.status)}
                        <span className="font-mono text-[12px] text-[#9a9aa2] tabular-nums">
                          #{pr.prNumber}
                        </span>
                        <span className="text-[11px] font-mono text-[#5e636e]">
                          {pr.kind === 'microservice' ? '微服务' : '函数算子'}
                        </span>
                      </div>
                      <span className="text-[11px] font-mono text-[#5e636e] shrink-0">
                        {pr.updatedLabel}
                      </span>
                    </div>

                    <div
                      className={`text-[13px] leading-snug line-clamp-2 ${
                        isSelected ? 'text-[#e5e5ee] font-medium' : 'text-[#e5e5ee]'
                      }`}
                    >
                      {pr.title}
                    </div>

                    <div className="mt-2 flex items-center justify-between text-[11px] font-mono text-[#5e636e]">
                      <span className="truncate pr-2">{pr.authorAgent}</span>
                      <span className="shrink-0 tabular-nums">
                        <span className="text-[#27a66b]">+{pr.diffStats.additions}</span>{' '}
                        <span className="text-[#e57373]">-{pr.diffStats.deletions}</span>
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right PR Detail Review Pane */}
        {selectedPr ? (
          <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
            {/* PR Header & Review Decision Buttons */}
            <div className="px-8 py-5 border-b border-white/[0.06] flex flex-wrap items-start justify-between gap-4 shrink-0">
              <div className="space-y-1.5 min-w-0 flex-1">
                <div className="flex items-center gap-2.5 flex-wrap text-[12px]">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[#e5e5ee]">
                    <GitPullRequest className="w-3.5 h-3.5 text-[#9a9aa2]" />
                    <span>PR #{selectedPr.prNumber}</span>
                  </span>
                  <span className="text-white/20">·</span>
                  {renderStatusLabel(selectedPr.status)}
                  <span className="text-white/20">·</span>
                  <span className="font-mono text-[#9a9aa2]">
                    {selectedPr.kind === 'microservice' ? '6-Hook 微服务' : 'Inline 函数算子'}
                  </span>
                </div>

                <h2 className="text-[15px] font-medium text-[#e5e5ee] leading-snug">
                  {selectedPr.title}
                </h2>

                <div className="flex flex-wrap items-center gap-3 text-[12px] font-mono text-[#9a9aa2]">
                  <span>{selectedPr.authorAgent}</span>
                  <span className="text-white/20">·</span>
                  <span className="flex items-center gap-1">
                    <GitBranch className="w-3 h-3 text-[#5e636e]" />
                    {selectedPr.repo}@{selectedPr.branch}
                  </span>
                  <span className="text-white/20">·</span>
                  <span className="flex items-center gap-1 text-[#5e636e]">
                    <GitCommit className="w-3 h-3" />
                    {selectedPr.commitSha}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 flex-wrap">
                {selectedPr.status !== 'approved' ? (
                  <>
                    <button
                      type="button"
                      onClick={() => requestChangesGitPr(selectedPr.id)}
                      className="linear-btn-ghost px-3 py-1.5 rounded-[6px] text-[12px] flex items-center gap-1.5 cursor-pointer whitespace-nowrap border border-white/[0.08]"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>退回数字员工修改</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => approveGitPr(selectedPr.id)}
                      className="linear-btn-primary px-3.5 py-1.5 rounded-[6px] text-[12px] font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <GitMerge className="w-3.5 h-3.5" />
                      <span>检视通过并合并发布</span>
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setApisSubTab('pivot');
                      setDocumentsSubTab('apis');
                      setActiveNavId('documents');
                      setActiveTab('documents');
                    }}
                    className="px-3 py-1.5 rounded-[6px] bg-[#27a66b]/15 border border-[#27a66b]/30 text-[#27a66b] hover:bg-[#27a66b]/20 text-[12px] font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>已冻结并发布至 APIs</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>

            {/* Detail Sub-Tabs (Progressive Disclosure) */}
            <div className="px-8 flex items-center gap-6 border-b border-white/[0.06] text-[13px] shrink-0">
              {[
                { id: 'diff' as const, label: '代码变更 Diff', icon: FileDiff },
                { id: 'checks' as const, label: '门禁与沙箱验证', icon: ShieldCheck },
                { id: 'contract' as const, label: '6-Hook 契约与驱动', icon: Code2 }
              ].map(tab => {
                const Icon = tab.icon;
                const active = detailTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setDetailTab(tab.id)}
                    className={`py-2.5 border-b-2 -mb-px flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'border-[#5e6ad2] text-[#e5e5ee] font-medium'
                        : 'border-transparent text-[#9a9aa2] hover:text-[#e5e5ee]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Tab Content */}
            <div className="flex-1 overflow-y-auto px-8 lg:px-12 py-7 space-y-7">
              {detailTab === 'diff' && (
                <div className="max-w-[820px] space-y-6">
                  <div className="space-y-1.5">
                    <div className="text-[12px] font-medium text-[#9a9aa2]">
                      数字员工提交说明
                    </div>
                    <p className="text-[13px] text-[#e5e5ee] leading-relaxed">
                      {selectedPr.summary}
                    </p>
                  </div>

                  <div className="border border-white/[0.07] rounded-[8px] overflow-hidden bg-[#0e0f12]">
                    <div className="px-4 py-2.5 border-b border-white/[0.06] flex items-center justify-between text-[12px] font-mono text-[#9a9aa2]">
                      <span>
                        {selectedPr.diffStats.filesChanged} 个文件变更 · commit {selectedPr.commitSha}
                      </span>
                      <span className="tabular-nums">
                        <span className="text-[#27a66b]">+{selectedPr.diffStats.additions}</span>{' '}
                        <span className="text-[#e57373]">-{selectedPr.diffStats.deletions}</span>
                      </span>
                    </div>
                    <pre className="p-4 text-[12px] font-mono leading-relaxed overflow-x-auto">
                      {selectedPr.diffHunk.split('\n').map((line, i) => {
                        const cls = line.startsWith('+')
                          ? 'text-[#27a66b] bg-[#27a66b]/[0.07] block px-2 -mx-2'
                          : line.startsWith('-')
                          ? 'text-[#e57373] bg-[#e57373]/[0.07] block px-2 -mx-2'
                          : line.startsWith('@@')
                          ? 'text-[#7c87e6] block'
                          : 'text-[#9a9aa2] block';
                        return (
                          <span key={i} className={cls}>
                            {line || ' '}
                          </span>
                        );
                      })}
                    </pre>
                  </div>
                </div>
              )}

              {detailTab === 'checks' && (
                <div className="max-w-4xl space-y-5">
                  {linkedLifecycle ? (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="text-[13px] font-medium text-[#e5e5ee]">
                            5 维准入门禁与沙箱验证 ({linkedLifecycle.serviceContract.service})
                          </div>
                          <div className="text-[12px] text-[#9a9aa2] mt-0.5">
                            执行环境: {linkedLifecycle.serviceContract.runtime.toUpperCase()} · 宿主节点: {linkedLifecycle.serviceContract.hostRequirement}
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => runContractValidation(linkedLifecycle.id)}
                            className="linear-btn-secondary px-3 py-1.5 rounded-[6px] text-[12px] flex items-center gap-1.5 cursor-pointer"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            <span>重跑静态校验</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => runSandboxTest(linkedLifecycle.id)}
                            className="linear-btn-secondary px-3 py-1.5 rounded-[6px] text-[12px] flex items-center gap-1.5 cursor-pointer"
                          >
                            <Play className="w-3.5 h-3.5 text-[#7c87e6]" />
                            <span>运行沙箱冒烟</span>
                          </button>
                        </div>
                      </div>

                      <div className="divide-y divide-white/[0.05] border-y border-white/[0.06]">
                        {linkedLifecycle.validationResults.map(rule => (
                          <div key={rule.ruleId} className="py-3 flex items-start justify-between gap-4">
                            <div className="space-y-0.5 min-w-0">
                              <div className="text-[13px] text-[#e5e5ee] flex items-center gap-2">
                                <span className="font-mono text-[12px] text-[#5e636e]">{rule.ruleId}</span>
                                <span>{rule.title}</span>
                              </div>
                              <div className="text-[12px] text-[#9a9aa2] font-mono">
                                {rule.details}
                              </div>
                            </div>
                            <span
                              className={`text-[12px] font-mono shrink-0 flex items-center gap-1 ${
                                rule.status === 'pass'
                                  ? 'text-[#27a66b]'
                                  : rule.status === 'warning'
                                  ? 'text-[#e59325]'
                                  : 'text-[#e57373]'
                              }`}
                            >
                              {rule.status === 'pass' ? (
                                <>
                                  <CheckCircle2 className="w-3.5 h-3.5" /> PASS
                                </>
                              ) : (
                                <>
                                  <AlertCircle className="w-3.5 h-3.5" /> WARN
                                </>
                              )}
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-[12px]">
                          <span className="font-medium text-[#e5e5ee] flex items-center gap-1.5">
                            <Terminal className="w-3.5 h-3.5 text-[#9a9aa2]" />
                            <span>沙箱冒烟终端回显</span>
                          </span>
                          <span className="font-mono text-[#9a9aa2]">
                            状态: {linkedLifecycle.sandboxTest.status.toUpperCase()}
                            {linkedLifecycle.sandboxTest.durationSec ? ` (${linkedLifecycle.sandboxTest.durationSec}s)` : ''}
                          </span>
                        </div>
                        <div className="p-3.5 bg-[#0e0f12] border border-white/[0.06] rounded-[8px] font-mono text-[11px] text-[#9a9aa2] space-y-1">
                          {linkedLifecycle.sandboxTest.logSample?.length ? (
                            linkedLifecycle.sandboxTest.logSample.map((logLine, idx) => (
                              <div key={idx}>{logLine}</div>
                            ))
                          ) : (
                            <div className="text-[#5e636e]">点击上方「运行沙箱冒烟」查看实时容器日志。</div>
                          )}
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="space-y-4">
                      <div className="text-[13px] font-medium text-[#e5e5ee]">
                        代码仓 CI 自动化单测与 Schema 校验
                      </div>
                      <div className="divide-y divide-white/[0.05] border-y border-white/[0.06] text-[13px]">
                        <div className="py-3 flex items-center justify-between">
                          <span className="text-[#e5e5ee]">静态类型与无状态纯函数签名检查 (mypy / ruff)</span>
                          <span className="font-mono text-[12px] text-[#27a66b]">PASS</span>
                        </div>
                        <div className="py-3 flex items-center justify-between">
                          <span className="text-[#e5e5ee]">容器化沙箱集成单测 (pytest · 3/3 cases)</span>
                          <span className="font-mono text-[12px] text-[#27a66b]">PASS</span>
                        </div>
                        <div className="py-3 flex items-center justify-between">
                          <span className="text-[#e5e5ee]">Zero-License 隔离与只读 Artifact 访问审计</span>
                          <span className="font-mono text-[12px] text-[#27a66b]">PASS</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {detailTab === 'contract' && (
                <div className="max-w-4xl space-y-6">
                  {linkedLifecycle ? (
                    <>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pb-4 border-b border-white/[0.06] text-[12px] font-mono">
                        <div>
                          <div className="text-[#5e636e] mb-1">Service</div>
                          <div className="text-[#e5e5ee]">{linkedLifecycle.serviceContract.service}</div>
                        </div>
                        <div>
                          <div className="text-[#5e636e] mb-1">Tool Binary</div>
                          <div className="text-[#e5e5ee]">{linkedLifecycle.serviceContract.tool}</div>
                        </div>
                        <div>
                          <div className="text-[#5e636e] mb-1">Resources</div>
                          <div className="text-[#e5e5ee]">
                            {linkedLifecycle.serviceContract.resources.cpu}C / {linkedLifecycle.serviceContract.resources.mem}
                          </div>
                        </div>
                        <div>
                          <div className="text-[#5e636e] mb-1">License</div>
                          <div className="text-[#e5e5ee] truncate">{linkedLifecycle.serviceContract.resources.license}</div>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <div className="text-[12px] font-medium text-[#9a9aa2] flex items-center gap-1.5">
                          <Server className="w-3.5 h-3.5" />
                          <span>6 大标准生命周期钩子 (§4.1)</span>
                        </div>
                        <div className="divide-y divide-white/[0.05] border-y border-white/[0.06] font-mono text-[12px]">
                          {Object.entries(linkedLifecycle.serviceContract.lifecycle).map(([hook, route]) => (
                            <div key={hook} className="py-2 flex items-center justify-between">
                              <span className="text-[#9a9aa2]">{hook}</span>
                              <span className="text-[#e5e5ee]">{route}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="pt-2">
                        <button
                          type="button"
                          onClick={() => setShowShimViewer(prev => !prev)}
                          className="linear-btn-secondary px-3 py-1.5 rounded-[6px] text-[12px] flex items-center gap-1.5 cursor-pointer"
                        >
                          <Code2 className="w-3.5 h-3.5" />
                          <span>{showShimViewer ? '收起 FastAPI Shim 源码视图' : '展开 FastAPI Shim 驱动源码'}</span>
                        </button>
                      </div>

                      {showShimViewer && (
                        <div className="pt-2">
                          <ShimMicroserviceViewer />
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="space-y-4">
                      <div className="text-[13px] text-[#e5e5ee]">
                        该 PR 属于无状态内联函数算子，由数字员工从代码仓同步注册进 APIs → 函数算子清单，无需独立 6-Hook 宿主机生命周期。
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowShimViewer(prev => !prev)}
                        className="linear-btn-secondary px-3 py-1.5 rounded-[6px] text-[12px] flex items-center gap-1.5 cursor-pointer"
                      >
                        <Code2 className="w-3.5 h-3.5" />
                        <span>{showShimViewer ? '收起标准 Shim 参考模板' : '查看标准 Shim 驱动参考'}</span>
                      </button>
                      {showShimViewer && <ShimMicroserviceViewer />}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="flex-1 flex items-center justify-center text-[13px] text-[#5e636e]">
            请选择左侧 PR 查看变更与门禁详情
          </div>
        )}
      </div>
    </div>
  );
};
