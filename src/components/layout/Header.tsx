import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  Play,
  Pause,
  RotateCcw,
  BookOpen,
  X,
  Sparkles,
  ChevronRight
} from 'lucide-react';

export const Header: React.FC = () => {
  const {
    activeTab,
    selectedWorkflow,
    workspaceModules,
    currentWorkspace,
    selectedModule,
    setSelectedModuleId,
    isSimulating,
    startSimulation,
    pauseSimulation,
    resetSimulation,
    simulationStep,
    openAiAssistant,
    setActiveTab,
    capacitySubTab,
    documentsSubTab
  } = useApp();

  const [showArchDocModal, setShowArchDocModal] = useState(false);

  const getTabBreadcrumb = () => {
    switch (activeTab) {
      case 'inbox':
      case 'home':
        return { section: 'Work Queue', item: '收件箱 Inbox' };
      case 'my-issues':
        return { section: 'Work Queue', item: '我的任务 My Issues' };
      case 'service-lifecycle':
      case 'agent-gate':
        return { section: 'Work Queue', item: '代码检视 Reviews' };
      case 'registry':
        return { section: '文档 Documents', item: 'APIs 静态接口文档' };
      case 'knowledge':
        return { section: '文档 Documents', item: '开发知识库' };
      case 'documents':
        return {
          section: '文档 Documents',
          item:
            documentsSubTab === 'apis'
              ? 'APIs 静态接口文档'
              : documentsSubTab === 'manuals'
                ? '工具手册与开发知识'
                : '模组规范与技能'
        };
      case 'agent-hub':
        return { section: 'Work Queue', item: '数字员工 Agent' };
      case 'capacity':
        return {
          section: '视图 Views',
          item: capacitySubTab === 'tasks' ? '任务视图' : '宿主机调度'
        };
      case 'mesh-security':
        return { section: '视图 Views', item: '审计视图' };
      case 'provision':
        return { section: '视图 Views', item: '工具供应(接入)' };
      case 'ws-overview':
        return { section: '工作空间 Workspace', item: '概览 Overview' };
      case 'workflows':
        return { section: '工作空间 Workspace', item: selectedWorkflow.name.split(' (')[0] };
      case 'module-view':
        return { section: '工作空间 Workspace', item: selectedModule.id };
      case 'ws-functions':
        return { section: '工作空间 Workspace', item: '函数' };
      case 'architecture':
        return { section: '视图 Views', item: '平台架构与 ADR 蓝图' };
      case 'database':
        return { section: '视图 Views', item: '元数据与磐石 BaaS SQL' };
      default:
        return { section: '平台工作台', item: activeTab };
    }
  };

  const breadcrumb = getTabBreadcrumb();

  const isSimulationWorkspace = activeTab === 'workflows' || activeTab === 'module-view';

  return (
    <>
      <header className="h-11 border-b border-white/[0.06] px-5 flex items-center justify-between shrink-0 select-none">
        {/* Left: Linear-style quiet breadcrumb (+ module selector ONLY in simulation workspace) */}
        <div className="flex items-center gap-2 min-w-0 pr-3">
          <div className="flex items-center gap-1.5 text-[13px] text-white/45 truncate">
            <button
              onClick={() => setActiveTab('inbox')}
              className="text-white/80 font-medium hover:text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              {currentWorkspace.name}
            </button>
            <ChevronRight className="w-3.5 h-3.5 text-white/20 shrink-0" />
            <span className="hidden md:inline text-white/45 whitespace-nowrap">
              {breadcrumb.section}
            </span>
            <ChevronRight className="w-3.5 h-3.5 text-white/20 shrink-0 hidden md:inline" />
            <span className="text-[#e5e5ee] font-medium truncate">
              {breadcrumb.item}
            </span>
          </div>

          {isSimulationWorkspace && (
            <div className="hidden xl:flex items-center gap-1 pl-2.5 ml-1 border-l border-white/[0.07]">
              <select
                aria-label="选择当前工程模组"
                value={selectedModule.id}
                onChange={e => setSelectedModuleId(e.target.value)}
                className="bg-transparent hover:bg-white/[0.035] rounded px-1.5 py-0.5 text-xs text-white/60 hover:text-white/90 focus:outline-none cursor-pointer transition-colors"
              >
                {workspaceModules.map(mod => (
                  <option key={mod.id} value={mod.id} className="bg-[#191a23] text-white">
                    {mod.id.includes('DriveMotor')
                      ? 'DriveMotor-800V'
                      : mod.id.includes('AeroFoil')
                      ? 'AeroFoil-FSI'
                      : 'BatteryPack-800V'}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Right: Contextual ghost utilities + Simulation CTA only when inside simulation workspace */}
        <div className="flex items-center gap-1.5 shrink-0">
          {isSimulationWorkspace && isSimulating && (
            <span className="text-xs font-mono tabular-nums text-white/65 mr-1.5 whitespace-nowrap">
              Step {simulationStep}/8
            </span>
          )}

          {isSimulationWorkspace && (
            <button
              onClick={resetSimulation}
              title="重置实例"
              aria-label="重置实例"
              className="linear-btn-ghost p-1.5 rounded-md cursor-pointer shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}

          <button
            onClick={() => openAiAssistant('chat')}
            title="开启 AI 协同"
            className="linear-btn-ghost hidden sm:flex items-center gap-1.5 px-2 py-1 rounded-md text-xs cursor-pointer shrink-0 whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI 协同</span>
          </button>

          <button
            onClick={() => setShowArchDocModal(true)}
            title="平台 ADR 决策规范"
            className="linear-btn-ghost flex items-center gap-1.5 px-2 py-1 rounded-md text-xs cursor-pointer shrink-0 whitespace-nowrap"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">规范</span>
          </button>

          {isSimulationWorkspace && (
            <>
              <div className="w-px h-3.5 bg-white/[0.075] mx-1" />

              {!isSimulating ? (
                <button
                  onClick={startSimulation}
                  className="linear-btn-primary flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <Play className="w-3 h-3 fill-current shrink-0" />
                  <span>启动仿真</span>
                </button>
              ) : (
                <button
                  onClick={pauseSimulation}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#d98a22] hover:bg-[#e59325] text-[#13131c] text-xs font-medium transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <Pause className="w-3 h-3 fill-current shrink-0" />
                  <span>暂停</span>
                </button>
              )}
            </>
          )}
        </div>
      </header>

      {/* Architecture Spec Modal in Quiet Linear Style */}
      {showArchDocModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#191a23] border border-white/[0.08] rounded-xl w-full max-w-4xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-white/[0.06] flex items-center justify-between">
              <div>
                <h3 className="font-medium text-white text-[15px]">
                  Agentic CAE 平台架构决策矩阵 (ADR Matrix)
                </h3>
                <p className="text-xs text-white/45 mt-0.5">
                  术语定义、四平面职责、核心铁律与关键 ADR
                </p>
              </div>
              <button
                onClick={() => setShowArchDocModal(false)}
                aria-label="关闭规范弹窗"
                className="text-white/45 hover:text-white p-1.5 rounded-md hover:bg-white/[0.05] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 text-xs text-white/75 leading-relaxed">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <div className="p-4 rounded-lg bg-[#13131c] border border-white/[0.06]">
                  <div className="font-medium text-white text-[13px] mb-2">
                    平台四大平面 (C4 L2)
                  </div>
                  <ul className="space-y-1.5 text-white/55">
                    <li><strong className="text-white/85 font-medium">体验面 (平台内置):</strong> 编排控制台 BFF、Agent 服务 (LangGraph)、审批发布 UI</li>
                    <li><strong className="text-white/85 font-medium">控制面:</strong> 能力目录 Registry、Temporal 工作流权威、PDP 授权裁决、配额与 License 服务、容量管理</li>
                    <li><strong className="text-white/85 font-medium">运行时面:</strong> API Ingress、轻量 PEP 网关、工具微服务 (FastAPI shim)、Sidecar 精简构建块、Host Agent</li>
                    <li><strong className="text-white/85 font-medium">数据与基础设施面:</strong> 磐石 BaaS (DB/对象存储/权限事实来源)、元数据库 Lineage、OTel 全链路追踪</li>
                  </ul>
                </div>

                <div className="p-4 rounded-lg bg-[#13131c] border border-white/[0.06]">
                  <div className="font-medium text-white text-[13px] mb-2">
                    微服务统一生命周期 (§4.1)
                  </div>
                  <div className="space-y-1.5 text-white/55 font-mono text-[11px]">
                    <div><span className="text-white/90 font-medium">prepare:</span> 参数校验、网格提取、生成输入脚本</div>
                    <div><span className="text-white/90 font-medium">run:</span> 派发作业至本地/VM/HPC 异步解算</div>
                    <div><span className="text-white/90 font-medium">status:</span> 正则表达式/JSON 日志进度解析</div>
                    <div><span className="text-white/90 font-medium">control:</span> pause / resume / checkpoint / cancel</div>
                    <div><span className="text-white/90 font-medium">collect:</span> 归一化输出为 Artifact + 写入 Lineage</div>
                    <div><span className="text-white/90 font-medium">describe:</span> 返回 capabilities/&lt;service&gt;.yaml 契约</div>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-lg bg-[#13131c] border border-white/[0.06]">
                <h4 className="font-medium text-white text-[13px] mb-2.5">平台关键铁律与 ADR 原则</h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-white/55 text-[11px]">
                  <div className="border border-white/[0.06] p-3 rounded-lg bg-white/[0.015]">
                    <span className="text-white/90 font-medium block mb-1">ADR-0007 / ADR-0011</span>
                    契约逐级生成：手册文档 → 微服务结构化契约 → 工作流一条龙 API，每一级必须过校验与人工评审门，发布即冻结。
                  </div>
                  <div className="border border-white/[0.06] p-3 rounded-lg bg-white/[0.015]">
                    <span className="text-white/90 font-medium block mb-1">ADR-0008 Sidecar 运行时</span>
                    横切收进 Sidecar，业务零侵入；入站经过 PEP 强制调 PDP 鉴权，默认 fail-closed，保证权限不可绕过。
                  </div>
                  <div className="border border-white/[0.06] p-3 rounded-lg bg-white/[0.015]">
                    <span className="text-white/90 font-medium block mb-1">ADR-0013 / ADR-0014 调度</span>
                    Host Profile 画像装箱调度，资源与 License 联动记账；闲时缩容到零保留 EBS 与固定 ENI，防止 node-locked 失效。
                  </div>
                </div>
              </div>
            </div>

            <div className="px-5 py-3 border-t border-white/[0.06] flex justify-end">
              <button
                onClick={() => setShowArchDocModal(false)}
                className="linear-btn-primary px-4 py-1.5 rounded-md text-xs font-medium cursor-pointer"
              >
                已了解
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
