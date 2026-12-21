import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { ToolContract, ServiceContract, WorkflowContract } from '../../types';
import {
  BookOpen,
  Layers,
  Send,
  ExternalLink,
  Code2,
  Cpu,
  Lock,
  CheckCircle2,
  Copy,
  Terminal,
  FileCode2,
  FolderKanban,
  Wind,
  PackageCheck,
  Sparkles,
  Search,
  ArrowRight,
  Activity,
  Code,
  Sparkles as SparklesIcon
} from 'lucide-react';
import { ApiPivotView } from './ApiPivotView';

export const RegistryView: React.FC = () => {
  const {
    tools,
    services,
    workflows,
    checkItems,
    addAuditLog,
    setActiveTab,
    apisSubTab,
    setApisSubTab,
    createDigitalTask,
    setSelectedTaskId,
    setActiveNavId
  } = useApp();

  const [toolDetailMode, setToolDetailMode] = useState<'tools' | 'services'>('services');
  const [toolSubTab, setToolSubTab] = useState<'manual' | 'yaml' | 'agent'>('manual');
  const [toolSearch, setToolSearch] = useState<string>('');
  const [toolDomainFilter, setToolDomainFilter] = useState<string>('all');
  const [selectedTool, setSelectedTool] = useState<ToolContract>(tools[0]);
  const [selectedService, setSelectedService] = useState<ServiceContract>(services[0]);
  const [selectedWorkflowApi, setSelectedWorkflowApi] = useState<WorkflowContract>(workflows[0]);

  const [isCallingApi, setIsCallingApi] = useState<boolean>(false);
  const [apiResponse, setApiResponse] = useState<any | null>(null);
  const [showDocsPreview, setShowDocsPreview] = useState<boolean>(false);
  const [copiedCode, setCopiedCode] = useState<boolean>(false);

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleTestApiCall = () => {
    setIsCallingApi(true);
    setApiResponse(null);

    setTimeout(() => {
      const mockResult = {
        status: 'SUCCESS',
        workflowRunId: `wf-run-${Date.now().toString().slice(-6)}`,
        temporalExecution: {
          workflowId: `temporal-${selectedWorkflowApi.id}`,
          runId: `run-${Math.random().toString(36).substring(2, 9)}`,
          status: 'COMPLETED'
        },
        outputs: {
          coupled_convergence: true,
          iterations: 8,
          max_temperature_c: 74.2,
          max_thermal_stress_mpa: 188.5,
          iron_loss_total_kw: 4.82,
          download_url: 's3://cae-artifacts/2026/wf-run-800v-final.h5'
        },
        metrics: {
          totalDurationSec: 42.6,
          licenseTokensUsed: 12,
          pdpChecksPassed: 5
        }
      };

      setApiResponse(mockResult);
      setIsCallingApi(false);

      addAuditLog({
        subject: 'client:external-webapp-token',
        role: 'Client-API-Consumer',
        action: 'POST /v1/workflows/drive-motor-multiphysics/execute',
        resource: `workflow:${selectedWorkflowApi.id}`,
        decision: 'ALLOW',
        decisionTimeMs: 1.2,
        failMode: 'normal',
        details: '外部 API 消费调用：Bearer JWT 校验通过，模组权限与配额充足'
      });
    }, 900);
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col h-full overflow-hidden bg-[#13131c]">
      {/* Linear-style Calm Capsule Tab Bar */}
      <div className="px-5 h-12 border-b border-white/[0.06] flex items-center justify-between gap-4 shrink-0">
        <div role="tablist" aria-label="APIs 分类视图" className="flex items-center gap-1.5 text-[13px] overflow-x-auto">
          {[
            { id: 'pivot', label: '全局视图 Overview' },
            { id: 'workflows', label: '工作流 APIs' },
            { id: 'tools', label: '微服务 APIs' },
            { id: 'functions', label: '函数 APIs (设计中)' },
            { id: 'checkitems', label: '检查项册' }
          ].map(tab => {
            const isSelected = apisSubTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                aria-selected={isSelected}
                type="button"
                onClick={() => {
                  setApisSubTab(tab.id as any);
                  setActiveNavId('documents');
                }}
                className={`px-3 py-1 rounded-full border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  isSelected
                    ? 'bg-white/[0.075] border-white/[0.12] text-[#e5e5ee] font-medium'
                    : 'border-transparent text-[#9a9aa2] hover:text-[#e5e5ee] hover:bg-white/[0.035]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {apisSubTab === 'tools' && (
          <div className="flex items-center bg-[#13131c] border border-white/[0.06] rounded-[6px] p-0.5 text-[12px] shrink-0">
            <button
              type="button"
              onClick={() => setToolDetailMode('services')}
              className={`px-2.5 py-1 rounded-[5px] transition-colors cursor-pointer whitespace-nowrap ${
                toolDetailMode === 'services'
                  ? 'bg-white/[0.09] text-[#e5e5ee] font-medium'
                  : 'text-[#9a9aa2] hover:text-[#e5e5ee]'
              }`}
            >
              6-Hook 微服务契约
            </button>
            <button
              type="button"
              onClick={() => setToolDetailMode('tools')}
              className={`px-2.5 py-1 rounded-[5px] transition-colors cursor-pointer whitespace-nowrap ${
                toolDetailMode === 'tools'
                  ? 'bg-white/[0.09] text-[#e5e5ee] font-medium'
                  : 'text-[#9a9aa2] hover:text-[#e5e5ee]'
              }`}
            >
              原始工具清单
            </button>
          </div>
        )}
      </div>

      {/* Main Content Area based on APIs Submenu */}
      {apisSubTab === 'pivot' ? (
        <ApiPivotView />
      ) : apisSubTab === 'functions' ? (
        <div className="flex-1 overflow-y-auto px-8 lg:px-14 py-12">
          <div className="max-w-[640px] mx-auto space-y-8">
            <div className="space-y-2">
              <div className="text-[12px] text-[#9a9aa2] flex items-center gap-2">
                <Code className="w-3.5 h-3.5" />
                <span>In Design · Stateless Inline Operators</span>
              </div>
              <h2 className="text-[24px] font-medium text-[#e5e5ee] tracking-tight">
                函数 API（算子注册与轻量变换接口）
              </h2>
              <p className="text-[15px] text-[#9a9aa2] leading-relaxed">
                用于承载无需独立宿主机与商业 License 的无状态科学计算函数（网格 RBF 场插值、残差收敛判据、无头切面提取），后续将以纯 Python / WASM 契约暴露给工作流节点与数字员工。
              </p>
            </div>

            <div className="divide-y divide-white/[0.06] border-y border-white/[0.06]">
              {[
                {
                  name: 'inline.mesh_field_interpolator(source_h5, target_mesh)',
                  status: '草案评审中',
                  desc: '高阶高斯径向基场数据插值，当前作为内置算子运行于 Temporal Worker'
                },
                {
                  name: 'inline.thermal_stress_convergence_gate(temp_c, stress_mpa)',
                  status: '规划中',
                  desc: '声明式多场边界约束与 Continue-as-New 自适应重划分触发函数'
                },
                {
                  name: 'inline.vtk_slice_extractor(odb_uri, plane_normal)',
                  status: '规划中',
                  desc: '轻量化无头结果切面渲染与统计峰值 JSON 抽取函数'
                }
              ].map(fn => (
                <div key={fn.name} className="py-3.5 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="font-mono text-[13px] text-[#e5e5ee] truncate">{fn.name}</div>
                    <div className="text-[13px] text-[#9a9aa2] mt-0.5">{fn.desc}</div>
                  </div>
                  <span className="text-[12px] font-mono text-[#9a9aa2] shrink-0">
                    {fn.status}
                  </span>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                const task = createDigitalTask({
                  title: '设计 inline.vtk_slice_extractor 无状态函数 API 契约',
                  description: '定义函数级入参/出参 Schema、零信任校验规范与 Temporal Worker 内联调用桩。',
                  category: 'service_edit',
                  priority: 'medium',
                  delegateAgentId: 'agent-workflow-arch',
                  departmentId: 'platform-core',
                  departmentLabel: '平台治理核心'
                });
                setSelectedTaskId(task.id);
                setActiveTab('my-issues');
                setActiveNavId('my-issues');
              }}
              className="px-3.5 py-2 rounded-[6px] bg-white/[0.06] hover:bg-white/[0.1] text-[13px] text-[#e5e5ee] flex items-center gap-2 cursor-pointer transition-colors"
            >
              <SparklesIcon className="w-4 h-4 text-[#8b95e8]" />
              <span>指派 Workflow-Agent 起草函数 API 规范</span>
            </button>
          </div>
        </div>
      ) : apisSubTab === 'checkitems' ? (
      /* 检查项册（12-16 拍板：自 Review Gate 拆解迁入 Documents/apis——检查标准属注册中心语义） */
      <div className="flex-1 min-h-0 overflow-y-auto px-8 lg:px-14 py-8">
        <div className="max-w-[960px] mx-auto space-y-3">
          <div className="flex items-baseline gap-2">
            <h2 className="text-[14px] font-medium text-[#e5e5ee]">检查项册</h2>
            <span className="text-[11px] text-[#5e636e]">
              与业务代码同等维护；新增检查项必须标注规则来源（事故转化 / 人工沉淀 / 排查材料起草）
            </span>
          </div>
          <div className="rounded-[8px] border border-white/[0.07] overflow-hidden">
            <div className="grid grid-cols-[80px_1.2fr_1.6fr_1.2fr_1fr_56px] px-4 py-2 bg-white/[0.03] text-[11px] text-[#5e636e] font-medium">
              <span>ID</span>
              <span>触发时机</span>
              <span>校验逻辑</span>
              <span>拦截动作</span>
              <span>规则来源</span>
              <span>状态</span>
            </div>
            <div className="divide-y divide-white/[0.05]">
              {checkItems.map(c => (
                <div
                  key={c.id}
                  className="grid grid-cols-[80px_1.2fr_1.6fr_1.2fr_1fr_56px] px-4 py-2.5 text-[12px] items-center"
                >
                  <span className="font-mono text-[#8b95e8]">{c.id}</span>
                  <span className="text-[#e5e5ee] pr-3">{c.trigger}</span>
                  <span className="text-[#9a9aa2] pr-3">{c.logic}</span>
                  <span className="text-[#9a9aa2] pr-3">{c.action}</span>
                  <span className="text-[#5e636e] text-[11px] pr-3">{c.source}</span>
                  <span className={c.enabled ? 'text-[#4cb782]' : 'text-[#5e636e]'}>
                    {c.enabled ? '启用' : '停用'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      ) : (
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* Tier 1: 工具视图 (Lightweight tool contract + Multimodal manual) */}
        {apisSubTab === 'tools' && toolDetailMode === 'tools' && (
          <>
            <div className="w-72 shrink-0 border-r border-white/[0.06] bg-[#13131c]/50 flex flex-col overflow-hidden">
              <div className="p-4 border-b border-white/[0.06] space-y-2.5 shrink-0">
                <div className="flex items-center justify-between text-[12px] text-[#9a9aa2]">
                  <span>工具登记清单 (tools/&lt;tool&gt;)</span>
                  <span className="font-mono text-[#5e636e]">{tools.length}</span>
                </div>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[#5e636e] absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={toolSearch}
                    onChange={e => setToolSearch(e.target.value)}
                    placeholder="搜索解算器/手册/物理场..."
                    aria-label="搜索解算器工具"
                    className="w-full pl-8 pr-2.5 py-1.5 bg-white/[0.03] border border-white/[0.07] rounded-[6px] text-[12px] text-[#e5e5ee] placeholder-[#5e636e] focus:outline-none focus:border-white/[0.18]"
                  />
                </div>

                <div className="flex items-center gap-1 overflow-x-auto text-[11px] font-mono">
                  {['all', 'em', 'fluid', 'structural', 'multiphysics'].map(dom => (
                    <button
                      key={dom}
                      type="button"
                      onClick={() => setToolDomainFilter(dom)}
                      className={`px-2 py-0.5 rounded-[5px] cursor-pointer transition-colors shrink-0 ${
                        toolDomainFilter === dom
                          ? 'bg-white/[0.09] text-[#e5e5ee] font-medium'
                          : 'text-[#9a9aa2] hover:text-[#e5e5ee]'
                      }`}
                    >
                      {dom === 'all' ? '全部' : dom.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex-1 overflow-y-auto divide-y divide-white/[0.05]">
                {tools
                  .filter(tool => {
                    const matchSearch =
                      tool.tool.toLowerCase().includes(toolSearch.toLowerCase()) ||
                      tool.description.toLowerCase().includes(toolSearch.toLowerCase());
                    const matchDomain = toolDomainFilter === 'all' || tool.domain === toolDomainFilter;
                    return matchSearch && matchDomain;
                  })
                  .map(tool => {
                    const active = selectedTool.tool === tool.tool;
                    return (
                      <button
                        key={tool.tool}
                        type="button"
                        onClick={() => setSelectedTool(tool)}
                        className={`w-full px-4 py-3 text-left cursor-pointer transition-colors relative ${
                          active ? 'bg-white/[0.06]' : 'hover:bg-white/[0.035]'
                        }`}
                      >
                        {active && <div className="absolute left-0 top-0 bottom-0 w-0.5 bg-[#5e6ad2]" />}
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="font-medium text-[13px] text-[#e5e5ee] font-mono truncate">
                            {tool.tool}
                          </span>
                          <span className="text-[11px] font-mono text-[#9a9aa2] shrink-0">
                            v{tool.version}
                          </span>
                        </div>
                        <p className="text-[12px] text-[#9a9aa2] line-clamp-2 mb-1.5">
                          {tool.description}
                        </p>
                        <div className="flex items-center justify-between text-[11px] text-[#5e636e] font-mono">
                          <span>{tool.domain}</span>
                          <span>{tool.licenseType}</span>
                        </div>
                      </button>
                    );
                  })}
              </div>
            </div>

            {/* Tool Detail & Embedded Manual Snapshot Reader */}
            <div className="flex-1 overflow-y-auto px-8 lg:px-12 py-8">
              <div className="max-w-[780px] space-y-7">
                {/* Header */}
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/[0.06] pb-5">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <BookOpen className="w-4 h-4 text-[#8b95e8]" />
                      <h2 className="text-[16px] font-medium text-[#e5e5ee] font-mono">
                        {selectedTool.tool}
                      </h2>
                      <span className="text-[12px] font-mono text-[#8b95e8]">
                        v{selectedTool.version}
                      </span>
                      <span className="text-[12px] font-mono text-[#5e636e] uppercase">
                        · {selectedTool.domain}
                      </span>
                    </div>
                    <p className="text-[12px] text-[#9a9aa2] font-mono">
                      责任团队: <span className="text-[#e5e5ee]">{selectedTool.owner}</span> · 系统:{' '}
                      <span className="text-[#e5e5ee]">{selectedTool.os.toUpperCase()}</span> · License 成本:{' '}
                      <span className="text-[#e59325]">{selectedTool.tokenCost} Tokens</span>
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowDocsPreview(true)}
                    className="linear-btn-secondary px-3 py-1.5 rounded-[6px] text-[12px] font-medium flex items-center gap-1.5 cursor-pointer"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-[#9a9aa2]" />
                    <span>预览手册快照</span>
                  </button>
                </div>

                {/* Sub-tabs for Tool View */}
                <div className="flex items-center gap-5 border-b border-white/[0.06] text-[13px]">
                  {[
                    { id: 'manual' as const, label: '多模态手册快照正文', icon: BookOpen },
                    { id: 'yaml' as const, label: '轻量登记 (tool.yaml)', icon: FileCode2 },
                    { id: 'agent' as const, label: 'Agent 自动抽取通道', icon: Sparkles }
                  ].map(tab => {
                    const Icon = tab.icon;
                    const active = toolSubTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setToolSubTab(tab.id)}
                        className={`pb-2.5 border-b-2 -mb-px flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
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

                {/* Sub-tab 1: Embedded Multimodal Manual Content */}
                {toolSubTab === 'manual' && (
                  <div className="space-y-6">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] font-mono text-[#9a9aa2] border-b border-white/[0.05] pb-3">
                      <div className="flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#27a66b]" />
                        <span>快照冻结: 2026-10-27T08:00:00Z · 只读 (ADR-0011)</span>
                      </div>
                      <code className="text-[#8b95e8] truncate max-w-xs" title={selectedTool.docs}>
                        {selectedTool.docs}
                      </code>
                    </div>

                    <div className="space-y-1.5">
                      <h3 className="text-[13px] font-medium text-[#e5e5ee]">
                        1. 软件概述与求解器物理场
                      </h3>
                      <p className="text-[13px] text-[#e5e5ee]/85 leading-relaxed">
                        {selectedTool.description}
                      </p>
                      <p className="text-[12px] text-[#9a9aa2] leading-relaxed">
                        涵盖三维定转子/流道几何离散化网格参数配置、控制方程（动量、能量与麦克斯韦方程组）、材料各向异性本构定义、周期性对称边界条件设置及结果后处理导出协议。
                      </p>
                    </div>

                    <div className="space-y-2 pt-2 border-t border-white/[0.06]">
                      <div className="flex items-center justify-between">
                        <h3 className="text-[13px] font-medium text-[#e5e5ee]">
                          2. 推荐命令行静默执行接口
                        </h3>
                        <button
                          type="button"
                          onClick={() =>
                            copyToClipboard(
                              `${selectedTool.tool}.exe -BatchSolve -Distributed -ng -Iconic -Monitor "Iteration\\s+(\\d+)/(\\d+)" -OutDir /artifacts/output.h5`
                            )
                          }
                          className="text-[11px] text-[#9a9aa2] hover:text-[#e5e5ee] flex items-center gap-1 cursor-pointer"
                        >
                          <Copy className="w-3 h-3" />
                          <span>{copiedCode ? '已复制' : '复制命令'}</span>
                        </button>
                      </div>
                      <pre className="p-3.5 bg-[#13131c] border border-white/[0.06] rounded-[8px] font-mono text-[12px] text-[#27a66b] overflow-x-auto leading-relaxed">
{`${selectedTool.tool}.exe -BatchSolve -Distributed -ng -Iconic \\
  -Monitor "Iteration\\s+(\\d+)/(\\d+)" \\
  -InputDeck case_definition.inp \\
  -OutDir /artifacts/output.h5`}
                      </pre>
                    </div>

                    <div className="space-y-2.5 pt-2 border-t border-white/[0.06]">
                      <h3 className="text-[13px] font-medium text-[#e5e5ee]">
                        3. 输入输出数据契约标准
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-[12px] pt-1">
                        <div className="space-y-1.5">
                          <span className="font-medium text-[#e5e5ee] block">输入参数与上游产物</span>
                          <ul className="text-[#9a9aa2] list-disc list-inside space-y-1">
                            <li>CAD 几何模型 (STEP / Parasolid / SAT)</li>
                            <li>有限元/有限体积离散网格 (.msh / .inp / .unv)</li>
                            <li>工况激励载荷与温度边界参数</li>
                          </ul>
                        </div>
                        <div className="space-y-1.5">
                          <span className="font-medium text-[#e5e5ee] block">仿真计算产出规范</span>
                          <ul className="text-[#9a9aa2] list-disc list-inside space-y-1">
                            <li>三维体连续场数据 (.h5 / HDF5 标准)</li>
                            <li>网格面切片与点云云图 (.vtu / VTK 格式)</li>
                            <li>标量特征指标汇总 JSON (损耗、温升、应力峰值)</li>
                          </ul>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Sub-tab 2: tool.yaml */}
                {toolSubTab === 'yaml' && (
                  <div className="space-y-5">
                    <div className="p-4 bg-[#13131c] border border-white/[0.06] rounded-[8px] font-mono text-[12px] text-[#e5e5ee] leading-relaxed">
                      <div className="text-[#5e636e]"># tools/{selectedTool.tool}/tool.yaml (最小登记契约)</div>
                      <div>tool: {selectedTool.tool}</div>
                      <div>version: {selectedTool.version}</div>
                      <div>domain: {selectedTool.domain}</div>
                      <div className="text-[#8b95e8]">docs: {selectedTool.docs}</div>
                      <div>owner: {selectedTool.owner}</div>
                      <div>os: {selectedTool.os}</div>
                      <div>license: {selectedTool.licenseType} (cost: {selectedTool.tokenCost} tokens)</div>
                    </div>

                    <p className="text-[13px] text-[#9a9aa2] leading-relaxed">
                      工程师只需提供手册文档快照，无需维护繁重字段 Schema。数字员工自动阅读手册并同步生成微服务契约与 PR，确保长期可审计与可复现。
                    </p>
                  </div>
                )}

                {/* Sub-tab 3: Agent Synthesizer Link */}
                {toolSubTab === 'agent' && (
                  <div className="space-y-5">
                    <div className="flex items-start gap-3">
                      <Sparkles className="w-4 h-4 text-[#8b95e8] mt-0.5 shrink-0" />
                      <div className="space-y-1">
                        <h3 className="text-[15px] font-medium text-[#e5e5ee]">
                          Agent 多模态手册阅读与契约抽取通道 (ADR-0015)
                        </h3>
                        <p className="text-[13px] text-[#9a9aa2] leading-relaxed">
                          针对 <span className="font-mono text-[#e5e5ee]">{selectedTool.tool}@{selectedTool.version}</span>，数字员工自动解析参数并生成 6 大生命周期端点 PR，可在 Git Reviews 中检视合并。
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('service-lifecycle');
                        setActiveNavId('service-lifecycle');
                      }}
                      className="linear-btn-primary px-3.5 py-1.5 rounded-[6px] text-[12px] font-medium cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <span>前往「代码检视 Reviews」查看 PR 门禁</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {/* Tier 2: 服务视图 (Service Contract capabilities/<service>.yaml) */}
        {apisSubTab === 'tools' && toolDetailMode === 'services' && (
          <>
            <div className="w-72 shrink-0 border-r border-white/[0.06] bg-[#13131c]/50 flex flex-col overflow-hidden">
              <div className="px-4 py-3 border-b border-white/[0.06] flex items-center justify-between text-[12px] text-[#9a9aa2] shrink-0">
                <span>已上架微服务契约</span>
                <span className="font-mono text-[#5e636e]">{services.length}</span>
              </div>
              <div className="flex-1 overflow-y-auto divide-y divide-white/[0.05]">
                {services.map(svc => {
                  const active = selectedService.service === svc.service;
                  return (
                    <button
                      key={svc.service}
                      type="button"
                      onClick={() => setSelectedService(svc)}
                      className={`w-full px-4 py-3 text-left cursor-pointer transition-colors relative ${
                        active ? 'bg-white/[0.06]' : 'hover:bg-white/[0.035]'
                      }`}
                    >
                      {active && <div className="absolute left-0 top-0 bottom-0 w-0.5 bg-[#5e6ad2]" />}
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-medium text-[13px] text-[#e5e5ee] font-mono truncate">
                          {svc.service}
                        </span>
                        <span className="text-[11px] font-mono text-[#9a9aa2] shrink-0">
                          {svc.tier}
                        </span>
                      </div>
                      <div className="text-[12px] text-[#9a9aa2] font-mono truncate mb-1">
                        {svc.tool}@{svc.version}
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-[#5e636e] font-mono">
                        <span>{svc.runtime} ({svc.os})</span>
                        <span>{svc.resources.cpu}C / {svc.resources.mem}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Service Detail & Structured Schema */}
            <div className="flex-1 overflow-y-auto px-8 lg:px-12 py-8">
              <div className="max-w-[780px] space-y-7">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/[0.06] pb-5">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <h2 className="text-[16px] font-medium text-[#e5e5ee] font-mono">
                        {selectedService.service}
                      </h2>
                      <span className="text-[12px] font-mono text-[#9a9aa2]">
                        · {selectedService.tier}
                      </span>
                      <span className="text-[12px] font-mono text-[#27a66b]">
                        · {selectedService.status}
                      </span>
                    </div>
                    <p className="text-[12px] text-[#9a9aa2] font-mono">
                      执行后端: <span className="text-[#e5e5ee]">{selectedService.runtime}</span> ({selectedService.os}) · 调度节点:{' '}
                      <span className="text-[#e5e5ee]">{selectedService.hostRequirement || '自动装箱调度'}</span>
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveTab('workflows')}
                    className="linear-btn-primary px-3 py-1.5 rounded-[6px] text-[12px] font-medium cursor-pointer flex items-center gap-1.5"
                  >
                    <span>在编排画布中选用</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Inputs & Outputs Clean Split */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between text-[13px] font-medium text-[#e5e5ee]">
                      <span>输入契约参数 (Inputs)</span>
                      <span className="text-[11px] text-[#5e636e] font-mono">{selectedService.inputs.length} fields</span>
                    </div>
                    <div className="divide-y divide-white/[0.05] border-y border-white/[0.06]">
                      {selectedService.inputs.map(inp => (
                        <div key={inp.name} className="py-2.5">
                          <div className="flex justify-between font-mono text-[12px]">
                            <span className="font-medium text-[#8b95e8]">{inp.name}</span>
                            <span className="text-[#5e636e]">{inp.type}</span>
                          </div>
                          <div className="text-[12px] text-[#9a9aa2] mt-0.5">{inp.description}</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between text-[13px] font-medium text-[#e5e5ee]">
                      <span>产出契约参数 (Outputs)</span>
                      <span className="text-[11px] text-[#5e636e] font-mono">{selectedService.outputs.length} fields</span>
                    </div>
                    <div className="divide-y divide-white/[0.05] border-y border-white/[0.06]">
                      {selectedService.outputs.map(out => (
                        <div key={out.name} className="py-2.5">
                          <div className="flex justify-between font-mono text-[12px]">
                            <span className="font-medium text-[#27a66b]">{out.name}</span>
                            <span className="text-[#5e636e]">{out.type}</span>
                          </div>
                          <div className="text-[12px] text-[#9a9aa2] mt-0.5">{out.description}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Lifecycle & Progress regex */}
                <div className="space-y-3 pt-2 border-t border-white/[0.06]">
                  <div className="text-[13px] font-medium text-[#e5e5ee]">
                    统一 6 大生命周期端点与遥测正则
                  </div>
                  <div className="divide-y divide-white/[0.05] border-y border-white/[0.06] font-mono text-[12px]">
                    {Object.entries(selectedService.lifecycle).map(([op, path]) => (
                      <div key={op} className="py-2 flex items-center justify-between gap-4">
                        <span className="text-[#8b95e8] font-medium">{op}</span>
                        <span className="text-[#9a9aa2] truncate">{path}</span>
                      </div>
                    ))}
                  </div>

                  <div className="text-[12px] font-mono flex items-center justify-between gap-4 pt-1">
                    <span className="text-[#9a9aa2]">残差抓取正则 (Regex Pattern)</span>
                    <span className="text-[#27a66b]">{selectedService.progress.pattern}</span>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}

        {/* Tier 3: 工作流视图 (One-stop frozen API & Playground) */}
        {apisSubTab === 'workflows' && (
          <>
            <div className="w-72 shrink-0 border-r border-white/[0.06] bg-[#13131c]/50 flex flex-col overflow-hidden">
              <div className="px-4 py-3 border-b border-white/[0.06] text-[12px] text-[#9a9aa2] shrink-0">
                冻结发布的工作流 API ({workflows.length})
              </div>
              <div className="flex-1 overflow-y-auto divide-y divide-white/[0.05]">
                {workflows.map(wf => {
                  const active = selectedWorkflowApi.id === wf.id;
                  return (
                    <button
                      key={wf.id}
                      type="button"
                      onClick={() => {
                        setSelectedWorkflowApi(wf);
                        setApiResponse(null);
                      }}
                      className={`w-full px-4 py-3.5 text-left cursor-pointer transition-colors relative ${
                        active ? 'bg-white/[0.06]' : 'hover:bg-white/[0.035]'
                      }`}
                    >
                      {active && <div className="absolute left-0 top-0 bottom-0 w-0.5 bg-[#5e6ad2]" />}
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-medium text-[13px] text-[#e5e5ee] truncate">
                          {wf.name}
                        </span>
                        <span className="text-[11px] font-mono text-[#27a66b] shrink-0">
                          PUBLISHED
                        </span>
                      </div>
                      <div className="text-[11px] text-[#9a9aa2] font-mono mb-1 truncate">
                        {wf.publishedApi.endpoint}
                      </div>
                      <div className="text-[11px] text-[#5e636e] font-mono">
                        模组: {wf.module} · {wf.nodes.length} 算子
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Workflow API Playground */}
            <div className="flex-1 overflow-y-auto px-8 lg:px-12 py-8">
              <div className="max-w-[780px] space-y-7">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/[0.06] pb-5">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <h2 className="text-[16px] font-medium text-[#e5e5ee]">
                        {selectedWorkflowApi.name}
                      </h2>
                      <span className="text-[12px] font-mono text-[#8b95e8]">
                        v{selectedWorkflowApi.version}
                      </span>
                    </div>
                    <div className="text-[12px] font-mono text-[#9a9aa2] flex items-center gap-2">
                      <span className="text-[#27a66b]">{selectedWorkflowApi.publishedApi.method}</span>
                      <span className="text-[#e5e5ee]">{selectedWorkflowApi.publishedApi.endpoint}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleTestApiCall}
                    disabled={isCallingApi}
                    className="linear-btn-primary px-3.5 py-1.5 rounded-[6px] text-[12px] font-medium flex items-center gap-2 cursor-pointer transition-all disabled:opacity-50"
                  >
                    <Send className={`w-3.5 h-3.5 ${isCallingApi ? 'animate-spin' : ''}`} />
                    <span>{isCallingApi ? '执行中...' : '模拟外部 WebApp 调用 API'}</span>
                  </button>
                </div>

                {/* Code Snippets (Python SDK & cURL) */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-[12px] text-[#9a9aa2]">
                    <span className="font-medium text-[#e5e5ee] flex items-center gap-2">
                      <Terminal className="w-3.5 h-3.5 text-[#8b95e8]" />
                      <span>外部 WebApp 调用示例 (cURL · ADR-0009)</span>
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        copyToClipboard(
                          `curl -X POST "${selectedWorkflowApi.publishedApi.endpoint}" \\\n  -H "Authorization: Bearer <TOKEN>" \\\n  -H "Content-Type: application/json" \\\n  -d '${JSON.stringify(selectedWorkflowApi.publishedApi.samplePayload, null, 2)}'`
                        )
                      }
                      className="text-[12px] text-[#9a9aa2] hover:text-[#e5e5ee] flex items-center gap-1 cursor-pointer font-mono"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>{copiedCode ? '已复制！' : '复制命令'}</span>
                    </button>
                  </div>

                  <div className="p-4 bg-[#13131c] border border-white/[0.06] rounded-[8px] font-mono text-[12px] text-[#e5e5ee] leading-relaxed overflow-x-auto">
                    <span className="text-[#5e636e]"># 外部应用无需关心异构求解器与宿主，直接消费冻结的一条龙 API</span>
                    <br />
                    <span className="text-[#8b95e8]">curl</span> -X POST <span className="text-[#27a66b]">"{selectedWorkflowApi.publishedApi.endpoint}"</span> \
                    <br />
                    &nbsp;&nbsp;-H <span className="text-[#e59325]">"Authorization: Bearer &lt;JWT&gt;"</span> \
                    <br />
                    &nbsp;&nbsp;-H <span className="text-[#e59325]">"Content-Type: application/json"</span> \
                    <br />
                    &nbsp;&nbsp;-d '{JSON.stringify(selectedWorkflowApi.publishedApi.samplePayload)}'
                  </div>
                </div>

                {/* API Response Output */}
                {apiResponse && (
                  <div className="space-y-2 pt-2 border-t border-white/[0.06]">
                    <div className="flex items-center justify-between text-[12px] font-mono">
                      <span className="font-medium text-[#27a66b] flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>API 响应 (HTTP 200 OK)</span>
                      </span>
                      <span className="text-[#9a9aa2]">
                        耗时: {apiResponse.metrics.totalDurationSec}s
                      </span>
                    </div>
                    <pre className="p-4 bg-[#13131c] rounded-[8px] font-mono text-[12px] text-[#27a66b] overflow-x-auto leading-relaxed border border-[#27a66b]/25">
                      {JSON.stringify(apiResponse, null, 2)}
                    </pre>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
      )}

      {/* Docs Preview Modal */}
      {showDocsPreview && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#13131c] border border-white/[0.12] rounded-xl w-full max-w-2xl max-h-[80vh] flex flex-col shadow-2xl">
            <div className="p-4 border-b border-white/[0.08] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[#5e6ad2]" />
                <h3 className="font-semibold text-white text-xs">
                  多模态手册快照: {selectedTool.tool}
                </h3>
              </div>
              <button
                onClick={() => setShowDocsPreview(false)}
                className="text-white/40 hover:text-white text-xs px-2 py-1 rounded cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div className="p-5 overflow-y-auto space-y-3.5 text-xs text-white/70 leading-relaxed font-sans">
              <div className="p-2.5 bg-[#13131c] border border-white/[0.06] rounded text-[#8b95e8] font-mono text-[11px]">
                快照冻结时间戳: 2026-10-27T08:00:00Z | 源地址: {selectedTool.docs}
              </div>
              <h4 className="font-semibold text-white text-xs">1. 软件概述与求解器物理场</h4>
              <p className="text-white/50">
                {selectedTool.description} 本手册涵盖三维定转子几何导入、有限元离散化网格参数配置、材料各向异性本构方程定义、周期性对称边界条件设置及结果后处理导出协议。
              </p>
              <h4 className="font-semibold text-white text-xs">2. 推荐命令行静默执行接口</h4>
              <pre className="p-3 bg-[#13131c] rounded font-mono text-[11px] text-[#27a66b] border border-white/[0.04]">
                {selectedTool.tool}.exe -BatchSolve -Distributed -ng -Iconic \
                  -Monitor "Iteration\s+(\d+)/(\d+)" -OutDir /artifacts/output.h5
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
