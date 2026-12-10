import React, { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  buildApiPivotRows,
  buildHostPivotRows,
  buildGlobalApiSummary,
  ApiPivotRow
} from '../../utils/inventoryUtils';
import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  FolderKanban,
  GitBranch,
  Layers,
  PackageCheck,
  Plus,
  Search,
  Send,
  Server,
  ServerCog,
  ShieldCheck,
  Terminal,
  Wrench
} from 'lucide-react';

export const ApiPivotView: React.FC = () => {
  const {
    workflows,
    services,
    hosts,
    workflowRuns,
    toolHealthMetrics,
    auditLogs,
    addAuditLog,
    setActiveTab,
    setActiveNavId,
    setSelectedWorkflow,
    setApisSubTab,
    setCapacitySubTab
  } = useApp();

  const [pivotDimension, setPivotDimension] = useState<'api' | 'host'>('api');
  const [kindFilter, setKindFilter] = useState<'all' | 'workflow' | 'service'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  // Default null = calm Linear Overview right rail (Members/Consumers + Go to); clicking any API opens progressive inspector
  const [inspectedApiId, setInspectedApiId] = useState<string | null>(null);
  const [inspectorTab, setInspectorTab] = useState<'slots' | 'test' | 'audit'>('slots');
  const [testRunning, setTestRunning] = useState(false);
  const [testResult, setTestResult] = useState<Record<string, any> | null>(null);

  const apiRows = useMemo(
    () =>
      buildApiPivotRows({
        workflows,
        services,
        hosts,
        workflowRuns,
        toolHealthMetrics
      }),
    [workflows, services, hosts, workflowRuns, toolHealthMetrics]
  );

  const hostRows = useMemo(
    () =>
      buildHostPivotRows({
        hosts,
        services,
        workflowRuns
      }),
    [hosts, services, workflowRuns]
  );

  const filteredApiRows = useMemo(() => {
    return apiRows.filter(row => {
      const q = searchQuery.trim().toLowerCase();
      if (q) {
        const match =
          row.name.toLowerCase().includes(q) ||
          row.endpoint.toLowerCase().includes(q) ||
          row.hostSummary.toLowerCase().includes(q);
        if (!match) return false;
      }

      if (kindFilter === 'workflow') return row.kind === 'workflow';
      if (kindFilter === 'service') return row.kind === 'service';
      return true;
    });
  }, [apiRows, searchQuery, kindFilter]);

  const workflowPivotRows = filteredApiRows.filter(r => r.kind === 'workflow');
  const servicePivotRows = filteredApiRows.filter(r => r.kind === 'service');

  const inspectedApi: ApiPivotRow | null = inspectedApiId
    ? apiRows.find(r => r.id === inspectedApiId) || null
    : null;

  const globalSummary = useMemo(
    () => buildGlobalApiSummary(apiRows, 3),
    [apiRows]
  );

  const handleQuickTestApi = () => {
    if (!inspectedApi) return;
    setTestRunning(true);
    setTestResult(null);

    setTimeout(() => {
      const result = {
        status: inspectedApi.idleCount > 0 ? 'DISPATCHED' : 'QUEUED',
        endpoint: inspectedApi.endpoint,
        version: inspectedApi.version,
        traceId: `tr-${Date.now().toString(36)}`,
        allocatedHost:
          inspectedApi.slots.find(s => s.state === 'idle')?.hostName || 'scheduler-wait-queue',
        latencyMs: inspectedApi.avgLatencyMs,
        licenseCheck: `PASS (${inspectedApi.availableTokens}/${inspectedApi.totalTokens} tokens)`
      };
      setTestResult(result);
      setTestRunning(false);

      addAuditLog({
        subject: 'user:y67655@gmail.com',
        role: 'Platform-Maintainer',
        action: inspectedApi.endpoint,
        resource: inspectedApi.id,
        decision: 'ALLOW',
        decisionTimeMs: 1.4,
        failMode: 'normal',
        details: `API 全局概览在线试调：${inspectedApi.name} 路由连通正常 (${result.allocatedHost})`
      });
    }, 550);
  };

  const renderQuietApiList = (rows: ApiPivotRow[]) => (
    <div className="divide-y divide-white/[0.04]">
      {rows.map(row => {
        const isSelected = inspectedApi?.id === row.id;
        return (
          <button
            key={row.id}
            type="button"
            onClick={() => {
              setInspectedApiId(row.id);
              setTestResult(null);
            }}
            className={`w-full px-3 -mx-3 py-3 rounded-[7px] flex items-center justify-between gap-4 text-left transition-colors cursor-pointer group ${
              isSelected ? 'bg-white/[0.06]' : 'hover:bg-white/[0.035]'
            }`}
          >
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={`text-[15px] truncate transition-colors ${
                    isSelected
                      ? 'text-[#e5e5ee] font-medium'
                      : 'text-[#e5e5ee] group-hover:text-[#e5e5ee]'
                  }`}
                >
                  {row.name}
                </span>
                <span className="font-mono text-[12px] text-[#5e636e] shrink-0">
                  {row.version.startsWith('v') ? row.version : `v${row.version}`}
                </span>
              </div>
              <div className="font-mono text-[12px] text-[#5e636e] truncate mt-0.5">
                {row.endpoint}
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <div className="font-mono text-[12px] tabular-nums text-[#9a9aa2] whitespace-nowrap flex items-center gap-2">
                <span>{row.kind === 'workflow' ? 'Workflow POST' : 'Service 6-Hook'}</span>
                <span className="text-[#5e636e]">·</span>
                <span>{row.serviceDependencies.length} 契约</span>
              </div>
              <ChevronRight className="w-3.5 h-3.5 text-[#5e636e] group-hover:text-[#e5e5ee] transition-colors" />
            </div>
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="flex-1 min-h-0 overflow-y-auto bg-[#13131c]">
      <div className="max-w-[1040px] mx-auto px-8 lg:px-14 py-10 lg:py-12 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
        {/* Left/Center Main Calm Workspace */}
        <div className="lg:col-span-8 min-w-0 space-y-9">
          {/* Linear Entity Hero */}
          <div>
            <div className="flex items-center gap-3">
              <div className="w-7 h-7 rounded-[7px] bg-[#5e6ad2] flex items-center justify-center text-white shrink-0">
                <FolderKanban className="w-4 h-4" />
              </div>
              <h1 className="text-[22px] font-medium text-[#e5e5ee] tracking-tight">
                APIs
              </h1>
            </div>
            <p className="text-[15px] text-[#9a9aa2] mt-2 leading-relaxed">
              静态接口契约与 Schema 参考文档，供外部应用、自动化仿真流与数字员工按标准契约无头接入。
            </p>
          </div>

          {/* Quiet Filter & Pivot Switcher Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/[0.06]">
            <div className="flex items-center gap-5 text-[13px]">
              <button
                type="button"
                onClick={() => setPivotDimension('api')}
                className={`transition-colors cursor-pointer whitespace-nowrap ${
                  pivotDimension === 'api'
                    ? 'text-[#e5e5ee] font-medium'
                    : 'text-[#9a9aa2] hover:text-[#e5e5ee]'
                }`}
              >
                能力接口
              </button>
              <button
                type="button"
                onClick={() => setPivotDimension('host')}
                className={`transition-colors cursor-pointer whitespace-nowrap ${
                  pivotDimension === 'host'
                    ? 'text-[#e5e5ee] font-medium'
                    : 'text-[#9a9aa2] hover:text-[#e5e5ee]'
                }`}
              >
                宿主机反查
              </button>

              {pivotDimension === 'api' && (
                <div className="hidden sm:flex items-center gap-3 pl-4 border-l border-white/[0.08] text-[12px]">
                  {[
                    { id: 'all', label: '全部契约' },
                    { id: 'workflow', label: '工作流 API' },
                    { id: 'service', label: '微服务 API' }
                  ].map(f => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setKindFilter(f.id as any)}
                      className={`transition-colors cursor-pointer whitespace-nowrap ${
                        kindFilter === f.id
                          ? 'text-[#e5e5ee]'
                          : 'text-[#5e636e] hover:text-[#9a9aa2]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#5e636e] absolute left-2 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                aria-label="筛选 API 或宿主机"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="搜索接口或主机..."
                className="w-40 pl-7 pr-2 py-1 bg-transparent hover:bg-white/[0.035] focus:bg-white/[0.04] rounded-[6px] text-[13px] text-[#e5e5ee] placeholder-[#5e636e] focus:outline-none transition-colors"
              />
            </div>
          </div>

          {pivotDimension === 'api' ? (
            <div className="space-y-10">
              {/* Section 1: Workflow APIs */}
              {workflowPivotRows.length > 0 && (
                <section aria-label="工作流一条龙 API">
                  <div className="flex items-start justify-between gap-4 mb-3">
                    <div>
                      <h2 className="text-[15px] font-medium text-[#e5e5ee]">
                        工作流一条龙 API
                      </h2>
                      <p className="text-[13px] text-[#9a9aa2] mt-0.5">
                        冻结发布的多物理场编排接口，自动调度异构求解器与 Temporal 作业队列。
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setApisSubTab('workflows')}
                      title="前往工作流 API 调试台"
                      aria-label="前往工作流 API 调试台"
                      className="w-7 h-7 rounded-full border border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.08] flex items-center justify-center text-[#9a9aa2] hover:text-[#e5e5ee] transition-colors cursor-pointer shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {renderQuietApiList(workflowPivotRows)}
                </section>
              )}

              {/* Section 2: Service APIs */}
              {servicePivotRows.length > 0 && (
                <section aria-label="原子微服务 API">
                  <div className="flex items-start justify-between gap-4 mb-3">
                    <div>
                      <h2 className="text-[15px] font-medium text-[#e5e5ee]">
                        原子微服务 API
                      </h2>
                      <p className="text-[13px] text-[#9a9aa2] mt-0.5">
                        6-Hook 标准化求解器微服务契约，供工作流编排节点与数字员工按需复用。
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setApisSubTab('tools')}
                      title="前往微服务 6-Hook 契约清单"
                      aria-label="前往微服务 6-Hook 契约清单"
                      className="w-7 h-7 rounded-full border border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.08] flex items-center justify-center text-[#9a9aa2] hover:text-[#e5e5ee] transition-colors cursor-pointer shrink-0"
                    >
                      <Layers className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {renderQuietApiList(servicePivotRows)}
                </section>
              )}

              {/* Section 3: Functions In Design */}
              {kindFilter === 'all' && !searchQuery.trim() && (
                <section aria-label="算子函数 API (设计中)">
                  <div className="flex items-start justify-between gap-4 mb-3">
                    <div>
                      <h2 className="text-[15px] font-medium text-[#e5e5ee]">
                        算子函数 API <span className="text-[#9a9aa2] font-normal">· 设计中</span>
                      </h2>
                      <p className="text-[13px] text-[#9a9aa2] mt-0.5">
                        无状态轻量化科学计算函数（网格插值、收敛判据），无需独立宿主机与 License。
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setApisSubTab('functions')}
                      title="查看函数 API 设计详情"
                      aria-label="查看函数 API 设计详情"
                      className="w-7 h-7 rounded-full border border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.08] flex items-center justify-center text-[#9a9aa2] hover:text-[#e5e5ee] transition-colors cursor-pointer shrink-0"
                    >
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="divide-y divide-white/[0.04]">
                    {[
                      {
                        name: 'inline.mesh_field_interpolator',
                        desc: '高阶高斯径向基场插值算子',
                        stage: '草案评审中'
                      },
                      {
                        name: 'inline.thermal_stress_convergence_gate',
                        desc: '多物理场残差收敛判据函数',
                        stage: '规划中'
                      },
                      {
                        name: 'inline.vtk_slice_extractor',
                        desc: '无头结果切面与标量峰值提取',
                        stage: '规划中'
                      }
                    ].map(fn => (
                      <button
                        key={fn.name}
                        type="button"
                        onClick={() => setApisSubTab('functions')}
                        className="w-full px-3 -mx-3 py-2.5 rounded-[7px] hover:bg-white/[0.035] flex items-center justify-between gap-4 text-left transition-colors cursor-pointer group"
                      >
                        <div className="min-w-0">
                          <div className="font-mono text-[13px] text-[#e5e5ee] group-hover:text-[#e5e5ee] truncate">
                            {fn.name}
                          </div>
                          <div className="text-[12px] text-[#5e636e] truncate mt-0.5">
                            {fn.desc}
                          </div>
                        </div>
                        <span className="font-mono text-[12px] text-[#9a9aa2] shrink-0">
                          {fn.stage}
                        </span>
                      </button>
                    ))}
                  </div>
                </section>
              )}

              {filteredApiRows.length === 0 && (
                <div className="py-12 text-center text-[13px] text-[#5e636e]">
                  未找到匹配的 API 条目
                </div>
              )}
            </div>
          ) : (
            <section aria-label="按宿主机透视" className="space-y-3">
              <div>
                <h2 className="text-[15px] font-medium text-[#e5e5ee]">宿主机挂载能力反查</h2>
                <p className="text-[13px] text-[#9a9aa2] mt-0.5">
                  查看每台计算主机当前承载的 API 列表、独占策略与实时资源余量。
                </p>
              </div>
              <div className="divide-y divide-white/[0.04]">
                {hostRows.map(hr => (
                  <div
                    key={hr.hostId}
                    className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[15px] font-medium text-[#e5e5ee]">{hr.hostId}</span>
                        <span className="font-mono text-[12px] text-[#9a9aa2]">
                          {hr.os} · {hr.runtimeConcurrency}
                        </span>
                      </div>
                      <div className="font-mono text-[12px] text-[#5e636e] mt-0.5 truncate">
                        {hr.boundServiceNames.join(' · ')}
                      </div>
                    </div>

                    <div className="flex items-center gap-4 shrink-0 font-mono text-[12px] tabular-nums text-[#9a9aa2]">
                      <span>
                        {hr.cpuUsed}/{hr.cpuTotal}C · {hr.availableTokens}/{hr.totalTokens} Token
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setCapacitySubTab('resources');
                          setActiveTab('capacity');
                          setActiveNavId('ops-capacity');
                        }}
                        className="text-[#9a9aa2] hover:text-[#e5e5ee] transition-colors cursor-pointer"
                      >
                        任务与主机 →
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Right Floating Rail (Mirrors Linear Overview right rail — no outer box or heavy slab) */}
        <aside className="lg:col-span-4 space-y-8 lg:pt-2">
          {!inspectedApi ? (
            <>
              <div>
                <h3 className="text-[12px] font-medium text-[#9a9aa2] mb-2.5">
                  接口目录文档 Specs
                </h3>
                <div className="space-y-1.5 text-[13px] font-mono tabular-nums text-[#e5e5ee]">
                  <div>
                    {globalSummary.workflowCount} 工作流契约 · {globalSummary.serviceCount} 微服务契约
                  </div>
                  <div className="text-[#9a9aa2]">
                    {globalSummary.inlineActiveCount}+{globalSummary.functionsInDesignCount} 算子函数 · Registry 已冻结
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-[12px] font-medium text-[#9a9aa2] mb-2.5">
                  调用方 Consumers
                </h3>
                <div className="flex items-center gap-2.5">
                  <div
                    title="外部 WebApp / 业务客户端 (Headless API Consumer)"
                    className="w-6 h-6 rounded-full bg-[#3b82f6] text-[11px] font-medium text-white flex items-center justify-center"
                  >
                    App
                  </div>
                  <div
                    title="数字员工 Agent (LangGraph MCP / Tool Caller)"
                    className="w-6 h-6 rounded-full bg-[#5e6ad2] text-[11px] font-medium text-white flex items-center justify-center"
                  >
                    Ag
                  </div>
                  <div
                    title="自动化仿真工作流调测引擎"
                    className="w-6 h-6 rounded-full bg-white/[0.12] text-[11px] font-medium text-[#e5e5ee] flex items-center justify-center"
                  >
                    Sim
                  </div>
                  <span className="text-[12px] text-[#9a9aa2]">
                    免界面调用
                  </span>
                </div>
              </div>

              <div>
                <h3 className="text-[12px] font-medium text-[#9a9aa2] mb-2">
                  前往 Go to
                </h3>
                <div className="space-y-0.5 text-[13px]">
                  <button
                    type="button"
                    onClick={() =>
                      setPivotDimension(prev => (prev === 'api' ? 'host' : 'api'))
                    }
                    className="w-full py-1.5 px-2 -mx-2 rounded-[6px] flex items-center gap-2.5 text-[#e5e5ee] hover:text-[#e5e5ee] hover:bg-white/[0.035] transition-colors cursor-pointer text-left"
                  >
                    <Server className="w-4 h-4 text-[#9a9aa2]" strokeWidth={1.6} />
                    <span>
                      {pivotDimension === 'api' ? '按宿主机槽位反查' : '返回 APIs 列表'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setApisSubTab('workflows')}
                    className="w-full py-1.5 px-2 -mx-2 rounded-[6px] flex items-center gap-2.5 text-[#e5e5ee] hover:text-[#e5e5ee] hover:bg-white/[0.035] transition-colors cursor-pointer text-left"
                  >
                    <Terminal className="w-4 h-4 text-[#9a9aa2]" strokeWidth={1.6} />
                    <span>工作流 API 试调台</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setApisSubTab('tools')}
                    className="w-full py-1.5 px-2 -mx-2 rounded-[6px] flex items-center gap-2.5 text-[#e5e5ee] hover:text-[#e5e5ee] hover:bg-white/[0.035] transition-colors cursor-pointer text-left"
                  >
                    <Layers className="w-4 h-4 text-[#9a9aa2]" strokeWidth={1.6} />
                    <span>微服务 6-Hook 契约</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('service-lifecycle');
                      setActiveNavId('service-lifecycle');
                    }}
                    className="w-full py-1.5 px-2 -mx-2 rounded-[6px] flex items-center gap-2.5 text-[#e5e5ee] hover:text-[#e5e5ee] hover:bg-white/[0.035] transition-colors cursor-pointer text-left"
                  >
                    <PackageCheck className="w-4 h-4 text-[#9a9aa2]" strokeWidth={1.6} />
                    <span>代码检视 Reviews</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCapacitySubTab('tasks');
                      setActiveTab('capacity');
                      setActiveNavId('ops-capacity');
                    }}
                    className="w-full py-1.5 px-2 -mx-2 rounded-[6px] flex items-center gap-2.5 text-[#e5e5ee] hover:text-[#e5e5ee] hover:bg-white/[0.035] transition-colors cursor-pointer text-left"
                  >
                    <Wrench className="w-4 h-4 text-[#9a9aa2]" strokeWidth={1.6} />
                    <span>视图 · 任务视图</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('mesh-security');
                      setActiveNavId('ops-mesh');
                    }}
                    className="w-full py-1.5 px-2 -mx-2 rounded-[6px] flex items-center gap-2.5 text-[#e5e5ee] hover:text-[#e5e5ee] hover:bg-white/[0.035] transition-colors cursor-pointer text-left"
                  >
                    <ServerCog className="w-4 h-4 text-[#9a9aa2]" strokeWidth={1.6} />
                    <span>视图 · 审计视图</span>
                  </button>
                </div>
              </div>
            </>
          ) : (
            /* Progressive Disclosure Inspector for Selected API */
            <div className="space-y-5 border-l border-white/[0.06] pl-6">
              <div className="flex items-center justify-between text-[12px]">
                <button
                  type="button"
                  onClick={() => {
                    setInspectedApiId(null);
                    setTestResult(null);
                  }}
                  className="text-[#9a9aa2] hover:text-[#e5e5ee] flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>返回概览</span>
                </button>
                <span className="font-mono text-[#5e636e]">
                  {inspectedApi.kind === 'workflow' ? 'Workflow API' : 'Service API'}
                </span>
              </div>

              <div>
                <h3 className="text-[15px] font-medium text-[#e5e5ee]">{inspectedApi.name}</h3>
                <p className="font-mono text-[12px] text-[#9a9aa2] break-all mt-1">
                  {inspectedApi.endpoint}
                </p>
              </div>

              <div className="flex items-center gap-4 border-b border-white/[0.06] text-[12px]">
                {[
                  { id: 'slots', label: '运行槽位' },
                  { id: 'test', label: '在线试调' },
                  { id: 'audit', label: 'PEP 审计' }
                ].map(tab => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setInspectorTab(tab.id as any)}
                    className={`pb-2 border-b-2 -mb-px transition-colors cursor-pointer whitespace-nowrap ${
                      inspectorTab === tab.id
                        ? 'border-[#5e6ad2] text-[#e5e5ee] font-medium'
                        : 'border-transparent text-[#9a9aa2] hover:text-[#e5e5ee]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {inspectorTab === 'slots' && (
                <div className="space-y-4">
                  <div className="font-mono text-[12px] tabular-nums text-[#9a9aa2]">
                    {inspectedApi.runningCount} 运行 · {inspectedApi.idleCount} 空闲 ·{' '}
                    {inspectedApi.coldCount + inspectedApi.queuedCount} 休眠/排队
                  </div>
                  <div className="divide-y divide-white/[0.05] border-y border-white/[0.05]">
                    {inspectedApi.slots.map(slot => (
                      <div key={slot.slotId} className="py-2.5 space-y-1 text-[12px]">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[#e5e5ee] truncate">{slot.hostName}</span>
                          <span
                            className={`font-mono text-[11px] shrink-0 ${
                              slot.state === 'running'
                                ? 'text-[#7c87e6]'
                                : slot.state === 'idle'
                                ? 'text-[#27a66b]'
                                : slot.state === 'queued'
                                ? 'text-[#e59325]'
                                : 'text-[#9a9aa2]'
                            }`}
                          >
                            {slot.state.toUpperCase()}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#9a9aa2] leading-relaxed">
                          {slot.moduleName ? `${slot.moduleName} — ` : ''}
                          {slot.note}
                        </div>
                      </div>
                    ))}
                  </div>
                  {inspectedApi.workflowRef && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedWorkflow(inspectedApi.workflowRef!);
                        setActiveTab('workflows');
                        setActiveNavId('workflows');
                      }}
                      className="text-[12px] text-[#9a9aa2] hover:text-[#e5e5ee] flex items-center gap-1.5 cursor-pointer"
                    >
                      <GitBranch className="w-3.5 h-3.5" />
                      <span>在仿真编排流中调试</span>
                    </button>
                  )}
                </div>
              )}

              {inspectorTab === 'test' && (
                <div className="space-y-3 text-[12px]">
                  <div className="text-[#9a9aa2]">
                    依赖契约：{inspectedApi.serviceDependencies.join(' · ')}
                  </div>
                  <button
                    type="button"
                    onClick={handleQuickTestApi}
                    disabled={testRunning}
                    className="w-full linear-btn-primary py-2 rounded-[6px] text-[12px] font-medium flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{testRunning ? '经由 PEP 路由试调中...' : '发起无头试调请求 (POST)'}</span>
                  </button>
                  {testResult && (
                    <pre className="p-3 bg-[#13131c] border border-white/[0.06] rounded-[6px] font-mono text-[11px] text-[#27a66b] whitespace-pre-wrap break-all leading-relaxed">
                      {JSON.stringify(testResult, null, 2)}
                    </pre>
                  )}
                </div>
              )}

              {inspectorTab === 'audit' && (
                <div className="space-y-2 text-[12px]">
                  <div className="flex items-center gap-1.5 text-[#9a9aa2]">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#27a66b]" />
                    <span>最近 PEP 鉴权流水</span>
                  </div>
                  <div className="divide-y divide-white/[0.05] border-y border-white/[0.05]">
                    {auditLogs.slice(0, 4).map(log => (
                      <div key={log.id} className="py-2 space-y-0.5">
                        <div className="flex items-center justify-between font-mono text-[11px]">
                          <span className={log.decision === 'ALLOW' ? 'text-[#27a66b]' : 'text-[#e57373]'}>
                            {log.decision}
                          </span>
                          <span className="text-[#5e636e]">{log.timestamp}</span>
                        </div>
                        <div className="font-mono text-[11px] text-[#e5e5ee] truncate">{log.action}</div>
                        <div className="text-[11px] text-[#9a9aa2] line-clamp-2">{log.details}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
