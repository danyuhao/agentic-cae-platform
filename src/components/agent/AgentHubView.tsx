import React, { useMemo, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  ArrowRight,
  ArrowUp,
  Box,
  ChevronDown,
  GitBranch,
  Plus,
  Search,
  Sparkles,
  X
} from 'lucide-react';
import {
  AgentThread,
  buildAgentReplyText,
  createInitialAgentThreads,
  inferAgentRoute
} from '../../utils/agentThreadUtils';

const STARTER_EXAMPLES = [
  {
    id: 'ex-microservice',
    icon: Box,
    title: '提取求解器微服务',
    subtitle: '读取求解器手册并在代码仓生成 6-Hook 契约 PR',
    prompt: '读取 CalculiX 2.21 热边界手册，在当前代码仓生成 6-Hook 微服务契约 PR 并跑通沙箱校验'
  },
  {
    id: 'ex-research',
    icon: Search,
    title: '调研历史算例基线',
    subtitle: '跨工作空间检索 800V 电机与电池包温升收敛报告',
    prompt: '检索 800V 电机与电池包历史仿真算例，汇总峰值温升、残差收敛趋势与算力瓶颈'
  },
  {
    id: 'ex-workflow',
    icon: Sparkles,
    title: '创建自动化仿真工作流',
    subtitle: '连接当前空间数据库与外部 API 编排多物理场耦合流',
    prompt: '基于当前工作空间数据库与外部 API，创建电磁-热-结构多物理场自动化耦合工作流'
  }
];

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
    setActiveNavId
  } = useApp();

  const [threads, setThreads] = useState<AgentThread[]>(() =>
    createInitialAgentThreads(digitalTasks)
  );
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [preferredAgentId, setPreferredAgentId] = useState<string>('auto');
  const [isNewChatMenuOpen, setIsNewChatMenuOpen] = useState(false);
  const [showExamples, setShowExamples] = useState(true);
  const [promptInput, setPromptInput] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const activeThread = useMemo(
    () => threads.find(t => t.id === activeThreadId) || null,
    [threads, activeThreadId]
  );

  const topRecentThread = threads[0];

  const startFreshChat = (agentChoice: string = 'auto') => {
    setPreferredAgentId(agentChoice);
    setActiveThreadId(null);
    setIsNewChatMenuOpen(false);
    setShowExamples(true);
    setTimeout(() => textareaRef.current?.focus(), 20);
  };

  const handleDispatchPrompt = (rawText?: string) => {
    const content = (rawText ?? promptInput).trim();
    if (!content) return;

    const route = inferAgentRoute(content, preferredAgentId);
    const task = createDigitalTask({
      title: content.length > 36 ? `${content.slice(0, 36)}...` : content,
      description: content,
      category: route.category,
      priority: 'high',
      delegateAgentId: route.agentId,
      departmentId: currentWorkspace.id.includes('aero')
        ? 'aero-research'
        : 'ev-powertrain',
      departmentLabel: currentWorkspace.name,
      moduleId: selectedModule.id,
      linkedWorkflowId:
        route.category === 'service_edit' ? undefined : 'wf-motor-thermal-stress'
    });

    const replyText = buildAgentReplyText({
      agentName: route.agentName,
      workspaceName: currentWorkspace.name,
      gitRepo: currentWorkspace.gitRepo.repoName,
      dbSchema: currentWorkspace.dataSource.schemaNamespace,
      taskCode: task.code,
      prompt: content
    });

    const userMsg = {
      id: `msg-u-${Date.now()}`,
      role: 'user' as const,
      text: content,
      timestampLabel: 'just now'
    };
    const agentMsg = {
      id: `msg-a-${Date.now() + 1}`,
      role: 'agent' as const,
      agentName: route.agentName,
      text: replyText,
      createdTaskCode: task.code,
      createdTaskId: task.id,
      timestampLabel: 'just now'
    };

    if (activeThread) {
      setThreads(prev =>
        prev.map(t =>
          t.id === activeThread.id
            ? {
                ...t,
                ageLabel: 'just now',
                messages: [...t.messages, userMsg, agentMsg]
              }
            : t
        )
      );
    } else {
      const newThread: AgentThread = {
        id: `thread-${Date.now().toString(36)}`,
        title: content.length > 42 ? `${content.slice(0, 42)}...` : content,
        ageLabel: 'just now',
        targetAgentId: route.agentId,
        messages: [userMsg, agentMsg]
      };
      setThreads(prev => [newThread, ...prev]);
      setActiveThreadId(newThread.id);
    }

    if (!rawText) {
      setPromptInput('');
    }
  };

  const selectedAgentLabel =
    preferredAgentId === 'auto'
      ? 'Auto 智能路由'
      : digitalEmployees.find(a => a.id === preferredAgentId)?.name || 'Agent';

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#121316] overflow-y-auto">
      {/* Linear Agent Sub-Header: New chat dropdown + Recent thread chip */}
      <div className="px-6 pt-3.5 pb-2 space-y-2.5 shrink-0">
        <div className="relative inline-block">
          <button
            type="button"
            onClick={() => setIsNewChatMenuOpen(prev => !prev)}
            aria-expanded={isNewChatMenuOpen}
            aria-haspopup="menu"
            className="h-7 px-3 rounded-full bg-white/[0.06] hover:bg-white/[0.1] border border-white/[0.08] text-[12px] font-medium text-[#f7f8f8] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <span>New chat</span>
            <ChevronDown className="w-3.5 h-3.5 text-[#8a8f98]" />
          </button>

          {isNewChatMenuOpen && (
            <div
              role="menu"
              aria-label="选择数字员工对话模式"
              className="absolute left-0 top-9 w-[236px] z-30 bg-[#15161a] border border-white/[0.1] rounded-[8px] shadow-2xl py-1.5 text-[12px]"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => startFreshChat('auto')}
                className="w-full px-3 py-1.5 text-left text-[#f7f8f8] hover:bg-white/[0.05] cursor-pointer flex items-center justify-between"
              >
                <span>New chat · Auto 智能路由</span>
                {preferredAgentId === 'auto' && <span className="text-[#5e6ad2]">●</span>}
              </button>
              <div className="border-t border-white/[0.06] my-1" />
              {digitalEmployees.map(agent => (
                <button
                  key={agent.id}
                  type="button"
                  role="menuitem"
                  onClick={() => startFreshChat(agent.id)}
                  className="w-full px-3 py-1.5 text-left text-[#d0d6e0] hover:text-[#f7f8f8] hover:bg-white/[0.05] cursor-pointer flex items-center justify-between"
                >
                  <span>
                    {agent.name}{' '}
                    <span className="text-[#5e636e] font-mono">{agent.handle}</span>
                  </span>
                  {preferredAgentId === agent.id && (
                    <span className="text-[#5e6ad2]">●</span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {topRecentThread && (
          <div>
            <button
              type="button"
              onClick={() => setActiveThreadId(topRecentThread.id)}
              className={`max-w-[320px] px-3 py-1.5 rounded-[7px] border text-[12px] inline-flex items-center justify-between gap-4 transition-colors cursor-pointer ${
                activeThreadId === topRecentThread.id
                  ? 'bg-white/[0.07] border-white/[0.12] text-[#f7f8f8]'
                  : 'bg-white/[0.03] border-white/[0.06] text-[#d0d6e0] hover:bg-white/[0.05]'
              }`}
            >
              <span className="flex items-center gap-2 min-w-0">
                <span className="w-2 h-2 rounded-full bg-[#5e6ad2] shrink-0" />
                <span className="truncate">{topRecentThread.title}</span>
              </span>
              <span className="text-[11px] font-mono text-[#5e636e] shrink-0">
                {topRecentThread.ageLabel}
              </span>
            </button>
          </div>
        )}
      </div>

      {/* Centered Linear Agent Workspace */}
      <div className="flex-1 w-full max-w-[700px] mx-auto px-6 pt-10 pb-14 flex flex-col justify-center relative">
        {/* Subtle Linear-style Background Watermark Ring */}
        <div
          aria-hidden="true"
          className="pointer-events-none flex justify-center -mb-20 select-none"
        >
          <svg
            viewBox="0 0 160 160"
            className="w-40 h-40 text-white/[0.035]"
            fill="none"
          >
            <circle cx="80" cy="80" r="68" stroke="currentColor" strokeWidth="10" />
            <path
              d="M28 96 L64 132 M22 72 L88 138 M34 48 L112 126"
              stroke="currentColor"
              strokeWidth="9"
              strokeLinecap="round"
            />
          </svg>
        </div>

        {/* Active Conversation Messages (when thread selected or dispatched) */}
        {activeThread && activeThread.messages.length > 0 && (
          <div className="mb-5 space-y-3 border-b border-white/[0.06] pb-5 relative z-10">
            <div className="flex items-center justify-between text-[12px] text-[#8a8f98]">
              <span className="flex items-center gap-2 truncate">
                <span className="w-2 h-2 rounded-full bg-[#5e6ad2]" />
                <span className="text-[#f7f8f8] font-medium truncate">
                  {activeThread.title}
                </span>
              </span>
              <button
                type="button"
                onClick={() => startFreshChat(preferredAgentId)}
                className="text-[12px] text-[#8a8f98] hover:text-[#f7f8f8] cursor-pointer shrink-0"
              >
                返回空白提问
              </button>
            </div>

            <div className="space-y-3 max-h-[260px] overflow-y-auto pr-1">
              {activeThread.messages.map(msg => (
                <div
                  key={msg.id}
                  className={`rounded-[8px] px-3.5 py-2.5 text-[13px] leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-white/[0.04] text-[#f7f8f8] border border-white/[0.06]'
                      : 'bg-[#16171b] text-[#d0d6e0] border border-white/[0.08]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1 text-[11px] text-[#8a8f98]">
                    <span className="font-mono">
                      {msg.role === 'user' ? 'CAE Lead' : msg.agentName || 'Agent'}
                    </span>
                    <span className="font-mono text-[#5e636e]">{msg.timestampLabel}</span>
                  </div>
                  <p>{msg.text}</p>
                  {msg.createdTaskId && (
                    <div className="mt-2 pt-2 border-t border-white/[0.05] flex items-center gap-4 text-[12px]">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedTaskId(msg.createdTaskId || null);
                          setActiveTab('my-issues');
                          setActiveNavId('my-issues');
                        }}
                        className="text-[#8b95e8] hover:text-[#f7f8f8] inline-flex items-center gap-1 cursor-pointer"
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
                        className="text-[#8a8f98] hover:text-[#f7f8f8] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <span>查看代码检视 Reviews</span>
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Main Prompt Composer Box (Exact Linear Dark Rounded Box) */}
        <form
          onSubmit={e => {
            e.preventDefault();
            handleDispatchPrompt();
          }}
          className="relative z-10 bg-[#17181c] border border-white/[0.09] focus-within:border-white/[0.18] rounded-[12px] p-3.5 transition-colors shadow-[0_12px_40px_rgba(0,0,0,0.35)]"
        >
          <textarea
            ref={textareaRef}
            rows={3}
            value={promptInput}
            onChange={e => setPromptInput(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleDispatchPrompt();
              }
            }}
            placeholder="Ask Agent... 输入微服务同步、工作流编排或算例调研指令"
            aria-label="向数字员工提问或委派任务"
            className="w-full resize-none bg-transparent text-[14px] text-[#f7f8f8] placeholder-[#5e636e] focus:outline-none leading-relaxed"
          />

          <div className="flex items-center justify-between pt-2">
            <span className="text-[11px] font-mono text-[#5e636e]">
              {selectedAgentLabel} · {currentWorkspace.shortCode}
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowExamples(true)}
                title="显示示例任务模板"
                aria-label="显示示例任务模板"
                className="w-7 h-7 rounded-full text-[#8a8f98] hover:text-[#f7f8f8] hover:bg-white/[0.06] flex items-center justify-center transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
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

        {/* Centered Connect Git Provider Pill */}
        <div className="mt-4 flex justify-center relative z-10">
          <button
            type="button"
            onClick={() => setWorkspaceModalMode('git')}
            className="h-7 px-3.5 rounded-full bg-white/[0.045] hover:bg-white/[0.08] border border-white/[0.08] text-[12px] text-[#d0d6e0] hover:text-[#f7f8f8] inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            <GitBranch className="w-3.5 h-3.5 text-[#8a8f98]" />
            <span>
              Connect Git provider ·{' '}
              <span className="font-mono text-[#8a8f98]">
                {currentWorkspace.gitRepo.repoName.split(':').pop()}
              </span>
            </span>
          </button>
        </div>

        {/* Dismissible Examples Section (Matching Linear 3-column hairline cards) */}
        {showExamples && (
          <section className="mt-8 space-y-3 relative z-10">
            <div className="flex items-center justify-between">
              <span className="text-[12px] text-[#8a8f98]">
                Get started with some examples
              </span>
              <button
                type="button"
                onClick={() => setShowExamples(false)}
                aria-label="关闭示例提示卡片"
                className="text-[#5e636e] hover:text-[#d0d6e0] p-1 rounded transition-colors cursor-pointer"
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
                    className="p-4 rounded-[8px] border border-white/[0.06] bg-white/[0.015] hover:bg-white/[0.04] hover:border-white/[0.12] text-left transition-colors cursor-pointer flex flex-col gap-3"
                  >
                    <Icon className="w-4 h-4 text-[#8a8f98]" strokeWidth={1.6} />
                    <div className="space-y-1">
                      <div className="text-[13px] font-medium text-[#f7f8f8]">
                        {item.title}
                      </div>
                      <p className="text-[12px] text-[#8a8f98] leading-relaxed">
                        {item.subtitle}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Recent Agent Session History List */}
        <section className="mt-7 divide-y divide-white/[0.04] relative z-10">
          {threads.map(thread => (
            <button
              key={thread.id}
              type="button"
              onClick={() => setActiveThreadId(thread.id)}
              className={`w-full py-2.5 px-2 -mx-2 rounded-[6px] flex items-center justify-between gap-4 text-left text-[13px] transition-colors cursor-pointer ${
                activeThreadId === thread.id
                  ? 'bg-white/[0.05] text-[#f7f8f8]'
                  : 'text-[#d0d6e0] hover:bg-white/[0.025] hover:text-[#f7f8f8]'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <span className="w-2 h-2 rounded-full bg-[#5e6ad2] shrink-0" />
                <span className="truncate">{thread.title}</span>
              </span>
              <span className="text-[12px] font-mono text-[#5e636e] shrink-0">
                {thread.ageLabel}
              </span>
            </button>
          ))}
        </section>
      </div>
    </div>
  );
};
