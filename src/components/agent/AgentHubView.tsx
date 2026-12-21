import React, { useMemo, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  AgentSession,
  MentionDraftState,
  SessionMessage,
  appendInterventionMessage,
  appendUserMessage,
  branchSession,
  buildAgentReplyText,
  countCodeLines,
  detectMentionDraft,
  filterMentionCandidates,
  formatFullTimestamp,
  formatWorkedLabel,
  insertMentionHandle,
  parseAgentMention,
  resolveAgentRoute,
  validateInterventionRoute
} from '../../utils/agentSessionUtils';
import {
  isQuotaWarning,
  quotaPercent,
  state7Label
} from '../../utils/requirementUtils';
import {
  ArrowRight,
  ArrowUp,
  Bot,
  Box,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Copy,
  GitBranch,
  GitPullRequest,
  MessageSquare,
  Mic,
  Navigation,
  Package,
  Paperclip,
  Pencil,
  Plus,
  Settings2,
  ShieldCheck,
  Sparkles,
  X
} from 'lucide-react';
import { TaskCategory } from '../../types';

const STARTER_EXAMPLES = [
  {
    id: 'ex-microservice',
    icon: Box,
    title: '开发求解器微服务',
    subtitle: '读取工具手册生成 6-Hook 契约并向业务仓提交 PR',
    prompt: '读取 CalculiX 2.21 热边界手册，在业务仓生成 6-Hook 微服务契约 PR 并跑通沙箱冒烟校验'
  },
  {
    id: 'ex-review',
    icon: ShieldCheck,
    title: '检视业务仓 PR 门禁',
    subtitle: '静态检视 Diff 与契约合规，出具门禁意见与风险热区',
    prompt: '检视业务仓最新 PR 的 6-Hook 契约合规性，出具门禁意见与风险热区标注'
  },
  {
    id: 'ex-delivery',
    icon: Package,
    title: '交付登记产物',
    subtitle: '验证通过的产物登记注册中心业务区并封印血缘',
    prompt: '将通过验证的电池包温升算例产物登记到注册中心业务区，封印版本并归档血缘谱系'
  }
];

const CATEGORY_LABEL: Record<TaskCategory, string> = {
  service_edit: '求解器微服务',
  workflow_edit: '工作流编排',
  simulation_run: '算力调度',
  infra_ops: '平台运维'
};

/** 渲染 `行内代码` 反引号片段为 <code>（Linear 会话消息同款） */
function renderInlineCode(text: string): React.ReactNode[] {
  return text.split('`').map((seg, i) =>
    i % 2 === 1 ? (
      <code
        key={i}
        className="px-1 py-0.5 rounded-[4px] bg-white/[0.06] border border-white/[0.06] text-[12px] font-mono text-[#e5e5ee]"
      >
        {seg}
      </code>
    ) : (
      <React.Fragment key={i}>{seg}</React.Fragment>
    )
  );
}

export const AgentHubView: React.FC = () => {
  const {
    digitalEmployees,
    digitalTasks,
    currentWorkspace,
    selectedModule,
    setWorkspaceModalMode,
    createDigitalTask,
    setSelectedTaskId,
    setActiveTab,
    setActiveNavId,
    agentSessions: sessions,
    setAgentSessions: setSessions,
    activeAgentSessionId: activeSessionId,
    setActiveAgentSessionId: setActiveSessionId
  } = useApp();

  // sessions / activeSessionId 已从 AppContext 全局提供（12-10 拍板：
  // Sidebar Workbench 聚类 panel 直接渲染会话管理列表）
  const [displayOptionsOpen, setDisplayOptionsOpen] = useState(false);
  const [showEvents, setShowEvents] = useState(true);
  const [showExamples, setShowExamples] = useState(true);
  const [composerMode, setComposerMode] = useState<'chat' | 'code'>('chat');
  const [promptInput, setPromptInput] = useState('');
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState('');
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);
  const [expandedWorked, setExpandedWorked] = useState<Record<string, boolean>>({});
  const [expandedCode, setExpandedCode] = useState<Record<string, boolean>>({});
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const activeSession = useMemo(
    () => sessions.find(s => s.id === activeSessionId) || null,
    [sessions, activeSessionId]
  );

  // 会话绑定的需求线任务（IA-Design §4：配额/冻结显示在 chat 直通现场）
  const boundTask = useMemo(
    () =>
      activeSession
        ? digitalTasks.find(
            t => t.id === activeSession.issueCode || t.code === activeSession.issueCode
          ) || null
        : null,
    [activeSession, digitalTasks]
  );

  const visibleMessages = useMemo(
    () =>
      activeSession
        ? activeSession.messages.filter(m => showEvents || m.role !== 'event')
        : [],
    [activeSession, showEvents]
  );

  // @提及实时解析（无 @ = 默认需求数字员工 Intake 承接）
  const mention = useMemo(
    () => parseAgentMention(promptInput, digitalEmployees),
    [promptInput, digitalEmployees]
  );
  const routeIndicator = mention ? mention.agentName : 'Intake-Agent';

  // @ 内联补全状态（mention 标准 UX）
  const [mentionDraft, setMentionDraft] = useState<MentionDraftState | null>(null);
  const [mentionActive, setMentionActive] = useState(0);
  const mentionCandidates = useMemo(
    () => filterMentionCandidates(mentionDraft?.query ?? '', digitalEmployees),
    [mentionDraft, digitalEmployees]
  );

  const applyMention = (handle: string) => {
    if (!mentionDraft) return;
    const { text, caret } = insertMentionHandle(promptInput, mentionDraft, handle);
    setPromptInput(text);
    setMentionDraft(null);
    requestAnimationFrame(() => {
      textareaRef.current?.focus();
      textareaRef.current?.setSelectionRange(caret, caret);
    });
  };

  const selectSession = (id: string | null) => {
    setActiveSessionId(id);
    setEditingMessageId(null);
  };

  const startFreshChat = () => {
    selectSession(null);
    setShowExamples(true);
    setTimeout(() => textareaRef.current?.focus(), 20);
  };

  // ----------------------------------------------------------
  // Dispatch：创建 DigitalTask + 追加 user/agent 消息
  // 路由 = @提及优先，否则默认 Intake；Code 模式默认 Shim
  // ----------------------------------------------------------
  const handleDispatchPrompt = (rawText?: string) => {
    const content = (rawText ?? promptInput).trim();
    if (!content) return;

    const route = resolveAgentRoute(content, digitalEmployees);
    const finalRoute =
      composerMode === 'code' && !route.mentioned
        ? { agentId: 'agent-shim-builder', agentName: 'Shim-Agent', category: 'service_edit' as TaskCategory }
        : route;

    // 直通校验（IA-Design §4：Review 只读禁直通，降级为 Intake 转派检视请求）
    const routeCheck = validateInterventionRoute(finalRoute.agentId);
    const effectiveRoute = routeCheck.allowed
      ? finalRoute
      : { agentId: 'agent-intake', agentName: 'Intake-Agent', category: finalRoute.category };

    const task = createDigitalTask({
      title: content.length > 36 ? `${content.slice(0, 36)}...` : content,
      description: content,
      category: effectiveRoute.category,
      priority: 'high',
      delegateAgentId: effectiveRoute.agentId,
      departmentId: currentWorkspace.id.includes('aero')
        ? 'aero-research'
        : 'ev-powertrain',
      departmentLabel: currentWorkspace.name,
      moduleId: selectedModule.id,
      linkedWorkflowId:
        effectiveRoute.category === 'service_edit' ? undefined : 'wf-motor-thermal-stress'
    });

    const replyText = buildAgentReplyText({
      agentName: effectiveRoute.agentName,
      workspaceName: currentWorkspace.name,
      gitRepo: currentWorkspace.gitRepo.repoName,
      dbSchema: currentWorkspace.dataSource.schemaNamespace,
      taskCode: task.code,
      prompt: content
    });

    const nowLabel = formatFullTimestamp(new Date());
    // 介入消息：「纠错：/改判：」前缀自动挂类型徽章 + baseVersion（锁定任务当前基线）
    const userMsg =
      appendInterventionMessage(content, task.baseline === 'official' ? 'v-official' : task.baseline === 'provisional' ? 'v-provisional' : 'v0') ??
      appendUserMessage(content);
    const agentMsg: SessionMessage = {
      id: `msg-a-${Date.now().toString(36)}`,
      role: 'agent',
      authorName: effectiveRoute.agentName,
      text: routeCheck.allowed ? replyText : `${routeCheck.degradeReason}。\n\n${replyText}`,
      createdTaskCode: task.code,
      createdTaskId: task.id,
      timestampLabel: 'just now',
      fullTimestamp: nowLabel
    };

    if (activeSession) {
      setSessions(prev =>
        prev.map(s =>
          s.id === activeSession.id
            ? { ...s, ageLabel: 'just now', status: 'working', messages: [...s.messages, userMsg, agentMsg] }
            : s
        )
      );
    } else {
      const newSession: AgentSession = {
        id: `session-${Date.now().toString(36)}`,
        issueCode: task.code,
        title: content.length > 42 ? `${content.slice(0, 42)}...` : content,
        category: CATEGORY_LABEL[effectiveRoute.category],
        status: 'working',
        delegatedTo: effectiveRoute.agentName,
        agentId: effectiveRoute.agentId,
        ageLabel: 'just now',
        messages: [userMsg, agentMsg]
      };
      setSessions(prev => [newSession, ...prev]);
      setActiveSessionId(newSession.id);
    }

    if (!rawText) setPromptInput('');
  };

  // ----------------------------------------------------------
  // 逐消息操作（§12.6 复刻：Copy / Edit / Reply / Branch）
  // ----------------------------------------------------------
  const copyMessage = async (msg: SessionMessage) => {
    try {
      await navigator.clipboard.writeText(msg.text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = msg.text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedMessageId(msg.id);
    setTimeout(() => setCopiedMessageId(null), 1200);
  };

  const saveEdit = () => {
    if (!editingMessageId || !activeSession) return;
    const text = editDraft.trim();
    setSessions(prev =>
      prev.map(s =>
        s.id === activeSession.id
          ? {
              ...s,
              messages: s.messages.map(m =>
                m.id === editingMessageId ? { ...m, text: text || m.text } : m
              )
            }
          : s
      )
    );
    setEditingMessageId(null);
  };

  const handleBranch = (msg: SessionMessage) => {
    if (!activeSession) return;
    const { sessions: next, branchedId } = branchSession(sessions, activeSession.id, msg.id);
    if (branchedId) {
      setSessions(next);
      selectSession(branchedId);
    }
  };

  const toggleDone = () => {
    if (!activeSession) return;
    setSessions(prev =>
      prev.map(s =>
        s.id === activeSession.id
          ? { ...s, status: s.status === 'working' ? 'done' : 'working' }
          : s
      )
    );
  };

  // ----------------------------------------------------------
  // 渲染片段
  // ----------------------------------------------------------
  const renderMessage = (msg: SessionMessage) => {
    if (msg.role === 'event') {
      const Icon =
        msg.eventKind === 'navigated'
          ? Navigation
          : msg.eventKind === 'delivered'
            ? GitPullRequest
            : Sparkles;
      return (
        <div key={msg.id} className="flex items-center gap-2 py-1 pl-6">
          <Icon className="w-3 h-3 text-[#5e636e] shrink-0" strokeWidth={1.6} />
          <span className="text-[12px] text-[#5e636e] truncate">{msg.text}</span>
          <time
            aria-label={msg.fullTimestamp}
            title={msg.fullTimestamp}
            className="text-[11px] font-mono text-[#5e636e] shrink-0 ml-auto"
          >
            {msg.timestampLabel}
          </time>
        </div>
      );
    }

    const isUser = msg.role === 'user';
    const linesCount = msg.codeBlock ? countCodeLines(msg.codeBlock.code) : 0;

    return (
      <div
        key={msg.id}
        aria-label={isUser ? 'User message' : 'AI message'}
        className="group relative py-3"
      >
        {/* 作者行：头像 + 名字 + 时间 */}
        <div className="flex items-center gap-2 pr-40">
          {isUser ? (
            <span
              aria-label={msg.authorName}
              className="w-[18px] h-[18px] rounded-full bg-[#5e6ad2] flex items-center justify-center text-[9px] font-medium text-white shrink-0"
            >
              {msg.authorName.charAt(0)}
            </span>
          ) : (
            <span
              aria-label={msg.authorName}
              className="w-[18px] h-[18px] rounded-full bg-[#5e6ad2]/20 flex items-center justify-center shrink-0"
            >
              <Bot className="w-2.5 h-2.5 text-[#8b95e8]" />
            </span>
          )}
          <span className="text-[13px] font-medium text-[#e5e5ee]">{msg.authorName}</span>
          <time
            aria-label={msg.fullTimestamp}
            title={msg.fullTimestamp}
            className="text-[11px] font-mono text-[#5e636e]"
          >
            {msg.timestampLabel}
          </time>
          {/* 直通介入类型徽章（IA-Design §4：纠错 / 改判 + baseVersion 乐观锁） */}
          {msg.intervention && (
            <span
              title={`直通介入 · baseVersion=${msg.intervention.baseVersion} 乐观锁`}
              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[4px] text-[10px] shrink-0 ${
                msg.intervention.kind === 'correction'
                  ? 'bg-[#5e6ad2]/20 text-[#8b95e8]'
                  : 'bg-[#f2c94c]/20 text-[#f2c94c]'
              }`}
            >
              {msg.intervention.kind === 'correction' ? '纠错' : '改判'}
              <span className="font-mono">base={msg.intervention.baseVersion}</span>
            </span>
          )}
        </div>

        {/* 逐消息 hover 操作行（Linear: Copy / Edit / Reply / Branch） */}
        <div className="absolute top-3 right-0 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-0.5 bg-[#13131c] rounded-[6px] border border-white/[0.06] p-0.5">
          <button
            type="button"
            aria-label="Copy message"
            title="Copy message"
            onClick={() => copyMessage(msg)}
            className="w-6 h-6 rounded-[4px] text-[#9a9aa2] hover:text-[#e5e5ee] hover:bg-white/[0.06] flex items-center justify-center transition-colors cursor-pointer"
          >
            {copiedMessageId === msg.id ? (
              <Check className="w-3 h-3 text-[#27a66b]" />
            ) : (
              <Copy className="w-3 h-3" />
            )}
          </button>
          {isUser ? (
            <button
              type="button"
              aria-label="Edit message"
              title="Edit message"
              onClick={() => {
                setEditingMessageId(msg.id);
                setEditDraft(msg.text);
              }}
              className="w-6 h-6 rounded-[4px] text-[#9a9aa2] hover:text-[#e5e5ee] hover:bg-white/[0.06] flex items-center justify-center transition-colors cursor-pointer"
            >
              <Pencil className="w-3 h-3" />
            </button>
          ) : (
            <>
              <button
                type="button"
                aria-label="Reply"
                title="Reply"
                onClick={() => textareaRef.current?.focus()}
                className="w-6 h-6 rounded-[4px] text-[#9a9aa2] hover:text-[#e5e5ee] hover:bg-white/[0.06] flex items-center justify-center transition-colors cursor-pointer"
              >
                <MessageSquare className="w-3 h-3" />
              </button>
              <button
                type="button"
                aria-label="Branch chat from here"
                title="Branch chat from here"
                onClick={() => handleBranch(msg)}
                className="w-6 h-6 rounded-[4px] text-[#9a9aa2] hover:text-[#e5e5ee] hover:bg-white/[0.06] flex items-center justify-center transition-colors cursor-pointer"
              >
                <GitBranch className="w-3 h-3" />
              </button>
            </>
          )}
        </div>

        {/* 正文（编辑态替换为 textarea） */}
        {editingMessageId === msg.id ? (
          <div className="mt-2 ml-6 space-y-2">
            <textarea
              rows={4}
              value={editDraft}
              onChange={e => setEditDraft(e.target.value)}
              aria-label="编辑消息内容"
              className="w-full resize-none bg-[#191a23] border border-white/[0.12] rounded-[8px] px-3 py-2 text-[13px] text-[#e5e5ee] focus:outline-none leading-relaxed"
            />
            <div className="flex items-center gap-2 text-[12px]">
              <button
                type="button"
                onClick={saveEdit}
                className="px-2.5 py-1 rounded-[6px] bg-[#5e6ad2] hover:bg-[#6a76de] text-white cursor-pointer transition-colors"
              >
                保存
              </button>
              <button
                type="button"
                onClick={() => setEditingMessageId(null)}
                className="px-2.5 py-1 rounded-[6px] text-[#9a9aa2] hover:text-[#e5e5ee] hover:bg-white/[0.06] cursor-pointer transition-colors"
              >
                取消
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-1.5 ml-6 text-[13px] leading-relaxed text-[#e5e5ee] space-y-2.5">
            {msg.text.split('\n\n').map((para, i) => (
              <p key={i}>{renderInlineCode(para)}</p>
            ))}
          </div>
        )}

        {/* Worked 步骤块（Linear 实测：-8px bleed + radius 4px + 13px tabular-nums muted） */}
        {msg.worked && (
          <div className="mt-2 ml-6">
            <button
              type="button"
              aria-expanded={!!expandedWorked[msg.id]}
              onClick={() =>
                setExpandedWorked(prev => ({ ...prev, [msg.id]: !prev[msg.id] }))
              }
              className="-mx-2 px-2 py-0.5 rounded-[4px] flex items-center gap-1 text-[13px] text-[#9a9aa2] tabular-nums hover:bg-white/[0.035] transition-colors cursor-pointer"
            >
              <ChevronRight
                className={`w-3 h-3 transition-transform ${expandedWorked[msg.id] ? 'rotate-90' : ''}`}
              />
              {formatWorkedLabel(msg.worked.seconds)}
            </button>
            {expandedWorked[msg.id] && (
              <div className="mt-1 ml-[3px] border-l border-white/[0.08] pl-3 space-y-1">
                {msg.worked.steps.map((step, i) => (
                  <div key={i} className="flex items-center gap-2 text-[12px] text-[#9a9aa2]">
                    <span className="w-1 h-1 rounded-full bg-[#5e636e] shrink-0" />
                    {step}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 折叠代码块（Linear 实测：语言标签 + Expand (N lines) + 行号） */}
        {msg.codeBlock && (
          <div className="mt-2 ml-6 rounded-[8px] border border-white/[0.08] bg-[#191a23] overflow-hidden">
            <button
              type="button"
              aria-expanded={!!expandedCode[msg.id]}
              onClick={() =>
                setExpandedCode(prev => ({ ...prev, [msg.id]: !prev[msg.id] }))
              }
              className="w-full px-3 py-2 flex items-center gap-2.5 text-left hover:bg-white/[0.03] transition-colors cursor-pointer"
            >
              <span className="text-[11px] font-mono text-[#9a9aa2]">
                {msg.codeBlock.language}
              </span>
              <span className="text-[12px] text-[#5e636e] tabular-nums">
                {expandedCode[msg.id] ? 'Collapse' : `Expand (${linesCount} lines)`}
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-[#5e636e] ml-auto transition-transform ${expandedCode[msg.id] ? 'rotate-180' : ''}`}
              />
            </button>
            {expandedCode[msg.id] && (
              <div className="border-t border-white/[0.06] overflow-x-auto">
                <pre className="flex py-2.5 text-[12px] font-mono leading-[1.7]">
                  <span aria-hidden="true" className="select-none px-3 text-right text-[#5e636e] sticky left-0">
                    {Array.from({ length: linesCount }, (_, i) => i + 1).join('\n')}
                  </span>
                  <code className="pr-4 text-[#d6d9e0]">{msg.codeBlock.code}</code>
                </pre>
              </div>
            )}
          </div>
        )}

        {/* 建档任务跳转链接（保留旧版导航价值） */}
        {msg.createdTaskId && (
          <div className="mt-2 ml-6 flex items-center gap-4 text-[12px]">
            <button
              type="button"
              onClick={() => {
                setSelectedTaskId(msg.createdTaskId || null);
                setActiveTab('my-issues');
                setActiveNavId('my-issues');
              }}
              className="text-[#8b95e8] hover:text-[#e5e5ee] inline-flex items-center gap-1 cursor-pointer transition-colors"
            >
              <span>在 My Issues 追踪 {msg.createdTaskCode}</span>
              <ArrowRight className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('service-lifecycle');
                setActiveNavId('service-lifecycle');
              }}
              className="text-[#9a9aa2] hover:text-[#e5e5ee] inline-flex items-center gap-1 cursor-pointer transition-colors"
            >
              <span>查看代码检视 Reviews</span>
            </button>
          </div>
        )}
      </div>
    );
  };

  const renderComposer = (mode: 'session' | 'draft') => (
    <form
      onSubmit={e => {
        e.preventDefault();
        handleDispatchPrompt();
      }}
      className="relative bg-[#191a23] border border-white/[0.09] focus-within:border-white/[0.18] rounded-[12px] p-3.5 transition-colors shadow-[0_12px_40px_rgba(0,0,0,0.35)]"
    >
      {/* Chat | Code 模式 tabs（Linear Workbench 实测：位于 composer 正上方） */}
      <div
        role="tablist"
        aria-label="会话模式"
        className="mb-2 inline-flex items-center gap-0.5 rounded-[8px] bg-white/[0.04] p-0.5"
      >
        {(['chat', 'code'] as const).map(tab => (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={composerMode === tab}
            onClick={() => setComposerMode(tab)}
            className={`px-3 py-1 rounded-[6px] text-[12px] font-medium transition-colors cursor-pointer ${
              composerMode === tab
                ? 'bg-white/[0.1] text-[#e5e5ee]'
                : 'text-[#9a9aa2] hover:text-[#e5e5ee]'
            }`}
          >
            {tab === 'chat' ? 'Chat' : 'Code'}
          </button>
        ))}
      </div>

      {/* @ 内联补全 popover（mention 标准 UX，非选择列表） */}
      {mentionDraft && mentionCandidates.length > 0 && (
        <div
          role="listbox"
          aria-label="选择要提及的数字员工"
          className="absolute left-2 bottom-full mb-2 w-[272px] z-30 bg-[#191a23] border border-white/[0.1] rounded-[8px] shadow-2xl py-1.5 text-[12px]"
        >
          <div className="px-3 pb-1 text-[11px] text-[#5e636e]">提及数字员工 · ↑↓ 选择，Enter 插入</div>
          {mentionCandidates.map((agent, i) => (
            <div
              key={agent.id}
              role="option"
              aria-selected={mentionActive === i}
              onMouseDown={e => {
                e.preventDefault(); // 保持 textarea 焦点
                applyMention(agent.handle);
              }}
              className={`px-3 py-1.5 flex items-center gap-2 cursor-pointer transition-colors ${
                mentionActive === i
                  ? 'bg-white/[0.075] text-[#e5e5ee]'
                  : 'text-[#9a9aa2] hover:bg-white/[0.035]'
              }`}
            >
              <span className="w-[14px] h-[14px] rounded-full bg-[#5e6ad2]/20 flex items-center justify-center shrink-0">
                <Bot className="w-2 h-2 text-[#8b95e8]" />
              </span>
              <span className="min-w-0 truncate">
                <span className="text-[#e5e5ee]">{agent.name}</span>{' '}
                <span className="font-mono text-[#5e636e]">{agent.handle}</span>
              </span>
              <span className="ml-auto shrink-0 text-[11px] text-[#5e636e]">{agent.phase}</span>
            </div>
          ))}
        </div>
      )}

      <textarea
        ref={textareaRef}
        rows={mode === 'draft' ? 3 : 2}
        value={promptInput}
        onChange={e => {
          setPromptInput(e.target.value);
          const draft = detectMentionDraft(e.target.value, e.target.selectionStart);
          setMentionDraft(draft);
          setMentionActive(0);
        }}
        aria-expanded={mentionDraft !== null && mentionCandidates.length > 0}
        aria-controls={mentionDraft ? 'mention-listbox' : undefined}
        onKeyDown={e => {
          // mention 补全优先级：↑↓ 导航、Enter/Tab 选中、Esc 关闭
          if (mentionDraft && mentionCandidates.length > 0) {
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              e.preventDefault();
              setMentionActive(i =>
                e.key === 'ArrowDown'
                  ? (i + 1) % mentionCandidates.length
                  : (i - 1 + mentionCandidates.length) % mentionCandidates.length
              );
              return;
            }
            if (e.key === 'Enter' || e.key === 'Tab') {
              e.preventDefault();
              applyMention(mentionCandidates[mentionActive].handle);
              return;
            }
            if (e.key === 'Escape') {
              e.preventDefault();
              setMentionDraft(null);
              return;
            }
          }
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleDispatchPrompt();
          }
        }}
        placeholder={
          mode === 'session'
            ? 'Reply…'
            : '向平台提出你的需求或 idea… 默认由需求数字员工承接；@提及可指定成员（如 @test-runner）'
        }
        aria-label={mode === 'session' ? '回复会话' : '向数字员工提问或委派任务'}
        className="w-full resize-none bg-transparent text-[15px] text-[#e5e5ee] placeholder-[#5e636e] focus:outline-none leading-relaxed"
      />

      <div className="flex items-center justify-between pt-2">
        <div className="flex items-center gap-1.5 min-w-0">
          {/* 环境 chip（Linear 实测三连 chips 之首：No environment ⌄） */}
          <span
            title="演示环境未接入环境选择"
            className="h-6 px-2 rounded-full bg-white/[0.06] border border-white/[0.08] text-[12px] text-[#9a9aa2] inline-flex items-center gap-1 cursor-default shrink-0"
          >
            {mode === 'session' ? 'Sandbox-2' : 'No environment'}
            <ChevronDown className="w-3 h-3" />
          </span>

          {/* Agent chip（被动指示器：实时显示 @提及解析结果；
              无 @ = 默认需求数字员工 Intake 承接，不做选择列表） */}
          {mode === 'draft' ? (
            <span
              title={mention ? `已指定 ${mention.agentName}（@提及）` : '默认由 Intake-Agent（需求）承接；输入 @handle 可指定成员'}
              aria-label={`承接数字员工：${routeIndicator}`}
              className="h-6 pl-1 pr-2 rounded-full bg-white/[0.06] border border-white/[0.08] text-[12px] text-[#e5e5ee] inline-flex items-center gap-1.5 cursor-default shrink-0"
            >
              <span className="w-[14px] h-[14px] rounded-full bg-[#5e6ad2]/20 flex items-center justify-center shrink-0">
                <Bot className="w-2 h-2 text-[#8b95e8]" />
              </span>
              <span>{routeIndicator}</span>
              {mention && (
                <span className="text-[10px] font-mono text-[#8b95e8]">via @</span>
              )}
            </span>
          ) : (
            <span
              title={`该会话已绑定 ${activeSession?.delegatedTo}`}
              className="h-6 pl-1 pr-2 rounded-full bg-white/[0.06] border border-white/[0.08] text-[12px] text-[#e5e5ee] inline-flex items-center gap-1.5 cursor-default"
            >
              <span className="w-[14px] h-[14px] rounded-full bg-[#5e6ad2]/20 flex items-center justify-center shrink-0">
                <Bot className="w-2 h-2 text-[#8b95e8]" />
              </span>
              <span>{activeSession?.delegatedTo}</span>
            </span>
          )}

          {/* 直通校验降级提示（IA-Design §4：Review 只读禁直通派活） */}
          {mode === 'draft' && mention && !validateInterventionRoute(mention.agentId).allowed && (
            <span className="h-6 px-2 rounded-full bg-[#f2c94c]/10 border border-[#f2c94c]/25 text-[11px] text-[#f2c94c] inline-flex items-center gap-1 shrink-0">
              <ShieldCheck className="w-3 h-3" />
              将降级为 Intake 转派
            </span>
          )}

          {/* Project chip（Linear 实测三连 chips 之末：Project ⌄ → 我们这里映射当前工作空间） */}
          <span
            title={currentWorkspace.name}
            className="h-6 px-2 rounded-full bg-white/[0.06] border border-white/[0.08] text-[12px] text-[#9a9aa2] inline-flex items-center gap-1 cursor-default shrink-0 font-mono"
          >
            {currentWorkspace.shortCode}
            <ChevronDown className="w-3 h-3" />
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* 语音输入（Linear 实测 composer 右下 mic；演示环境装饰按钮） */}
          <button
            type="button"
            aria-label="Dictate message"
            title="演示环境未接入语音输入"
            className="w-7 h-7 rounded-full text-[#9a9aa2] hover:text-[#e5e5ee] hover:bg-white/[0.06] flex items-center justify-center transition-colors cursor-pointer"
          >
            <Mic className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            aria-label="Attach images, files, or videos"
            title="演示环境未接入附件"
            className="w-7 h-7 rounded-full text-[#9a9aa2] hover:text-[#e5e5ee] hover:bg-white/[0.06] flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <Paperclip className="w-3.5 h-3.5" />
          </button>
          {mode === 'session' ? (
            <div className="relative">
              <button
                type="button"
                aria-label="Display options"
                aria-expanded={displayOptionsOpen}
                onClick={() => setDisplayOptionsOpen(prev => !prev)}
                className="w-7 h-7 rounded-full text-[#9a9aa2] hover:text-[#e5e5ee] hover:bg-white/[0.06] flex items-center justify-center transition-colors cursor-pointer"
              >
                <Settings2 className="w-3.5 h-3.5" />
              </button>
              {displayOptionsOpen && (
                <div
                  role="menu"
                  aria-label="会话显示选项"
                  className="absolute right-0 bottom-9 w-[168px] z-30 bg-[#191a23] border border-white/[0.1] rounded-[8px] shadow-2xl py-1.5 text-[12px]"
                >
                  <button
                    type="button"
                    role="menuitemcheckbox"
                    aria-checked={showEvents}
                    onClick={() => setShowEvents(prev => !prev)}
                    className="w-full px-3 py-1.5 text-left text-[#e5e5ee] hover:bg-white/[0.05] cursor-pointer flex items-center justify-between"
                  >
                    <span>显示事件消息</span>
                    {showEvents && <Check className="w-3 h-3 text-[#5e6ad2]" />}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowExamples(true)}
              title="显示示例任务模板"
              aria-label="显示示例任务模板"
              className="w-7 h-7 rounded-full text-[#9a9aa2] hover:text-[#e5e5ee] hover:bg-white/[0.06] flex items-center justify-center transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
          )}
          <button
            type="submit"
            aria-label="发送指令给数字员工"
            className="w-7 h-7 rounded-full bg-[#5e6ad2] hover:bg-[#6a76de] text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
        </div>
      </div>
    </form>
  );

  // ---------------------------------------------------------------
  // 布局：会话管理列表由 Sidebar Workbench 聚类 panel 承载（12-10 拍板），
  // 本视图只保留 右侧会话列（max-w-821px）+ composer
  // ---------------------------------------------------------------
  return (
    <div className="flex-1 min-h-0 flex bg-[#13131c] overflow-hidden">
      {/* 主区域 */}
      {activeSession ? (
        <div className="flex-1 min-h-0 flex flex-col">
          {/* 会话页头：code + title + category + shimmer 状态 + Mark as done */}
          <div className="h-11 px-6 border-b border-white/[0.06] flex items-center justify-between gap-4 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="font-mono text-[12px] text-[#9a9aa2] shrink-0">
                {activeSession.issueCode}
              </span>
              <span className="text-[13px] font-medium text-[#e5e5ee] truncate">
                {activeSession.title}
              </span>
              <span className="px-2 py-0.5 rounded-[5px] bg-white/[0.04] border border-white/[0.06] text-[11px] text-[#9a9aa2] shrink-0 hidden md:inline">
                {activeSession.category}
              </span>
              <span className="flex items-center gap-1.5 shrink-0">
                {activeSession.status === 'working' ? (
                  <>
                    <span className="w-1.5 h-1.5 rounded-full bg-[#5e6ad2] animate-pulse" />
                    <span className="agent-shimmer text-[13px] font-medium text-[#8b95e8]">
                      Agent is working
                    </span>
                  </>
                ) : (
                  <span className="text-[13px] font-medium text-[#27a66b]">Done</span>
                )}
                <span className="text-[13px] text-[#5e636e]">
                  , delegated to {activeSession.delegatedTo}
                </span>
              </span>
            </div>

            <button
              type="button"
              aria-label={activeSession.status === 'done' ? 'Reopen session' : 'Mark as done'}
              title={activeSession.status === 'done' ? '点击重新打开会话' : 'Mark as done'}
              onClick={toggleDone}
              className={`px-2.5 py-1 rounded-[6px] text-[12px] flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 ${
                activeSession.status === 'done'
                  ? 'bg-[#27a66b]/10 text-[#27a66b] hover:bg-[#27a66b]/20'
                  : 'bg-white/[0.05] hover:bg-white/[0.09] text-[#e5e5ee]'
              }`}
            >
              {activeSession.status === 'done' ? (
                <CheckCircle2 className="w-3 h-3" />
              ) : (
                <Check className="w-3 h-3" />
              )}
              <span>{activeSession.status === 'done' ? 'Done' : 'Mark as done'}</span>
            </button>
          </div>

          {/* 会话列（821px 居中，Linear 实测） */}
          <div className="flex-1 overflow-y-auto">
            <div className="max-w-[821px] mx-auto w-full px-6 py-4">
              <div className="divide-y divide-white/[0.04]">
                {visibleMessages.map(renderMessage)}
              </div>
            </div>
          </div>

          {/* 底部 composer */}
          <div className="shrink-0 border-t border-white/[0.06] px-6 py-3">
            <div className="max-w-[821px] mx-auto w-full">
              {/* 配额 / 冻结显示（IA-Design §4：直通现场展示绑定任务的配额与 80% 预警） */}
              {boundTask && (
                <div className="mb-3 rounded-[8px] border border-white/[0.07] bg-[#191a23]/70 px-3 py-2 flex items-center gap-4 text-[11px]">
                  <span className="text-[#5e636e] shrink-0">{boundTask.code} · {state7Label(boundTask.state7)}</span>
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <span className="text-[#9a9aa2] shrink-0">机时</span>
                    <div className="w-16 h-1 rounded-full bg-white/[0.06] overflow-hidden shrink-0">
                      <div
                        className={`h-full ${isQuotaWarning(boundTask.quota) ? 'bg-[#f2994a]' : 'bg-[#5e6ad2]'}`}
                        style={{ width: `${Math.min(quotaPercent(boundTask.quota).machine, 100)}%` }}
                      />
                    </div>
                    <span className="font-mono tabular-nums text-[#9a9aa2]">
                      {quotaPercent(boundTask.quota).machine}%
                    </span>
                  </div>
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-[#9a9aa2] shrink-0">Token</span>
                    <div className="w-16 h-1 rounded-full bg-white/[0.06] overflow-hidden shrink-0">
                      <div
                        className={`h-full ${isQuotaWarning(boundTask.quota) ? 'bg-[#f2994a]' : 'bg-[#5e6ad2]'}`}
                        style={{ width: `${Math.min(quotaPercent(boundTask.quota).token, 100)}%` }}
                      />
                    </div>
                    <span className="font-mono tabular-nums text-[#9a9aa2]">
                      {quotaPercent(boundTask.quota).token}%
                    </span>
                  </div>
                  {isQuotaWarning(boundTask.quota) && (
                    <span className="text-[#f2994a] shrink-0">已达 80% 预警线</span>
                  )}
                  {boundTask.state7 === 'blocked' && (
                    <span className="text-[#e5484d] shrink-0">任务已冻结 · 等待解除阻塞</span>
                  )}
                </div>
              )}
              {renderComposer('session')}
            </div>
          </div>
        </div>
      ) : (
        /* New chat 草稿态（保留旧版居中 starter） */
        <div className="flex-1 min-h-0 overflow-y-auto">
          <div className="w-full max-w-[700px] mx-auto px-6 pt-10 pb-14 flex flex-col justify-center min-h-full">
            <div aria-hidden="true" className="pointer-events-none flex justify-center -mb-20 select-none">
              <svg viewBox="0 0 160 160" className="w-40 h-40 text-white/[0.035]" fill="none">
                <circle cx="80" cy="80" r="68" stroke="currentColor" strokeWidth="10" />
                <path
                  d="M28 96 L64 132 M22 72 L88 138 M34 48 L112 126"
                  stroke="currentColor"
                  strokeWidth="9"
                  strokeLinecap="round"
                />
              </svg>
            </div>

            <div className="relative z-10">{renderComposer('draft')}</div>

            <div className="mt-4 flex justify-center relative z-10">
              <button
                type="button"
                onClick={() => setWorkspaceModalMode('git')}
                className="h-7 px-3.5 rounded-full bg-white/[0.045] hover:bg-white/[0.08] border border-white/[0.08] text-[12px] text-[#e5e5ee] inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <GitBranch className="w-3.5 h-3.5 text-[#9a9aa2]" />
                <span>
                  Connect Git provider ·{' '}
                  <span className="font-mono text-[#9a9aa2]">
                    {currentWorkspace.gitRepo.repoName.split(':').pop()}
                  </span>
                </span>
              </button>
            </div>

            {showExamples && (
              <section className="mt-8 space-y-3 relative z-10">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] text-[#9a9aa2]">
                    Get started with some examples
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowExamples(false)}
                    aria-label="关闭示例提示卡片"
                    className="text-[#5e636e] hover:text-[#e5e5ee] p-1 rounded transition-colors cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {STARTER_EXAMPLES.map(item => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleDispatchPrompt(item.prompt)}
                        className="p-4 rounded-[8px] border border-white/[0.06] bg-white/[0.015] hover:bg-white/[0.035] hover:border-white/[0.12] text-left transition-colors cursor-pointer flex flex-col gap-3"
                      >
                        <Icon className="w-4 h-4 text-[#9a9aa2]" strokeWidth={1.6} />
                        <div className="space-y-1">
                          <div className="text-[13px] font-medium text-[#e5e5ee]">
                            {item.title}
                          </div>
                          <p className="text-[12px] text-[#9a9aa2] leading-relaxed">
                            {item.subtitle}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
