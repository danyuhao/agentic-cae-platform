import React, { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { DigitalTask, TaskCategory, TaskPriority, TaskStatus } from '../../types';
import {
  filterAndSortTasks,
  resolveLiveTaskExecution,
  TaskDelegateFilter,
  TaskGateFilter,
  TaskStatusTab,
  TaskTimeSort
} from '../../utils/taskUtils';
import {
  checkG1Signable,
  checkG2Approvable,
  gateWaitingLabel,
  ghRefLabel,
  ghShortLabel,
  isQuotaWarning,
  quotaPercent,
  reworkLimit,
  state7BadgeColor,
  state7Label
} from '../../utils/requirementUtils';
import {
  ArrowLeft,
  ArrowUpRight,
  Bot,
  Check,
  CheckCircle2,
  ChevronDown,
  Circle,
  CircleDot,
  Clock,
  CornerDownRight,
  ExternalLink,
  FileWarning,
  GitBranch,
  GitPullRequest,
  Layers,
  PackageCheck,
  Plus,
  Search,
  ShieldAlert,
  Sparkles,
  User,
  X
} from 'lucide-react';

/** 基线状态显示（IA-Design §3.3 头部徽章区） */
const BASELINE_META: Record<DigitalTask['baseline'], { label: string; tone: string }> = {
  none: { label: '无基线', tone: 'text-[#5e636e]' },
  provisional: { label: '准基线 · 待补签', tone: 'text-[#f2c94c]' },
  official: { label: '正式基线 · 已补签', tone: 'text-[#4cb782]' }
};

/** 仓侧 issue 评论流 mock（IA-Design §3.3：issue 即真实代码仓 issue，评论区双向同步） */
interface RepoComment {
  id: string;
  author: string;
  role: string;
  timeLabel: string;
  body: string;
  source: 'repo' | 'platform';
}

const REPO_COMMENTS: Record<string, RepoComment[]> = {
  'task-104': [
    {
      id: 'rc-104-1',
      author: 'Committer Li',
      role: 'committer',
      timeLabel: '20h ago',
      body: 'rt-001 容差带已确认为 ±2%，澄清关闭。等 G2 放行，正式基线已补签。',
      source: 'repo'
    },
    {
      id: 'rc-104-2',
      author: 'CAE Lead',
      role: '需求拍板',
      timeLabel: '6h ago',
      body: 'iv-002 的直通改动被 CHK-001 拦了一次，回滚后按检查项重提，已计入度量。',
      source: 'repo'
    }
  ],
  'task-103': [
    {
      id: 'rc-103-1',
      author: 'Committer Wang',
      role: 'committer',
      timeLabel: '2h ago',
      body: '准基线已在 ④ 阶段生成，补签后 G2 才放行。rt-003 的验收收紧如果确认，要退回待签重走 G1。',
      source: 'repo'
    }
  ],
  'task-102': [
    {
      id: 'rc-102-1',
      author: 'Intake',
      role: 'agent',
      timeLabel: '3h ago',
      body: '本需求由需求线索 lead-003（企业微信 · 航空气动部）转化，规格草案待收敛。rt-002 未关闭前 G1 不可签。',
      source: 'repo'
    }
  ]
};

const STATUS_META: Record<TaskStatus, { label: string; short: string }> = {
  backlog: { label: '待委派 Backlog', short: '待委派' },
  in_progress: { label: '执行中 In Progress', short: '执行中' },
  in_review: { label: '待验收 In Review', short: '待验收' },
  done: { label: '已完成 Done', short: '已完成' }
};

const CATEGORY_META: Record<TaskCategory, string> = {
  service_edit: '微服务编辑',
  workflow_edit: '工作流编排',
  simulation_run: '仿真执行',
  infra_ops: '平台运维'
};

const PRIORITY_META: Record<TaskPriority, { label: string; tone: string }> = {
  urgent: { label: 'Urgent', tone: 'text-[#e57373]' },
  high: { label: 'High', tone: 'text-[#e59325]' },
  medium: { label: 'Medium', tone: 'text-[#e5e5ee]' },
  low: { label: 'Low', tone: 'text-[#9a9aa2]' }
};

export const MyIssuesView: React.FC = () => {
  const {
    digitalTasks,
    digitalEmployees,
    workflows,
    modules,
    selectedTaskId,
    setSelectedTaskId,
    createDigitalTask,
    updateTaskStatus,
    delegateTaskToAgent,
    setActiveTab,
    setSelectedWorkflow,
    setSelectedModuleId,
    requirementTickets,
    defectTickets,
    interventionRecords,
    signTaskG1,
    approveTaskG2,
    rejectTaskG2,
    unblockTask,
    cancelTask,
    closeRequirementTicket,
    addRequirementTicket
  } = useApp();

  const [statusTab, setStatusTab] = useState<TaskStatusTab>('all');
  const [timeSort, setTimeSort] = useState<TaskTimeSort>('updated_desc');
  const [delegateFilter, setDelegateFilter] = useState<TaskDelegateFilter>('all');
  /** 门禁队列过滤（12-16 拍板：G1/G2 队列自 Review Gate 并入 Issues——state7 过滤） */
  const [gateFilter, setGateFilter] = useState<TaskGateFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [resourcesExpanded, setResourcesExpanded] = useState(true);

  // Create task inline drawer state
  const [isCreating, setIsCreating] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newCategory, setNewCategory] = useState<TaskCategory>('service_edit');
  const [newPriority, setNewPriority] = useState<TaskPriority>('medium');
  const [newAgentId, setNewAgentId] = useState<string>('agent-shim-builder');
  const [newDept, setNewDept] = useState<'ev-powertrain' | 'aero-research' | 'platform-core'>('ev-powertrain');
  const [formError, setFormError] = useState('');

  // 评论区本地状态（仓侧双向同步 mock：平台发表的评论标注来源并「回写仓侧」）
  const [commentDraft, setCommentDraft] = useState('');
  const [postedComments, setPostedComments] = useState<Array<RepoComment & { taskId: string }>>([]);

  // 侧栏「登记需求单」小表单（IA-Design §6：变更型从 issue 详情发起）
  const [isAddingTicket, setIsAddingTicket] = useState(false);
  const [ticketKind, setTicketKind] = useState<'clarify' | 'change'>('clarify');
  const [ticketTitle, setTicketTitle] = useState('');
  const [ticketAffects, setTicketAffects] = useState(false);

  const visibleTasks = useMemo(
    () =>
      filterAndSortTasks({
        tasks: digitalTasks,
        statusTab,
        timeSort,
        delegateFilter,
        searchQuery,
        gateFilter
      }),
    [digitalTasks, statusTab, timeSort, delegateFilter, searchQuery, gateFilter]
  );

  const counts = useMemo(
    () => ({
      all: digitalTasks.length,
      backlog: digitalTasks.filter(t => t.status === 'backlog').length,
      in_progress: digitalTasks.filter(t => t.status === 'in_progress').length,
      in_review: digitalTasks.filter(t => t.status === 'in_review').length,
      done: digitalTasks.filter(t => t.status === 'done').length,
      g1: digitalTasks.filter(t => t.state7 === 'pending-sign').length,
      g2: digitalTasks.filter(t => t.state7 === 'pending-approval').length
    }),
    [digitalTasks]
  );

  const selectedTask = useMemo(
    () => digitalTasks.find(t => t.id === selectedTaskId) || null,
    [digitalTasks, selectedTaskId]
  );

  const renderStatusIcon = (status: TaskStatus) => {
    if (status === 'done') {
      return <CheckCircle2 className="w-[15px] h-[15px] text-[#5e6ad2] shrink-0" strokeWidth={1.75} />;
    }
    if (status === 'in_review') {
      return <CircleDot className="w-[15px] h-[15px] text-[#27a66b] shrink-0" strokeWidth={1.75} />;
    }
    if (status === 'in_progress') {
      return (
        <span
          className="w-[15px] h-[15px] rounded-full border-[1.75px] border-[#e59325] flex items-center justify-center shrink-0"
          aria-hidden="true"
        >
          <span className="w-[7px] h-[7px] rounded-full bg-[#e59325]" />
        </span>
      );
    }
    return <Circle className="w-[15px] h-[15px] text-[#9a9aa2] shrink-0" strokeWidth={1.5} />;
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) {
      setFormError('请输入明确的任务标题');
      return;
    }
    const deptLabel =
      newDept === 'ev-powertrain'
        ? '电驱与三电部'
        : newDept === 'aero-research'
        ? '航空气动部'
        : '平台治理核心';

    const created = createDigitalTask({
      title: newTitle.trim(),
      description: newDesc.trim(),
      category: newCategory,
      priority: newPriority,
      delegateAgentId: newAgentId || null,
      departmentId: newDept,
      departmentLabel: deptLabel,
      moduleId:
        newDept === 'ev-powertrain'
          ? 'DriveMotor-Model-800V'
          : newDept === 'aero-research'
          ? 'AeroFoil-NACA0012'
          : undefined,
      linkedWorkflowId: newCategory === 'simulation_run' || newCategory === 'workflow_edit' ? 'wf-motor-thermal-stress' : undefined
    });

    setNewTitle('');
    setNewDesc('');
    setFormError('');
    setIsCreating(false);
    setSelectedTaskId(created.id);
  };

  const jumpToLinkedSession = (task: DigitalTask) => {
    if (task.linkedWorkflowId) {
      const wf = workflows.find(w => w.id === task.linkedWorkflowId);
      if (wf) setSelectedWorkflow(wf);
      setActiveTab('workflows');
      return;
    }
    if (task.linkedServiceId) {
      setActiveTab('service-lifecycle');
      return;
    }
    if (task.moduleId) {
      const mod = modules.find(m => m.id === task.moduleId);
      if (mod) {
        setSelectedModuleId(mod.id);
        setActiveTab('module-view');
        return;
      }
    }
    setActiveTab('workflows');
  };

  // =========================================================================
  // DETAIL VIEW (Modeled after Linear + Devin / Agent Session detail layout)
  // =========================================================================
  if (selectedTask) {
    const delegateAgent = digitalEmployees.find(a => a.id === selectedTask.delegateAgentId) || null;
    const liveExec = resolveLiveTaskExecution(selectedTask, workflows);
    const linkedMod = modules.find(m => m.id === selectedTask.moduleId);

    // ===== 需求线派生数据（IA-Design §3：七态 / 门禁前置 / 配额 / 三类单据）=====
    const taskTickets = requirementTickets.filter(t => t.taskId === selectedTask.id);
    const taskDefects = defectTickets.filter(d => d.taskId === selectedTask.id);
    const taskInterventions = interventionRecords.filter(i => i.taskId === selectedTask.id);
    const g1Check = checkG1Signable(requirementTickets, selectedTask.id);
    const g2Check = checkG2Approvable(selectedTask.baseline);
    const quotaPct = quotaPercent(selectedTask.quota);
    const quotaWarn = isQuotaWarning(selectedTask.quota);
    const waitingLabel = gateWaitingLabel(selectedTask.state7);
    const taskComments: RepoComment[] = [
      ...(REPO_COMMENTS[selectedTask.id] || []),
      ...postedComments.filter(c => c.taskId === selectedTask.id)
    ];

    // 发表评论 → 回写代码仓 issue（mock，带来源标注）
    const postComment = (e: React.FormEvent) => {
      e.preventDefault();
      const body = commentDraft.trim();
      if (!body) return;
      setPostedComments(prev => [
        ...prev,
        {
          id: `pc-${Date.now()}`,
          taskId: selectedTask.id,
          author: 'CAE Lead',
          role: '需求拍板',
          timeLabel: 'just now',
          body,
          source: 'platform'
        }
      ]);
      setCommentDraft('');
    };

    // 登记需求单（变更型影响验收 → AppContext 内退回待签重走 G1）
    const submitTicket = () => {
      const title = ticketTitle.trim();
      if (!title) return;
      addRequirementTicket({
        kind: ticketKind,
        taskId: selectedTask.id,
        title,
        detail: '',
        ...(ticketKind === 'change' ? { affectsAcceptance: ticketAffects } : {})
      });
      setTicketTitle('');
      setTicketAffects(false);
      setIsAddingTicket(false);
    };

    return (
      <div className="flex-1 min-h-0 flex flex-col bg-[#13131c]">
        {/* Top Breadcrumb Bar */}
        <div className="h-11 px-6 border-b border-white/[0.06] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setSelectedTaskId(null)}
              className="flex items-center gap-1.5 text-[13px] text-[#9a9aa2] hover:text-[#e5e5ee] transition-colors cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>My Issues</span>
            </button>
            <span className="text-[#5e636e]">›</span>
            <a
              href={selectedTask.github.url}
              target="_blank"
              rel="noreferrer"
              className="font-mono text-[12px] text-[#9a9aa2] hover:text-[#8b95e8] shrink-0 flex items-center gap-1 transition-colors"
            >
              {ghRefLabel(selectedTask.github)}
              <ExternalLink className="w-3 h-3" />
            </a>
            <span className="text-[13px] text-[#e5e5ee] truncate">{selectedTask.title}</span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => jumpToLinkedSession(selectedTask)}
              className="px-2.5 py-1 rounded-[6px] bg-white/[0.05] hover:bg-white/[0.09] text-[12px] text-[#e5e5ee] hover:text-[#e5e5ee] flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <span>打开关联工作区</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Two-Column Body: Left Execution & Timeline | Right Properties Inspector */}
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
          {/* Left Main Content */}
          <div className="flex-1 overflow-y-auto px-8 lg:px-14 py-9">
            <div className="max-w-[780px] space-y-9">
              {/* Title + Description */}
              <div className="space-y-3">
                <h1 className="text-[24px] font-medium text-[#e5e5ee] tracking-tight leading-snug">
                  {selectedTask.title}
                </h1>
                <p className="text-[15px] text-[#e5e5ee]/85 leading-relaxed">
                  {selectedTask.description}
                </p>
              </div>

              {/* 需求卡头部徽章区（IA-Design §3.3：七态 / 分级 / 轮次 / 配额 / 基线） */}
              <section className="rounded-[8px] border border-white/[0.07] bg-[#191a23]/70 px-4 py-3.5 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[5px] bg-white/[0.04] border border-white/[0.06] text-[12px] text-[#e5e5ee]">
                    <span
                      className="w-1.5 h-1.5 rounded-full"
                      style={{ backgroundColor: state7BadgeColor(selectedTask.state7) }}
                    />
                    {state7Label(selectedTask.state7)}
                  </span>
                  <span className="px-2 py-0.5 rounded-[5px] bg-white/[0.04] border border-white/[0.06] text-[12px] text-[#9a9aa2]">
                    {selectedTask.tier === 'light' ? '轻量迭代' : '核心组件'}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-[5px] bg-white/[0.04] border border-white/[0.06] text-[12px] ${
                      selectedTask.reworkCount >= reworkLimit(selectedTask.tier)
                        ? 'text-[#e5484d]'
                        : 'text-[#9a9aa2]'
                    }`}
                  >
                    返工 {selectedTask.reworkCount}/{reworkLimit(selectedTask.tier)} 轮
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-[5px] bg-white/[0.04] border border-white/[0.06] text-[12px] ${BASELINE_META[selectedTask.baseline].tone}`}
                  >
                    {BASELINE_META[selectedTask.baseline].label}
                  </span>
                </div>

                {/* 配额进度（80% 预警线） */}
                <div className="space-y-2">
                  <div className="flex items-center gap-3 text-[12px]">
                    <span className="text-[#5e636e] w-14 shrink-0">机时配额</span>
                    <div className="flex-1 h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                      <div
                        className={`h-full ${quotaWarn ? 'bg-[#f2994a]' : 'bg-[#5e6ad2]'}`}
                        style={{ width: `${Math.min(quotaPct.machine, 100)}%` }}
                      />
                    </div>
                    <span className="font-mono tabular-nums text-[#9a9aa2] shrink-0">
                      {selectedTask.quota.usedMachineHours}/{selectedTask.quota.machineHours}h · {quotaPct.machine}%
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-[12px]">
                    <span className="text-[#5e636e] w-14 shrink-0">Token 配额</span>
                    <div className="flex-1 h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                      <div
                        className={`h-full ${quotaWarn ? 'bg-[#f2994a]' : 'bg-[#5e6ad2]'}`}
                        style={{ width: `${Math.min(quotaPct.token, 100)}%` }}
                      />
                    </div>
                    <span className="font-mono tabular-nums text-[#9a9aa2] shrink-0">
                      {(selectedTask.quota.usedTokens / 10000).toFixed(1)}/
                      {(selectedTask.quota.tokens / 10000).toFixed(1)}万 · {quotaPct.token}%
                    </span>
                  </div>
                  {quotaWarn && (
                    <div className="flex items-center gap-1.5 text-[12px] text-[#f2994a]">
                      <ShieldAlert className="w-3.5 h-3.5" />
                      <span>配额已达 80% 预警线，Intake 与执行 agent 已收到小额追加评估通知</span>
                    </div>
                  )}
                </div>
              </section>

              {/* 门禁等待指示（Devin 等待形态，IA-Design §3.4：人可在本处或 Inbox 决策点处理） */}
              {waitingLabel && (
                <section className="rounded-[8px] border border-[#f2c94c]/25 bg-[#f2c94c]/[0.045] px-4 py-3.5 space-y-2.5">
                  <div className="flex items-center gap-2 text-[13px]">
                    <Clock className="w-3.5 h-3.5 text-[#f2c94c]" />
                    <span className="font-medium text-[#f2c94c]">{waitingLabel}</span>
                    <span className="text-[12px] text-[#9a9aa2]">· agent 等待下一步指示</span>
                  </div>
                  {selectedTask.state7 === 'pending-sign' && !g1Check.ok && (
                    <div className="flex items-center gap-1.5 text-[12px] text-[#9a9aa2]">
                      <FileWarning className="w-3.5 h-3.5 text-[#f2c94c]" />
                      <span>{g1Check.reasons.join('；')}，关闭后才能签字</span>
                    </div>
                  )}
                  {selectedTask.state7 === 'pending-approval' && !g2Check.ok && (
                    <div className="flex items-center gap-1.5 text-[12px] text-[#9a9aa2]">
                      <FileWarning className="w-3.5 h-3.5 text-[#f2c94c]" />
                      <span>{g2Check.reasons.join('；')}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2 pt-0.5">
                    {selectedTask.state7 === 'pending-sign' && (
                      <>
                        <button
                          type="button"
                          onClick={() => signTaskG1(selectedTask.id)}
                          disabled={!g1Check.ok}
                          className="linear-btn-primary px-3 py-1 rounded-[6px] text-[12px] font-medium cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          G1 需求签字
                        </button>
                        <button
                          type="button"
                          onClick={() => cancelTask(selectedTask.id)}
                          className="linear-btn-ghost px-3 py-1 rounded-[6px] text-[12px] cursor-pointer"
                        >
                          终止需求
                        </button>
                      </>
                    )}
                    {selectedTask.state7 === 'pending-approval' && (
                      <>
                        <button
                          type="button"
                          onClick={() => approveTaskG2(selectedTask.id)}
                          disabled={!g2Check.ok}
                          className="linear-btn-primary px-3 py-1 rounded-[6px] text-[12px] font-medium cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          G2 发布放行
                        </button>
                        <button
                          type="button"
                          onClick={() => rejectTaskG2(selectedTask.id)}
                          className="linear-btn-secondary px-3 py-1 rounded-[6px] text-[12px] cursor-pointer"
                        >
                          G2 退回返工
                        </button>
                      </>
                    )}
                  </div>
                </section>
              )}

              {/* 阻塞态处理（核心任务须人解除，轻量由 Intake 重置，IA-Design §4 状态机） */}
              {selectedTask.state7 === 'blocked' && (
                <section className="rounded-[8px] border border-[#e5484d]/25 bg-[#e5484d]/[0.045] px-4 py-3.5 space-y-2.5">
                  <div className="flex items-center gap-2 text-[13px]">
                    <ShieldAlert className="w-3.5 h-3.5 text-[#e5484d]" />
                    <span className="font-medium text-[#e5484d]">任务阻塞</span>
                    <span className="text-[12px] text-[#9a9aa2]">
                      返工超限或配额耗尽 · 已生成排查材料上报
                    </span>
                  </div>
                  <div className="flex items-center gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() => unblockTask(selectedTask.id)}
                      className="linear-btn-primary px-3 py-1 rounded-[6px] text-[12px] font-medium cursor-pointer"
                    >
                      {selectedTask.tier === 'core' ? '人类负责人解除阻塞' : 'Intake 重置轮次'}
                    </button>
                    <button
                      type="button"
                      onClick={() => cancelTask(selectedTask.id)}
                      className="linear-btn-ghost px-3 py-1 rounded-[6px] text-[12px] cursor-pointer"
                    >
                      终止需求
                    </button>
                  </div>
                </section>
              )}

              {/* Resources Section (Matches Linear Devin Session row) */}
              <section className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setResourcesExpanded(prev => !prev)}
                    className="flex items-center gap-1.5 text-[13px] font-medium text-[#9a9aa2] hover:text-[#e5e5ee] cursor-pointer transition-colors"
                  >
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform ${
                        resourcesExpanded ? '' : '-rotate-90'
                      }`}
                    />
                    <span>Resources</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => jumpToLinkedSession(selectedTask)}
                    className="w-6 h-6 rounded-full hover:bg-white/[0.08] flex items-center justify-center text-[#9a9aa2] hover:text-[#e5e5ee] transition-colors cursor-pointer"
                    title="打开关联工程画布"
                    aria-label="打开关联工程画布"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                {resourcesExpanded && (
                  <button
                    type="button"
                    onClick={() => jumpToLinkedSession(selectedTask)}
                    className="w-full px-2 -mx-2 py-2.5 border-y border-white/[0.06] hover:bg-white/[0.035] flex items-center justify-between gap-3 transition-colors cursor-pointer text-left"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-5 h-5 rounded-full bg-white/[0.06] flex items-center justify-center text-[#8b95e8] shrink-0">
                        <Bot className="w-3 h-3" strokeWidth={1.75} />
                      </span>
                      <span className="text-[13px] font-medium text-[#e5e5ee] truncate">
                        {selectedTask.sessionTitle}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-[12px] text-[#9a9aa2] font-mono">
                        {selectedTask.updatedLabel}
                      </span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-[#9a9aa2]" />
                    </div>
                  </button>
                )}
              </section>

            {/* Activity Section with Embedded Running Progress Card */}
            <section className="space-y-5 pt-4 border-t border-white/[0.06]">
              <div className="flex items-center justify-between">
                <h2 className="text-[15px] font-medium text-[#e5e5ee]">Activity</h2>
                <span className="text-[12px] text-[#9a9aa2]">
                  {delegateAgent ? `数字员工 ${delegateAgent.name} 协同中` : '等待分派数字员工'}
                </span>
              </div>

              {/* Chronological Log Entries */}
              <div className="space-y-3">
                {selectedTask.activities.map(act => (
                  <div key={act.id} className="flex items-start gap-2.5 text-[13px]">
                    <span
                      className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${
                        act.actorType === 'agent'
                          ? 'bg-[#5e6ad2]'
                          : act.actorType === 'human'
                          ? 'bg-[#9a9aa2]'
                          : 'bg-[#27a66b]'
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <span className="text-[#e5e5ee] font-medium">{act.actor}</span>{' '}
                      <span className="text-[#9a9aa2]">{act.action}</span>{' '}
                      <span className="text-[#5e636e] text-[12px] ml-1">· {act.timestampLabel}</span>
                      {act.detail && (
                        <div className="text-[12px] text-[#9a9aa2] mt-0.5">{act.detail}</div>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Embedded Execution Progress Card (Strict: Running progress ONLY lives inside detail view!) */}
              <div
                data-testid="task-detail-execution-card"
                className="rounded-[8px] bg-[#191a23]/70 border border-white/[0.07] overflow-hidden"
              >
                <div className="px-4 py-2.5 border-b border-white/[0.06] flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-[13px]">
                    <Bot className="w-4 h-4 text-[#8b95e8]" strokeWidth={1.6} />
                    <span className="font-medium text-[#e5e5ee]">
                      {delegateAgent ? delegateAgent.name : 'Unassigned'}
                    </span>
                    <span className="text-[#9a9aa2] text-[12px]">
                      started by {selectedTask.ownerName}
                    </span>
                  </div>
                  <span className="text-[12px] font-mono tabular-nums text-[#9a9aa2]">
                    {liveExec.sessionState === 'running'
                      ? `Running · ${liveExec.progress}%`
                      : liveExec.sessionState === 'finished'
                      ? 'Finished · 100%'
                      : 'Waiting'}
                  </span>
                </div>

                <div className="px-4 py-3.5 space-y-3">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-2 min-w-0 text-[13px]">
                      <Sparkles className="w-3.5 h-3.5 text-[#9a9aa2] shrink-0" />
                      <span className="text-[#e5e5ee] truncate">{liveExec.summary}</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => jumpToLinkedSession(selectedTask)}
                      className="text-[12px] text-[#9a9aa2] hover:text-[#e5e5ee] flex items-center gap-1 cursor-pointer shrink-0 transition-colors"
                    >
                      <span>查看运行现场</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Clean Hairline Progress Bar (Detail Only) */}
                  <div className="h-1.5 w-full rounded-full bg-white/[0.06] overflow-hidden">
                    <div
                      className={`h-full transition-all duration-[350ms] ${
                        liveExec.sessionState === 'finished'
                          ? 'bg-[#27a66b]'
                          : 'bg-[#5e6ad2]'
                      }`}
                      style={{ width: `${liveExec.progress}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Digital Employee Structured Plan Steps */}
              <div className="pt-4 border-t border-white/[0.06] space-y-3">
                <div className="flex items-center justify-between text-[12px] text-[#9a9aa2]">
                  <span className="font-medium text-[#e5e5ee]">
                    {delegateAgent ? `${delegateAgent.name} 执行计划` : '任务执行步骤清单'}
                  </span>
                  <span className="font-mono tabular-nums">
                    {selectedTask.agentPlanSteps.filter(s => s.done).length}/
                    {selectedTask.agentPlanSteps.length}
                  </span>
                </div>
                <div className="space-y-2">
                  {selectedTask.agentPlanSteps.map((step, idx) => (
                    <div key={idx} className="flex items-center gap-2.5 text-[13px]">
                      <span
                        className={`w-4 h-4 rounded flex items-center justify-center shrink-0 ${
                          step.done
                            ? 'bg-[#5e6ad2]/20 text-[#8b95e8]'
                            : 'border border-white/[0.14] text-transparent'
                        }`}
                      >
                        <Check className="w-2.5 h-2.5" />
                      </span>
                      <span className={step.done ? 'text-[#9a9aa2] line-through' : 'text-[#e5e5ee]'}>
                        {step.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </section>

              {/* 评论区：仓侧 issue 原生评论流双向同步（IA-Design §3.3，mock） */}
              <section className="space-y-4 pt-4 border-t border-white/[0.06]">
                <div className="flex items-center justify-between">
                  <h2 className="text-[15px] font-medium text-[#e5e5ee]">评论区</h2>
                  <span className="text-[12px] text-[#9a9aa2] flex items-center gap-1">
                    <GitPullRequest className="w-3 h-3" />
                    与 {ghRefLabel(selectedTask.github)} 双向同步
                  </span>
                </div>

                <div className="space-y-3">
                  {taskComments.length === 0 && (
                    <div className="text-[12px] text-[#5e636e]">
                      暂无评论，平台发表的评论将回写代码仓 issue。
                    </div>
                  )}
                  {taskComments.map(c => (
                    <div key={c.id} className="flex items-start gap-2.5">
                      <span className="w-6 h-6 rounded-full bg-white/[0.075] flex items-center justify-center text-[11px] text-[#e5e5ee] shrink-0">
                        {c.author.slice(0, 1)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 text-[12px] flex-wrap">
                          <span className="text-[#e5e5ee] font-medium">{c.author}</span>
                          <span className="px-1.5 py-0.5 rounded-[4px] bg-white/[0.04] text-[10px] text-[#9a9aa2]">
                            {c.role}
                          </span>
                          <span className="text-[#5e636e]">{c.timeLabel}</span>
                          <span
                            className={`text-[10px] ${c.source === 'platform' ? 'text-[#8b95e8]' : 'text-[#5e636e]'}`}
                          >
                            {c.source === 'platform' ? '来自平台 · 已回写仓侧' : '仓侧'}
                          </span>
                        </div>
                        <p className="text-[13px] text-[#e5e5ee]/85 mt-0.5">{c.body}</p>
                      </div>
                    </div>
                  ))}
                </div>

                <form onSubmit={postComment} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={commentDraft}
                    onChange={e => setCommentDraft(e.target.value)}
                    placeholder={`评论将回写至 ${ghRefLabel(selectedTask.github)}…`}
                    aria-label="发表评论"
                    className="flex-1 bg-[#191a23] border border-white/[0.08] rounded-[6px] px-3 py-1.5 text-[13px] text-[#e5e5ee] placeholder-[#5e636e] focus:outline-none focus:border-[#5e6ad2]"
                  />
                  <button
                    type="submit"
                    className="linear-btn-secondary px-3 py-1.5 rounded-[6px] text-[12px] cursor-pointer shrink-0"
                  >
                    发表评论（回写仓侧）
                  </button>
                </form>
              </section>
            </div>
          </div>

          {/* Right Properties Inspector Rail (Linear style) */}
          <aside
            aria-label="任务属性侧栏"
            className="w-full lg:w-[300px] border-t lg:border-t-0 lg:border-l border-white/[0.06] bg-[#13131c] px-5 py-6 space-y-6 shrink-0 overflow-y-auto"
          >
            <div className="text-[12px] font-medium text-[#9a9aa2]">Properties</div>

            {/* Status */}
            <div className="space-y-1.5">
              <label
                htmlFor="task-status-select"
                className="block text-[11px] text-[#5e636e]"
              >
                Status
              </label>
              <div className="flex items-center gap-2">
                {renderStatusIcon(selectedTask.status)}
                <select
                  id="task-status-select"
                  value={selectedTask.status}
                  onChange={e => updateTaskStatus(selectedTask.id, e.target.value as TaskStatus)}
                  className="flex-1 bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.06] rounded-[6px] px-2.5 py-1.5 text-[13px] text-[#e5e5ee] focus:outline-none cursor-pointer"
                >
                  <option value="backlog" className="bg-[#191a23]">待委派 Backlog</option>
                  <option value="in_progress" className="bg-[#191a23]">执行中 In Progress</option>
                  <option value="in_review" className="bg-[#191a23]">待验收 In Review</option>
                  <option value="done" className="bg-[#191a23]">已完成 Done</option>
                </select>
              </div>
            </div>

            {/* Priority */}
            <div className="space-y-1">
              <div className="text-[11px] text-[#5e636e]">Priority</div>
              <div className={`text-[13px] font-medium ${PRIORITY_META[selectedTask.priority].tone}`}>
                {PRIORITY_META[selectedTask.priority].label}
              </div>
            </div>

            {/* Owner -> Digital Employee Delegate Tree */}
            <div className="space-y-2">
              <div className="text-[11px] text-[#5e636e]">Owner &amp; Delegate</div>
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-[13px] text-[#e5e5ee]">
                  <span className="w-5 h-5 rounded-full bg-white/[0.075] flex items-center justify-center text-[11px] text-[#e5e5ee]">
                    <User className="w-3 h-3" />
                  </span>
                  <span>{selectedTask.ownerName}</span>
                </div>

                <div className="flex items-center gap-2 pl-2 min-w-0">
                  <CornerDownRight className="w-3.5 h-3.5 text-[#5e636e] shrink-0" />
                  <select
                    aria-label="委派数字员工"
                    value={selectedTask.delegateAgentId || ''}
                    onChange={e => delegateTaskToAgent(selectedTask.id, e.target.value || null)}
                    className="min-w-0 flex-1 w-full bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.06] rounded-[6px] px-2 py-1 text-[13px] text-[#e5e5ee] focus:outline-none cursor-pointer truncate"
                  >
                    <option value="" className="bg-[#191a23]">未委派 (Unassigned)</option>
                    {digitalEmployees.map(agent => (
                      <option key={agent.id} value={agent.id} className="bg-[#191a23]">
                        {agent.name} · {agent.roleTitle.replace('数字员工', '')}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Labels */}
            <div className="space-y-1.5">
              <div className="text-[11px] text-[#5e636e]">Labels</div>
              <div className="flex flex-wrap gap-1.5">
                {selectedTask.labels.map(label => (
                  <span
                    key={label}
                    className="px-2 py-0.5 rounded-[5px] bg-white/[0.04] border border-white/[0.06] text-[12px] text-[#e5e5ee]"
                  >
                    {label}
                  </span>
                ))}
              </div>
            </div>

            {/* 三类单据（IA-Design §3.3 侧栏：需求单 / 缺陷单 / 介入记录） */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <div className="text-[11px] text-[#5e636e]">需求单 ({taskTickets.length})</div>
                <button
                  type="button"
                  onClick={() => setIsAddingTicket(prev => !prev)}
                  className="text-[11px] text-[#9a9aa2] hover:text-[#e5e5ee] flex items-center gap-0.5 cursor-pointer transition-colors"
                >
                  <Plus className="w-3 h-3" />
                  登记
                </button>
              </div>

              {isAddingTicket && (
                <div className="rounded-[6px] border border-white/[0.08] p-2 space-y-1.5 bg-white/[0.02]">
                  <div className="flex items-center gap-1">
                    {(['clarify', 'change'] as const).map(k => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => setTicketKind(k)}
                        className={`px-2 py-0.5 rounded-[4px] text-[11px] cursor-pointer transition-colors ${
                          ticketKind === k
                            ? 'bg-white/[0.1] text-[#e5e5ee]'
                            : 'text-[#9a9aa2] hover:text-[#e5e5ee]'
                        }`}
                      >
                        {k === 'clarify' ? '澄清' : '变更'}
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    value={ticketTitle}
                    onChange={e => setTicketTitle(e.target.value)}
                    placeholder="一句话说明要点"
                    aria-label="需求单标题"
                    className="w-full bg-[#191a23] border border-white/[0.08] rounded-[5px] px-2 py-1 text-[12px] text-[#e5e5ee] placeholder-[#5e636e] focus:outline-none"
                  />
                  {ticketKind === 'change' && (
                    <label className="flex items-center gap-1.5 text-[11px] text-[#9a9aa2] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={ticketAffects}
                        onChange={e => setTicketAffects(e.target.checked)}
                      />
                      影响验收标准（退回待签重走 G1）
                    </label>
                  )}
                  <button
                    type="button"
                    onClick={submitTicket}
                    className="linear-btn-primary px-2.5 py-1 rounded-[5px] text-[11px] cursor-pointer"
                  >
                    提交登记
                  </button>
                </div>
              )}

              {taskTickets.map(t => (
                <div key={t.id} className="flex items-start gap-2 text-[12px]">
                  <span
                    className={`px-1.5 py-0.5 rounded-[4px] text-[10px] shrink-0 ${
                      t.kind === 'clarify'
                        ? 'bg-[#5e6ad2]/20 text-[#8b95e8]'
                        : 'bg-[#f2994a]/20 text-[#f2994a]'
                    }`}
                  >
                    {t.kind === 'clarify' ? '澄清' : '变更'}
                  </span>
                  <div className="min-w-0 flex-1">
                    <span className="text-[#e5e5ee]">{t.title}</span>
                    {t.status === 'closed' && <span className="text-[#5e636e] ml-1.5">已关闭</span>}
                  </div>
                  {t.status === 'open' && (
                    <button
                      type="button"
                      onClick={() => closeRequirementTicket(t.id)}
                      title="关闭需求单"
                      aria-label="关闭需求单"
                      className="text-[#5e636e] hover:text-[#e5e5ee] cursor-pointer shrink-0 transition-colors"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            {/* 缺陷单 */}
            {taskDefects.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[11px] text-[#5e636e]">缺陷单 ({taskDefects.length})</div>
                {taskDefects.map(d => (
                  <div key={d.id} className="text-[12px] space-y-0.5">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`px-1.5 py-0.5 rounded-[4px] text-[10px] font-medium shrink-0 ${
                          d.severity === 'P0' || d.severity === 'P1'
                            ? 'bg-[#e5484d]/20 text-[#e5484d]'
                            : 'bg-[#f2994a]/20 text-[#f2994a]'
                        }`}
                      >
                        {d.severity}
                      </span>
                      <span className="text-[#e5e5ee] truncate">{d.summary}</span>
                    </div>
                    <div className="text-[11px] text-[#5e636e]">
                      返工 {d.reworkCount} 轮 · {d.status === 'open' ? '未修复' : '已修复'}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* 介入记录（含 baseVersion 乐观锁与门禁结果） */}
            {taskInterventions.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[11px] text-[#5e636e]">介入记录 ({taskInterventions.length})</div>
                {taskInterventions.map(iv => (
                  <div key={iv.id} className="text-[12px] space-y-0.5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className={`px-1.5 py-0.5 rounded-[4px] text-[10px] shrink-0 ${
                          iv.kind === 'correction'
                            ? 'bg-[#5e6ad2]/20 text-[#8b95e8]'
                            : 'bg-[#f2c94c]/20 text-[#f2c94c]'
                        }`}
                      >
                        {iv.kind === 'correction' ? '纠错' : '改判'}
                      </span>
                      <span className="font-mono text-[11px] text-[#9a9aa2]">base={iv.baseVersion}</span>
                      {iv.gateResult && (
                        <span
                          className={`text-[10px] ${
                            iv.gateResult === 'passed' ? 'text-[#4cb782]' : 'text-[#e5484d]'
                          }`}
                        >
                          门禁{iv.gateResult === 'passed' ? '通过' : '失败'}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-[#9a9aa2]">{iv.note}</div>
                  </div>
                ))}
              </div>
            )}

            {/* Department & Module */}
            <div className="space-y-1.5">
              <div className="text-[11px] text-[#5e636e]">Department / Module</div>
              <div className="text-[13px] text-[#e5e5ee]">{selectedTask.departmentLabel}</div>
              {linkedMod && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedModuleId(linkedMod.id);
                    setActiveTab('module-view');
                  }}
                  className="text-[12px] text-[#8b95e8] hover:text-[#e5e5ee] flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>{linkedMod.id}</span>
                </button>
              )}
            </div>

            {/* Related Tasks */}
            {selectedTask.relatedTaskCodes && selectedTask.relatedTaskCodes.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[11px] text-[#5e636e]">Related</div>
                <div className="space-y-1">
                  {selectedTask.relatedTaskCodes.map(code => {
                    const rel = digitalTasks.find(t => t.code === code);
                    if (!rel) return null;
                    return (
                      <button
                        key={code}
                        type="button"
                        onClick={() => setSelectedTaskId(rel.id)}
                        className="w-full text-left px-2 py-1.5 rounded-[6px] hover:bg-white/[0.05] flex items-center gap-2 text-[12px] text-[#9a9aa2] hover:text-[#e5e5ee] cursor-pointer transition-colors"
                      >
                        {renderStatusIcon(rel.status)}
                        <span className="font-mono shrink-0">{rel.code}</span>
                        <span className="truncate">{rel.title}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </aside>
        </div>
      </div>
    );
  }

  // =========================================================================
  // LIST VIEW (Linear Issues Clean Table — ZERO progress bars on rows!)
  // =========================================================================
  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#13131c]">
      {/* Full-bleed two-row header (Linear my-issues spec): Row1 = title left + primary action right; Row2 = pill tabs left + filter controls right. No max-w centering — content spans full width. */}
      <div className="px-6 pt-3 pb-3 border-b border-white/[0.06] shrink-0 space-y-3">
        <div className="flex items-center justify-between gap-4">
          <span className="text-[13px] font-medium text-[#e5e5ee]">My Issues</span>
          <button
            type="button"
            onClick={() => setIsCreating(prev => !prev)}
            className="linear-btn-primary px-3 py-1 rounded-[6px] text-[12px] font-medium flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>分发新任务</span>
          </button>
        </div>

        <div className="flex items-center justify-between gap-4">
          <div role="tablist" aria-label="任务状态过滤" className="flex items-center gap-1 text-[13px] overflow-x-auto">
            {(
              [
                { id: 'all', label: `全部 (${counts.all})` },
                { id: 'backlog', label: `待委派 (${counts.backlog})` },
                { id: 'in_progress', label: `执行中 (${counts.in_progress})` },
                { id: 'in_review', label: `待验收 (${counts.in_review})` },
                { id: 'done', label: `已完成 (${counts.done})` }
              ] as const
            ).map(tab => (
              <button
                key={tab.id}
                role="tab"
                aria-selected={statusTab === tab.id}
                type="button"
                onClick={() => setStatusTab(tab.id)}
                className={`px-3 py-1 rounded-full transition-colors cursor-pointer whitespace-nowrap ${
                  statusTab === tab.id
                    ? 'bg-white/[0.075] text-[#e5e5ee] font-medium'
                    : 'text-[#9a9aa2] hover:text-[#e5e5ee]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Search */}
            <div className="relative hidden md:block">
              <Search className="w-3.5 h-3.5 text-[#5e636e] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="筛选任务编号或标题..."
                aria-label="筛选任务"
                className="w-36 bg-white/[0.03] border border-white/[0.07] rounded-[6px] pl-7 pr-2.5 py-1 text-[12px] text-[#e5e5ee] placeholder-[#5e636e] focus:outline-none focus:border-white/[0.15]"
              />
            </div>

            {/* Time Sort / Window Dropdown */}
            <div className="hidden lg:flex items-center gap-1.5 bg-white/[0.03] border border-white/[0.07] rounded-[6px] px-2 py-1">
              <Clock className="w-3.5 h-3.5 text-[#9a9aa2]" />
              <select
                aria-label="按时间排序或时间窗口筛选"
                value={timeSort}
                onChange={e => setTimeSort(e.target.value as TaskTimeSort)}
                className="bg-transparent text-[12px] text-[#e5e5ee] focus:outline-none cursor-pointer"
              >
                <option value="updated_desc" className="bg-[#191a23]">最近更新优先</option>
                <option value="created_desc" className="bg-[#191a23]">创建时间由近及远</option>
                <option value="last_24h" className="bg-[#191a23]">近 24 小时</option>
                <option value="last_7d" className="bg-[#191a23]">近 7 天</option>
              </select>
            </div>

            {/* Delegate Filter */}
            <select
              aria-label="按数字员工委派筛选"
              value={delegateFilter}
              onChange={e => setDelegateFilter(e.target.value as TaskDelegateFilter)}
              className="hidden lg:block bg-white/[0.03] border border-white/[0.07] rounded-[6px] px-2.5 py-1 text-[12px] text-[#e5e5ee] focus:outline-none cursor-pointer"
            >
              <option value="all" className="bg-[#191a23]">全部任务归属</option>
              <option value="delegated" className="bg-[#191a23]">已委派数字员工</option>
              <option value="unassigned" className="bg-[#191a23]">待指派</option>
            </select>

            {/* Gate Filter（12-16 拍板：G1/G2 队列自 Review Gate 并入——state7 过滤） */}
            <select
              aria-label="按门禁队列筛选"
              value={gateFilter}
              onChange={e => setGateFilter(e.target.value as TaskGateFilter)}
              className="hidden lg:block bg-white/[0.03] border border-white/[0.07] rounded-[6px] px-2.5 py-1 text-[12px] text-[#e5e5ee] focus:outline-none cursor-pointer"
            >
              <option value="all" className="bg-[#191a23]">门禁: 全部</option>
              <option value="g1" className="bg-[#191a23]">G1 待签 ({counts.g1})</option>
              <option value="g2" className="bg-[#191a23]">G2 待批 ({counts.g2})</option>
            </select>
          </div>
        </div>
      </div>

      {/* Inline Task Dispatch Composer */}
      {isCreating && (
        <form
          onSubmit={handleCreateSubmit}
          className="px-6 py-4 bg-[#13131c] border-b border-white/[0.08] space-y-3 shrink-0"
        >
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-medium text-[#e5e5ee]">
              分发新任务并委派数字员工
            </span>
            <button
              type="button"
              onClick={() => setIsCreating(false)}
              aria-label="取消新建任务"
              className="text-[#9a9aa2] hover:text-[#e5e5ee] p-1 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input
              type="text"
              value={newTitle}
              onChange={e => {
                setNewTitle(e.target.value);
                setFormError('');
              }}
              placeholder="输入任务标题（如：提取 Star-CCM+ 稳态 CFD 契约并过沙箱）"
              aria-label="新任务标题"
              className="bg-[#191a23] border border-white/[0.08] rounded-[6px] px-3 py-1.5 text-[13px] text-[#e5e5ee] placeholder-[#5e636e] focus:outline-none focus:border-[#5e6ad2]"
            />
            <input
              type="text"
              value={newDesc}
              onChange={e => setNewDesc(e.target.value)}
              placeholder="补充边界要求或验收条件（可选）"
              aria-label="新任务说明"
              className="bg-[#191a23] border border-white/[0.08] rounded-[6px] px-3 py-1.5 text-[13px] text-[#e5e5ee] placeholder-[#5e636e] focus:outline-none focus:border-[#5e6ad2]"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-[12px]">
              <select
                aria-label="任务类别"
                value={newCategory}
                onChange={e => setNewCategory(e.target.value as TaskCategory)}
                className="bg-[#191a23] border border-white/[0.08] rounded-[6px] px-2.5 py-1 text-[#e5e5ee]"
              >
                <option value="service_edit">微服务编辑</option>
                <option value="workflow_edit">工作流编排</option>
                <option value="simulation_run">仿真验证执行</option>
                <option value="infra_ops">算力运维</option>
              </select>

              <select
                aria-label="优先级"
                value={newPriority}
                onChange={e => setNewPriority(e.target.value as TaskPriority)}
                className="bg-[#191a23] border border-white/[0.08] rounded-[6px] px-2.5 py-1 text-[#e5e5ee]"
              >
                <option value="urgent">Urgent</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>

              <select
                aria-label="委派目标数字员工"
                value={newAgentId}
                onChange={e => setNewAgentId(e.target.value)}
                className="bg-[#191a23] border border-white/[0.08] rounded-[6px] px-2.5 py-1 text-[#e5e5ee]"
              >
                <option value="">暂不委派</option>
                {digitalEmployees.map(agent => (
                  <option key={agent.id} value={agent.id}>
                    委派给 {agent.name}
                  </option>
                ))}
              </select>

              <select
                aria-label="所属研发部门"
                value={newDept}
                onChange={e => setNewDept(e.target.value as any)}
                className="bg-[#191a23] border border-white/[0.08] rounded-[6px] px-2.5 py-1 text-[#e5e5ee]"
              >
                <option value="ev-powertrain">电驱与三电部</option>
                <option value="aero-research">航空气动部</option>
                <option value="platform-core">平台治理核心</option>
              </select>
            </div>

            <div className="flex items-center gap-3">
              {formError && <span className="text-[12px] text-[#e57373]">{formError}</span>}
              <button
                type="submit"
                className="linear-btn-primary px-3.5 py-1.5 rounded-[6px] text-[12px] font-medium cursor-pointer"
              >
                提交分发
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Flat Linear Task Rows (STRICT: 5 clean fields, ZERO progress bars!) */}
      <div className="flex-1 overflow-y-auto">
        <div className="px-6 py-3">
          {visibleTasks.length === 0 ? (
            <div className="py-16 text-center space-y-2">
              <div className="text-[15px] text-[#e5e5ee]">当前过滤条件下暂无任务</div>
              <div className="text-[12px] text-[#9a9aa2]">
                可切换状态标签或点击右上角“分发新任务”向数字员工下发工单。
              </div>
            </div>
          ) : (
            <div data-testid="my-issues-list" className="space-y-0.5">
              {visibleTasks.map(task => {
                const agent = digitalEmployees.find(a => a.id === task.delegateAgentId);
                return (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => setSelectedTaskId(task.id)}
                    className="w-full min-h-[40px] px-2 -mx-2 py-2 rounded-[6px] hover:bg-white/[0.035] transition-colors flex items-center justify-between gap-4 text-left cursor-pointer group"
                  >
                    {/* Left Group: 1. Code + 2. Status Ring + 3. Title */}
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <span className="font-mono text-[12px] tabular-nums text-[#5e636e] w-[62px] shrink-0">
                        {task.code}
                      </span>

                      {renderStatusIcon(task.status)}

                      <span
                        className="px-1.5 py-0.5 rounded-[4px] text-[10px] shrink-0 hidden lg:inline-flex items-center gap-1"
                        style={{
                          backgroundColor: `${state7BadgeColor(task.state7)}18`,
                          color: state7BadgeColor(task.state7)
                        }}
                      >
                        {state7Label(task.state7)}
                      </span>

                      <span className="text-[15px] font-medium text-[#e5e5ee] group-hover:text-[#e5e5ee] truncate transition-colors">
                        {task.title}
                      </span>
                    </div>

                    {/* Right Group: 血缘徽标 + 分级 + Category + Digital Employee Delegate + Time */}
                    <div className="flex items-center gap-4 shrink-0">
                      <a
                        href={task.github.url}
                        target="_blank"
                        rel="noreferrer"
                        onClick={e => e.stopPropagation()}
                        title={`仓侧血缘 ${task.github.repo}#${task.github.number} · ${task.github.state}`}
                        className="font-mono tabular-nums text-[10px] px-1.5 py-0.5 rounded-[4px] bg-white/[0.04] border border-white/[0.06] text-[#9a9aa2] hover:text-[#8b95e8] transition-colors"
                      >
                        {ghShortLabel(task.github)}
                      </a>
                      <span className="px-1.5 py-0.5 rounded-[4px] bg-white/[0.04] border border-white/[0.06] text-[10px] text-[#9a9aa2]">
                        {task.tier === 'light' ? '轻量' : '核心'}
                      </span>
                      <span className="hidden md:inline text-[12px] text-[#9a9aa2]">
                        {CATEGORY_META[task.category]}
                      </span>

                      <span className="hidden sm:inline-flex items-center gap-1.5 text-[12px] text-[#9a9aa2]">
                        {agent ? (
                          <>
                            <Bot className="w-3.5 h-3.5 text-[#8b95e8]" strokeWidth={1.6} />
                            <span className="text-[#e5e5ee]">{agent.name}</span>
                          </>
                        ) : (
                          <span className="text-[#5e636e]">未委派</span>
                        )}
                      </span>

                      <span className="text-[12px] font-mono tabular-nums text-[#5e636e] w-16 text-right">
                        {timeSort === 'created_desc' ? task.createdLabel : task.updatedLabel}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
