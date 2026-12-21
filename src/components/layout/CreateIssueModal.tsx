import React, { useEffect, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { TaskCategory, TaskPriority } from '../../types';
import {
  Bot,
  Check,
  ChevronDown,
  Circle,
  Code2,
  Maximize2,
  MessageSquare,
  MoreHorizontal,
  Paperclip,
  SquarePen,
  X
} from 'lucide-react';

/** 新建任务弹窗（12-16 Linear compose 截图实测复刻：居中 dialog、
    Issue/Chat/Code/Set up local agents 顶部 tabs、标题+描述、属性 chips 行、
    Create issue 主按钮 + ⌄ 菜单；Chat/Code/local agents 为占位禁用标注） */

type DeptKey = 'ev-powertrain' | 'aero-research' | 'platform-core';

const DEPT_OPTIONS: Array<{ key: DeptKey; label: string }> = [
  { key: 'ev-powertrain', label: '电驱与三电部' },
  { key: 'aero-research', label: '航空气动部' },
  { key: 'platform-core', label: '平台治理核心' }
];

const PRIORITY_OPTIONS: Array<{ key: TaskPriority; label: string }> = [
  { key: 'urgent', label: '紧急 Urgent' },
  { key: 'high', label: '高 High' },
  { key: 'medium', label: '中 Medium' },
  { key: 'low', label: '低 Low' }
];

const CATEGORY_OPTIONS: Array<{ key: TaskCategory; label: string }> = [
  { key: 'service_edit', label: '微服务编辑' },
  { key: 'workflow_edit', label: '工作流编排' },
  { key: 'simulation_run', label: '仿真执行' },
  { key: 'infra_ops', label: '平台运维' }
];

type ChipMenu = 'team' | 'priority' | 'assignee' | 'more' | 'createMore' | null;

export const CreateIssueModal: React.FC<{ open: boolean; onClose: () => void }> = ({
  open,
  onClose
}) => {
  const {
    createDigitalTask,
    digitalEmployees,
    setSelectedTaskId,
    setActiveTab,
    setActiveNavId
  } = useApp();

  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [dept, setDept] = useState<DeptKey>('platform-core');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [category, setCategory] = useState<TaskCategory>('service_edit');
  const [agentId, setAgentId] = useState<string>('');
  const [createMore, setCreateMore] = useState(false);
  const [openChip, setOpenChip] = useState<ChipMenu>(null);
  const [lastCreatedCode, setLastCreatedCode] = useState<string | null>(null);
  const titleRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setTitle('');
    setDesc('');
    setLastCreatedCode(null);
    setOpenChip(null);
    const t = window.setTimeout(() => titleRef.current?.focus(), 30);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const deptLabel = DEPT_OPTIONS.find(d => d.key === dept)!.label;
  const priorityLabel = PRIORITY_OPTIONS.find(p => p.key === priority)!.label;
  const categoryLabel = CATEGORY_OPTIONS.find(c => c.key === category)!.label;
  const agentLabel = agentId
    ? digitalEmployees.find(a => a.id === agentId)?.name ?? agentId
    : '未委派';
  // Status 由委派派生（createDigitalTask 同款规则）：委派 → in_progress，否则 backlog
  const statusLabel = agentId ? 'In progress' : 'Backlog';

  const submit = () => {
    if (!title.trim()) {
      titleRef.current?.focus();
      return;
    }
    const created = createDigitalTask({
      title: title.trim(),
      description: desc.trim(),
      category,
      priority,
      delegateAgentId: agentId || null,
      departmentId: dept,
      departmentLabel: deptLabel,
      moduleId:
        dept === 'ev-powertrain'
          ? 'DriveMotor-Model-800V'
          : dept === 'aero-research'
          ? 'AeroFoil-NACA0012'
          : undefined,
      linkedWorkflowId:
        category === 'simulation_run' || category === 'workflow_edit'
          ? 'wf-motor-thermal-stress'
          : undefined
    });
    if (createMore) {
      // ⌄ 菜单「创建后继续新建」：保留弹窗，清空表单
      setLastCreatedCode(created.code);
      setTitle('');
      setDesc('');
      titleRef.current?.focus();
    } else {
      setSelectedTaskId(created.id);
      setActiveTab('my-issues');
      setActiveNavId('my-issues');
      onClose();
    }
  };

  const chipBtn = (label: string, active: boolean) => (
    <span className="flex items-center gap-1.5">
      <span className="truncate max-w-[120px]">{label}</span>
      <ChevronDown
        className={`w-3 h-3 text-[#5e636e] transition-transform ${active ? 'rotate-180' : ''}`}
      />
    </span>
  );

  const chipClass = (active: boolean) =>
    `px-2.5 py-1 rounded-full text-[12px] border transition-colors cursor-pointer flex items-center ${
      active
        ? 'border-white/[0.14] bg-white/[0.09] text-[#e5e5ee]'
        : 'border-white/[0.07] bg-transparent text-[#9a9aa2] hover:text-[#e5e5ee] hover:bg-white/[0.04]'
    }`;

  const menuClass =
    'absolute left-0 top-full mt-1 z-10 min-w-[160px] rounded-[8px] border border-white/[0.09] bg-[#22232e] shadow-xl overflow-hidden';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center px-4 select-none"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="新建任务"
        className="w-[840px] max-w-full rounded-[12px] border border-white/[0.09] bg-[#1b1c26] shadow-2xl"
        onClick={e => {
          e.stopPropagation();
          setOpenChip(null);
        }}
      >
        {/* 顶部 tabs（Linear 实测：Issue 默认选中；Chat/Code/Set up local agents/⋯ 占位禁用） */}
        <div className="px-3 pt-2.5 pb-2 border-b border-white/[0.06] flex items-center gap-1">
          <span
            aria-current="page"
            className="px-2.5 py-1 rounded-full text-[12px] bg-white/[0.09] text-[#e5e5ee] flex items-center gap-1.5"
          >
            <SquarePen className="w-3.5 h-3.5" />
            Issue
          </span>
          {[
            { icon: MessageSquare, label: 'Chat' },
            { icon: Code2, label: 'Code' },
            { icon: Bot, label: 'Set up local agents' }
          ].map(tab => (
            <span
              key={tab.label}
              title="Demo 占位：仅 Issue 可用"
              className="px-2.5 py-1 rounded-full text-[12px] text-[#5e636e] opacity-60 cursor-not-allowed flex items-center gap-1.5"
            >
              <tab.icon className="w-3.5 h-3.5" />
              {tab.label}
            </span>
          ))}
          <span
            title="Demo 占位"
            className="px-2 py-1 rounded-full text-[#5e636e] opacity-60 cursor-not-allowed"
          >
            <MoreHorizontal className="w-3.5 h-3.5" />
          </span>
          <div className="ml-auto flex items-center gap-1">
            <span
              title="Demo 占位：展开为整页"
              className="w-7 h-7 rounded-[6px] flex items-center justify-center text-[#5e636e] opacity-60 cursor-not-allowed"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </span>
            <button
              type="button"
              aria-label="关闭"
              onClick={onClose}
              className="w-7 h-7 rounded-[6px] flex items-center justify-center text-[#9a9aa2] hover:text-[#e5e5ee] hover:bg-white/[0.05] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 标题 + 描述 */}
        <div className="px-5 pt-4">
          <input
            ref={titleRef}
            value={title}
            onChange={e => setTitle(e.target.value)}
            onKeyDown={e => {
              if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') submit();
            }}
            placeholder="任务标题 Issue title"
            aria-label="任务标题"
            className="w-full bg-transparent text-[17px] font-medium text-[#e5e5ee] placeholder:text-[#5e636e] focus:outline-none"
          />
          <textarea
            value={desc}
            onChange={e => setDesc(e.target.value)}
            placeholder="添加描述 Add description…"
            aria-label="任务描述"
            rows={4}
            className="w-full mt-2 bg-transparent text-[13px] text-[#c8c8d2] placeholder:text-[#5e636e] focus:outline-none resize-none"
          />
        </div>

        {/* 属性 chips 行（Linear 实测：Team/Status/Priority/Assignee/Labels/⋯） */}
        <div className="px-5 pb-3 pt-1 flex items-center gap-1.5 flex-wrap">
          {/* Team → 部门 */}
          <span className="relative">
            <button
              type="button"
              aria-expanded={openChip === 'team'}
              onClick={e => {
                e.stopPropagation();
                setOpenChip(openChip === 'team' ? null : 'team');
              }}
              className={chipClass(openChip === 'team')}
            >
              {chipBtn(deptLabel, openChip === 'team')}
            </button>
            {openChip === 'team' && (
              <div className={menuClass} onClick={e => e.stopPropagation()}>
                {DEPT_OPTIONS.map(opt => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => {
                      setDept(opt.key);
                      setOpenChip(null);
                    }}
                    className={`w-full px-3 py-1.5 text-left text-[12px] flex items-center justify-between cursor-pointer ${
                      dept === opt.key
                        ? 'bg-[#5e6ad2]/20 text-[#8b95e8]'
                        : 'text-[#9a9aa2] hover:bg-white/[0.035]'
                    }`}
                  >
                    <span>{opt.label}</span>
                    {dept === opt.key && <Check className="w-3 h-3" />}
                  </button>
                ))}
              </div>
            )}
          </span>

          {/* Status（由委派派生，展示态） */}
          <span
            title="由是否委派数字员工自动决定：委派 → In progress，未委派 → Backlog"
            className="px-2.5 py-1 rounded-full text-[12px] border border-white/[0.07] text-[#9a9aa2] opacity-70 cursor-default flex items-center gap-1.5"
          >
            <Circle className="w-3 h-3" />
            {statusLabel}
          </span>

          {/* Priority */}
          <span className="relative">
            <button
              type="button"
              aria-expanded={openChip === 'priority'}
              onClick={e => {
                e.stopPropagation();
                setOpenChip(openChip === 'priority' ? null : 'priority');
              }}
              className={chipClass(openChip === 'priority')}
            >
              {chipBtn(priorityLabel, openChip === 'priority')}
            </button>
            {openChip === 'priority' && (
              <div className={menuClass} onClick={e => e.stopPropagation()}>
                {PRIORITY_OPTIONS.map(opt => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => {
                      setPriority(opt.key);
                      setOpenChip(null);
                    }}
                    className={`w-full px-3 py-1.5 text-left text-[12px] flex items-center justify-between cursor-pointer ${
                      priority === opt.key
                        ? 'bg-[#5e6ad2]/20 text-[#8b95e8]'
                        : 'text-[#9a9aa2] hover:bg-white/[0.035]'
                    }`}
                  >
                    <span>{opt.label}</span>
                    {priority === opt.key && <Check className="w-3 h-3" />}
                  </button>
                ))}
              </div>
            )}
          </span>

          {/* Assignee → 委派数字员工 */}
          <span className="relative">
            <button
              type="button"
              aria-expanded={openChip === 'assignee'}
              onClick={e => {
                e.stopPropagation();
                setOpenChip(openChip === 'assignee' ? null : 'assignee');
              }}
              className={chipClass(openChip === 'assignee')}
            >
              {chipBtn(agentLabel, openChip === 'assignee')}
            </button>
            {openChip === 'assignee' && (
              <div className={menuClass} onClick={e => e.stopPropagation()}>
                <button
                  type="button"
                  onClick={() => {
                    setAgentId('');
                    setOpenChip(null);
                  }}
                  className={`w-full px-3 py-1.5 text-left text-[12px] flex items-center justify-between cursor-pointer ${
                    !agentId
                      ? 'bg-[#5e6ad2]/20 text-[#8b95e8]'
                      : 'text-[#9a9aa2] hover:bg-white/[0.035]'
                  }`}
                >
                  <span>未委派</span>
                  {!agentId && <Check className="w-3 h-3" />}
                </button>
                {digitalEmployees.map(agent => (
                  <button
                    key={agent.id}
                    type="button"
                    onClick={() => {
                      setAgentId(agent.id);
                      setOpenChip(null);
                    }}
                    className={`w-full px-3 py-1.5 text-left text-[12px] flex items-center justify-between cursor-pointer ${
                      agentId === agent.id
                        ? 'bg-[#5e6ad2]/20 text-[#8b95e8]'
                        : 'text-[#9a9aa2] hover:bg-white/[0.035]'
                    }`}
                  >
                    <span>{agent.name}</span>
                    {agentId === agent.id && <Check className="w-3 h-3" />}
                  </button>
                ))}
              </div>
            )}
          </span>

          {/* Labels（由任务类型自动生成，禁用标注） */}
          <span
            title={`由任务类型自动生成：${categoryLabel}`}
            className="px-2.5 py-1 rounded-full text-[12px] border border-white/[0.07] text-[#5e636e] opacity-60 cursor-not-allowed"
          >
            Labels
          </span>

          {/* ⋯ → 任务类型（Linear ⋯ = more properties，本 Demo 承载 Category） */}
          <span className="relative">
            <button
              type="button"
              aria-label="更多属性（任务类型）"
              aria-expanded={openChip === 'more'}
              onClick={e => {
                e.stopPropagation();
                setOpenChip(openChip === 'more' ? null : 'more');
              }}
              className={chipClass(openChip === 'more')}
            >
              <MoreHorizontal className="w-3.5 h-3.5" />
            </button>
            {openChip === 'more' && (
              <div className={menuClass} onClick={e => e.stopPropagation()}>
                <div className="px-3 py-1.5 text-[11px] text-[#5e636e]">任务类型 Category</div>
                {CATEGORY_OPTIONS.map(opt => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => {
                      setCategory(opt.key);
                      setOpenChip(null);
                    }}
                    className={`w-full px-3 py-1.5 text-left text-[12px] flex items-center justify-between cursor-pointer ${
                      category === opt.key
                        ? 'bg-[#5e6ad2]/20 text-[#8b95e8]'
                        : 'text-[#9a9aa2] hover:bg-white/[0.035]'
                    }`}
                  >
                    <span>{opt.label}</span>
                    {category === opt.key && <Check className="w-3 h-3" />}
                  </button>
                ))}
              </div>
            )}
          </span>

          <div className="ml-auto flex items-center gap-2">
            <span
              title="Demo 占位：附件"
              className="w-7 h-7 rounded-[6px] flex items-center justify-center text-[#5e636e] opacity-60 cursor-not-allowed"
            >
              <Paperclip className="w-3.5 h-3.5" />
            </span>

            {/* Create issue 主按钮 + ⌄（Linear 实测 split button） */}
            <span className="relative flex items-stretch">
              <button
                type="button"
                onClick={submit}
                disabled={!title.trim()}
                title="⌘/Ctrl+Enter 快捷创建"
                className="linear-btn-primary px-3.5 py-1.5 rounded-l-[6px] text-[12px] font-medium cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed rounded-r-none"
              >
                Create issue
              </button>
              <button
                type="button"
                aria-label="创建选项"
                aria-expanded={openChip === 'createMore'}
                onClick={e => {
                  e.stopPropagation();
                  setOpenChip(openChip === 'createMore' ? null : 'createMore');
                }}
                className="linear-btn-primary px-1.5 py-1.5 rounded-r-[6px] border-l border-white/[0.15] cursor-pointer"
              >
                <ChevronDown className="w-3 h-3" />
              </button>
              {openChip === 'createMore' && (
                <div
                  className="absolute right-0 top-full mt-1 z-10 min-w-[180px] rounded-[8px] border border-white/[0.09] bg-[#22232e] shadow-xl overflow-hidden"
                  onClick={e => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setCreateMore(prev => !prev);
                      setOpenChip(null);
                    }}
                    className="w-full px-3 py-1.5 text-left text-[12px] flex items-center justify-between text-[#9a9aa2] hover:bg-white/[0.035] cursor-pointer"
                  >
                    <span>创建后继续新建</span>
                    {createMore && <Check className="w-3 h-3 text-[#8b95e8]" />}
                  </button>
                </div>
              )}
            </span>
          </div>
        </div>

        {/* footer：创建反馈 + 任务类型回显 */}
        <div className="px-5 pb-3 flex items-center justify-between text-[11px] text-[#5e636e]">
          <span>
            {lastCreatedCode ? `已创建 ${lastCreatedCode}（可继续新建）` : `类型：${categoryLabel}`}
          </span>
          <span className="font-mono">⌘↵ 创建 · Esc 关闭</span>
        </div>
      </div>
    </div>
  );
};
