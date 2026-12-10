import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { WorkflowNode, ArtifactItem } from '../../types';
import {
  Play,
  Pause,
  RotateCcw,
  Code2,
  LayoutGrid,
  FileText,
  Sparkles,
  ArrowRight,
  Database,
  Eye,
  Sliders,
  Terminal,
  RefreshCw,
  Zap,
  Flame,
  Boxes,
  Layers,
  X,
  Check,
  Save,
  FileCode
} from 'lucide-react';
import { SolverTemplatePreviewModal, SolverType } from './SolverTemplatePreviewModal';

export const WorkflowStudio: React.FC = () => {
  const {
    selectedWorkflow,
    setSelectedWorkflow,
    workspaceModules,
    workspaceWorkflows,
    currentWorkspace,
    setWorkspaceModalMode,
    syncWorkflowResultToDb,
    selectedModule,
    setSelectedModuleId,
    updateModuleBoundary,
    isSimulating,
    startSimulation,
    pauseSimulation,
    resetSimulation,
    activeSimulationNodeId,
    artifacts,
    setSelectedArtifactForModal,
    openAiAssistant
  } = useApp();

  const [editorMode, setEditorMode] = useState<'canvas' | 'dsl'>('canvas');
  const [inspectorTab, setInspectorTab] = useState<'props' | 'lifecycle' | 'logs'>('props');
  const [selectedNodeId, setSelectedNodeId] = useState<string>(selectedWorkflow.nodes[0]?.id || 'node-1-em');
  const [showModuleModal, setShowModuleModal] = useState<boolean>(false);
  const [showTemplateModal, setShowTemplateModal] = useState<boolean>(false);
  const [selectedTemplateSolver, setSelectedTemplateSolver] = useState<SolverType>('openfoam');
  const [tempBoundaryValues, setTempBoundaryValues] = useState<Record<string, number>>({});
  const [syncSuccessNotice, setSyncSuccessNotice] = useState<string | null>(null);
  const [dbSyncToast, setDbSyncToast] = useState<string | null>(null);

  useEffect(() => {
    if (selectedModule) {
      const initial: Record<string, number> = {};
      Object.entries(selectedModule.boundaryConditions).forEach(([k, v]) => {
        initial[k] = v.value;
      });
      setTempBoundaryValues(initial);
    }
  }, [selectedModule]);

  const selectedNode = selectedWorkflow.nodes.find(n => n.id === selectedNodeId) || selectedWorkflow.nodes[0];

  const getNodeIcon = (serviceId: string) => {
    if (serviceId.includes('maxwell') || serviceId.includes('em')) return Zap;
    if (serviceId.includes('fluent') || serviceId.includes('thermal')) return Flame;
    if (serviceId.includes('abaqus') || serviceId.includes('stress')) return Boxes;
    return Layers;
  };

  const findArtifactForNode = (node: WorkflowNode): ArtifactItem | undefined => {
    if (node.artifactRef) {
      return artifacts.find(a => a.id === node.artifactRef);
    }
    return undefined;
  };

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden">
      {/* Edge-to-Edge Toolbar */}
      <div className="px-6 py-2.5 border-b border-white/[0.06] flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[15px] font-medium text-[#e5e5ee] tracking-tight truncate">
            {selectedWorkflow.name}
          </span>
          <span className="text-white/20" aria-hidden="true">·</span>
          <span className="text-xs font-mono text-white/45 whitespace-nowrap">
            v{selectedWorkflow.version}
          </span>
          <span className="text-white/20 hidden sm:inline" aria-hidden="true">·</span>
          <span className="text-xs text-white/40 hidden sm:inline whitespace-nowrap">
            契约已冻结
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="flex p-0.5 bg-[#13131c] border border-white/[0.06] rounded-md text-xs">
            <button
              onClick={() => setEditorMode('canvas')}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded transition-colors cursor-pointer whitespace-nowrap ${
                editorMode === 'canvas'
                  ? 'bg-white/[0.1] text-white font-medium'
                  : 'text-white/45 hover:text-white/80'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>交互画布</span>
            </button>
            <button
              onClick={() => setEditorMode('dsl')}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded transition-colors cursor-pointer whitespace-nowrap ${
                editorMode === 'dsl'
                  ? 'bg-white/[0.1] text-white font-medium'
                  : 'text-white/45 hover:text-white/80'
              }`}
            >
              <Code2 className="w-3.5 h-3.5" />
              <span>文本 DSL</span>
            </button>
          </div>

          <button
            onClick={() => openAiAssistant('workflow', '生成多物理场自动化耦合工作流与 Temporal 编排代码')}
            className="linear-btn-ghost flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI 生成工作流</span>
          </button>
        </div>
      </div>

      {/* Flat Hairline Module + Workspace Database Context Strip */}
      <div className="px-6 py-2 border-b border-white/[0.06] bg-[#13131c]/50 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex flex-wrap items-center gap-3 min-w-0">
          {workspaceWorkflows.length > 1 && (
            <>
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-white/40 whitespace-nowrap">工作流</span>
                <select
                  aria-label="切换空间工作流"
                  value={selectedWorkflow.id}
                  onChange={e => {
                    const wf = workspaceWorkflows.find(w => w.id === e.target.value);
                    if (wf) setSelectedWorkflow(wf);
                  }}
                  className="bg-transparent hover:bg-white/[0.035] border border-white/[0.07] rounded px-2 py-0.5 text-xs text-white/85 focus:outline-none cursor-pointer transition-colors max-w-[180px] truncate"
                >
                  {workspaceWorkflows.map(wf => (
                    <option key={wf.id} value={wf.id} className="bg-[#191a23] text-white">
                      {wf.name.split(' (')[0]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="h-3 w-px bg-white/[0.075]" />
            </>
          )}

          <div className="flex items-center gap-2">
            <span className="text-[11px] text-white/40 whitespace-nowrap">模组</span>
            <select
              aria-label="切换工程模组"
              value={selectedModule.id}
              onChange={e => setSelectedModuleId(e.target.value)}
              className="bg-transparent hover:bg-white/[0.035] border border-white/[0.07] rounded px-2 py-0.5 text-xs text-white/85 focus:outline-none cursor-pointer transition-colors max-w-[210px] truncate"
            >
              {workspaceModules.map(mod => (
                <option key={mod.id} value={mod.id} className="bg-[#191a23] text-white">
                  {mod.name} ({mod.id})
                </option>
              ))}
            </select>
          </div>

          <div className="h-3 w-px bg-white/[0.075] hidden lg:block" />

          <div className="hidden xl:flex items-center gap-3 text-[11px] font-mono tabular-nums text-white/45">
            {Object.entries(selectedModule.boundaryConditions).slice(0, 2).map(([key, item]) => (
              <span key={key} className="whitespace-nowrap">
                <span className="text-white/35">{item.label} </span>
                <span className="text-white/75">{item.value}{item.unit}</span>
              </span>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
          <button
            type="button"
            onClick={() => setWorkspaceModalMode('database')}
            className="linear-btn-ghost flex items-center gap-1.5 px-2 py-1 rounded text-xs cursor-pointer whitespace-nowrap"
            title={`当前空间数据源: ${currentWorkspace.dataSource.connectionUri}`}
          >
            <Database className="w-3.5 h-3.5 text-[#7c87e6]" />
            <span className="max-w-[170px] truncate">{currentWorkspace.dataSource.label}</span>
            <span className="text-[11px] font-mono text-white/40 hidden md:inline">
              · {currentWorkspace.dataSource.schemaNamespace}
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              const msg = syncWorkflowResultToDb();
              setDbSyncToast(msg);
              setTimeout(() => setDbSyncToast(null), 2600);
            }}
            className="linear-btn-secondary flex items-center gap-1.5 px-2.5 py-1 rounded text-xs cursor-pointer whitespace-nowrap"
            title="将本次工作流仿真结果与产物指标写回当前 Workspace 绑定的数据库"
          >
            <RefreshCw className="w-3 h-3 text-[#27a66b]" />
            <span>同步结果写回数据库</span>
          </button>
          <button
            type="button"
            onClick={() => {
              const defaultType: SolverType =
                selectedNode.serviceId.includes('openfoam') || selectedNode.serviceId.includes('fluid')
                  ? 'openfoam'
                  : 'calculix';
              setSelectedTemplateSolver(defaultType);
              setShowTemplateModal(true);
            }}
            className="linear-btn-ghost flex items-center gap-1.5 px-2 py-1 rounded text-xs cursor-pointer whitespace-nowrap"
          >
            <FileCode className="w-3.5 h-3.5" />
            <span>Sidecar 模版</span>
          </button>
          <button
            type="button"
            onClick={() => setShowModuleModal(true)}
            className="linear-btn-ghost flex items-center gap-1.5 px-2 py-1 rounded text-xs text-white/80 cursor-pointer whitespace-nowrap"
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>工况边界参数</span>
          </button>
        </div>
      </div>

      {dbSyncToast && (
        <div className="px-6 py-1.5 bg-[#27a66b]/12 border-b border-[#27a66b]/25 text-[12px] text-[#27a66b] flex items-center justify-between shrink-0">
          <span className="flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5" />
            <span>{dbSyncToast} · 最近同步：{currentWorkspace.dataSource.lastSyncAt}</span>
          </span>
          <span className="font-mono text-[11px] text-[#27a66b]/80">{currentWorkspace.name}</span>
        </div>
      )}

      {/* Edge-to-Edge Open Viewport + nTop Inspector Rail */}
      <div className="flex-1 flex overflow-hidden">
        {/* Open Dotted Viewport (cards only float as DAG nodes in the center) */}
        <div className="flex-1 overflow-hidden flex flex-col relative">
          {editorMode === 'canvas' ? (
            <div className="flex-1 px-6 py-4 overflow-x-auto overflow-y-auto flex flex-col justify-between relative bg-[radial-gradient(rgba(255,255,255,0.035)_1px,transparent_1px)] [background-size:22px_22px]">
              {/* Quiet Viewport HUD Overlay (top-left label, top-right controls) */}
              <div className="flex items-center justify-between text-xs text-white/45 shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-medium text-white/75 whitespace-nowrap">Temporal 协调器</span>
                  <span className="text-white/20" aria-hidden="true">·</span>
                  <span className="truncate font-mono text-[11px]">{selectedWorkflow.module}</span>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {!isSimulating ? (
                    <button
                      onClick={startSimulation}
                      className="linear-btn-secondary flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer whitespace-nowrap"
                    >
                      <Play className="w-3 h-3 fill-current" />
                      <span>单步/继续</span>
                    </button>
                  ) : (
                    <button
                      onClick={pauseSimulation}
                      className="linear-btn-secondary flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-medium text-[#e59325] cursor-pointer whitespace-nowrap"
                    >
                      <Pause className="w-3 h-3 fill-current" />
                      <span>暂停</span>
                    </button>
                  )}
                  <button
                    onClick={resetSimulation}
                    title="重置执行状态"
                    aria-label="重置执行状态"
                    className="p-1.5 rounded text-white/45 hover:text-white hover:bg-white/[0.05] transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {/* Workflow Nodes Pipeline */}
              <div className="flex-1 flex items-center justify-start min-w-max gap-3 px-1 py-6">
                {selectedWorkflow.nodes.map((node, index) => {
                  const NodeIcon = getNodeIcon(node.serviceId);
                  const isSelected = selectedNodeId === node.id;
                  const isActiveExecuting = activeSimulationNodeId === node.id;
                  const edgeAfter = selectedWorkflow.edges.find(e => e.source === node.id);

                  return (
                    <React.Fragment key={node.id}>
                      <div
                        onClick={() => setSelectedNodeId(node.id)}
                        className={`w-52 rounded-xl p-3.5 cursor-pointer transition-colors relative select-none border ${
                          isSelected
                            ? 'bg-[#191a23] border-[#5e6ad2]/80'
                            : isActiveExecuting
                            ? 'bg-[#1a1b20] border-[#e59325]/60'
                            : 'bg-[#13131c] hover:bg-[#191a20] border-white/[0.06] hover:border-white/[0.12]'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            {node.status === 'completed' ? (
                              <div className="w-2 h-2 rounded-full bg-[#27a66b] shrink-0" title="Completed" />
                            ) : node.status === 'running' ? (
                              <div className="w-2.5 h-2.5 rounded-full border-2 border-[#e59325] border-t-transparent animate-spin shrink-0" title="Running" />
                            ) : (
                              <div className="w-2 h-2 rounded-full border border-white/30 shrink-0" title="Idle" />
                            )}
                            <span className="font-mono text-[11px] text-white/40 tabular-nums">
                              CAE-0{index + 1}
                            </span>
                          </div>

                          <span className="text-[11px] font-mono text-white/35">
                            {node.tier}
                          </span>
                        </div>

                        <div className="mb-3">
                          <div className="text-[13px] font-medium text-[#e5e5ee] tracking-tight flex items-center gap-1.5">
                            <NodeIcon className="w-3.5 h-3.5 text-white/55 shrink-0" />
                            <span className="truncate">{node.label}</span>
                          </div>
                          <span className="text-[11px] font-mono text-white/40 block truncate mt-0.5">
                            {node.serviceId}
                          </span>
                        </div>

                        <div className="space-y-1.5 text-[11px] mb-2">
                          <div className="flex justify-between items-center text-[11px] font-mono">
                            <span className="text-white/40">状态</span>
                            <span
                              className={
                                node.status === 'completed'
                                  ? 'text-[#27a66b]'
                                  : node.status === 'running'
                                  ? 'text-[#e59325]'
                                  : 'text-white/50'
                              }
                            >
                              {node.status?.toUpperCase() || 'IDLE'}
                            </span>
                          </div>

                          <div className="w-full h-1 bg-white/[0.06] rounded-full overflow-hidden">
                            <div
                              className={`h-full transition-all duration-[350ms] ${
                                node.status === 'completed' ? 'bg-[#27a66b]' : 'bg-[#5e6ad2]'
                              }`}
                              style={{ width: `${node.progress || 0}%` }}
                            />
                          </div>

                          <div className="flex justify-between text-[11px] text-white/40 font-mono tabular-nums">
                            <span>{node.progress || 0}%</span>
                            {node.currentIteration && (
                              <span>步长 {node.currentIteration}/{node.maxIterations}</span>
                            )}
                          </div>
                        </div>

                        {node.artifactRef && (
                          <div className="mt-2.5 pt-2 border-t border-white/[0.06] flex items-center justify-between gap-2">
                            <span className="text-[11px] text-white/40 font-mono truncate">
                              {node.artifactRef}
                            </span>
                            <button
                              onClick={e => {
                                e.stopPropagation();
                                const art = findArtifactForNode(node);
                                if (art) setSelectedArtifactForModal(art);
                              }}
                              className="text-[11px] text-white/65 hover:text-white flex items-center gap-1 cursor-pointer shrink-0"
                            >
                              <Eye className="w-3 h-3" />
                              <span>产物</span>
                            </button>
                          </div>
                        )}
                      </div>

                      {index < selectedWorkflow.nodes.length - 1 && (
                        <div className="flex flex-col items-center justify-center px-0.5">
                          <span className="text-[11px] font-mono text-white/40 whitespace-nowrap mb-1">
                            {edgeAfter?.label || '数据管道'}
                          </span>
                          <div className="flex items-center">
                            <div
                              className={`w-5 h-px ${
                                node.status === 'completed' ? 'bg-[#27a66b]/50' : 'bg-white/[0.12]'
                              }`}
                            />
                            <ArrowRight className="w-3 h-3 text-white/30 -ml-0.5" />
                          </div>
                        </div>
                      )}
                    </React.Fragment>
                  );
                })}
              </div>

              {/* Quiet Viewport Footer (unboxed) */}
              <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between text-[11px] text-white/45">
                <div className="flex items-center gap-2 min-w-0">
                  <RefreshCw className="w-3 h-3 text-white/35 shrink-0" />
                  <span className="truncate">
                    闭环判据: 温升 ≤85°C 且热应力 ≤220 MPa 收敛，超标触发 continue-as-new
                  </span>
                </div>
                <span className="font-mono tabular-nums text-white/50 shrink-0 ml-3">
                  残差 3.2e-4
                </span>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col p-5 bg-[#13131c] font-mono text-xs overflow-hidden">
              <div className="flex items-center justify-between pb-3 border-b border-white/[0.06] text-white/50 mb-3">
                <span className="flex items-center gap-2">
                  <FileText className="w-3.5 h-3.5 text-white/50" />
                  <span className="text-white/85">workflows/{selectedWorkflow.id}.yaml</span>
                </span>
                <span className="text-[11px] text-white/40">唯一事实来源 · 双模 round-trip</span>
              </div>
              <textarea
                value={selectedWorkflow.rawYaml}
                onChange={e => setSelectedWorkflow({ ...selectedWorkflow, rawYaml: e.target.value })}
                spellCheck={false}
                className="flex-1 w-full bg-[#13131c] border border-white/[0.06] rounded-lg p-4 text-white/85 font-mono text-xs leading-relaxed resize-none focus:outline-none focus:border-[#5e6ad2]/60"
              />
            </div>
          )}
        </div>

        {/* Right nTop-Style Flat Inspector Rail (Tabbed to cut simultaneous density) */}
        <div className="w-[310px] border-l border-white/[0.06] bg-[#13131c] flex flex-col justify-between shrink-0 overflow-hidden">
          <div className="px-4 py-3 border-b border-white/[0.06] shrink-0">
            <div className="flex items-center justify-between text-[11px] text-white/40 mb-1">
              <span>节点检查器</span>
              <span className="font-mono">{selectedNode.tier}</span>
            </div>
            <h3 className="text-[13px] font-medium text-[#e5e5ee] truncate">
              {selectedNode.label}
            </h3>
            <p className="text-[11px] text-white/45 font-mono mt-0.5 truncate">
              {selectedNode.serviceId}
            </p>
          </div>

          {/* nTop Inspector Tabs */}
          <div className="px-4 flex items-center gap-4 border-b border-white/[0.06] text-xs shrink-0">
            {[
              { id: 'props', label: '参数属性' },
              { id: 'lifecycle', label: '生命周期' },
              { id: 'logs', label: '运行日志' }
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setInspectorTab(tab.id as any)}
                className={`py-2.5 border-b-2 -mb-px transition-colors cursor-pointer whitespace-nowrap ${
                  inspectorTab === tab.id
                    ? 'border-[#5e6ad2] text-white font-medium'
                    : 'border-transparent text-white/45 hover:text-white/80'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5 text-xs">
            {inspectorTab === 'props' && (
              <>
                <div>
                  <span className="text-[11px] font-medium text-white/45 block mb-1.5">输入参数</span>
                  <div className="divide-y divide-white/[0.05] border-y border-white/[0.05] font-mono text-[11px]">
                    {Object.entries(selectedNode.inputs).map(([k, v]) => (
                      <div key={k} className="py-2 flex justify-between gap-3">
                        <span className="text-white/45 truncate">{k}</span>
                        <span className="text-white/85 tabular-nums truncate">{String(v)}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="text-[11px] font-medium text-white/45 block mb-1.5">计算产出</span>
                  <div className="divide-y divide-white/[0.05] border-y border-white/[0.05] font-mono text-[11px]">
                    {Object.entries(selectedNode.outputs).map(([k, v]) => (
                      <div key={k} className="py-2 flex justify-between gap-3">
                        <span className="text-white/45 truncate">{k}</span>
                        <span className="text-[#7c87e6] tabular-nums truncate">{String(v)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}

            {inspectorTab === 'lifecycle' && (
              <>
                <div>
                  <span className="text-[11px] font-medium text-white/45 block mb-2">
                    生命周期动作 (§4.1)
                  </span>
                  <div className="divide-y divide-white/[0.05] border-y border-white/[0.05] font-mono text-[11px]">
                    {[
                      { hook: 'prepare', state: 'READY' },
                      { hook: 'run', state: selectedNode.status === 'running' ? 'RUNNING' : 'READY' },
                      { hook: 'status', state: `${selectedNode.progress || 0}%` },
                      { hook: 'control', state: 'PAUSE / RESUME' },
                      { hook: 'collect', state: 'H5 / ODB' },
                      { hook: 'describe', state: 'YAML' }
                    ].map(row => (
                      <div key={row.hook} className="py-2 flex items-center justify-between">
                        <span className="text-white/45">{row.hook}</span>
                        <span className={row.state === 'RUNNING' ? 'text-[#e59325]' : 'text-white/85'}>
                          {row.state}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-2.5 pt-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-medium text-white/75">Sidecar 脚手架注入</span>
                    <span className="font-mono text-white/35">ADR-0007</span>
                  </div>
                  <p className="text-[11px] text-white/45 leading-relaxed">
                    注入 6-Hook API、OTel 残差遥测与 mTLS 代理。
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        setSelectedTemplateSolver('openfoam');
                        setShowTemplateModal(true);
                      }}
                      className="linear-btn-secondary flex-1 py-1.5 px-2 rounded text-[11px] flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Eye className="w-3 h-3 text-white/50" />
                      <span>OpenFOAM</span>
                    </button>
                    <button
                      onClick={() => {
                        setSelectedTemplateSolver('calculix');
                        setShowTemplateModal(true);
                      }}
                      className="linear-btn-secondary flex-1 py-1.5 px-2 rounded text-[11px] flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Eye className="w-3 h-3 text-white/50" />
                      <span>CalculiX</span>
                    </button>
                  </div>
                </div>
              </>
            )}

            {inspectorTab === 'logs' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-medium text-white/55 flex items-center gap-1.5">
                    <Terminal className="w-3 h-3" />
                    <span>Sidecar &amp; 求解器输出</span>
                  </span>
                  <span className="font-mono text-white/35">Mock Stream</span>
                </div>
                <div className="p-3 bg-[#13131c] border border-white/[0.06] rounded-md font-mono text-[10.5px] text-white/70 space-y-1.5 leading-relaxed">
                  {selectedNode.executionLogs && selectedNode.executionLogs.length > 0 ? (
                    selectedNode.executionLogs.map((log, idx) => (
                      <div key={idx} className="border-b border-white/[0.04] pb-1 last:border-b-0">
                        {log.includes('ALLOW') ? (
                          <span className="text-[#27a66b]">{log}</span>
                        ) : log.includes('Residual') ? (
                          <span className="text-white/90">{log}</span>
                        ) : (
                          <span>{log}</span>
                        )}
                      </div>
                    ))
                  ) : (
                    <div className="text-white/35 text-center py-6">暂无执行输出</div>
                  )}
                </div>
              </div>
            )}
          </div>

          {selectedNode.artifactRef && (
            <div className="p-3.5 border-t border-white/[0.06] shrink-0">
              <button
                onClick={() => {
                  const art = findArtifactForNode(selectedNode);
                  if (art) setSelectedArtifactForModal(art);
                }}
                className="linear-btn-secondary w-full py-1.5 px-3 rounded-md text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5 text-white/60" />
                <span>查看三维场切片与血缘</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Module Selection & Boundary Modal (Linear style) */}
      {showModuleModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#191a23] border border-white/[0.08] rounded-xl w-full max-w-4xl max-h-[88vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-5 py-3.5 border-b border-white/[0.06] flex items-center justify-between">
              <div>
                <h3 className="text-[15px] font-medium text-white">
                  工程模组选择与工况边界配置
                </h3>
                <p className="text-xs text-white/45 mt-0.5">
                  选择几何与计算网格模组，调节载荷边界参数并同步至多物理场求解节点
                </p>
              </div>
              <button
                onClick={() => {
                  setShowModuleModal(false);
                  setSyncSuccessNotice(null);
                }}
                aria-label="关闭模组配置弹窗"
                className="p-1.5 rounded-md text-white/45 hover:text-white hover:bg-white/[0.05] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-5 text-xs">
              <div>
                <span className="text-xs font-medium text-white/75 block mb-2.5">
                  1. 选择仿真工程模组
                </span>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {workspaceModules.map(mod => {
                    const isSelected = selectedModule.id === mod.id;
                    return (
                      <div
                        key={mod.id}
                        onClick={() => setSelectedModuleId(mod.id)}
                        className={`p-3.5 rounded-lg border cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-[#191a23] border-[#5e6ad2]/80'
                            : 'bg-[#13131c] border-white/[0.06] hover:border-white/[0.12]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-medium text-white text-xs leading-tight">
                            {mod.name}
                          </span>
                          <span
                            className={`w-2 h-2 rounded-full mt-1 shrink-0 ${
                              isSelected ? 'bg-[#5e6ad2]' : 'bg-white/15'
                            }`}
                          />
                        </div>
                        <p className="text-[11px] text-white/45 mt-1 line-clamp-1">{mod.domain}</p>
                        <div className="mt-3 pt-2 border-t border-white/[0.05] space-y-1 text-[11px] font-mono text-white/50">
                          <div className="flex justify-between">
                            <span>CAD</span>
                            <span className="text-white/80">{mod.geometryAsset.fileSize}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>网格</span>
                            <span className="text-white/80">{mod.meshAsset.elementCount.split(' ')[0]}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="p-4 bg-[#13131c] rounded-lg border border-white/[0.06] space-y-3">
                <div className="flex items-center justify-between border-b border-white/[0.05] pb-2">
                  <span className="font-medium text-white/85">
                    模组资产概览 · {selectedModule.name}
                  </span>
                  <span className="text-[11px] font-mono text-white/45">
                    BaaS 角色: {selectedModule.accessRole}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px]">
                  <div className="p-2.5 bg-[#13131c] rounded-md border border-white/[0.05] space-y-1">
                    <span className="text-white/45 block">CAD 几何资产</span>
                    <p className="font-mono text-white/85 truncate">{selectedModule.geometryAsset.uri}</p>
                    <p className="text-white/40 text-[11px]">{selectedModule.geometryAsset.description}</p>
                  </div>
                  <div className="p-2.5 bg-[#13131c] rounded-md border border-white/[0.05] space-y-1">
                    <span className="text-white/45 block">有限元网格</span>
                    <p className="font-mono text-white/85">{selectedModule.meshAsset.elementCount}</p>
                    <p className="text-white/40 text-[11px]">{selectedModule.meshAsset.qualityMetrics}</p>
                  </div>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-xs font-medium text-white/75">
                    2. 调节工况激励与边界载荷参数
                  </span>
                  <span className="text-[11px] text-white/40">拖动滑块或输入数值</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {Object.entries(selectedModule.boundaryConditions).map(([paramKey, config]) => {
                    const currentVal =
                      tempBoundaryValues[paramKey] !== undefined ? tempBoundaryValues[paramKey] : config.value;
                    const min = config.step ? config.value * 0.2 : 0;
                    const max = config.step ? config.value * 2.5 : config.value * 2;
                    return (
                      <div key={paramKey} className="p-3 bg-[#13131c] rounded-lg border border-white/[0.06] space-y-2">
                        <div className="flex items-center justify-between">
                          <div>
                            <span className="text-xs font-medium text-white block">{config.label}</span>
                            <span className="text-[11px] text-white/40 font-mono">{paramKey}</span>
                          </div>
                          <div className="flex items-center gap-1.5 font-mono text-xs">
                            <input
                              type="number"
                              step={config.step || 1}
                              value={currentVal}
                              onChange={e => {
                                const num = parseFloat(e.target.value) || 0;
                                setTempBoundaryValues(prev => ({ ...prev, [paramKey]: num }));
                              }}
                              className="w-20 px-2 py-1 bg-[#13131c] border border-white/[0.08] rounded text-white/90 tabular-nums text-right focus:outline-none focus:border-[#5e6ad2]/70"
                            />
                            <span className="text-white/45 text-[11px]">{config.unit}</span>
                          </div>
                        </div>

                        <p className="text-[11px] text-white/40">{config.description}</p>

                        <input
                          type="range"
                          min={min}
                          max={max}
                          step={config.step || 1}
                          value={currentVal}
                          onChange={e => {
                            const num = parseFloat(e.target.value);
                            setTempBoundaryValues(prev => ({ ...prev, [paramKey]: num }));
                          }}
                          className="w-full h-1 bg-white/[0.1] rounded-lg appearance-none cursor-pointer accent-[#5e6ad2]"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="px-5 py-3 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-3">
              <div>
                {syncSuccessNotice ? (
                  <span className="text-xs text-[#27a66b] flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5" />
                    <span>{syncSuccessNotice}</span>
                  </span>
                ) : (
                  <span className="text-xs text-white/45">
                    保存后将更新工作流节点参数输入与 DSL 契约
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    setShowModuleModal(false);
                    setSyncSuccessNotice(null);
                  }}
                  className="linear-btn-ghost px-3 py-1.5 rounded-md text-xs cursor-pointer"
                >
                  取消
                </button>
                <button
                  onClick={() => {
                    Object.entries(tempBoundaryValues).forEach(([k, val]) => {
                      updateModuleBoundary(selectedModule.id, k, val);
                    });
                    setSyncSuccessNotice(`已保存模组【${selectedModule.name}】并同步至多场求解节点`);
                    setTimeout(() => {
                      setSyncSuccessNotice(null);
                      setShowModuleModal(false);
                    }, 1200);
                  }}
                  className="linear-btn-primary px-4 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>保存并同步</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <SolverTemplatePreviewModal
        isOpen={showTemplateModal}
        onClose={() => setShowTemplateModal(false)}
        defaultSolver={selectedTemplateSolver}
      />
    </div>
  );
};
