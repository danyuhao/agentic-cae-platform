import React, { useEffect, useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Code2,
  Flag,
  GitCommitHorizontal,
  ArrowUp,
  XCircle,
  MessageSquare,
  CircleDot,
  Diamond,
  Paperclip,
  FileCheck2,
  GitBranch,
  GitMerge,
  GitPullRequest,
  MoreHorizontal,
  Play,
  RefreshCw,
  RotateCcw,
  Server,
  Square,
  CheckSquare,
  Terminal,
  X,
  Link2
} from 'lucide-react';
import {
  resolveGitPrFileBreakdown,
  resolveGitPrVisibleActivity,
  resolveGitPrActivityIcon,
  resolveConflictedFiles,
  resolveReviewerCandidates,
  resolveLinkedIssueCandidates,
  GitPrActivityIconKey
} from '../../utils/gitPrUtils';
import { GitPrFileCategory } from '../../types';
import { ShimMicroserviceViewer } from './ShimMicroserviceViewer';

// 12-16 拍板：门禁 tab 解散——状态按 CI/CD pipeline 归类进右栏，决策事件进 Activity 时间线
type ReviewDetailTab = 'overview' | 'diff' | 'contract';

/** Activity 时间线事件 icon（Linear review-status.html 实测：每事件一枚 icon，左侧竖线串联） */
const ACTIVITY_ICONS: Record<GitPrActivityIconKey, React.FC<{ className?: string }>> = {
  open: GitPullRequest,
  gate_pass: CheckCircle2,
  gate_fail: XCircle,
  push: ArrowUp,
  commit: GitCommitHorizontal,
  validate: FileCheck2,
  sync: RefreshCw,
  conflict: Flag,
  changes: RotateCcw,
  comment: MessageSquare,
  default: CircleDot
};

const ACTIVITY_ICON_TONES: Partial<Record<GitPrActivityIconKey, string>> = {
  gate_pass: 'text-[#27a66b]',
  gate_fail: 'text-[#e57373]',
  conflict: 'text-[#e57373]',
  changes: 'text-[#f2c94c]'
};

/** Linear 实测：时间线 icon = 16px 裸 icon（无填充圆/无边框），细竖线在 icon 中心 */
const ActivityIcon: React.FC<{ iconKey: GitPrActivityIconKey }> = ({ iconKey }) => {
  const Icon = ACTIVITY_ICONS[iconKey];
  return (
    <span className="w-4 h-4 flex items-center justify-center shrink-0 bg-[#13131c]">
      <Icon className={`w-3.5 h-3.5 ${ACTIVITY_ICON_TONES[iconKey] ?? 'text-[#5e636e]'}`} />
    </span>
  );
};

export const ServiceLifecycleManager: React.FC = () => {
  const {
    gitPrs,
    approveGitPr,
    requestChangesGitPr,
    addGitPrComment,
    toggleGitPrReviewer,
    setGitPrLinkedIssue,
    triggerAgentGitPrSync,
    lifecycleServices,
    runContractValidation,
    runSandboxTest,
    setActiveTab,
    setApisSubTab,
    setDocumentsSubTab,
    setActiveNavId,
    digitalTasks,
    defectTickets,
    interventionRecords,
    requirementTickets,
    setSelectedTaskId,
    selectedGitPrId,
    setSelectedGitPrId
  } = useApp();

  // 12-16 拍板激进拆解：四 tab → 二 tab（代码检视 | 排查材料）。
  // 门禁队列并入 Issues（state7 过滤）、检查项册迁入 Documents/apis 注册中心、检查项执行记录并入排查材料。
  type GateBoardTab = 'reviews' | 'materials';
  const [gateTab, setGateTab] = useState<GateBoardTab>('reviews');

  const [detailTab, setDetailTab] = useState<ReviewDetailTab>('overview');
  const [showShimViewer, setShowShimViewer] = useState(false);
  const [activityExpanded, setActivityExpanded] = useState(false);
  /** 评论框草稿（Linear 实测：时间线下方 Leave a comment…） */
  const [commentDraft, setCommentDraft] = useState('');
  /** 右栏 Reviewers 指派下拉（Linear 实测：点击行弹出候选） */
  const [reviewersOpen, setReviewersOpen] = useState(false);
  /** overview Link issue 卡片下拉（Linear「+ Link issue」实测同款） */
  const [linkIssueOpen, setLinkIssueOpen] = useState(false);
  /** 右栏 Files changed 分类展开态（点击分类展开文件 summary——overview 完成 90% 检视的核心路径） */
  const [expandedFileCategory, setExpandedFileCategory] = useState<GitPrFileCategory | null>(null);
  /** Diff 文件行 Reviewed 勾选（本地态，切换 PR 重置——Linear 实测每文件 Reviewed checkbox） */
  const [reviewedFiles, setReviewedFiles] = useState<Set<string>>(new Set());
  /** 头部 ⋯ 更多操作菜单（12-16 去污④：常驻 CTA ≤2，退回收进菜单） */
  const [headerMenuOpen, setHeaderMenuOpen] = useState(false);
  /** 右栏门禁区：静态校验明细展开（CI/CD pipeline 归类，12-16 拍板） */
  const [gateDetailOpen, setGateDetailOpen] = useState(false);

  // 选中 PR 全局态（侧栏 Reviews panel master 列表 ↔ 本详情共享，12-16 Linear 对齐）
  const selectedPr = gitPrs.find(p => p.id === selectedGitPrId) || gitPrs[0];

  useEffect(() => {
    setReviewedFiles(new Set());
    setActivityExpanded(false);
    setHeaderMenuOpen(false);
    setGateDetailOpen(false);
    setCommentDraft('');
    setReviewersOpen(false);
    setExpandedFileCategory(null);
    setLinkIssueOpen(false);
  }, [selectedGitPrId]);

  /** 检视人候选池（mock 支撑：全量 PR reviewers ∪ author 去重，不臆造人名） */
  const reviewerCandidates = useMemo(() => resolveReviewerCandidates(gitPrs), [gitPrs]);
  /** 可关联 issue 候选池（mock 支撑：全量 PR linkedIssueLabel 去重排除空） */
  const linkedIssueCandidates = useMemo(() => resolveLinkedIssueCandidates(gitPrs), [gitPrs]);
  /** 冲突文件列表（右栏 Conflicts 定位与 Diff 红标共享同一数据依据） */
  const conflictedFiles = useMemo(() => resolveConflictedFiles(selectedPr.files), [selectedPr.files]);

  /** 跳 Diff 并定位文件（右栏 Conflicts / Files summary 点击——overview 不进 Diff 完成检视的配套路径） */
  const jumpToFileInDiff = (path: string) => {
    setDetailTab('diff');
    // 等 tab 渲染完成后滚动定位（scrollIntoView 依赖已挂载的锚点元素）
    setTimeout(() => {
      document
        .getElementById(`diff-file-${path}`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
  };

  const linkedLifecycle = useMemo(() => {
    if (!selectedPr?.linkedLifecycleId) return undefined;
    return lifecycleServices.find(item => item.id === selectedPr.linkedLifecycleId);
  }, [selectedPr, lifecycleServices]);

  /** 门禁汇总（右栏 pipeline 行）：pass/warn 计数，WARN 含非 pass 状态 */
  const gateSummary = useMemo(() => {
    if (!linkedLifecycle) return undefined;
    const pass = linkedLifecycle.validationResults.filter(r => r.status === 'pass').length;
    return {
      pass,
      warn: linkedLifecycle.validationResults.length - pass,
      total: linkedLifecycle.validationResults.length
    };
  }, [linkedLifecycle]);

  const pendingCount = gitPrs.filter(p => p.status === 'pending_review').length;
  // ===== 排查材料数据（12-16 拆解后：队列/检查项册迁出，保留执行记录 ▸ + 排查材料）=====
  const blockedTasks = digitalTasks.filter(t => t.state7 === 'blocked');

  /** 检查项执行记录（▸）：从缺陷单与介入记录组装 mock 执行轨迹 */
  const checkExecutions = useMemo(() => {
    const rows: Array<{
      id: string;
      checkId: string;
      target: string;
      result: 'passed' | 'failed';
      note: string;
      timeLabel: string;
    }> = [];
    defectTickets.forEach(d => {
      rows.push({
        id: `exec-${d.id}`,
        checkId: 'CHK-003',
        target: d.summary,
        result: 'failed',
        note: `基线偏差比对未过 · ${d.evidence}`,
        timeLabel: d.createdLabel
      });
    });
    interventionRecords.forEach(iv => {
      rows.push({
        id: `exec-${iv.id}`,
        checkId: 'CHK-005',
        target: `直通产物 baseVersion=${iv.baseVersion}`,
        result: iv.gateResult === 'passed' ? 'passed' : 'failed',
        note: iv.note,
        timeLabel: iv.createdLabel
      });
    });
    return rows;
  }, [defectTickets, interventionRecords]);

  /** 排查材料：阻塞任务 + 直通失败的介入记录（Intake 汇聚，只摆事实） */
  const materials = useMemo(
    () => [
      ...blockedTasks.map(t => ({
        id: `mat-${t.id}`,
        title: `${t.code} 阻塞排查材料`,
        source: `返工 ${t.reworkCount} 轮 / 配额耗尽`,
        statusLabel: '等待人类负责人解除阻塞',
        taskId: t.id
      })),
      ...interventionRecords
        .filter(iv => iv.gateResult === 'failed')
        .map(iv => ({
          id: `mat-${iv.id}`,
          title: `${iv.id} 直通门禁失败排查材料`,
          source: `baseVersion=${iv.baseVersion} · ${iv.note}`,
          statusLabel: '已计入直通门禁失败率度量',
          taskId: iv.taskId
        }))
    ],
    [blockedTasks, interventionRecords]
  );

  const handleTriggerSync = () => {
    const created = triggerAgentGitPrSync();
    setSelectedGitPrId(created.id);
    setDetailTab('overview');
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#13131c]">
      {/* Review workspace controls: compact contextual row; global app header is intentionally omitted here. */}
      <div className="px-4 py-1.5 border-b border-white/[0.06] flex flex-wrap items-center justify-between gap-2 shrink-0 min-h-10">
        <div className="flex items-center gap-2.5 min-w-0">
          <h1 className="text-[14px] font-medium text-[#e5e5ee] tracking-tight">Review Gate</h1>
          <span className="text-[11px] font-mono text-[#5e636e] tabular-nums">
            {pendingCount} 待检视 · {materials.length} 排查材料待处理
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <div className="flex items-center gap-1 text-[11px]">
            {(
              [
                { id: 'reviews', label: '代码检视' },
                { id: 'materials', label: `排查材料 (${materials.length})` }
              ] as Array<{ id: GateBoardTab; label: string }>
            ).map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setGateTab(tab.id)}
                className={`px-2.5 py-1 rounded-[5px] transition-colors cursor-pointer whitespace-nowrap ${
                  gateTab === tab.id
                    ? 'bg-white/[0.09] text-[#e5e5ee] font-medium'
                    : 'text-[#9a9aa2] hover:text-[#e5e5ee] hover:bg-white/[0.035]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          {/* 12-16 拍板：工作区仓绑定 chip 删除——repo/branch 在 PR 详情头（裸文字）与右栏
              Branch 行已呈现，此 chip 是第三次出现（冗余）；git 设置入口在 Workspace 概览/
              Sidebar/AgentHub 四处可达，不损失入口 */}
          <button
            type="button"
            onClick={handleTriggerSync}
            className="px-3 py-1.5 rounded-[6px] border border-white/[0.12] bg-white/[0.04] hover:bg-white/[0.08] text-[12px] text-[#e5e5ee] flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#9a9aa2]" />
            <span>同步代码仓 / 触发 Agent PR</span>
          </button>
        </div>
      </div>

      {/* 代码检视 tab：PR 详情（Linear Review 实测形态：详情 + 365px Properties rail） */}
      {gateTab === 'reviews' ? (
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {selectedPr ? (
          <>
          <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
            {/* Row 1：细面包屑条（Linear review-status.html 实测：issue › + PR icon + 标题 + diff stat + ⋯） */}
            <div className="px-4 py-1.5 border-b border-white/[0.06] flex items-center justify-between gap-3 shrink-0 min-h-10">
              <div className="flex items-center gap-2 min-w-0 text-[13px]">
                {selectedPr.linkedIssueLabel ? (
                  <span className="text-[#8b95e8] shrink-0">{selectedPr.linkedIssueLabel} ›</span>
                ) : (
                  <span className="text-[#5e636e] shrink-0">No issue ›</span>
                )}
                <GitPullRequest className="w-3.5 h-3.5 text-[#27a66b] shrink-0" />
                <span className="text-[#c8c8d2] truncate">{selectedPr.title}</span>
                <span className="font-mono tabular-nums shrink-0 text-[12px]">
                  <span className="text-[#27a66b]">+{selectedPr.diffStats.additions}</span>{' '}
                  <span className="text-[#e57373]">−{selectedPr.diffStats.deletions}</span>
                </span>
                {selectedPr.hasConflicts && <X className="w-3.5 h-3.5 text-[#e57373] shrink-0" />}
              </div>
              {selectedPr.status !== 'approved' && (
                <span className="relative shrink-0">
                  <button
                    type="button"
                    aria-label="更多检视操作"
                    aria-expanded={headerMenuOpen}
                    onClick={() => setHeaderMenuOpen(prev => !prev)}
                    className="w-7 h-7 rounded-[6px] flex items-center justify-center text-[#9a9aa2] hover:text-[#e5e5ee] hover:bg-white/[0.05] transition-colors cursor-pointer"
                  >
                    <MoreHorizontal className="w-4 h-4" />
                  </button>
                  {headerMenuOpen && (
                    <>
                      <div className="fixed inset-0 z-10" onClick={() => setHeaderMenuOpen(false)} />
                      <div className="absolute right-0 top-full mt-1 z-20 min-w-[180px] rounded-[8px] border border-white/[0.09] bg-[#22232e] shadow-xl overflow-hidden">
                        <button
                          type="button"
                          onClick={() => {
                            requestChangesGitPr(selectedPr.id);
                            setHeaderMenuOpen(false);
                          }}
                          className="w-full px-3 py-2 text-left text-[12px] flex items-center gap-2 text-[#c8c8d2] hover:bg-white/[0.035] cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5 text-[#9a9aa2]" />
                          <span>退回数字员工修改</span>
                        </button>
                      </div>
                    </>
                  )}
                </span>
              )}
            </div>

            {/* Row 2：胶囊 pill tabs + 右侧动作（Linear：Overview/Diff pills + Resolve conflicts 实测） */}
            <div className="px-4 py-1 border-b border-white/[0.06] flex items-center justify-between gap-3 shrink-0 min-h-10">
              <div className="flex items-center gap-1 text-[13px]">
                {[
                  { id: 'overview' as const, label: 'Overview' },
                  { id: 'diff' as const, label: 'Diff' },
                  { id: 'contract' as const, label: '契约与驱动' }
                ].map(tab => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setDetailTab(tab.id)}
                    className={`px-3 py-1 rounded-full transition-colors cursor-pointer whitespace-nowrap ${
                      detailTab === tab.id
                        ? 'bg-white/[0.075] text-[#e5e5ee] font-medium'
                        : 'text-[#9a9aa2] hover:text-[#e5e5ee] hover:bg-white/[0.035]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {selectedPr.hasConflicts && selectedPr.status !== 'approved' && (
                  <button
                    type="button"
                    onClick={() => setDetailTab('diff')}
                    title="跳转到 Diff 定位冲突文件"
                    className="linear-btn-ghost px-3 py-1.5 rounded-[6px] text-[12px] flex items-center gap-1.5 cursor-pointer whitespace-nowrap border border-white/[0.08]"
                  >
                    <X className="w-3.5 h-3.5 text-[#e57373]" />
                    <span>Resolve conflicts</span>
                  </button>
                )}
                {selectedPr.status !== 'approved' ? (
                  <button
                    type="button"
                    onClick={() => approveGitPr(selectedPr.id)}
                    className="px-3.5 py-1.5 rounded-[6px] border border-white/[0.14] bg-white/[0.04] hover:bg-white/[0.08] text-[12px] text-[#e5e5ee] flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
                  >
                    <GitMerge className="w-3.5 h-3.5 text-[#9a9aa2]" />
                    <span>检视通过并合并发布</span>
                  </button>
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

            {/* Tab Content */}
            <div className="flex-1 overflow-y-auto px-7 sm:px-9 lg:px-12 py-6 space-y-6">
              {detailTab === 'overview' && (
                <div className="max-w-[760px] space-y-5">
                  {/* Linear 实测骨架：内容列顶部 = 24px semibold 大标题（无 PR icon——icon 已在面包屑条） */}
                  <h2 className="text-[24px] font-semibold text-[#e5e5ee] leading-snug tracking-tight">
                    {selectedPr.title}
                  </h2>

                  {/* author 行（Linear 实测：蓝色 avatar 圆点 + 作者名 + 分支 base←head） */}
                  <div className="flex items-center gap-2 flex-wrap text-[12px] text-[#9a9aa2]">
                    <span className="w-[18px] h-[18px] rounded-full bg-[#5e8df7] flex items-center justify-center shrink-0 text-[9px] font-medium text-white">
                      {selectedPr.author.charAt(0)}
                    </span>
                    <span className="text-[#e5e5ee]">{selectedPr.author}</span>
                    <span className="text-white/20">·</span>
                    <span className="flex items-center gap-1 font-mono">
                      <GitBranch className="w-3 h-3 text-[#5e636e]" />
                      {selectedPr.baseBranch} ← {selectedPr.branch}
                    </span>
                    <span className="text-[#5e636e] font-mono">#{selectedPr.prNumber}</span>
                  </div>

                  {/* 数字员工提交说明（Linear：大标题下正文段落） */}
                  <p className="text-[13px] text-[#c8c8d2] leading-relaxed">{selectedPr.summary}</p>

                  {/* Link issue 卡片（Linear 实测：边框卡片，左 = No linked issue 灰字 / 关联 issue 蓝 link，
                      右 = 「+ Link issue」ghost 按钮；候选池 = mock 已有 issue 号，不臆造） */}
                  <div className="rounded-[8px] border border-white/[0.07] px-4 py-3 flex items-center justify-between gap-3">
                    {selectedPr.linkedIssueLabel ? (
                      <span className="flex items-center gap-1.5 text-[13px] text-[#8b95e8]">
                        <Link2 className="w-3.5 h-3.5" />
                        {selectedPr.linkedIssueLabel}
                      </span>
                    ) : (
                      <span className="text-[13px] text-[#5e636e]">No linked issue</span>
                    )}
                    <span className="relative">
                      <button
                        type="button"
                        onClick={() => setLinkIssueOpen(prev => !prev)}
                        aria-haspopup="dialog"
                        aria-expanded={linkIssueOpen}
                        className="px-3 py-1.5 rounded-[6px] border border-white/[0.08] text-[12px] text-[#c8c8d2] hover:text-[#e5e5ee] hover:bg-white/[0.04] flex items-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <span className="text-[#5e636e]">+</span>
                        <span>Link issue</span>
                      </button>
                      {linkIssueOpen && (
                        <>
                          <div className="fixed inset-0 z-10" onClick={() => setLinkIssueOpen(false)} />
                          <div className="absolute right-0 top-full mt-1 z-20 min-w-[160px] rounded-[8px] border border-white/[0.09] bg-[#22232e] shadow-xl overflow-hidden">
                            {linkedIssueCandidates.map(label => (
                              <button
                                key={label}
                                type="button"
                                onClick={() => {
                                  setGitPrLinkedIssue(selectedPr.id, label);
                                  setLinkIssueOpen(false);
                                }}
                                className="w-full px-3 py-2 text-left text-[12px] flex items-center gap-2 text-[#c8c8d2] hover:bg-white/[0.035] cursor-pointer"
                              >
                                {selectedPr.linkedIssueLabel === label ? (
                                  <CheckSquare className="w-3.5 h-3.5 text-[#27a66b] shrink-0" />
                                ) : (
                                  <Square className="w-3.5 h-3.5 text-[#5e636e] shrink-0" />
                                )}
                                <span>{label}</span>
                              </button>
                            ))}
                            {selectedPr.linkedIssueLabel && (
                              <button
                                type="button"
                                onClick={() => {
                                  setGitPrLinkedIssue(selectedPr.id, null);
                                  setLinkIssueOpen(false);
                                }}
                                className="w-full px-3 py-2 text-left text-[12px] text-[#5e636e] hover:bg-white/[0.035] border-t border-white/[0.06] cursor-pointer"
                              >
                                取消关联
                              </button>
                            )}
                          </div>
                        </>
                      )}
                    </span>
                  </div>

                  {/* Activity 时间线（Linear：15px semibold 标题 + 细分隔线；16px 裸 icon + 细竖线串联；
                      Show N events 作为时间线事件（菱形 icon）；G1/G2 决策记录作为事件进时间线） */}
                  <div className="space-y-3 pt-2 border-t border-white/[0.06]">
                    <div className="text-[15px] font-semibold text-[#e5e5ee]">Activity</div>
                    <div className="relative">
                      <span className="absolute left-[7px] top-2 bottom-2 w-px bg-white/[0.08]" aria-hidden />
                      <div className="space-y-2.5">
                        {resolveGitPrVisibleActivity(selectedPr.activity, activityExpanded).map(evt => {
                          const iconKey = resolveGitPrActivityIcon(evt.action);
                          return (
                            <div key={evt.id} className="relative flex items-start gap-3">
                              <span className="relative z-[1]">
                                <ActivityIcon iconKey={iconKey} />
                              </span>
                              <div className="min-w-0 flex-1 flex items-baseline justify-between gap-3">
                                <div className="text-[13px] min-w-0">
                                  <span className="text-[#e5e5ee] font-medium">{evt.actor}</span>{' '}
                                  <span className="text-[#9a9aa2]">{evt.action}</span>
                                  {evt.detail && (
                                    <span className="ml-2 font-mono text-[12px] text-[#5e636e]">
                                      {evt.detail}
                                    </span>
                                  )}
                                </div>
                                <span className="text-[11px] font-mono tabular-nums text-[#5e636e] shrink-0">
                                  {evt.timeLabel}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                        {/* Show N events 作为时间线事件（Linear 实测：菱形 icon + 灰字，不是蓝 link） */}
                        {selectedPr.activity.length > 3 && (
                          <button
                            type="button"
                            onClick={() => setActivityExpanded(prev => !prev)}
                            className="relative flex items-center gap-3 text-[13px] text-[#5e636e] hover:text-[#9a9aa2] transition-colors cursor-pointer"
                          >
                            <span className="relative z-[1] w-4 h-4 flex items-center justify-center shrink-0 bg-[#13131c]">
                              <Diamond className="w-3 h-3" />
                            </span>
                            {activityExpanded
                              ? 'Hide events'
                              : `Show ${selectedPr.activity.length - 3} events: new commits…`}
                          </button>
                        )}
                      </div>
                    </div>

                    {/* 评论框（Linear 实测：avatar + 圆角输入框 + 附件 icon + 圆形发送按钮）——评论进 Activity 时间线 */}
                    <form
                      className="flex items-start gap-2.5 pt-3"
                      onSubmit={e => {
                        e.preventDefault();
                        if (!commentDraft.trim()) return;
                        addGitPrComment(selectedPr.id, commentDraft);
                        setCommentDraft('');
                      }}
                    >
                      <span className="w-[22px] h-[22px] rounded-full bg-[#5e8df7] flex items-center justify-center shrink-0 text-[10px] font-medium text-white">
                        余
                      </span>
                      <div className="flex-1 min-w-0 rounded-[10px] border border-white/[0.09] bg-white/[0.03] px-3 py-2 flex items-end gap-2">
                        <textarea
                          value={commentDraft}
                          onChange={e => setCommentDraft(e.target.value)}
                          onKeyDown={e => {
                            if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && commentDraft.trim()) {
                              e.preventDefault();
                              addGitPrComment(selectedPr.id, commentDraft);
                              setCommentDraft('');
                            }
                          }}
                          placeholder="Leave a comment…"
                          rows={commentDraft ? Math.min(6, commentDraft.split('\n').length + 1) : 1}
                          className="flex-1 min-w-0 bg-transparent text-[13px] text-[#e5e5ee] placeholder:text-[#5e636e] focus:outline-none resize-y"
                        />
                        <Paperclip className="w-3.5 h-3.5 text-[#5e636e] shrink-0 mb-0.5" />
                        <button
                          type="submit"
                          aria-label="发送评论"
                          disabled={!commentDraft.trim()}
                          className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                            commentDraft.trim()
                              ? 'bg-white/[0.12] text-[#e5e5ee] hover:bg-white/[0.2] cursor-pointer'
                              : 'bg-white/[0.05] text-[#5e636e] cursor-default'
                          }`}
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}

              {detailTab === 'diff' && (
                /* 12-16 去污⑤：工作型内容全宽左对齐——代码行长度不可控，限宽会逼出横向滚动（Linear Diff 实测） */
                <div className="space-y-6">
                  {/* 文件列表 + Reviewed 勾选（Linear Diff 实测：每文件 +/- 统计 + Reviewed checkbox） */}
                  <div className="border border-white/[0.07] rounded-[8px] overflow-hidden">
                    <div className="px-4 py-2.5 border-b border-white/[0.06] flex items-center justify-between text-[12px]">
                      <span className="font-medium text-[#e5e5ee]">
                        {selectedPr.files.length} 个文件变更
                      </span>
                      <span className="font-mono tabular-nums text-[#9a9aa2]">
                        Reviewed {reviewedFiles.size}/{selectedPr.files.length}
                      </span>
                    </div>
                    <div className="divide-y divide-white/[0.04]">
                      {selectedPr.files.map(file => {
                        const reviewed = reviewedFiles.has(file.path);
                        return (
                          <div
                            key={file.path}
                            id={`diff-file-${file.path}`}
                            className="px-4 py-2 flex items-center gap-3 scroll-mt-4"
                          >
                            <button
                              type="button"
                              role="checkbox"
                              aria-checked={reviewed}
                              aria-label={`标记 ${file.path} 为已检视`}
                              onClick={() =>
                                setReviewedFiles(prev => {
                                  const next = new Set(prev);
                                  if (next.has(file.path)) next.delete(file.path);
                                  else next.add(file.path);
                                  return next;
                                })
                              }
                              className="text-[#5e636e] hover:text-[#e5e5ee] transition-colors cursor-pointer shrink-0"
                            >
                              {reviewed ? (
                                <CheckSquare className="w-3.5 h-3.5 text-[#27a66b]" />
                              ) : (
                                <Square className="w-3.5 h-3.5" />
                              )}
                            </button>
                            <span className={`font-mono text-[12px] truncate ${reviewed ? 'text-[#5e636e]' : file.conflicted ? 'text-[#e57373]' : 'text-[#e5e5ee]'}`}>
                              {file.path}
                            </span>
                            {/* 冲突文件红色标记（右栏 Conflicts 定位点击即跳此处） */}
                            {file.conflicted && (
                              <span className="flex items-center gap-1 text-[10px] text-[#e57373] shrink-0">
                                <Flag className="w-2.5 h-2.5" />
                                conflict
                              </span>
                            )}
                            <span className="ml-auto text-[11px] font-mono tabular-nums shrink-0">
                              <span className="text-[#27a66b]">+{file.additions}</span>{' '}
                              <span className="text-[#e57373]">−{file.deletions}</span>
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* diff hunk 详情 */}
                  <div className="border border-white/[0.07] rounded-[8px] overflow-hidden bg-[#0e0f12]">
                    <div className="px-4 py-2.5 border-b border-white/[0.06] flex items-center justify-between text-[12px] font-mono text-[#9a9aa2]">
                      <span>
                        {selectedPr.diffStats.filesChanged} 个文件变更 · commit {selectedPr.commitSha}
                      </span>
                      <span className="tabular-nums">
                        <span className="text-[#27a66b]">+{selectedPr.diffStats.additions}</span>{' '}
                        <span className="text-[#e57373]">−{selectedPr.diffStats.deletions}</span>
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

          {/* 365px Properties rail（Linear Review Properties 实测：Status/Reviewers/Changes/Branch/Conflicts/Files 分类统计） */}
          <aside className="w-[320px] xl:w-[340px] shrink-0 border-l border-white/[0.06] overflow-y-auto">
            <div className="px-4 xl:px-5 py-4 space-y-4">
              <span className="text-[11px] font-medium text-[#5e636e]">Properties</span>

              <div className="space-y-3 border-t border-white/[0.06] pt-3">
                <div className="flex items-center justify-between gap-3 text-[12px]">
                  <span className="text-[#5e636e]">Status</span>
                  {/* Linear 实测：Status 值 = PR icon（open 绿/merged 紫）+ Open/Merged 文字；
                      退回/待签的细化状态在门禁 Pipeline G2 行呈现 */}
                  <span className="flex items-center gap-1.5 text-[#c8c8d2]">
                    <GitPullRequest
                      className={`w-3 h-3 ${
                        selectedPr.status === 'approved' ? 'text-[#a371f7]' : 'text-[#27a66b]'
                      }`}
                    />
                    {selectedPr.status === 'approved' ? 'Merged' : 'Open'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 text-[12px]">
                  <span className="text-[#5e636e]">Reviewers</span>
                  <span className="relative">
                    <button
                      type="button"
                      onClick={() => setReviewersOpen(prev => !prev)}
                      aria-haspopup="dialog"
                      aria-expanded={reviewersOpen}
                      className="text-[#c8c8d2] truncate hover:text-[#e5e5ee] cursor-pointer transition-colors flex items-center gap-1"
                    >
                      {selectedPr.reviewers.length === 0 ? (
                        <span className="text-[#5e636e]">Not requested</span>
                      ) : (
                        selectedPr.reviewers.join(', ')
                      )}
                      <ChevronDown
                        className={`w-3 h-3 text-[#5e636e] transition-transform ${reviewersOpen ? 'rotate-180' : ''}`}
                      />
                    </button>
                    {reviewersOpen && (
                      <>
                        <div className="fixed inset-0 z-10" onClick={() => setReviewersOpen(false)} />
                        <div className="absolute right-0 top-full mt-1 z-20 min-w-[180px] rounded-[8px] border border-white/[0.09] bg-[#22232e] shadow-xl overflow-hidden">
                          {reviewerCandidates.map(name => {
                            const assigned = selectedPr.reviewers.includes(name);
                            return (
                              <button
                                key={name}
                                type="button"
                                onClick={() => toggleGitPrReviewer(selectedPr.id, name)}
                                className="w-full px-3 py-2 text-left text-[12px] flex items-center gap-2 text-[#c8c8d2] hover:bg-white/[0.035] cursor-pointer"
                              >
                                {assigned ? (
                                  <CheckSquare className="w-3.5 h-3.5 text-[#27a66b] shrink-0" />
                                ) : (
                                  <Square className="w-3.5 h-3.5 text-[#5e636e] shrink-0" />
                                )}
                                <span className={assigned ? 'text-[#e5e5ee]' : ''}>{name}</span>
                              </button>
                            );
                          })}
                        </div>
                      </>
                    )}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 text-[12px]">
                  <span className="text-[#5e636e]">Agents</span>
                  <span className="font-mono text-[#c8c8d2] truncate">{selectedPr.authorAgent}</span>
                </div>
                <div className="flex items-center justify-between gap-3 text-[12px]">
                  <span className="text-[#5e636e]">Changes</span>
                  <span className="text-[#c8c8d2]">
                    {selectedPr.kind === 'microservice' ? '6-Hook 微服务' : 'Inline 函数算子'}
                  </span>
                </div>
                {/* Branch/Conflicts 合并一行（Linear Changes 区实测：Branch + Conflicts flag；
                    分支名在详情头第二行、Commit sha 在 Diff 头部——两处已有，右栏不重复。
                    12-16：Conflicts 可点定位——跳 Diff 并滚动到冲突文件（conflicted 字段数据支撑）） */}
                <div className="flex items-center justify-between gap-3 text-[12px]">
                  <span className="text-[#5e636e]">Branch</span>
                  {selectedPr.hasConflicts ? (
                    <button
                      type="button"
                      onClick={() => jumpToFileInDiff(conflictedFiles[0]?.path ?? selectedPr.files[0].path)}
                      title="跳转到 Diff 定位冲突文件"
                      className="text-[#e57373] flex items-center gap-1.5 hover:underline cursor-pointer"
                    >
                      Conflicts · {conflictedFiles.length}
                      <Flag className="w-3 h-3" />
                    </button>
                  ) : (
                    <span className="text-[#9a9aa2]">Clean</span>
                  )}
                </div>
              </div>

              {/* Files changed 分类统计（Linear：Implementation/Tests/Documentation/Assets 求和）。
                  12-16 拍板：右栏升级为可交互工作面板——
                  ① 头部 Reviewed 进度（与 Diff tab 勾选共享 reviewedFiles 状态，overview 不进 Diff 完成检视）
                  ② 分类行可展开文件 summary（路径+/-统计+Reviewed 勾选+冲突标记，点击文件跳 Diff 定位） */}
              <div className="space-y-2 border-t border-white/[0.06] pt-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[11px] font-medium text-[#5e636e]">
                    Files changed · {selectedPr.diffStats.filesChanged}
                  </span>
                  <span className="text-[11px] font-mono tabular-nums text-[#5e636e]">
                    Reviewed {reviewedFiles.size}/{selectedPr.files.length}
                  </span>
                </div>
                {/* 检视进度条（Linear 同款视觉：细轨道 + 绿填充，全绿=可合并的信号一眼可见） */}
                <div className="h-1 rounded-full bg-white/[0.07] overflow-hidden">
                  <div
                    className="h-full bg-[#27a66b] transition-all"
                    style={{
                      width:
                        selectedPr.files.length === 0
                          ? '0%'
                          : `${(reviewedFiles.size / selectedPr.files.length) * 100}%`
                    }}
                  />
                </div>
                <div className="space-y-1.5">
                  {resolveGitPrFileBreakdown(selectedPr.files).map(b => {
                    const expanded = expandedFileCategory === b.key;
                    const categoryFiles = selectedPr.files.filter(f => f.category === b.key);
                    return (
                      <div key={b.key}>
                        <button
                          type="button"
                          onClick={() => setExpandedFileCategory(prev => (prev === b.key ? null : b.key))}
                          aria-expanded={expanded}
                          className="w-full flex items-center justify-between gap-3 text-[12px] group cursor-pointer"
                        >
                          <span className="text-[#9a9aa2] group-hover:text-[#e5e5ee] flex items-center gap-2 transition-colors">
                            {b.label}
                            <span className="font-mono tabular-nums text-[#5e636e]">{b.count}</span>
                            <ChevronRight
                              className={`w-3 h-3 text-[#5e636e] transition-transform ${expanded ? 'rotate-90' : ''}`}
                            />
                          </span>
                          <span className="font-mono tabular-nums shrink-0">
                            <span className="text-[#27a66b]">+{b.additions}</span>{' '}
                            <span className="text-[#e57373]">−{b.deletions}</span>
                          </span>
                        </button>
                        {/* 分类展开：文件 summary（overview 完成 90% 检视的核心路径——
                            勾选 Reviewed、看 +/-、点文件跳 Diff 定位，全在右栏完成） */}
                        {expanded && (
                          <div className="mt-1.5 ml-4 space-y-1 border-l border-white/[0.07] pl-3">
                            {categoryFiles.map(file => {
                              const reviewed = reviewedFiles.has(file.path);
                              return (
                                <div key={file.path} className="flex items-center gap-2 text-[11px]">
                                  <button
                                    type="button"
                                    role="checkbox"
                                    aria-checked={reviewed}
                                    aria-label={`标记 ${file.path} 为已检视`}
                                    onClick={() =>
                                      setReviewedFiles(prev => {
                                        const next = new Set(prev);
                                        if (next.has(file.path)) next.delete(file.path);
                                        else next.add(file.path);
                                        return next;
                                      })
                                    }
                                    className="text-[#5e636e] hover:text-[#e5e5ee] transition-colors cursor-pointer shrink-0"
                                  >
                                    {reviewed ? (
                                      <CheckSquare className="w-3 h-3 text-[#27a66b]" />
                                    ) : (
                                      <Square className="w-3 h-3" />
                                    )}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => jumpToFileInDiff(file.path)}
                                    title="跳转到 Diff 查看此文件"
                                    className={`font-mono truncate hover:underline cursor-pointer text-left ${
                                      reviewed
                                        ? 'text-[#5e636e]'
                                        : file.conflicted
                                        ? 'text-[#e57373]'
                                        : 'text-[#c8c8d2]'
                                    }`}
                                  >
                                    {file.path.split('/').pop()}
                                  </button>
                                  {file.conflicted && <Flag className="w-2.5 h-2.5 text-[#e57373] shrink-0" />}
                                  <span className="ml-auto font-mono tabular-nums shrink-0">
                                    <span className="text-[#27a66b]">+{file.additions}</span>{' '}
                                    <span className="text-[#e57373]">−{file.deletions}</span>
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 门禁 Pipeline（12-16 拍板：门禁按 CI/CD 归类进右栏扫描列——状态行进右栏、决策事件进 Activity 时间线；
                  原「门禁与沙箱验证」 tab 解散，操作与日志收编于此） */}
              <div className="space-y-2 border-t border-white/[0.06] pt-3">
                <span className="text-[11px] font-medium text-[#5e636e]">门禁 Pipeline</span>
                <div className="space-y-1.5">
                  {/* G1 需求签字：派生态——PR 进入检视即需求已签字（否则还在 G1 队列、不会有 PR） */}
                  <div className="flex items-center justify-between gap-3 text-[12px]">
                    <span className="text-[#9a9aa2] flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#27a66b]" />
                      G1 需求签字
                    </span>
                    <span className="font-mono text-[#27a66b]">已通过</span>
                  </div>
                  {/* G2 发布放行：状态派生（pending_review=待签 / changes_requested=已退回 / approved=已放行） */}
                  <div className="flex items-center justify-between gap-3 text-[12px]">
                    <span className="text-[#9a9aa2] flex items-center gap-1.5">
                      {selectedPr.status === 'approved' ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#27a66b]" />
                      ) : (
                        <AlertCircle
                          className={`w-3.5 h-3.5 ${
                            selectedPr.status === 'changes_requested' ? 'text-[#e57373]' : 'text-[#e59325]'
                          }`}
                        />
                      )}
                      G2 发布放行
                    </span>
                    <span
                      className={`font-mono ${
                        selectedPr.status === 'approved'
                          ? 'text-[#27a66b]'
                          : selectedPr.status === 'changes_requested'
                          ? 'text-[#e57373]'
                          : 'text-[#e59325]'
                      }`}
                    >
                      {selectedPr.status === 'approved'
                        ? '已放行'
                        : selectedPr.status === 'changes_requested'
                        ? '已退回'
                        : '待签字'}
                    </span>
                  </div>

                  {linkedLifecycle && gateSummary ? (
                    <>
                      {/* 静态门禁校验汇总（5 维），▸ 展开明细——与 Files changed 同款折叠形态 */}
                      <button
                        type="button"
                        onClick={() => setGateDetailOpen(prev => !prev)}
                        aria-expanded={gateDetailOpen}
                        className="w-full flex items-center justify-between gap-3 text-[12px] cursor-pointer"
                      >
                        <span className="text-[#9a9aa2] flex items-center gap-1.5">
                          <ChevronDown
                            className={`w-3 h-3 text-[#5e636e] transition-transform ${gateDetailOpen ? 'rotate-180' : ''}`}
                          />
                          静态门禁校验
                        </span>
                        <span className="font-mono tabular-nums shrink-0">
                          <span className="text-[#27a66b]">{gateSummary.pass}/{gateSummary.total} PASS</span>
                          {gateSummary.warn > 0 && <span className="text-[#e59325]"> · {gateSummary.warn} WARN</span>}
                        </span>
                      </button>
                      {gateDetailOpen && (
                        <div className="space-y-1 pl-4">
                          {linkedLifecycle.validationResults.map(rule => (
                            <div key={rule.ruleId} className="flex items-center justify-between gap-2 text-[11px]">
                              <span className="text-[#9a9aa2] truncate" title={rule.details}>
                                {rule.ruleId} {rule.title}
                              </span>
                              <span
                                className={`font-mono shrink-0 ${
                                  rule.status === 'pass' ? 'text-[#27a66b]' : 'text-[#e59325]'
                                }`}
                              >
                                {rule.status === 'pass' ? 'PASS' : 'WARN'}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                      <div className="flex items-center justify-between gap-3 text-[12px]">
                        <span className="text-[#9a9aa2] flex items-center gap-1.5">
                          <Terminal className="w-3 h-3 text-[#5e636e]" />
                          沙箱冒烟
                        </span>
                        <span
                          className={`font-mono ${
                            linkedLifecycle.sandboxTest.status === 'passed' ? 'text-[#27a66b]' : 'text-[#9a9aa2]'
                          }`}
                        >
                          {linkedLifecycle.sandboxTest.status.toUpperCase()}
                          {linkedLifecycle.sandboxTest.durationSec
                            ? ` ${linkedLifecycle.sandboxTest.durationSec}s`
                            : ''}
                        </span>
                      </div>
                      {/* 门禁操作（原 checks tab 按钮收编） */}
                      <div className="flex items-center gap-1.5 pt-1">
                        <button
                          type="button"
                          onClick={() => runContractValidation(linkedLifecycle.id)}
                          className="linear-btn-ghost px-2 py-1 rounded-[5px] text-[11px] flex items-center gap-1 cursor-pointer border border-white/[0.08]"
                        >
                          <RefreshCw className="w-3 h-3" />
                          <span>重跑校验</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => runSandboxTest(linkedLifecycle.id)}
                          className="linear-btn-ghost px-2 py-1 rounded-[5px] text-[11px] flex items-center gap-1 cursor-pointer border border-white/[0.08]"
                        >
                          <Play className="w-3 h-3 text-[#7c87e6]" />
                          <span>沙箱冒烟</span>
                        </button>
                      </div>
                      {/* 终端回显（右栏紧凑形态，运行后可见） */}
                      {linkedLifecycle.sandboxTest.logSample?.length ? (
                        <div className="mt-1 p-2.5 bg-[#0e0f12] border border-white/[0.06] rounded-[6px] font-mono text-[10px] text-[#9a9aa2] space-y-0.5 max-h-32 overflow-y-auto">
                          {linkedLifecycle.sandboxTest.logSample.map((logLine, idx) => (
                            <div key={idx}>{logLine}</div>
                          ))}
                        </div>
                      ) : null}
                    </>
                  ) : (
                    /* 无 lifecycle 的 Inline 函数算子：CI fallback（原 checks tab fallback 三行收编） */
                    <>
                      {[
                        '静态类型与纯函数签名检查 (mypy / ruff)',
                        '容器化沙箱集成单测 (pytest · 3/3)',
                        'Zero-License 隔离与只读访问审计'
                      ].map(label => (
                        <div key={label} className="flex items-center justify-between gap-3 text-[12px]">
                          <span className="text-[#9a9aa2] truncate" title={label}>
                            {label}
                          </span>
                          <span className="font-mono text-[#27a66b] shrink-0">PASS</span>
                        </div>
                      ))}
                    </>
                  )}
                </div>
              </div>

              {/* 排查材料（平台级事实包——阻塞任务 + 直通失败介入记录，跨 PR 汇总，点击进入第四 tab） */}
              {materials.length > 0 && (
                <div className="border-t border-white/[0.06] pt-3">
                  <button
                    type="button"
                    onClick={() => setGateTab('materials')}
                    title="平台级排查事实包（跨 PR 汇总，非本 PR 数据），点击进入排查材料 tab"
                    className="w-full flex items-center justify-between gap-3 text-[12px] cursor-pointer group"
                  >
                    <span className="text-[#9a9aa2] flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 text-[#e59325]" />
                      排查材料
                    </span>
                    <span className="font-mono text-[#e59325] group-hover:text-[#e5e5ee] transition-colors">
                      {materials.length} 条待处理 ›
                    </span>
                  </button>
                </div>
              )}

            </div>
          </aside>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-[13px] text-[#5e636e]">
            侧栏选择 PR 查看变更与门禁详情
          </div>
        )}
      </div>

      ) : (
      /* ===== 门禁看板 tabs（IA-Design §6）===== */
      <div className="flex-1 min-h-0 overflow-y-auto px-8 py-5">
        {gateTab === 'materials' && (
          <div className="max-w-[860px] mx-auto space-y-3">
            <div className="flex items-baseline gap-2">
              <h2 className="text-[14px] font-medium text-[#e5e5ee]">排查材料</h2>
              <span className="text-[11px] text-[#5e636e]">
                Intake 汇聚现场日志与旧案，只摆事实不拍板，提交人类负责人处置
              </span>
            </div>
            {materials.length === 0 ? (
              <div className="rounded-[8px] border border-white/[0.06] px-4 py-3 text-[12px] text-[#5e636e]">
                当前没有待处置的排查材料。
              </div>
            ) : (
              <div className="divide-y divide-white/[0.05] rounded-[8px] border border-white/[0.07]">
                {materials.map(m => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setSelectedTaskId(m.taskId);
                      setActiveTab('my-issues');
                    }}
                    className="w-full px-4 py-3 text-left hover:bg-white/[0.03] transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[13px] font-medium text-[#e5e5ee]">{m.title}</span>
                      <span className="text-[11px] text-[#f2c94c] shrink-0">{m.statusLabel}</span>
                    </div>
                    <div className="text-[12px] text-[#9a9aa2] mt-1">{m.source}</div>
                  </button>
                ))}
              </div>
            )}

            {/* 检查项执行记录（▸，12-16 自门禁队列 tab 并入——同属事实包，来源 interventionRecords/defectTickets） */}
            <section className="space-y-2 pt-2">
              <div className="flex items-baseline gap-2">
                <h2 className="text-[14px] font-medium text-[#e5e5ee]">▸ 检查项执行记录</h2>
                <span className="text-[11px] text-[#5e636e]">自动门禁最近执行轨迹</span>
              </div>
              <div className="divide-y divide-white/[0.05] rounded-[8px] border border-white/[0.07]">
                {checkExecutions.map(e => (
                  <div key={e.id} className="px-4 py-2.5 flex items-center gap-3 text-[12px]">
                    <span
                      className={`px-1.5 py-0.5 rounded-[4px] text-[10px] font-mono shrink-0 ${
                        e.result === 'passed'
                          ? 'bg-[#4cb782]/20 text-[#4cb782]'
                          : 'bg-[#e5484d]/20 text-[#e5484d]'
                      }`}
                    >
                      {e.checkId}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-[#e5e5ee] truncate">{e.target}</div>
                      <div className="text-[11px] text-[#5e636e] truncate">{e.note}</div>
                    </div>
                    <span className="text-[11px] font-mono text-[#5e636e] shrink-0">{e.timeLabel}</span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}
      </div>
      )}
    </div>
  );
};