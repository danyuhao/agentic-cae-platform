import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { AuditRecord } from '../../types';
import {
  ShieldAlert,
  ShieldCheck,
  Network,
  Lock,
  Database,
  KeyRound,
  Radio,
  FileCheck2,
  Workflow,
  HardDrive,
  Activity,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Play,
  RotateCcw,
  Sliders,
  Terminal,
  Zap,
  Layers,
  ChevronRight,
  Server
} from 'lucide-react';
import { ToolGridHealthCard } from './ToolGridHealthCard';

interface BuildingBlock {
  id: string;
  name: string;
  desc: string;
  category: 'security' | 'data' | 'execution' | 'traffic';
  baasBacked?: boolean;
  status: 'active' | 'standby';
}

export const SidecarMeshView: React.FC = () => {
  const { auditLogs, addAuditLog, failClosedActive, setFailClosedActive, debugLogs } = useApp();

  const [activeSubView, setActiveSubView] = useState<'all' | 'logs' | 'monitor' | 'security'>('all');
  const [testSubject, setTestSubject] = useState<string>('user:y67655@gmail.com');
  const [testRole, setTestRole] = useState<string>('Simulation-Engineer');
  const [testAction, setTestAction] = useState<string>('run');
  const [testResource, setTestResource] = useState<string>('capability:thermal-fluent-service');
  const [testResult, setTestResult] = useState<AuditRecord | null>(null);

  const buildingBlocks: BuildingBlock[] = [
    {
      id: 'bb-1',
      name: '服务发现与 mTLS 调用',
      desc: '服务发现 + SPIFFE mTLS 互信证书 + 指数退避重试 + 超时熔断',
      category: 'traffic',
      status: 'active'
    },
    {
      id: 'bb-2',
      name: 'PEP 授权拦截 (Forward-Auth)',
      desc: '入站请求网络层强拦截，调 PDP 查 BaaS 裁决，拒绝即 403 且不可绕过',
      category: 'security',
      baasBacked: true,
      status: 'active'
    },
    {
      id: 'bb-3',
      name: 'BaaS 数据与只读代理',
      desc: '→ 磐石 BaaS 数据：连接池代理、读写分离、结果写回与行级隔离',
      category: 'data',
      baasBacked: true,
      status: 'active'
    },
    {
      id: 'bb-4',
      name: '密钥解密与短时凭据',
      desc: '统一密钥托管、动态解密、签发访问 BaaS 与云主机的短时令牌',
      category: 'security',
      status: 'active'
    },
    {
      id: 'bb-5',
      name: '消息队列 Pub/Sub',
      desc: 'Redis/总线封装：实时发布求解器迭代进度事件与心跳广播',
      category: 'data',
      status: 'active'
    },
    {
      id: 'bb-6',
      name: 'Temporal 工作流执行块',
      desc: 'durable 执行：活动算子分发、收敛判据循环、重试与 checkpoint',
      category: 'execution',
      status: 'active'
    },
    {
      id: 'bb-7',
      name: '产物挂载 (Artifact Binding)',
      desc: '→ 磐石对象存储：按模组权限挂载大网格、场文件与落盘',
      category: 'data',
      baasBacked: true,
      status: 'active'
    },
    {
      id: 'bb-8',
      name: 'License 客户端与 OTel',
      desc: '向中央 License 服务器租借/归还 Token；同源输出 OTel Trace 与审计',
      category: 'execution',
      status: 'active'
    }
  ];

  const handleRunPdpCheck = () => {
    const startTime = performance.now();

    // Check fail-closed condition
    if (failClosedActive) {
      const denyRecord: AuditRecord = {
        id: `aud-${Date.now().toString().slice(-4)}`,
        timestamp: new Date().toLocaleTimeString('zh-CN', { hour12: false }),
        subject: testSubject,
        role: testRole,
        action: testAction,
        resource: testResource,
        decision: 'DENY',
        decisionTimeMs: 0.8,
        failMode: 'fail-closed-trigger',
        details: '降级拦截：系统处于 Fail-Closed 模式，PDP 或 BaaS 不可达，为保障核心资产拒绝所有非缓存新请求 (HTTP 403)'
      };
      setTestResult(denyRecord);
      addAuditLog(denyRecord);
      return;
    }

    // Role-based logic
    let decision: 'ALLOW' | 'DENY' = 'ALLOW';
    let reason = '';

    if (testAction === 'raw-host-exec') {
      decision = 'DENY';
      reason = 'PEP 严格安全策略：严禁任何主体绕过微服务契约直接调用宿主系统 Shell';
    } else if (testRole === 'Guest-Auditor' && testAction.startsWith('collect')) {
      decision = 'DENY';
      reason = 'ReBAC 裁决失败：访客角色仅具备 describe 契约查看权限，无权读取敏感产物文件';
    } else if (testRole === 'External-WebApp' && testAction === 'control:checkpoint') {
      decision = 'DENY';
      reason = '权限超限：外部 WebApp 仅可调用开放的一条龙 API，无底层子进程 control 权限';
    } else {
      decision = 'ALLOW';
      reason = `ReBAC+ABAC 联合裁决通过：主体 ${testSubject} 在模组上有 ${testRole} 关联关系，环境策略与算力配额校验通过`;
    }

    const elapsed = Math.round((performance.now() - startTime + 1.8) * 10) / 10;
    const record: AuditRecord = {
      id: `aud-${Date.now().toString().slice(-4)}`,
      timestamp: new Date().toLocaleTimeString('zh-CN', { hour12: false }),
      subject: testSubject,
      role: testRole,
      action: testAction,
      resource: testResource,
      decision,
      decisionTimeMs: elapsed,
      failMode: 'normal',
      details: reason
    };

    setTestResult(record);
    addAuditLog(record);
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#13131c]">
      {/* Edge-to-Edge Linear Header & Sub-Tabs */}
      <div className="px-8 pt-4 border-b border-white/[0.06] flex flex-col gap-3 shrink-0">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-[16px] font-medium text-[#e5e5ee] tracking-tight">
                日志、网格监控与安全审计中心
              </h1>
              <span className="text-[12px] font-mono text-[#9a9aa2]">
                OTel + Sidecar PEP · 零信任 mTLS
              </span>
            </div>
            <p className="text-[12px] text-[#9a9aa2]">
              汇聚工具网格 OTel 延迟探测、求解器运行日志流水与 PEP/PDP 不可绕过安全审计记录。
            </p>
          </div>

          <button
            type="button"
            onClick={() => setFailClosedActive(!failClosedActive)}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-[6px] border cursor-pointer transition-colors text-[12px] font-medium ${
              failClosedActive
                ? 'bg-[#eb5757]/15 border-[#eb5757]/40 text-[#eb5757]'
                : 'bg-white/[0.03] border-white/[0.08] text-[#e5e5ee] hover:text-[#e5e5ee]'
            }`}
          >
            <AlertTriangle className={`w-3.5 h-3.5 ${failClosedActive ? 'text-[#eb5757] animate-pulse' : 'text-[#9a9aa2]'}`} />
            <span>
              {failClosedActive ? 'Fail-Closed 熔断已激活 (403 拒绝)' : 'Fail-Closed 待命 (正常模式)'}
            </span>
          </button>
        </div>

        <div role="tablist" aria-label="运维审计子视图" className="flex items-center gap-6 text-[13px]">
          {[
            { id: 'all' as const, label: '全景模式' },
            { id: 'logs' as const, label: `运行日志 (${debugLogs.length})` },
            { id: 'monitor' as const, label: '网格监控' },
            { id: 'security' as const, label: `PEP 审计 (${auditLogs.length})` }
          ].map(tab => {
            const active = activeSubView === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                aria-selected={active}
                type="button"
                onClick={() => setActiveSubView(tab.id)}
                className={`pb-2.5 border-b-2 -mb-px transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'border-[#5e6ad2] text-[#e5e5ee] font-medium'
                    : 'border-transparent text-[#9a9aa2] hover:text-[#e5e5ee]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Centered Whitespace Body */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-[1060px] mx-auto px-8 lg:px-12 py-8 space-y-10">
          {/* Part 0: Live OTel & Solver Execution Logs Stream */}
          {(activeSubView === 'all' || activeSubView === 'logs') && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-[15px] font-medium text-[#e5e5ee]">
                  <Terminal className="w-4 h-4 text-[#8b95e8]" />
                  <span>OTel 求解器与 Temporal 运行日志流水</span>
                </div>
                <span className="font-mono text-[12px] text-[#9a9aa2] tabular-nums">
                  {debugLogs.length} 条记录
                </span>
              </div>
              <div className="divide-y divide-white/[0.04] border-y border-white/[0.06] max-h-56 overflow-y-auto font-mono text-[12px]">
                {debugLogs.slice(-15).reverse().map(log => (
                  <div key={log.id} className="flex items-start gap-3 py-2">
                    <span className="text-[#5e636e] shrink-0">{log.timestamp}</span>
                    <span
                      className={`shrink-0 uppercase text-[11px] w-16 ${
                        log.level === 'success'
                          ? 'text-[#27a66b]'
                          : log.level === 'warn'
                          ? 'text-[#e59325]'
                          : 'text-[#9a9aa2]'
                      }`}
                    >
                      {log.source}
                    </span>
                    <span className="text-[#e5e5ee] break-all">{log.message}</span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Part 1: Tool Grid Health & Latency Monitor */}
          {(activeSubView === 'all' || activeSubView === 'monitor') && (
            <ToolGridHealthCard />
          )}

          {/* Part 2: Sidecar Building Blocks + PDP Authorization Sandbox */}
          {(activeSubView === 'all' || activeSubView === 'security') && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pt-2 border-t border-white/[0.06]">
              {/* Left: Sidecar 8 Building Blocks */}
              <div className="lg:col-span-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-[15px] font-medium text-[#e5e5ee]">
                    <Layers className="w-4 h-4 text-[#8b95e8]" />
                    <span>Sidecar 8 大构建块 (§5.2, ADR-0008)</span>
                  </div>
                  <span className="text-[11px] font-mono text-[#8b95e8]">
                    Go Micro-Proxy
                  </span>
                </div>

                <div className="divide-y divide-white/[0.05] border-y border-white/[0.06]">
                  {buildingBlocks.map(bb => (
                    <div key={bb.id} className="py-3 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-[13px] text-[#e5e5ee]">{bb.name}</span>
                        <span className="text-[11px] font-mono text-[#27a66b] shrink-0">
                          {bb.baasBacked ? '→ BaaS · 活跃' : '活跃运行'}
                        </span>
                      </div>
                      <p className="text-[12px] text-[#9a9aa2] leading-relaxed">{bb.desc}</p>
                    </div>
                  ))}
                </div>

                <div className="space-y-1.5 text-[12px] text-[#9a9aa2] pt-1">
                  <div className="font-medium text-[#e5e5ee]">为什么必须下沉 Sidecar 而非共享库 (§5.3)</div>
                  <p className="leading-relaxed">
                    网络层强拦截消除业务漏写风险；无论求解器采用 Python、C++ 还是 Shell，统一 mTLS 证书与策略审计。
                  </p>
                </div>
              </div>

              {/* Right: PDP Authorization Sandbox & Audit Stream */}
              <div className="lg:col-span-6 space-y-5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h2 className="text-[15px] font-medium text-[#e5e5ee] flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-[#27a66b]" />
                      <span>PDP 授权拦截沙箱 (ReBAC + ABAC)</span>
                    </h2>
                    <p className="text-[12px] text-[#9a9aa2] mt-0.5">
                      以模组为授权边界，验证微服务能力级拦截与审计
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleRunPdpCheck}
                    className="linear-btn-primary px-3 py-1.5 rounded-[6px] text-[12px] font-medium flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Play className="w-3 h-3 fill-current" />
                    <span>发起裁决测试</span>
                  </button>
                </div>

                {/* Test Inputs */}
                <div className="grid grid-cols-2 gap-3 text-[12px] font-mono border-y border-white/[0.06] py-4">
                  <div>
                    <label className="text-[11px] text-[#9a9aa2] block mb-1">主体 (Subject)</label>
                    <select
                      value={testSubject}
                      onChange={e => {
                        setTestSubject(e.target.value);
                        if (e.target.value.includes('worker')) setTestRole('Temporal-Worker');
                        else if (e.target.value.includes('app')) setTestRole('External-WebApp');
                        else if (e.target.value.includes('guest')) setTestRole('Guest-Auditor');
                        else setTestRole('Simulation-Engineer');
                      }}
                      className="w-full bg-[#13131c] border border-white/[0.08] rounded-[6px] px-2.5 py-1.5 text-[#e5e5ee] text-[12px] focus:outline-none focus:border-[#5e6ad2]"
                    >
                      <option value="user:y67655@gmail.com">user:y67655@gmail.com (内部工程师)</option>
                      <option value="spiffe://cae.mesh/workflow-worker">spiffe://cae.mesh/... (Worker代理)</option>
                      <option value="app:external-cad-viewer">app:external-cad-viewer (外部 WebApp)</option>
                      <option value="user:contractor@guest.com">user:contractor@guest.com (外协访客)</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[11px] text-[#9a9aa2] block mb-1">主体角色 (Role)</label>
                    <input
                      type="text"
                      readOnly
                      value={testRole}
                      className="w-full bg-[#13131c] border border-white/[0.08] rounded-[6px] px-2.5 py-1.5 text-[#9a9aa2] text-[12px] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] text-[#9a9aa2] block mb-1">目标动作 (Action)</label>
                    <select
                      value={testAction}
                      onChange={e => setTestAction(e.target.value)}
                      className="w-full bg-[#13131c] border border-white/[0.08] rounded-[6px] px-2.5 py-1.5 text-[#e5e5ee] text-[12px] focus:outline-none focus:border-[#5e6ad2]"
                    >
                      <option value="run">run (作业提交执行)</option>
                      <option value="status">status (轮询与进度解析)</option>
                      <option value="control:checkpoint">control:checkpoint (断点快照)</option>
                      <option value="collect:download-h5">collect:download-h5 (下载结果网格)</option>
                      <option value="raw-host-exec">raw-host-exec (直连主机命令行 - 违规)</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[11px] text-[#9a9aa2] block mb-1">目标资源 (Resource)</label>
                    <input
                      type="text"
                      value={testResource}
                      onChange={e => setTestResource(e.target.value)}
                      className="w-full bg-[#13131c] border border-white/[0.08] rounded-[6px] px-2.5 py-1.5 text-[#e5e5ee] text-[12px] focus:outline-none focus:border-[#5e6ad2]"
                    />
                  </div>
                </div>

                {/* Test Result Display */}
                {testResult && (
                  <div
                    className={`p-3 rounded-[8px] border text-[12px] font-mono ${
                      testResult.decision === 'ALLOW'
                        ? 'bg-[#27a66b]/10 border-[#27a66b]/25 text-[#27a66b]'
                        : 'bg-[#eb5757]/10 border-[#eb5757]/25 text-[#eb5757]'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-medium flex items-center gap-1.5">
                        {testResult.decision === 'ALLOW' ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5" />
                        )}
                        <span>
                          PDP 裁决: {testResult.decision} (HTTP {testResult.decision === 'ALLOW' ? '200' : '403'})
                        </span>
                      </span>
                      <span className="text-[11px] text-[#9a9aa2]">
                        耗时: {testResult.decisionTimeMs}ms
                      </span>
                    </div>
                    <p className="text-[12px] text-[#e5e5ee] font-sans mt-0.5">{testResult.details}</p>
                  </div>
                )}

                {/* Recent Audit Logs Stream */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[12px] text-[#9a9aa2]">
                    <span className="font-medium text-[#e5e5ee]">实时全链路审计流水 (不可绕过)</span>
                    <span className="font-mono text-[11px]">PDP Engine v3.1</span>
                  </div>
                  <div className="divide-y divide-white/[0.05] border-y border-white/[0.06] max-h-56 overflow-y-auto font-mono text-[11px]">
                    {auditLogs.slice(0, 6).map(log => (
                      <div key={log.id} className="py-2.5 flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span
                              className={`font-medium ${
                                log.decision === 'ALLOW' ? 'text-[#27a66b]' : 'text-[#eb5757]'
                              }`}
                            >
                              {log.decision}
                            </span>
                            <span className="text-[#e5e5ee]">{log.action}</span>
                            <span className="text-[#5e636e]">→</span>
                            <span className="text-[#8b95e8] truncate">{log.resource}</span>
                          </div>
                          <div className="text-[#9a9aa2] font-sans mt-0.5 truncate">
                            {log.details}
                          </div>
                        </div>
                        <span className="text-[#5e636e] shrink-0">{log.timestamp}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
