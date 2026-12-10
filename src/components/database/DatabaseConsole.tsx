import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import {
  Table,
  Terminal,
  Play,
  Search,
  Download,
  Copy,
  CheckCircle2,
  GitBranch,
  Boxes,
  ShieldAlert,
  HardDrive,
  Sliders,
  ArrowRight,
  ExternalLink,
  Code2,
  Activity
} from 'lucide-react';

type DatabaseTab = 'tables' | 'sql' | 'decoupled-matrix';

export const DatabaseConsole: React.FC = () => {
  const {
    modules,
    workflows,
    workflowRuns,
    artifacts,
    auditLogs,
    setSelectedArtifactForModal,
    setSelectedModuleId,
    setSelectedWorkflow,
    setActiveTab,
    setActiveNavId
  } = useApp();

  const [activeDbTab, setActiveDbTab] = useState<DatabaseTab>('tables');
  const [selectedTable, setSelectedTable] = useState<
    'workflow_runs' | 'modules' | 'workflow_templates' | 'simulation_artifacts' | 'audit_records'
  >('workflow_runs');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRowDetail, setSelectedRowDetail] = useState<any | null>(null);
  const [copiedNotification, setCopiedNotification] = useState(false);

  const [sqlQuery, setSqlQuery] = useState<string>(
    `SELECT \n  wr.run_id,\n  wr.workflow_name,\n  wr.module_id,\n  m.domain,\n  wr.status,\n  wr.iteration_count,\n  wr.duration_sec,\n  wr.peak_temp_c\nFROM workflow_runs wr\nJOIN modules m ON wr.module_id = m.id\nWHERE wr.is_decoupled = true\nORDER BY wr.created_at DESC;`
  );
  const [queryExecutionState, setQueryExecutionState] = useState({
    isRunning: false,
    executedAt: '刚刚',
    durationMs: 1.48,
    rowsCount: 6,
    memoryKb: 42
  });

  const [simWorkflowId, setSimWorkflowId] = useState<string>(workflows[0]?.id || '');
  const [simModuleId, setSimModuleId] = useState<string>(modules[1]?.id || '');

  const PRESET_QUERIES = [
    {
      id: 'decoupled_join',
      title: '解耦绑定记录 (JOIN)',
      sql: `SELECT \n  wr.run_id,\n  wr.workflow_name,\n  wr.module_id,\n  m.domain,\n  wr.status,\n  wr.iteration_count,\n  wr.duration_sec,\n  wr.peak_temp_c\nFROM workflow_runs wr\nJOIN modules m ON wr.module_id = m.id\nWHERE wr.is_decoupled = true\nORDER BY wr.created_at DESC;`
    },
    {
      id: 'high_thermal',
      title: '高温临界工况 (>80°C)',
      sql: `SELECT \n  run_id,\n  workflow_id,\n  module_id,\n  peak_temp_c,\n  peak_stress_mpa,\n  triggered_by\nFROM workflow_runs\nWHERE peak_temp_c >= 80.0\nORDER BY peak_temp_c DESC;`
    },
    {
      id: 'resource_summary',
      title: '按模组聚合统计',
      sql: `SELECT \n  module_id,\n  COUNT(*) AS total_runs,\n  ROUND(AVG(duration_sec), 1) AS avg_duration_sec,\n  SUM(cpu_cores) AS total_core_hours\nFROM workflow_runs\nGROUP BY module_id;`
    },
    {
      id: 'security_deny',
      title: 'PDP 拦截审计 (DENY)',
      sql: `SELECT \n  id,\n  timestamp,\n  subject,\n  role,\n  action,\n  resource,\n  details\nFROM audit_records\nWHERE decision = 'DENY'\nORDER BY timestamp DESC;`
    }
  ];

  const handleCopy = (text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedNotification(true);
    setTimeout(() => setCopiedNotification(false), 2000);
  };

  const handleExecuteSql = () => {
    setQueryExecutionState(prev => ({ ...prev, isRunning: true }));
    setTimeout(() => {
      setQueryExecutionState({
        isRunning: false,
        executedAt: new Date().toLocaleTimeString(),
        durationMs: +(Math.random() * 2 + 0.8).toFixed(2),
        rowsCount: selectedTable === 'workflow_runs' ? workflowRuns.length : 4,
        memoryKb: Math.floor(Math.random() * 30 + 35)
      });
    }, 280);
  };

  const filteredRuns = useMemo(() => {
    if (!searchQuery) return workflowRuns;
    const q = searchQuery.toLowerCase();
    return workflowRuns.filter(
      r =>
        r.runId.toLowerCase().includes(q) ||
        r.workflowName.toLowerCase().includes(q) ||
        r.moduleId.toLowerCase().includes(q) ||
        r.triggeredBy.toLowerCase().includes(q) ||
        r.status.toLowerCase().includes(q)
    );
  }, [workflowRuns, searchQuery]);

  const filteredModules = useMemo(() => {
    if (!searchQuery) return modules;
    const q = searchQuery.toLowerCase();
    return modules.filter(
      m =>
        m.id.toLowerCase().includes(q) ||
        m.name.toLowerCase().includes(q) ||
        m.domain.toLowerCase().includes(q) ||
        m.baasProject.toLowerCase().includes(q)
    );
  }, [modules, searchQuery]);

  const filteredWorkflows = useMemo(() => {
    if (!searchQuery) return workflows;
    const q = searchQuery.toLowerCase();
    return workflows.filter(
      w =>
        w.id.toLowerCase().includes(q) ||
        w.name.toLowerCase().includes(q) ||
        w.description.toLowerCase().includes(q)
    );
  }, [workflows, searchQuery]);

  const filteredArtifacts = useMemo(() => {
    if (!searchQuery) return artifacts;
    const q = searchQuery.toLowerCase();
    return artifacts.filter(
      a =>
        a.id.toLowerCase().includes(q) ||
        a.name.toLowerCase().includes(q) ||
        a.type.toLowerCase().includes(q) ||
        a.generatedByService.toLowerCase().includes(q)
    );
  }, [artifacts, searchQuery]);

  const filteredAudits = useMemo(() => {
    if (!searchQuery) return auditLogs;
    const q = searchQuery.toLowerCase();
    return auditLogs.filter(
      l =>
        l.subject.toLowerCase().includes(q) ||
        l.action.toLowerCase().includes(q) ||
        l.resource.toLowerCase().includes(q) ||
        l.decision.toLowerCase().includes(q) ||
        l.details.toLowerCase().includes(q)
    );
  }, [auditLogs, searchQuery]);

  const tableNavItems: Array<{
    id: typeof selectedTable;
    label: string;
    count: number;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'workflow_runs', label: 'workflow_runs', count: workflowRuns.length, icon: Activity },
    { id: 'modules', label: 'modules', count: modules.length, icon: Boxes },
    { id: 'workflow_templates', label: 'workflow_templates', count: workflows.length, icon: GitBranch },
    { id: 'simulation_artifacts', label: 'simulation_artifacts', count: artifacts.length, icon: HardDrive },
    { id: 'audit_records', label: 'audit_records', count: auditLogs.length, icon: ShieldAlert }
  ];

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden bg-[#13131c]">
      {/* Edge-to-Edge Header with Underline Sub-Tabs */}
      <div className="px-8 pt-4 border-b border-white/[0.06] flex flex-col gap-3 shrink-0">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-[15px] font-medium text-[#e5e5ee] tracking-tight">
              元数据与多模态仿真数据中心 (BaaS Data Hub)
            </h1>
            <p className="text-xs text-white/45 mt-1">
              工程模组几何资产、无状态工作流模板、执行实例 (workflow_runs) 与仿真产物血缘
            </p>
          </div>

          <div className="flex items-center gap-3 text-xs text-white/45 font-mono tabular-nums whitespace-nowrap">
            {copiedNotification && (
              <span className="text-xs text-[#27a66b] flex items-center gap-1 font-mono mr-2">
                <CheckCircle2 className="w-3.5 h-3.5" /> 已复制
              </span>
            )}
            <span>PG16 在线 (12/64)</span>
            <span className="text-white/20" aria-hidden="true">·</span>
            <span>1.48 ms</span>
            <span className="text-white/20" aria-hidden="true">·</span>
            <span>S3 产物湖 3.2 TB</span>
          </div>
        </div>

        <div role="tablist" aria-label="数据中心视图" className="flex items-center gap-6 text-[13px]">
          <button
            type="button"
            role="tab"
            aria-selected={activeDbTab === 'tables'}
            onClick={() => setActiveDbTab('tables')}
            className={`pb-2.5 border-b-2 -mb-px flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              activeDbTab === 'tables'
                ? 'border-[#5e6ad2] text-[#e5e5ee] font-medium'
                : 'border-transparent text-[#9a9aa2] hover:text-[#e5e5ee]'
            }`}
          >
            <Table className="w-3.5 h-3.5" />
            <span>表数据浏览器</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeDbTab === 'sql'}
            onClick={() => setActiveDbTab('sql')}
            className={`pb-2.5 border-b-2 -mb-px flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              activeDbTab === 'sql'
                ? 'border-[#5e6ad2] text-[#e5e5ee] font-medium'
                : 'border-transparent text-[#9a9aa2] hover:text-[#e5e5ee]'
            }`}
          >
            <Terminal className="w-3.5 h-3.5" />
            <span>SQL 查询终端</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeDbTab === 'decoupled-matrix'}
            onClick={() => setActiveDbTab('decoupled-matrix')}
            className={`pb-2.5 border-b-2 -mb-px flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              activeDbTab === 'decoupled-matrix'
                ? 'border-[#5e6ad2] text-[#e5e5ee] font-medium'
                : 'border-transparent text-[#9a9aa2] hover:text-[#e5e5ee]'
            }`}
          >
            <GitBranch className="w-3.5 h-3.5" />
            <span>解耦与血缘矩阵</span>
          </button>
        </div>
      </div>

      {/* Main Body */}
      <div className="flex-1 flex overflow-hidden">
        {/* TAB 1: TABLE EXPLORER (Edge-to-Edge Split Pane) */}
        {activeDbTab === 'tables' && (
          <div className="flex-1 flex overflow-hidden">
            <div className="w-60 bg-[#13131c]/60 border-r border-white/[0.06] p-4 flex flex-col justify-between shrink-0">
              <div className="space-y-1">
                <div className="text-[11px] font-medium text-white/35 px-2 py-1.5">
                  数据模型 (5)
                </div>
                {tableNavItems.map(item => {
                  const Icon = item.icon;
                  const active = selectedTable === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSelectedTable(item.id);
                        setSelectedRowDetail(null);
                      }}
                      className={`w-full flex items-center justify-between px-2.5 py-2 rounded-[6px] text-left text-xs cursor-pointer transition-colors ${
                        active
                          ? 'bg-white/[0.075] text-white font-medium'
                          : 'text-white/60 hover:text-white hover:bg-white/[0.035]'
                      }`}
                    >
                      <div className="flex items-center gap-2 truncate">
                        <Icon className="w-3.5 h-3.5 text-white/45 shrink-0" />
                        <span className="truncate font-mono text-[11px]">{item.label}</span>
                      </div>
                      <span className="text-[11px] font-mono tabular-nums text-white/40">
                        {item.count}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="pt-4 border-t border-white/[0.06] text-[11px] space-y-1.5 px-1">
                <div className="text-white/50 font-medium">表结构说明</div>
                <div className="text-white/45 text-[11px] leading-relaxed">
                  {selectedTable === 'workflow_runs' && '记录模组注入工作流后生成的计算作业实例、迭代次数及峰值指标。'}
                  {selectedTable === 'modules' && '定义 CAD 几何、网格单元、材料本构与工况边界插槽。'}
                  {selectedTable === 'workflow_templates' && '存储 ADR-0016 冻结的无状态求解器 DAG 与版本契约。'}
                  {selectedTable === 'simulation_artifacts' && 'S3/MinIO 场数据索引表，记录 HDF5/VTK 及其血缘。'}
                  {selectedTable === 'audit_records' && 'Sidecar PDP 鉴权拦截流水，记录决策耗时与准入结果。'}
                </div>
              </div>
            </div>

            <div className="flex-1 flex flex-col bg-[#13131c] overflow-hidden">
              <div className="px-6 py-3 border-b border-white/[0.06] flex items-center justify-between gap-3">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-3.5 h-3.5 text-white/35 absolute left-2.5 top-2" />
                  <input
                    type="text"
                    placeholder={`在 ${selectedTable} 中搜索...`}
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    className="w-full bg-[#13131c] border border-white/[0.07] rounded-md pl-8 pr-3 py-1.5 text-xs text-white/90 placeholder-white/35 focus:outline-none focus:border-[#5e6ad2]/60"
                  />
                </div>

                <button
                  onClick={() =>
                    handleCopy(
                      JSON.stringify(
                        selectedTable === 'workflow_runs'
                          ? filteredRuns
                          : selectedTable === 'modules'
                          ? filteredModules
                          : selectedTable === 'workflow_templates'
                          ? filteredWorkflows
                          : selectedTable === 'simulation_artifacts'
                          ? filteredArtifacts
                          : filteredAudits,
                        null,
                        2
                      )
                    )
                  }
                  className="linear-btn-secondary flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>导出 JSON</span>
                </button>
              </div>

              <div className="flex-1 overflow-auto">
                {selectedTable === 'workflow_runs' && (
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-[#13131c] text-white/45 font-mono sticky top-0 border-b border-white/[0.06]">
                      <tr>
                        <th className="p-3 font-medium whitespace-nowrap">run_id</th>
                        <th className="p-3 font-medium whitespace-nowrap">模组</th>
                        <th className="p-3 font-medium whitespace-nowrap">工作流模板</th>
                        <th className="p-3 font-medium whitespace-nowrap">状态</th>
                        <th className="p-3 font-medium whitespace-nowrap">迭代 / 耗时</th>
                        <th className="p-3 font-medium whitespace-nowrap">峰值指标</th>
                        <th className="p-3 text-right font-medium whitespace-nowrap">操作</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.04] font-mono tabular-nums">
                      {filteredRuns.map(run => (
                        <tr
                          key={run.runId}
                          onClick={() => setSelectedRowDetail(run)}
                          className={`hover:bg-white/[0.035] cursor-pointer transition-colors ${
                            selectedRowDetail?.runId === run.runId ? 'bg-white/[0.05]' : ''
                          }`}
                        >
                          <td className="p-3 text-white/90 font-medium whitespace-nowrap">{run.runId}</td>
                          <td className="p-3 text-white/75 font-sans">
                            <div>{run.moduleName}</div>
                            <div className="text-[11px] font-mono text-white/40">{run.moduleId}</div>
                          </td>
                          <td className="p-3 text-white/65 font-sans">{run.workflowName}</td>
                          <td className="p-3 whitespace-nowrap">
                            <span
                              className={`text-[11px] ${
                                run.status === 'completed'
                                  ? 'text-[#27a66b]'
                                  : run.status === 'running'
                                  ? 'text-[#e59325]'
                                  : 'text-white/55'
                              }`}
                            >
                              {run.status}
                            </span>
                          </td>
                          <td className="p-3 text-white/65 whitespace-nowrap">
                            {run.iterationCount} 轮 · {run.durationSeconds}s
                          </td>
                          <td className="p-3 text-white/70 whitespace-nowrap">
                            {run.peakMetrics ? (
                              <div className="text-[11px] space-y-0.5">
                                {run.peakMetrics.maxTempC && <div>温升 {run.peakMetrics.maxTempC}°C</div>}
                                {run.peakMetrics.maxStressMpa && <div>应力 {run.peakMetrics.maxStressMpa} MPa</div>}
                              </div>
                            ) : (
                              <span className="text-white/30">-</span>
                            )}
                          </td>
                          <td className="p-3 text-right whitespace-nowrap">
                            <button
                              onClick={e => {
                                e.stopPropagation();
                                const targetWf = workflows.find(w => w.id === run.workflowId);
                                if (targetWf) setSelectedWorkflow(targetWf);
                                if (run.moduleId) setSelectedModuleId(run.moduleId);
                                setActiveNavId('workflows');
                                setActiveTab('workflows');
                              }}
                              className="text-xs text-white/60 hover:text-white font-sans inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                            >
                              <span>跳转画布</span>
                              <ExternalLink className="w-3 h-3" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}

                {selectedTable === 'modules' && (
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-[#13131c] text-white/45 font-mono sticky top-0 border-b border-white/[0.06]">
                      <tr>
                        <th className="p-3 font-medium">module_id</th>
                        <th className="p-3 font-medium">模组名称与领域</th>
                        <th className="p-3 font-medium">CAD 资产 URI</th>
                        <th className="p-3 font-medium">网格规格</th>
                        <th className="p-3 font-medium">BaaS 项目</th>
                        <th className="p-3 font-medium">边界插槽</th>
                        <th className="p-3 text-right font-medium">操作</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.04] font-mono tabular-nums">
                      {filteredModules.map(m => (
                        <tr
                          key={m.id}
                          onClick={() => setSelectedRowDetail(m)}
                          className={`hover:bg-white/[0.035] cursor-pointer transition-colors ${
                            selectedRowDetail?.id === m.id ? 'bg-white/[0.05]' : ''
                          }`}
                        >
                          <td className="p-3 text-white/90 font-medium">{m.id}</td>
                          <td className="p-3 font-sans">
                            <div className="text-white/85">{m.name}</div>
                            <div className="text-[11px] text-white/40">{m.domain}</div>
                          </td>
                          <td className="p-3 text-white/50 truncate max-w-xs">{m.geometryAsset.uri}</td>
                          <td className="p-3 text-white/75">{m.meshAsset.elementCount}</td>
                          <td className="p-3 text-white/70">{m.baasProject}</td>
                          <td className="p-3 text-white/65">
                            {Object.keys(m.boundaryConditions).length} 参数
                          </td>
                          <td className="p-3 text-right">
                            <button
                              onClick={e => {
                                e.stopPropagation();
                                setSelectedModuleId(m.id);
                                setActiveNavId('workflows');
                                setActiveTab('workflows');
                              }}
                              className="text-xs text-white/60 hover:text-white font-sans inline-flex items-center gap-1 cursor-pointer"
                            >
                              <span>载入工作流</span>
                              <ExternalLink className="w-3 h-3" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}

                {selectedTable === 'workflow_templates' && (
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-[#13131c] text-white/45 font-mono sticky top-0 border-b border-white/[0.06]">
                      <tr>
                        <th className="p-3 font-medium">template_id</th>
                        <th className="p-3 font-medium">工作流模板名称</th>
                        <th className="p-3 font-medium">版本</th>
                        <th className="p-3 font-medium">拓扑</th>
                        <th className="p-3 font-medium">契约状态</th>
                        <th className="p-3 text-right font-medium">API 端点</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.04] font-mono tabular-nums">
                      {filteredWorkflows.map(wf => (
                        <tr
                          key={wf.id}
                          onClick={() => setSelectedRowDetail(wf)}
                          className={`hover:bg-white/[0.035] cursor-pointer transition-colors ${
                            selectedRowDetail?.id === wf.id ? 'bg-white/[0.05]' : ''
                          }`}
                        >
                          <td className="p-3 text-white/90 font-medium">{wf.id}</td>
                          <td className="p-3 text-white/80 font-sans">{wf.name}</td>
                          <td className="p-3 text-white/50">v{wf.version}</td>
                          <td className="p-3 text-white/65">
                            {wf.nodes.length} 节点 · {wf.edges.length} 边
                          </td>
                          <td className="p-3 text-white/55">Immutable</td>
                          <td className="p-3 text-right text-white/45 truncate max-w-xs">
                            {wf.publishedApi.endpoint}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}

                {selectedTable === 'simulation_artifacts' && (
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-[#13131c] text-white/45 font-mono sticky top-0 border-b border-white/[0.06]">
                      <tr>
                        <th className="p-3 font-medium">artifact_id</th>
                        <th className="p-3 font-medium">产物名称</th>
                        <th className="p-3 font-medium">类型</th>
                        <th className="p-3 font-medium">容量</th>
                        <th className="p-3 font-medium">生成服务</th>
                        <th className="p-3 text-right font-medium">操作</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.04] font-mono tabular-nums">
                      {filteredArtifacts.map(art => (
                        <tr
                          key={art.id}
                          onClick={() => setSelectedRowDetail(art)}
                          className={`hover:bg-white/[0.035] cursor-pointer transition-colors ${
                            selectedRowDetail?.id === art.id ? 'bg-white/[0.05]' : ''
                          }`}
                        >
                          <td className="p-3 text-white/90 font-medium">{art.id}</td>
                          <td className="p-3 text-white/80 font-sans">{art.name}</td>
                          <td className="p-3 text-white/50">{art.type}</td>
                          <td className="p-3 text-white/70">{art.size}</td>
                          <td className="p-3 text-white/65">{art.generatedByService}</td>
                          <td className="p-3 text-right">
                            <button
                              onClick={e => {
                                e.stopPropagation();
                                setSelectedArtifactForModal(art);
                              }}
                              className="text-xs text-white/65 hover:text-white font-sans cursor-pointer"
                            >
                              查看云图
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}

                {selectedTable === 'audit_records' && (
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-[#13131c] text-white/45 font-mono sticky top-0 border-b border-white/[0.06]">
                      <tr>
                        <th className="p-3 font-medium">时间</th>
                        <th className="p-3 font-medium">主体</th>
                        <th className="p-3 font-medium">操作</th>
                        <th className="p-3 font-medium">资源</th>
                        <th className="p-3 font-medium">决策</th>
                        <th className="p-3 font-medium">耗时</th>
                        <th className="p-3 font-medium">原因</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.04] font-mono tabular-nums">
                      {filteredAudits.map(log => (
                        <tr
                          key={log.id}
                          onClick={() => setSelectedRowDetail(log)}
                          className={`hover:bg-white/[0.035] cursor-pointer transition-colors ${
                            selectedRowDetail?.id === log.id ? 'bg-white/[0.05]' : ''
                          }`}
                        >
                          <td className="p-3 text-white/45">{log.timestamp}</td>
                          <td className="p-3 text-white/85">{log.subject}</td>
                          <td className="p-3 text-white/70">{log.action}</td>
                          <td className="p-3 text-white/50">{log.resource}</td>
                          <td className="p-3">
                            <span
                              className={
                                log.decision === 'ALLOW' ? 'text-[#27a66b]' : 'text-[#e5484d] font-medium'
                              }
                            >
                              {log.decision}
                            </span>
                          </td>
                          <td className="p-3 text-white/50">{log.decisionTimeMs}ms</td>
                          <td className="p-3 text-white/60 max-w-sm truncate font-sans">{log.details}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>

              {selectedRowDetail && (
                <div className="border-t border-white/[0.06] bg-[#13131c] p-4 space-y-2 max-h-56 overflow-auto">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs text-white/75 font-medium">
                      <Code2 className="w-3.5 h-3.5 text-white/50" />
                      <span>行记录详情 (JSON)</span>
                    </div>
                    <div className="flex items-center gap-3 text-xs">
                      <button
                        onClick={() => handleCopy(JSON.stringify(selectedRowDetail, null, 2))}
                        className="text-white/50 hover:text-white flex items-center gap-1 cursor-pointer"
                      >
                        <Copy className="w-3 h-3" /> 复制
                      </button>
                      <button
                        onClick={() => setSelectedRowDetail(null)}
                        className="text-white/40 hover:text-white cursor-pointer"
                      >
                        关闭
                      </button>
                    </div>
                  </div>
                  <pre className="text-[11px] font-mono text-white/75 bg-[#13131c] border border-white/[0.05] p-3 rounded-lg overflow-x-auto">
                    {JSON.stringify(selectedRowDetail, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: INTERACTIVE SQL */}
        {activeDbTab === 'sql' && (
          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="px-8 py-5 border-b border-white/[0.06] space-y-4 bg-[#13131c]/40 shrink-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-white/45 mr-1">常用查询:</span>
                {PRESET_QUERIES.map(q => (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setSqlQuery(q.sql)}
                    className="px-2.5 py-1 rounded-[5px] text-xs font-mono text-white/65 hover:text-white hover:bg-white/[0.05] border border-white/[0.06] transition-colors cursor-pointer"
                  >
                    {q.title}
                  </button>
                ))}
              </div>

              <div className="border border-white/[0.06] rounded-[8px] overflow-hidden flex flex-col bg-[#13131c]">
                <div className="px-4 py-2.5 border-b border-white/[0.06] flex items-center justify-between bg-[#13131c]">
                  <span className="text-xs font-medium text-white/80">
                    PostgreSQL 只读查询终端
                  </span>
                  <div className="flex items-center gap-3">
                    <span className="text-[11px] font-mono text-white/35">⌘ + Enter</span>
                    <button
                      type="button"
                      onClick={handleExecuteSql}
                      disabled={queryExecutionState.isRunning}
                      className="linear-btn-secondary flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium text-white cursor-pointer disabled:opacity-50"
                    >
                      <Play className="w-3 h-3 fill-current" />
                      <span>{queryExecutionState.isRunning ? '执行中...' : '运行查询'}</span>
                    </button>
                  </div>
                </div>

                <textarea
                  value={sqlQuery}
                  onChange={e => setSqlQuery(e.target.value)}
                  onKeyDown={e => {
                    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                      handleExecuteSql();
                    }
                  }}
                  rows={5}
                  className="w-full bg-[#13131c] p-4 font-mono text-xs text-white/85 focus:outline-none resize-none leading-relaxed border-b border-white/[0.06]"
                  spellCheck={false}
                />

                <div className="px-4 py-2 bg-[#13131c] text-[11px] font-mono tabular-nums text-white/45 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <span className="text-[#27a66b]">命中 {queryExecutionState.rowsCount} 行</span>
                    <span>耗时 {queryExecutionState.durationMs}ms</span>
                    <span>缓冲 {queryExecutionState.memoryKb}KB</span>
                    <span>{queryExecutionState.executedAt}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(JSON.stringify(workflowRuns, null, 2))}
                    className="text-white/50 hover:text-white flex items-center gap-1 cursor-pointer"
                  >
                    <Copy className="w-3 h-3" /> 复制结果
                  </button>
                </div>
              </div>
            </div>

            <div className="flex-1 flex flex-col overflow-hidden bg-[#13131c]">
              <div className="px-8 py-2.5 border-b border-white/[0.06] text-xs font-medium text-white/75 flex items-center justify-between">
                <span>查询结果</span>
                <span className="text-[11px] font-normal text-white/40">
                  工作流与模组在运行层解耦映射
                </span>
              </div>

              <div className="flex-1 overflow-auto px-4">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-[#13131c] text-white/45 font-mono sticky top-0 border-b border-white/[0.06]">
                    <tr>
                      <th className="p-3 font-medium">run_id</th>
                      <th className="p-3 font-medium">workflow_name</th>
                      <th className="p-3 font-medium">module_id</th>
                      <th className="p-3 font-medium">domain</th>
                      <th className="p-3 font-medium">status</th>
                      <th className="p-3 font-medium">iterations</th>
                      <th className="p-3 font-medium">duration</th>
                      <th className="p-3 font-medium">max_temp_c</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.04] font-mono tabular-nums">
                    {workflowRuns.map(run => {
                      const mod = modules.find(m => m.id === run.moduleId);
                      return (
                        <tr key={run.runId} className="hover:bg-white/[0.035]">
                          <td className="p-3 text-white/90">{run.runId}</td>
                          <td className="p-3 text-white/75 font-sans">{run.workflowName}</td>
                          <td className="p-3 text-white/65">{run.moduleId}</td>
                          <td className="p-3 text-white/45 font-sans">{mod?.domain || '通用'}</td>
                          <td className="p-3">
                            <span className={run.status === 'completed' ? 'text-[#27a66b]' : 'text-white/65'}>
                              {run.status}
                            </span>
                          </td>
                          <td className="p-3 text-white/65">{run.iterationCount}</td>
                          <td className="p-3 text-white/65">{run.durationSeconds}s</td>
                          <td className="p-3 text-white/85">
                            {run.peakMetrics?.maxTempC ? `${run.peakMetrics.maxTempC}°C` : '-'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: DECOUPLING MATRIX (Centered Linear Whitespace Layout) */}
        {activeDbTab === 'decoupled-matrix' && (
          <div className="flex-1 overflow-y-auto">
            <div className="max-w-[980px] mx-auto px-8 lg:px-12 py-9 space-y-9">
              <div className="pb-6 border-b border-white/[0.06] space-y-1.5">
                <h2 className="text-[15px] font-medium text-white">
                  工作流与模组严格解耦原则
                </h2>
                <p className="text-xs text-white/55 leading-relaxed max-w-2xl">
                  工作流定义求解范式与耦合图谱，工程模组定义 CAD、网格与材料边界；二者在运行时通过依赖注入在数据库层动态绑定。
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 border-y border-white/[0.06] divide-y lg:divide-y-0 lg:divide-x divide-white/[0.06]">
                <div className="py-5 lg:pr-6 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-white/90">无状态求解图谱</span>
                    <span className="text-[11px] font-mono text-white/40">ADR-0016</span>
                  </div>
                  <p className="text-xs text-white/50 leading-relaxed">
                    定义算子拓扑、求解管线与迭代判据。内部仅声明 Slots，不绑定具体几何与材料。
                  </p>
                  <div className="pt-2 text-[11px] font-mono text-white/60 space-y-1">
                    <div>workflow_id: wf-motor-thermal-stress</div>
                    <div>engine: Temporal Durable Loop</div>
                    <div>slots: [cad_mesh, boundary_params]</div>
                  </div>
                </div>

                <div className="py-5 lg:px-6 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-white/90">运行时上下文 (workflow_runs)</span>
                    <span className="text-[11px] font-mono text-white/40">动态绑定</span>
                  </div>
                  <p className="text-xs text-white/50 leading-relaxed">
                    作业发起时传入 moduleId 与参数，生成唯一 run_id，将模组注入求解器进程。
                  </p>
                  <div className="pt-2 text-[11px] font-mono text-white/60 space-y-1">
                    <div>POST /api/v1/workflows/:id/execute</div>
                    <div>Payload: &#123; moduleId, parameters &#125;</div>
                    <div>artifacts: S3 HDF5/VTK Lineage</div>
                  </div>
                </div>

                <div className="py-5 lg:pl-6 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-white/90">工程物理模组</span>
                    <span className="text-[11px] font-mono text-white/40">CAD / Mesh</span>
                  </div>
                  <p className="text-xs text-white/50 leading-relaxed">
                    承载几何模型、有限元网格、材料牌号与工况边界，同一模组可复用多个工作流。
                  </p>
                  <div className="pt-2 text-[11px] font-mono text-white/60 space-y-1">
                    <div>module_id: DriveMotor-Model-800V</div>
                    <div>cad_uri: s3://baas-store/cad/motor.step</div>
                    <div>mesh: 842,100 Tet10 elements</div>
                  </div>
                </div>
              </div>

              <div className="space-y-5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-[13px] font-medium text-white flex items-center gap-2">
                      <Sliders className="w-3.5 h-3.5 text-white/55" />
                      <span>解耦绑定模拟器</span>
                    </h3>
                    <p className="text-[11px] text-white/45 mt-0.5">
                      组合工作流模板与物理模组，预览生成的作业执行请求 Payload
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const targetWf = workflows.find(w => w.id === simWorkflowId);
                      if (targetWf) setSelectedWorkflow(targetWf);
                      setSelectedModuleId(simModuleId);
                      setActiveNavId('workflows');
                      setActiveTab('workflows');
                    }}
                    className="linear-btn-secondary flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium text-white cursor-pointer whitespace-nowrap"
                  >
                    <span>进入编排画布</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs text-white/60 block">1. 选择工作流模板</label>
                    <select
                      value={simWorkflowId}
                      onChange={e => setSimWorkflowId(e.target.value)}
                      className="w-full bg-[#13131c] border border-white/[0.08] rounded-md p-2 text-xs text-white/90 focus:outline-none cursor-pointer"
                    >
                      {workflows.map(w => (
                        <option key={w.id} value={w.id} className="bg-[#191a23]">
                          {w.name} ({w.id})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs text-white/60 block">2. 选择工程模组</label>
                    <select
                      value={simModuleId}
                      onChange={e => setSimModuleId(e.target.value)}
                      className="w-full bg-[#13131c] border border-white/[0.08] rounded-md p-2 text-xs text-white/90 focus:outline-none cursor-pointer"
                    >
                      {modules.map(m => (
                        <option key={m.id} value={m.id} className="bg-[#191a23]">
                          {m.name} ({m.id})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="p-4 bg-[#13131c] rounded-lg border border-white/[0.06] space-y-2">
                  <div className="text-[11px] font-mono text-white/45 flex items-center justify-between">
                    <span>POST /api/v1/workflows/{simWorkflowId}/execute</span>
                    <span className="text-[#27a66b]">Decoupled</span>
                  </div>
                  <pre className="text-[11px] font-mono text-white/75 overflow-x-auto leading-relaxed">
{JSON.stringify(
  {
    workflowId: simWorkflowId,
    executionEngine: 'Temporal',
    runtimeBinding: {
      moduleId: simModuleId,
      cadAssetUri: modules.find(m => m.id === simModuleId)?.geometryAsset.uri,
      meshElementCount: modules.find(m => m.id === simModuleId)?.meshAsset.elementCount,
      boundaryConditionOverrides: modules.find(m => m.id === simModuleId)?.boundaryConditions
    }
  },
  null,
  2
)}
                  </pre>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
