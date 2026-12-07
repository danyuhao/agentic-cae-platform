import React, { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { DigitalTask, TaskCategory, TaskPriority, TaskStatus } from '../../types';
import {
  filterAndSortTasks,
  resolveLiveTaskExecution,
  TaskDelegateFilter,
  TaskStatusTab,
  TaskTimeSort
} from '../../utils/taskUtils';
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
  GitBranch,
  Layers,
  PackageCheck,
  Plus,
  Search,
  Sparkles,
  User,
  X
} from 'lucide-react';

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
  medium: { label: 'Medium', tone: 'text-[#d0d6e0]' },
  low: { label: 'Low', tone: 'text-[#8a8f98]' }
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
    setSelectedModuleId
  } = useApp();

  const [statusTab, setStatusTab] = useState<TaskStatusTab>('all');
  const [timeSort, setTimeSort] = useState<TaskTimeSort>('updated_desc');
  const [delegateFilter, setDelegateFilter] = useState<TaskDelegateFilter>('all');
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

  const visibleTasks = useMemo(
    () =>
      filterAndSortTasks({
        tasks: digitalTasks,
        statusTab,
        timeSort,
        delegateFilter,
        searchQuery
      }),
    [digitalTasks, statusTab, timeSort, delegateFilter, searchQuery]
  );

  const counts = useMemo(
    () => ({
      all: digitalTasks.length,
      backlog: digitalTasks.filter(t => t.status === 'backlog').length,
      in_progress: digitalTasks.filter(t => t.status === 'in_progress').length,
      in_review: digitalTasks.filter(t => t.status === 'in_review').length,
      done: digitalTasks.filter(t => t.status === 'done').length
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
    return <Circle className="w-[15px] h-[15px] text-[#8a8f98] shrink-0" strokeWidth={1.5} />;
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

    return (
      <div className="flex-1 min-h-0 flex flex-col bg-[#121316]">
        {/* Top Breadcrumb Bar */}
        <div className="h-11 px-6 border-b border-white/[0.06] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setSelectedTaskId(null)}
              className="flex items-center gap-1.5 text-[13px] text-[#8a8f98] hover:text-[#f7f8f8] transition-colors cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>My Issues</span>
            </button>
            <span className="text-[#5e636e]">›</span>
            <span className="font-mono text-[12px] text-[#8a8f98] shrink-0">{selectedTask.code}</span>
            <span className="text-[13px] text-[#d0d6e0] truncate">{selectedTask.title}</span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => jumpToLinkedSession(selectedTask)}
              className="px-2.5 py-1 rounded-[6px] bg-white/[0.05] hover:bg-white/[0.09] text-[12px] text-[#d0d6e0] hover:text-[#f7f8f8] flex items-center gap-1.5 transition-colors cursor-pointer"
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
                <h1 className="text-[20px] font-medium text-[#f7f8f8] tracking-tight leading-snug">
                  {selectedTask.title}
                </h1>
                <p className="text-[14px] text-[#d0d6e0]/85 leading-relaxed">
                  {selectedTask.description}
                </p>
              </div>

              {/* Resources Section (Matches Linear Devin Session row) */}
              <section className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setResourcesExpanded(prev => !prev)}
                    className="flex items-center gap-1.5 text-[13px] font-medium text-[#8a8f98] hover:text-[#f7f8f8] cursor-pointer transition-colors"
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
                    className="w-6 h-6 rounded-full hover:bg-white/[0.08] flex items-center justify-center text-[#8a8f98] hover:text-[#f7f8f8] transition-colors cursor-pointer"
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
                    className="w-full px-2 -mx-2 py-2.5 border-y border-white/[0.06] hover:bg-white/[0.03] flex items-center justify-between gap-3 transition-colors cursor-pointer text-left"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-5 h-5 rounded-full bg-white/[0.06] flex items-center justify-center text-[#8b95e8] shrink-0">
                        <Bot className="w-3 h-3" strokeWidth={1.75} />
                      </span>
                      <span className="text-[13px] font-medium text-[#f7f8f8] truncate">
                        {selectedTask.sessionTitle}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-[12px] text-[#8a8f98] font-mono">
                        {selectedTask.updatedLabel}
                      </span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-[#8a8f98]" />
                    </div>
                  </button>
                )}
              </section>

            {/* Activity Section with Embedded Running Progress Card */}
            <section className="space-y-5 pt-4 border-t border-white/[0.06]">
              <div className="flex items-center justify-between">
                <h2 className="text-[14px] font-medium text-[#f7f8f8]">Activity</h2>
                <span className="text-[12px] text-[#8a8f98]">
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
                          ? 'bg-[#8a8f98]'
                          : 'bg-[#27a66b]'
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <span className="text-[#d0d6e0] font-medium">{act.actor}</span>{' '}
                      <span className="text-[#8a8f98]">{act.action}</span>{' '}
                      <span className="text-[#5e636e] text-[12px] ml-1">· {act.timestampLabel}</span>
                      {act.detail && (
                        <div className="text-[12px] text-[#8a8f98] mt-0.5">{act.detail}</div>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Embedded Execution Progress Card (Strict: Running progress ONLY lives inside detail view!) */}
              <div
                data-testid="task-detail-execution-card"
                className="rounded-[8px] bg-[#15161a]/70 border border-white/[0.07] overflow-hidden"
              >
                <div className="px-4 py-2.5 border-b border-white/[0.06] flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-[13px]">
                    <Bot className="w-4 h-4 text-[#8b95e8]" strokeWidth={1.6} />
                    <span className="font-medium text-[#f7f8f8]">
                      {delegateAgent ? delegateAgent.name : 'Unassigned'}
                    </span>
                    <span className="text-[#8a8f98] text-[12px]">
                      started by {selectedTask.ownerName}
                    </span>
                  </div>
                  <span className="text-[12px] font-mono tabular-nums text-[#8a8f98]">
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
                      <Sparkles className="w-3.5 h-3.5 text-[#8a8f98] shrink-0" />
                      <span className="text-[#d0d6e0] truncate">{liveExec.summary}</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => jumpToLinkedSession(selectedTask)}
                      className="text-[12px] text-[#8a8f98] hover:text-[#f7f8f8] flex items-center gap-1 cursor-pointer shrink-0 transition-colors"
                    >
                      <span>查看运行现场</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Clean Hairline Progress Bar (Detail Only) */}
                  <div className="h-1.5 w-full rounded-full bg-white/[0.06] overflow-hidden">
                    <div
                      className={`h-full transition-all duration-500 ${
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
                <div className="flex items-center justify-between text-[12px] text-[#8a8f98]">
                  <span className="font-medium text-[#d0d6e0]">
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
                      <span className={step.done ? 'text-[#8a8f98] line-through' : 'text-[#d0d6e0]'}>
                        {step.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </section>
            </div>
          </div>

          {/* Right Properties Inspector Rail (Linear style) */}
          <aside
            aria-label="任务属性侧栏"
            className="w-full lg:w-[300px] border-t lg:border-t-0 lg:border-l border-white/[0.06] bg-[#101114] px-5 py-6 space-y-6 shrink-0 overflow-y-auto"
          >
            <div className="text-[12px] font-medium text-[#8a8f98]">Properties</div>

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
                  className="flex-1 bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.06] rounded-[6px] px-2.5 py-1.5 text-[13px] text-[#f7f8f8] focus:outline-none cursor-pointer"
                >
                  <option value="backlog" className="bg-[#15161a]">待委派 Backlog</option>
                  <option value="in_progress" className="bg-[#15161a]">执行中 In Progress</option>
                  <option value="in_review" className="bg-[#15161a]">待验收 In Review</option>
                  <option value="done" className="bg-[#15161a]">已完成 Done</option>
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
                <div className="flex items-center gap-2 text-[13px] text-[#d0d6e0]">
                  <span className="w-5 h-5 rounded-full bg-white/[0.08] flex items-center justify-center text-[10px] text-[#f7f8f8]">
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
                    className="min-w-0 flex-1 w-full bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.06] rounded-[6px] px-2 py-1 text-[13px] text-[#f7f8f8] focus:outline-none cursor-pointer truncate"
                  >
                    <option value="" className="bg-[#15161a]">未委派 (Unassigned)</option>
                    {digitalEmployees.map(agent => (
                      <option key={agent.id} value={agent.id} className="bg-[#15161a]">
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
                    className="px-2 py-0.5 rounded-[5px] bg-white/[0.04] border border-white/[0.06] text-[12px] text-[#d0d6e0]"
                  >
                    {label}
                  </span>
                ))}
              </div>
            </div>

            {/* Department & Module */}
            <div className="space-y-1.5">
              <div className="text-[11px] text-[#5e636e]">Department / Module</div>
              <div className="text-[13px] text-[#d0d6e0]">{selectedTask.departmentLabel}</div>
              {linkedMod && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedModuleId(linkedMod.id);
                    setActiveTab('module-view');
                  }}
                  className="text-[12px] text-[#8b95e8] hover:text-[#f7f8f8] flex items-center gap-1 cursor-pointer transition-colors"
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
                        className="w-full text-left px-2 py-1.5 rounded-[6px] hover:bg-white/[0.05] flex items-center gap-2 text-[12px] text-[#8a8f98] hover:text-[#f7f8f8] cursor-pointer transition-colors"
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
    <div className="flex-1 min-h-0 flex flex-col bg-[#121316]">
      {/* Page Header & Controls */}
      <div className="px-6 py-4 border-b border-white/[0.06] flex flex-col gap-3 shrink-0">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-[16px] font-medium text-[#f7f8f8] tracking-tight">
              My Issues · 我分发的任务与数字员工协同队列
            </h1>
            <p className="text-[12px] text-[#8a8f98] mt-0.5">
              包含微服务编辑、工作流解耦编排与多物理场验证委托；详细运行进展点击具体任务查看。
            </p>
          </div>

          <button
            type="button"
            onClick={() => setIsCreating(prev => !prev)}
            className="linear-btn-primary px-3 py-1.5 rounded-[6px] text-[12px] font-medium flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>分发新任务</span>
          </button>
        </div>

        {/* Filter Row: Status Tabs + Search + Time Sort Dropdown + Delegate Filter */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div role="tablist" aria-label="任务状态过滤" className="flex items-center gap-1 text-[12px]">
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
                className={`px-2.5 py-1 rounded-[6px] transition-colors cursor-pointer ${
                  statusTab === tab.id
                    ? 'bg-white/[0.08] text-[#f7f8f8] font-medium'
                    : 'text-[#8a8f98] hover:text-[#d0d6e0] hover:bg-white/[0.03]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Search */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#5e636e] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="筛选任务编号或标题..."
                aria-label="筛选任务"
                className="w-44 bg-white/[0.03] border border-white/[0.07] rounded-[6px] pl-7 pr-2.5 py-1 text-[12px] text-[#f7f8f8] placeholder-[#5e636e] focus:outline-none focus:border-white/[0.15]"
              />
            </div>

            {/* Time Sort / Window Dropdown */}
            <div className="flex items-center gap-1.5 bg-white/[0.03] border border-white/[0.07] rounded-[6px] px-2 py-1">
              <Clock className="w-3.5 h-3.5 text-[#8a8f98]" />
              <select
                aria-label="按时间排序或时间窗口筛选"
                value={timeSort}
                onChange={e => setTimeSort(e.target.value as TaskTimeSort)}
                className="bg-transparent text-[12px] text-[#d0d6e0] focus:outline-none cursor-pointer"
              >
                <option value="updated_desc" className="bg-[#15161a]">最近更新优先</option>
                <option value="created_desc" className="bg-[#15161a]">创建时间由近及远</option>
                <option value="last_24h" className="bg-[#15161a]">近 24 小时</option>
                <option value="last_7d" className="bg-[#15161a]">近 7 天</option>
              </select>
            </div>

            {/* Delegate Filter */}
            <select
              aria-label="按数字员工委派筛选"
              value={delegateFilter}
              onChange={e => setDelegateFilter(e.target.value as TaskDelegateFilter)}
              className="bg-white/[0.03] border border-white/[0.07] rounded-[6px] px-2.5 py-1 text-[12px] text-[#d0d6e0] focus:outline-none cursor-pointer"
            >
              <option value="all" className="bg-[#15161a]">全部任务归属</option>
              <option value="delegated" className="bg-[#15161a]">已委派数字员工</option>
              <option value="unassigned" className="bg-[#15161a]">待指派</option>
            </select>
          </div>
        </div>
      </div>

      {/* Inline Task Dispatch Composer */}
      {isCreating && (
        <form
          onSubmit={handleCreateSubmit}
          className="px-6 py-4 bg-[#101114] border-b border-white/[0.08] space-y-3 shrink-0"
        >
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-medium text-[#f7f8f8]">
              分发新任务并委派数字员工
            </span>
            <button
              type="button"
              onClick={() => setIsCreating(false)}
              aria-label="取消新建任务"
              className="text-[#8a8f98] hover:text-[#f7f8f8] p-1 cursor-pointer"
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
              className="bg-[#15161a] border border-white/[0.08] rounded-[6px] px-3 py-1.5 text-[13px] text-[#f7f8f8] placeholder-[#5e636e] focus:outline-none focus:border-[#5e6ad2]"
            />
            <input
              type="text"
              value={newDesc}
              onChange={e => setNewDesc(e.target.value)}
              placeholder="补充边界要求或验收条件（可选）"
              aria-label="新任务说明"
              className="bg-[#15161a] border border-white/[0.08] rounded-[6px] px-3 py-1.5 text-[13px] text-[#f7f8f8] placeholder-[#5e636e] focus:outline-none focus:border-[#5e6ad2]"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-[12px]">
              <select
                aria-label="任务类别"
                value={newCategory}
                onChange={e => setNewCategory(e.target.value as TaskCategory)}
                className="bg-[#15161a] border border-white/[0.08] rounded-[6px] px-2.5 py-1 text-[#d0d6e0]"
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
                className="bg-[#15161a] border border-white/[0.08] rounded-[6px] px-2.5 py-1 text-[#d0d6e0]"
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
                className="bg-[#15161a] border border-white/[0.08] rounded-[6px] px-2.5 py-1 text-[#d0d6e0]"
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
                className="bg-[#15161a] border border-white/[0.08] rounded-[6px] px-2.5 py-1 text-[#d0d6e0]"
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
        <div className="max-w-[980px] mx-auto px-8 py-6">
          {visibleTasks.length === 0 ? (
            <div className="py-16 text-center space-y-2">
              <div className="text-[14px] text-[#d0d6e0]">当前过滤条件下暂无任务</div>
              <div className="text-[12px] text-[#8a8f98]">
                可切换状态标签或点击右上角“分发新任务”向数字员工下发工单。
              </div>
            </div>
          ) : (
            <div
              data-testid="my-issues-list"
              className="divide-y divide-white/[0.05] border-y border-white/[0.06]"
            >
              {visibleTasks.map(task => {
                const agent = digitalEmployees.find(a => a.id === task.delegateAgentId);
                return (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => setSelectedTaskId(task.id)}
                    className="w-full min-h-[46px] px-2 -mx-2 py-2.5 rounded-[6px] hover:bg-white/[0.03] transition-colors flex items-center justify-between gap-4 text-left cursor-pointer group"
                  >
                    {/* Left Group: 1. Code + 2. Status Ring + 3. Title */}
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <span className="font-mono text-[12px] tabular-nums text-[#5e636e] w-[62px] shrink-0">
                        {task.code}
                      </span>

                      {renderStatusIcon(task.status)}

                      <span className="text-[14px] font-medium text-[#d0d6e0] group-hover:text-[#f7f8f8] truncate transition-colors">
                        {task.title}
                      </span>
                    </div>

                    {/* Right Group: 4. Category + Digital Employee Delegate + 5. Time */}
                    <div className="flex items-center gap-4 shrink-0">
                      <span className="hidden md:inline text-[12px] text-[#8a8f98]">
                        {CATEGORY_META[task.category]}
                      </span>

                      <span className="hidden sm:inline-flex items-center gap-1.5 text-[12px] text-[#8a8f98]">
                        {agent ? (
                          <>
                            <Bot className="w-3.5 h-3.5 text-[#8b95e8]" strokeWidth={1.6} />
                            <span className="text-[#d0d6e0]">{agent.name}</span>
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
