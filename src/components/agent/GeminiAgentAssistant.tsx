import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import { ChatMessage, ShimGenerationParams, WorkflowGenerationParams } from '../../types';
import {
  Sparkles,
  Bot,
  User,
  Send,
  X,
  Code2,
  Workflow,
  Copy,
  Check,
  Play,
  RotateCcw,
  CheckCircle2,
  Terminal,
  Cpu,
  Zap,
  Boxes,
  FileCode,
  Layers,
  ChevronRight,
  ExternalLink,
  Sliders,
  ShieldCheck,
  RefreshCw,
  Lightbulb,
  ArrowRight
} from 'lucide-react';

const QUICK_PROMPTS = [
  '服务生命周期管理的适配器代码，可以通过 Agentic 方式生成吗？',
  '工作流编排除了手动连线和写代码，可以用 AI 自动生成吗？',
  '为 Altair Radioss 显式动力学求解器生成完整的 6-Hook Python 驱动代码',
  '生成电池包 300A 快充热-流-固三场双向耦合 Temporal 工作流',
  '如何将自研 Fortran 命令行求解器零侵入封装为 Sidecar 微服务？'
];

export const GeminiAgentAssistant: React.FC = () => {
  const {
    isAiAssistantOpen,
    setIsAiAssistantOpen,
    aiAssistantTab,
    setAiAssistantTab,
    pendingAiPrompt,
    setPendingAiPrompt,
    setGeneratedCustomShim,
    injectWorkflowConfig,
    setActiveTab
  } = useApp();

  // Model selection
  const [selectedModel, setSelectedModel] = useState<string>('gemini-3.8-flash');

  // Role persona
  const [activeRole, setActiveRole] = useState<'shim' | 'workflow' | 'general'>('shim');

  // Chat state
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'msg-welcome',
      role: 'assistant',
      content: `您好！我是 **Agentic CAE 平台智能架构助手** (基于 Gemini 3.8 Flash)。

我可以为您提供：
1. **Agentic 适配垫片 (Shim Driver) 自动生成**：针对任意裸 CLI 仿真求解器（OpenFOAM, CalculiX, Fluent, Abaqus, 自研 Fortran 等），一键合成标准 6-Hook Python/Go 微服务驱动代码。
2. **AI 多物理场工作流编排合成**：将自然语言工况描述直接转化为 Temporal Durable 编排代码与可视化 DAG 画布拓扑。
3. **仿真解耦与架构咨询**：解答工具与模组解耦、License 调度与 Sidecar 鉴权设计。

您可以直接在下方提问，或切换到「Shim 生成器」与「工作流生成器」快速合成！`,
      timestamp: new Date().toLocaleTimeString(),
      model: 'gemini-3.8-flash',
      status: 'success'
    }
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Shim Generator Form state
  const [shimParams, setShimParams] = useState<ShimGenerationParams>({
    toolName: 'Radioss',
    solverType: 'FEA / 显式碰撞动力学',
    cliPattern: 'radioss -nt 16 run_0000.rad',
    licenseType: 'Altair Units / FlexNet Tokens (8 tokens)',
    stopSignal: 'STOP 信号文件 / SIGTERM',
    description: '非线性大变形冲击碰撞分析，输出 run_0001.h3d 与 animation 文件'
  });
  const [generatedShimCode, setGeneratedShimCodeLocal] = useState<string>('');
  const [isGeneratingShim, setIsGeneratingShim] = useState(false);

  // Workflow Generator Form state
  const [workflowParams, setWorkflowParams] = useState<WorkflowGenerationParams>({
    prompt: '动力电池冷板 300A 快充热-流耦合：先用 OpenFOAM 求解流阻与对流换热系数，再将热通量映射到 CalculiX 求解热应力与形变，收敛容差 1e-4，最多 8 轮迭代',
    domain: '新能源电池热管理',
    couplingType: '双向共轭传热强耦合',
    solvers: ['OpenFOAM CHT', 'Field Interpolator', 'CalculiX FEA']
  });
  const [generatedWorkflowText, setGeneratedWorkflowText] = useState<string>('');
  const [isGeneratingWorkflow, setIsGeneratingWorkflow] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (pendingAiPrompt) {
      setInputMessage(pendingAiPrompt);
      setPendingAiPrompt('');
      if (pendingAiPrompt.includes('适配器') || pendingAiPrompt.includes('Shim') || pendingAiPrompt.includes('微服务')) {
        setAiAssistantTab('shim');
      } else if (pendingAiPrompt.includes('工作流') || pendingAiPrompt.includes('编排')) {
        setAiAssistantTab('workflow');
      } else {
        setAiAssistantTab('chat');
      }
    }
  }, [pendingAiPrompt]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  // Send Chat message to server-side Gemini API
  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputMessage).trim();
    if (!text || isLoading) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: new Date().toLocaleTimeString(),
    };

    setMessages(prev => [...prev, userMsg]);
    setInputMessage('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/gemini/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [...messages, userMsg].map(m => ({
            role: m.role,
            content: m.content
          })),
          model: selectedModel,
          systemInstruction: getSystemInstructionForRole(activeRole)
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Server returned an error');
      }

      const assistantMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        content: data.reply || '（生成完毕）',
        timestamp: new Date().toLocaleTimeString(),
        model: data.model || selectedModel,
        status: data.status || 'success'
      };

      setMessages(prev => [...prev, assistantMsg]);
    } catch (err: any) {
      console.error('Chat error:', err);
      const errorMsg: ChatMessage = {
        id: `err-${Date.now()}`,
        role: 'assistant',
        content: `⚠️ 生成出现提示: ${err.message || '网络连接或代理异常'}。已为您切换至本地智能知识库引擎。`,
        timestamp: new Date().toLocaleTimeString(),
        status: 'error'
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  // Generate Shim via specific endpoint
  const handleGenerateShim = async () => {
    setIsGeneratingShim(true);
    try {
      const response = await fetch('/api/agent/generate-shim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(shimParams)
      });
      const data = await response.json();
      setGeneratedShimCodeLocal(data.code || '');
    } catch (err) {
      console.error('Generate shim error:', err);
    } finally {
      setIsGeneratingShim(false);
    }
  };

  // Generate Workflow via specific endpoint
  const handleGenerateWorkflow = async () => {
    setIsGeneratingWorkflow(true);
    try {
      const response = await fetch('/api/agent/generate-workflow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(workflowParams)
      });
      const data = await response.json();
      setGeneratedWorkflowText(data.result || '');
    } catch (err) {
      console.error('Generate workflow error:', err);
    } finally {
      setIsGeneratingWorkflow(false);
    }
  };

  // Copy code helper
  const handleCopy = (code: string, id: string) => {
    navigator.clipboard.writeText(code);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Apply Shim to Lifecycle test bench
  const handleApplyShimToLifecycle = () => {
    if (!generatedShimCode) return;
    setGeneratedCustomShim(generatedShimCode);
    setActiveTab('service-lifecycle');
    setIsAiAssistantOpen(false);
  };

  // Inject generated Workflow into Canvas
  const handleApplyWorkflowToCanvas = () => {
    injectWorkflowConfig({
      id: `wf-ai-battery-${Date.now().toString(36)}`,
      name: `AI 合成: ${workflowParams.prompt.slice(0, 16)}...`,
      description: workflowParams.prompt,
      couplingType: 'strong-coupling',
      nodes: [
        {
          id: 'node-ai-1',
          label: 'OpenFOAM CHT (流体传热)',
          serviceId: 'srv-openfoam',
          tier: 'solver',
          inputs: { flowRate: 0.5, inletTemp: 25 },
          outputs: { htcField: 'artifact://htc_distribution.vtu' },
          x: 80,
          y: 120
        },
        {
          id: 'node-ai-2',
          label: 'Field Interpolator (空间场插值)',
          serviceId: 'srv-interpolator',
          tier: 'lightweight',
          inputs: { source: 'htcField', method: 'RBF' },
          outputs: { nodalHeatFlux: 'artifact://nodal_heat_flux.dat' },
          x: 360,
          y: 120
        },
        {
          id: 'node-ai-3',
          label: 'CalculiX FEA (结构热应力)',
          serviceId: 'srv-calculix',
          tier: 'solver',
          inputs: { thermalLoads: 'nodalHeatFlux', mesh: 'battery_mesh.inp' },
          outputs: { stressResult: 'artifact://von_mises_stress.frd' },
          x: 640,
          y: 120
        }
      ],
      edges: [
        { id: 'edge-1', source: 'node-ai-1', target: 'node-ai-2', label: 'HTC 场数据' },
        { id: 'edge-2', source: 'node-ai-2', target: 'node-ai-3', label: '节点热载荷' }
      ]
    });
    setIsAiAssistantOpen(false);
  };

  function getSystemInstructionForRole(role: string): string {
    if (role === 'shim') {
      return `你是一位专精 CAE 微服务 6-Hook 适配器 (Shim Driver) 的架构师。
核心目标：帮助用户将任意裸 CLI 解算器封装为标准微服务。
必须覆盖：/prepare, /run, /status, /control, /collect, /describe 六大钩子，给出可直接运行的 Python 或 Go 驱动代码，并处理进程组、信号捕获与日志正则。`;
    }
    if (role === 'workflow') {
      return `你是一位专精 CAE 多物理场自动化工作流编排的架构师。
核心目标：将自然语言工况转化为 Temporal TypeScript 原生 Durable Workflow 代码及可视化 DAG 节点结构。
必须覆盖：强耦合迭代循环、残差收敛判定、空间场插值数据传递、Checkpoint 与重试策略。`;
    }
    return `你是一位世界级的 Agentic CAE 仿真平台架构师。负责解构烟囱式架构、多物理场流解耦、Sidecar 网格鉴权与智能装箱调度。`;
  }

  return (
    <>
      {isAiAssistantOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6">
          <div className="bg-[#191a23] border border-white/[0.08] rounded-xl w-full max-w-5xl h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            {/* Header */}
            <div className="px-5 py-3.5 border-b border-white/[0.06] bg-[#13131c] flex items-center justify-between shrink-0">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-medium text-[15px] text-white tracking-tight">
                    Agentic CAE 智能架构助手
                  </h3>
                  <span className="text-[11px] font-mono text-white/40">
                    {selectedModel}
                  </span>
                </div>
                <p className="text-xs text-white/45 mt-0.5">
                  微服务适配器生成、多物理场工作流编排与求解器生命周期咨询
                </p>
              </div>

              <div className="flex items-center gap-2">
                <select
                  aria-label="选择模型"
                  value={selectedModel}
                  onChange={e => setSelectedModel(e.target.value)}
                  className="hidden sm:block bg-[#13131c] border border-white/[0.08] rounded-md px-2.5 py-1 text-xs text-white/80 focus:outline-none cursor-pointer"
                >
                  <option value="gemini-3.8-flash" className="bg-[#191a23] text-white">
                    gemini-3.8-flash (默认)
                  </option>
                  <option value="gemini-3.1-flash-lite" className="bg-[#191a23] text-white">
                    gemini-3.1-flash-lite (极速)
                  </option>
                  <option value="gemini-4-argon" className="bg-[#191a23] text-white">
                    gemini-4-argon (深度推理)
                  </option>
                </select>

                <button
                  onClick={() => setIsAiAssistantOpen(false)}
                  aria-label="关闭助手弹窗"
                  className="p-1.5 rounded-md text-white/45 hover:text-white hover:bg-white/[0.05] transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Navigation Tabs */}
            <div className="px-5 border-b border-white/[0.06] bg-[#13131c] flex items-center gap-4 shrink-0">
              {[
                { id: 'chat', label: '智能对话 (Chat)', icon: Bot },
                { id: 'shim', label: '6-Hook 垫片生成器', icon: FileCode },
                { id: 'workflow', label: 'Temporal 工作流编排', icon: Workflow }
              ].map(tab => {
                const Icon = tab.icon;
                const active = aiAssistantTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setAiAssistantTab(tab.id as any)}
                    className={`flex items-center gap-1.5 py-2.5 border-b-2 text-xs transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'border-[#5e6ad2] text-white font-medium'
                        : 'border-transparent text-white/45 hover:text-white/80'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Tab 1: Multi-Turn Chat */}
            {aiAssistantTab === 'chat' && (
              <div className="flex-1 flex flex-col overflow-hidden">
                <div className="px-5 py-2 bg-[#13131c] border-b border-white/[0.05] flex flex-wrap items-center justify-between gap-2 shrink-0">
                  <div className="flex items-center gap-1.5 text-xs text-white/45">
                    <span>专家角色:</span>
                    {[
                      { id: 'shim', label: '微服务适配专家' },
                      { id: 'workflow', label: '多物理场工作流专家' },
                      { id: 'general', label: 'CAE 架构通用' }
                    ].map(role => (
                      <button
                        key={role.id}
                        onClick={() => setActiveRole(role.id as any)}
                        className={`px-2 py-0.5 rounded text-[11px] cursor-pointer transition-colors ${
                          activeRole === role.id
                            ? 'bg-white/[0.1] text-white font-medium'
                            : 'text-white/45 hover:text-white/80 hover:bg-white/[0.035]'
                        }`}
                      >
                        {role.label}
                      </button>
                    ))}
                  </div>

                  <button
                    onClick={() =>
                      setMessages([
                        {
                          id: 'msg-welcome',
                          role: 'assistant',
                          content: '对话历史已重置。请问您需要了解微服务适配器代码生成、工作流编排还是求解器生命周期对接？',
                          timestamp: new Date().toLocaleTimeString(),
                          status: 'success'
                        }
                      ])
                    }
                    className="flex items-center gap-1 text-[11px] text-white/45 hover:text-white/80 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>清空对话</span>
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-[#13131c]">
                  {messages.map(msg => (
                    <div
                      key={msg.id}
                      className={`flex gap-3 max-w-4xl ${
                        msg.role === 'user' ? 'ml-auto flex-row-reverse' : ''
                      }`}
                    >
                      <div
                        className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 text-xs ${
                          msg.role === 'user'
                            ? 'bg-[#5e6ad2] text-white'
                            : 'bg-white/[0.075] text-white/80'
                        }`}
                      >
                        {msg.role === 'user' ? <User className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
                      </div>

                      <div
                        className={`rounded-xl p-3.5 text-xs leading-relaxed space-y-2 max-w-[85%] border ${
                          msg.role === 'user'
                            ? 'bg-[#191b22] border-[#5e6ad2]/50 text-white/95'
                            : 'bg-[#191a23] border-white/[0.06] text-white/80'
                        }`}
                      >
                        <div className="whitespace-pre-wrap font-sans">
                          {renderFormattedText(msg.content)}
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-white/[0.05] text-[11px] text-white/35">
                          <span>{msg.timestamp}</span>
                          <div className="flex items-center gap-2">
                            {msg.model && <span className="font-mono">{msg.model}</span>}
                            <button
                              onClick={() => handleCopy(msg.content, msg.id)}
                              className="text-white/45 hover:text-white flex items-center gap-1 cursor-pointer"
                            >
                              {copiedId === msg.id ? (
                                <>
                                  <Check className="w-3 h-3 text-[#27a66b]" />
                                  <span className="text-[#27a66b]">已复制</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3 h-3" />
                                  <span>复制</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}

                  {isLoading && (
                    <div className="flex gap-3 max-w-4xl">
                      <div className="w-6 h-6 rounded-md bg-white/[0.075] text-white/80 flex items-center justify-center shrink-0">
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      </div>
                      <div className="rounded-xl p-3.5 bg-[#191a23] border border-white/[0.06] text-white/55 text-xs">
                        正在思考并合成代码...
                      </div>
                    </div>
                  )}

                  <div ref={messagesEndRef} />
                </div>

                {/* Quick Prompts Bar */}
                <div className="px-5 py-2 bg-[#13131c] border-t border-white/[0.05] flex items-center gap-2 overflow-x-auto shrink-0">
                  <span className="text-[11px] text-white/40 shrink-0">推荐提问:</span>
                  {QUICK_PROMPTS.map((prompt, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSendMessage(prompt)}
                      className="px-2.5 py-1 rounded-md bg-[#191a23] hover:bg-white/[0.06] border border-white/[0.06] text-[11px] text-white/65 hover:text-white transition-colors whitespace-nowrap cursor-pointer shrink-0"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>

                {/* Input Bar */}
                <div className="p-4 border-t border-white/[0.06] bg-[#13131c] shrink-0">
                  <form
                    onSubmit={e => {
                      e.preventDefault();
                      handleSendMessage();
                    }}
                    className="flex gap-2"
                  >
                    <input
                      type="text"
                      value={inputMessage}
                      onChange={e => setInputMessage(e.target.value)}
                      placeholder="输入工程问题或求解器适配器生成需求..."
                      className="flex-1 bg-[#13131c] border border-white/[0.08] rounded-lg px-3.5 py-2 text-xs text-white placeholder-white/35 focus:outline-none focus:border-[#5e6ad2]/70 transition-colors"
                    />
                    <button
                      type="submit"
                      disabled={isLoading || !inputMessage.trim()}
                      className="linear-btn-primary px-4 py-2 disabled:opacity-50 rounded-lg font-medium text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>发送</span>
                    </button>
                  </form>
                </div>
              </div>
            )}

            {/* Tab 2: Shim Synthesizer */}
            {aiAssistantTab === 'shim' && (
              <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
                <div className="w-full md:w-5/12 p-5 border-r border-white/[0.06] overflow-y-auto space-y-4 bg-[#13131c] shrink-0">
                  <div>
                    <h4 className="font-medium text-white text-xs">
                      裸求解器 → 6-Hook 微服务适配合成
                    </h4>
                    <p className="text-[11px] text-white/45 mt-0.5">
                      输入 CLI 与日志规范，自动生成 BaseDriver 派生类
                    </p>
                  </div>

                  <div className="space-y-3 text-xs">
                    <div>
                      <label className="block text-white/60 mb-1">目标工具名称</label>
                      <input
                        type="text"
                        value={shimParams.toolName}
                        onChange={e => setShimParams({ ...shimParams, toolName: e.target.value })}
                        className="w-full bg-[#13131c] border border-white/[0.08] rounded-md px-3 py-1.5 text-white font-mono focus:outline-none focus:border-[#5e6ad2]/70"
                      />
                    </div>

                    <div>
                      <label className="block text-white/60 mb-1">求解器物理领域</label>
                      <input
                        type="text"
                        value={shimParams.solverType}
                        onChange={e => setShimParams({ ...shimParams, solverType: e.target.value })}
                        className="w-full bg-[#13131c] border border-white/[0.08] rounded-md px-3 py-1.5 text-white focus:outline-none focus:border-[#5e6ad2]/70"
                      />
                    </div>

                    <div>
                      <label className="block text-white/60 mb-1">启动命令行规范</label>
                      <input
                        type="text"
                        value={shimParams.cliPattern}
                        onChange={e => setShimParams({ ...shimParams, cliPattern: e.target.value })}
                        className="w-full bg-[#13131c] border border-white/[0.08] rounded-md px-3 py-1.5 text-white font-mono focus:outline-none focus:border-[#5e6ad2]/70"
                      />
                    </div>

                    <div>
                      <label className="block text-white/60 mb-1">许可协议类型</label>
                      <input
                        type="text"
                        value={shimParams.licenseType}
                        onChange={e => setShimParams({ ...shimParams, licenseType: e.target.value })}
                        className="w-full bg-[#13131c] border border-white/[0.08] rounded-md px-3 py-1.5 text-white focus:outline-none focus:border-[#5e6ad2]/70"
                      />
                    </div>

                    <div>
                      <label className="block text-white/60 mb-1">停机信号策略</label>
                      <input
                        type="text"
                        value={shimParams.stopSignal}
                        onChange={e => setShimParams({ ...shimParams, stopSignal: e.target.value })}
                        className="w-full bg-[#13131c] border border-white/[0.08] rounded-md px-3 py-1.5 text-white focus:outline-none focus:border-[#5e6ad2]/70"
                      />
                    </div>

                    <div>
                      <label className="block text-white/60 mb-1">输出文件模式说明</label>
                      <textarea
                        rows={2}
                        value={shimParams.description}
                        onChange={e => setShimParams({ ...shimParams, description: e.target.value })}
                        className="w-full bg-[#13131c] border border-white/[0.08] rounded-md px-3 py-1.5 text-white focus:outline-none focus:border-[#5e6ad2]/70 resize-none"
                      />
                    </div>

                    <div className="pt-1">
                      <span className="text-[11px] text-white/40 block mb-1.5">快速模板</span>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            setShimParams({
                              toolName: 'Radioss',
                              solverType: 'FEA / 显式碰撞动力学',
                              cliPattern: 'radioss -nt 16 run_0000.rad',
                              licenseType: 'Altair Units / FlexNet (8 tokens)',
                              stopSignal: 'STOP 信号文件 / SIGTERM',
                              description: '非线性大变形冲击碰撞分析，输出 run_0001.h3d 与 animation 文件'
                            })
                          }
                          className="linear-btn-secondary px-2 py-0.5 rounded text-[11px] cursor-pointer"
                        >
                          Altair Radioss
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setShimParams({
                              toolName: 'Fluent',
                              solverType: 'CFD / 高精度流体计算',
                              cliPattern: 'fluent 3ddp -g -t16 -i input.jou',
                              licenseType: 'Ansys License Manager (16 cores)',
                              stopSignal: 'SIGTERM / check_abort 文件',
                              description: '共轭传热计算，输出 residual.txt 与 final_case.cas.h5'
                            })
                          }
                          className="linear-btn-secondary px-2 py-0.5 rounded text-[11px] cursor-pointer"
                        >
                          Ansys Fluent
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setShimParams({
                              toolName: 'CustomFortranHT',
                              solverType: 'Thermal / 自研三维瞬态导热',
                              cliPattern: './solver_x64 input.nml -threads 8',
                              licenseType: '开源 / 无需许可',
                              stopSignal: 'SIGINT 优雅停机并保存 checkpoint.bin',
                              description: '三维瞬态导热求解器，标准输出包含 Step XXX Residual YYY'
                            })
                          }
                          className="linear-btn-secondary px-2 py-0.5 rounded text-[11px] cursor-pointer"
                        >
                          自研 Fortran
                        </button>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleGenerateShim}
                      disabled={isGeneratingShim}
                      className="linear-btn-primary w-full mt-2 py-2 rounded-md disabled:opacity-50 font-medium text-xs flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {isGeneratingShim ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          <span>正在合成驱动源码...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>合成 6-Hook 驱动源码</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex-1 flex flex-col bg-[#13131c] overflow-hidden">
                  <div className="px-4 py-2.5 border-b border-white/[0.06] flex items-center justify-between bg-[#13131c] shrink-0">
                    <span className="font-mono text-xs text-white/80">
                      cae_shim/drivers/{shimParams.toolName.toLowerCase()}_driver.py
                    </span>

                    <div className="flex items-center gap-2">
                      {generatedShimCode && (
                        <>
                          <button
                            onClick={() => handleCopy(generatedShimCode, 'shim-code')}
                            className="linear-btn-secondary px-2.5 py-1 rounded text-[11px] flex items-center gap-1 cursor-pointer"
                          >
                            {copiedId === 'shim-code' ? (
                              <>
                                <Check className="w-3 h-3 text-[#27a66b]" />
                                <span className="text-[#27a66b]">已复制</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                <span>复制代码</span>
                              </>
                            )}
                          </button>

                          <button
                            onClick={handleApplyShimToLifecycle}
                            className="linear-btn-primary px-3 py-1 rounded text-[11px] font-medium flex items-center gap-1 cursor-pointer"
                          >
                            <Play className="w-3 h-3 fill-current" />
                            <span>装载到沙箱运行</span>
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex-1 p-4 overflow-y-auto font-mono text-[11px] leading-relaxed text-white/80">
                    {generatedShimCode ? (
                      <pre className="whitespace-pre-wrap">{generatedShimCode}</pre>
                    ) : (
                      <div className="h-full flex flex-col items-center justify-center text-white/35 space-y-2">
                        <FileCode className="w-8 h-8 text-white/25" />
                        <p className="text-xs">点击左侧「合成 6-Hook 驱动源码」开始生成</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Tab 3: Workflow Synthesizer */}
            {aiAssistantTab === 'workflow' && (
              <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
                <div className="w-full md:w-5/12 p-5 border-r border-white/[0.06] overflow-y-auto space-y-4 bg-[#13131c] shrink-0">
                  <div>
                    <h4 className="font-medium text-white text-xs">
                      自然语言 → Temporal 多场工作流
                    </h4>
                    <p className="text-[11px] text-white/45 mt-0.5">
                      描述物理场场景，自动推导 DAG 依赖与收敛循环
                    </p>
                  </div>

                  <div className="space-y-3 text-xs">
                    <div>
                      <label className="block text-white/60 mb-1">工况描述</label>
                      <textarea
                        rows={4}
                        value={workflowParams.prompt}
                        onChange={e => setWorkflowParams({ ...workflowParams, prompt: e.target.value })}
                        className="w-full bg-[#13131c] border border-white/[0.08] rounded-md px-3 py-2 text-white focus:outline-none focus:border-[#5e6ad2]/70 resize-none leading-relaxed"
                      />
                    </div>

                    <div>
                      <label className="block text-white/60 mb-1">工程领域</label>
                      <input
                        type="text"
                        value={workflowParams.domain}
                        onChange={e => setWorkflowParams({ ...workflowParams, domain: e.target.value })}
                        className="w-full bg-[#13131c] border border-white/[0.08] rounded-md px-3 py-1.5 text-white focus:outline-none focus:border-[#5e6ad2]/70"
                      />
                    </div>

                    <div>
                      <label className="block text-white/60 mb-1">耦合机制</label>
                      <select
                        value={workflowParams.couplingType}
                        onChange={e => setWorkflowParams({ ...workflowParams, couplingType: e.target.value })}
                        className="w-full bg-[#13131c] border border-white/[0.08] rounded-md px-3 py-1.5 text-white focus:outline-none focus:border-[#5e6ad2]/70"
                      >
                        <option value="双向共轭传热强耦合" className="bg-[#191a23]">双向共轭传热强耦合</option>
                        <option value="单向顺序弱耦合" className="bg-[#191a23]">单向顺序弱耦合</option>
                        <option value="热-力-电三场协同收敛" className="bg-[#191a23]">热-力-电三场协同收敛</option>
                      </select>
                    </div>

                    <div>
                      <span className="text-[11px] text-white/40 block mb-1.5">经典工况预设</span>
                      <div className="flex flex-col gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            setWorkflowParams({
                              prompt: '动力电池冷板 300A 快充热-流耦合：先用 OpenFOAM 求解流阻与对流换热系数，再将热通量映射到 CalculiX 求解热应力与形变，收敛容差 1e-4，最多 8 轮迭代',
                              domain: '新能源电池热管理',
                              couplingType: '双向共轭传热强耦合',
                              solvers: ['OpenFOAM CHT', 'Field Interpolator', 'CalculiX FEA']
                            })
                          }
                          className="linear-btn-secondary text-left px-2.5 py-1.5 rounded text-[11px] cursor-pointer"
                        >
                          动力电池包 300A 快充热-流-固三场耦合
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setWorkflowParams({
                              prompt: '高速永磁同步电机电磁-损耗-结构发热耦合：先通过 Ansys Maxwell 计算铁耗与铜耗热源，映射到流场风冷模型计算温度场，反馈更新电磁材料电阻率',
                              domain: '车规电机与驱动',
                              couplingType: '热-力-电三场协同收敛',
                              solvers: ['Maxwell EM', 'CHT Solver', 'Material Updater']
                            })
                          }
                          className="linear-btn-secondary text-left px-2.5 py-1.5 rounded text-[11px] cursor-pointer"
                        >
                          高速永磁电机电磁损耗与风冷双向迭代
                        </button>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleGenerateWorkflow}
                      disabled={isGeneratingWorkflow}
                      className="linear-btn-primary w-full mt-2 py-2 rounded-md disabled:opacity-50 font-medium text-xs flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {isGeneratingWorkflow ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          <span>正在推导拓扑与代码...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>生成工作流与 DAG</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex-1 flex flex-col bg-[#13131c] overflow-hidden">
                  <div className="px-4 py-2.5 border-b border-white/[0.06] flex items-center justify-between bg-[#13131c] shrink-0">
                    <span className="font-mono text-xs text-white/80">
                      temporal_workflows/battery_coupling_workflow.ts
                    </span>

                    <div className="flex items-center gap-2">
                      {generatedWorkflowText && (
                        <>
                          <button
                            onClick={() => handleCopy(generatedWorkflowText, 'wf-text')}
                            className="linear-btn-secondary px-2.5 py-1 rounded text-[11px] flex items-center gap-1 cursor-pointer"
                          >
                            {copiedId === 'wf-text' ? (
                              <>
                                <Check className="w-3 h-3 text-[#27a66b]" />
                                <span className="text-[#27a66b]">已复制</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                <span>复制代码</span>
                              </>
                            )}
                          </button>

                          <button
                            onClick={handleApplyWorkflowToCanvas}
                            className="linear-btn-primary px-3 py-1 rounded text-[11px] font-medium flex items-center gap-1 cursor-pointer"
                          >
                            <ArrowRight className="w-3 h-3" />
                            <span>注入画布</span>
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex-1 p-5 overflow-y-auto text-xs leading-relaxed text-white/80">
                    {generatedWorkflowText ? (
                      <div className="whitespace-pre-wrap font-sans">
                        {renderFormattedText(generatedWorkflowText)}
                      </div>
                    ) : (
                      <div className="h-full flex flex-col items-center justify-center text-white/35 space-y-2">
                        <Workflow className="w-8 h-8 text-white/25" />
                        <p className="text-xs">点击左侧「生成工作流与 DAG」开始推导</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};

function renderFormattedText(text: string) {
  const parts = text.split(/(```[\s\S]*?```)/g);

  return parts.map((part, index) => {
    if (part.startsWith('```') && part.endsWith('```')) {
      const firstLineEnd = part.indexOf('\n');
      const lang = part.slice(3, firstLineEnd).trim() || 'code';
      const code = part.slice(firstLineEnd + 1, -3);

      return (
        <div key={index} className="my-2.5 rounded-lg overflow-hidden border border-white/[0.06] bg-[#13131c] font-mono text-[11px]">
          <div className="px-3 py-1.5 bg-[#191a23] border-b border-white/[0.06] flex items-center justify-between text-white/45">
            <span>{lang}</span>
            <button
              onClick={() => navigator.clipboard.writeText(code)}
              className="hover:text-white flex items-center gap-1 cursor-pointer"
            >
              <Copy className="w-3 h-3" />
              <span>复制</span>
            </button>
          </div>
          <pre className="p-3 overflow-x-auto text-white/80 leading-normal">{code}</pre>
        </div>
      );
    }

    return <span key={index}>{part}</span>;
  });
}
