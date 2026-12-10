import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { HostProfile, ToolContract } from '../../types';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Cpu,
  HardDrive,
  Plus,
  ServerCog,
  Sparkles,
  Wrench
} from 'lucide-react';

export const ProvisionView: React.FC = () => {
  const {
    tools,
    setTools,
    hosts,
    setHosts,
    addAuditLog,
    setActiveTab,
    setActiveNavId,
    openAiAssistant
  } = useApp();

  const [provisionTab, setProvisionTab] = useState<'solvers' | 'hosts'>('solvers');
  const [notice, setNotice] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  // Solver registration state
  const [solverId, setSolverId] = useState('');
  const [solverVersion, setSolverVersion] = useState('2025.1');
  const [solverDomain, setSolverDomain] = useState<ToolContract['domain']>('multiphysics');
  const [solverOs, setSolverOs] = useState<ToolContract['os']>('linux');
  const [solverLicense, setSolverLicense] = useState<ToolContract['licenseType']>('license-server');
  const [solverTokenCost, setSolverTokenCost] = useState(2);
  const [solverDocs, setSolverDocs] = useState('');
  const [solverDesc, setSolverDesc] = useState('');

  // Host Profile registration state
  const [hostId, setHostId] = useState('');
  const [hostName, setHostName] = useState('');
  const [hostOs, setHostOs] = useState<'linux' | 'windows'>('linux');
  const [hostCpu, setHostCpu] = useState(64);
  const [hostMem, setHostMem] = useState(256);
  const [hostGpu, setHostGpu] = useState(1);
  const [hostConcurrency, setHostConcurrency] = useState<'concurrent' | 'exclusive'>('concurrent');
  const [hostTool, setHostTool] = useState(tools[0]?.tool || 'fluent-thermal-solver');
  const [hostTokenKey, setHostTokenKey] = useState('fluent-token');
  const [hostTokenTotal, setHostTokenTotal] = useState(16);

  const handleRegisterSolver = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setNotice(null);

    const cleanId = solverId.trim().toLowerCase().replace(/\s+/g, '-');
    if (!cleanId) {
      setFormError('请输入求解器标识 (例如 starccm-cfd-solver)');
      return;
    }
    if (tools.some(t => t.tool === cleanId)) {
      setFormError(`求解器 ${cleanId} 已存在于工具登记表`);
      return;
    }

    const newTool: ToolContract = {
      tool: cleanId,
      version: solverVersion.trim() || '1.0.0',
      domain: solverDomain,
      docs: solverDocs.trim() || `docs/solvers/${cleanId}/cli_manual.md`,
      owner: 'Platform Ops Team',
      os: solverOs,
      licenseType: solverLicense,
      tokenCost: Math.max(0, Number(solverTokenCost) || 0),
      description:
        solverDesc.trim() ||
        `${cleanId} 求解器工具底座，已冻结 CLI 参数手册快照待微服务封装。`
    };

    setTools(prev => [newTool, ...prev]);
    addAuditLog({
      subject: 'user:y67655@gmail.com',
      role: 'Platform-Ops-Engineer',
      action: 'provision:register_solver',
      resource: `tool:${cleanId}`,
      decision: 'ALLOW',
      decisionTimeMs: 1.4,
      failMode: 'normal',
      details: `运维供应登记新求解器 ${cleanId}@${newTool.version} (${newTool.os}) 并冻结手册快照`
    });

    setNotice(`已登记求解器 ${cleanId}@${newTool.version}，可移交研发团队生成 6-Hook 微服务`);
    setSolverId('');
    setSolverDocs('');
    setSolverDesc('');
  };

  const handleRegisterHost = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setNotice(null);

    const cleanId = hostId.trim().toLowerCase().replace(/\s+/g, '-');
    if (!cleanId || !hostName.trim()) {
      setFormError('请填写宿主机 ID 与主机展示名称');
      return;
    }
    if (hosts.some(h => h.id === cleanId)) {
      setFormError(`宿主机 ${cleanId} 已注册`);
      return;
    }

    const newHost: HostProfile = {
      id: cleanId,
      name: hostName.trim(),
      os: hostOs,
      hostClass: hostGpu > 0 ? 'gpu-accelerated-compute' : 'cpu-compute-optimized',
      state: 'ready',
      hostAgentVersion: 'v2.4.1',
      lastHeartbeat: '刚刚 (mTLS 注册完成)',
      resources: {
        cpu: { total: Math.max(4, hostCpu), used: 0 },
        memGiB: { total: Math.max(16, hostMem), used: 8 },
        gpu: { total: Math.max(0, hostGpu), used: 0 },
        diskGiB: { total: 2000, used: 120 }
      },
      installedTools: [
        {
          tool: hostTool,
          version: tools.find(t => t.tool === hostTool)?.version || '2024.1',
          tier: hostTool === 'openfoam-cfd-solver' ? 'lightweight' : 'solver'
        }
      ],
      licenseBinding: {
        type: hostConcurrency === 'exclusive' ? 'node-locked' : 'server-token',
        tokenKey: hostTokenKey.trim() || 'solver-token',
        totalTokens: Math.max(1, hostTokenTotal),
        availableTokens: Math.max(1, hostTokenTotal)
      },
      policies: {
        installCoexistence: hostConcurrency === 'exclusive' ? 'exclusive' : 'shared',
        runtimeConcurrency: hostConcurrency,
        isolation: hostOs === 'windows' ? 'vm' : 'container'
      }
    };

    setHosts(prev => [newHost, ...prev]);
    addAuditLog({
      subject: 'user:y67655@gmail.com',
      role: 'Platform-Ops-Engineer',
      action: 'provision:register_host',
      resource: `host:${cleanId}`,
      decision: 'ALLOW',
      decisionTimeMs: 1.8,
      failMode: 'normal',
      details: `注册新计算节点 ${cleanId} (${hostCpu}C / ${hostMem}G)，挂载工具 ${hostTool}`
    });

    setNotice(`宿主机 ${cleanId} 已上线并接入装箱调度池与 API 全局透视`);
    setHostId('');
    setHostName('');
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#13131c]">
      {/* Edge-to-Edge Header with Underline Tabs */}
      <div className="px-8 pt-4 border-b border-white/[0.06] flex flex-col gap-3 shrink-0">
        <div>
          <h1 className="text-[16px] font-medium text-[#e5e5ee] tracking-tight">
            工具供应与主机注册 · Provision
          </h1>
          <p className="text-[12px] text-[#9a9aa2] mt-1">
            运维工程师在此登记商业/开源求解器手册、上线算力宿主机 Profile 与 License 账本；App 与 Agent 通过 API 自动消费，无需前端感知。
          </p>
        </div>

        <div role="tablist" aria-label="供应与注册视图" className="flex items-center gap-6 text-[13px]">
          <button
            type="button"
            role="tab"
            aria-selected={provisionTab === 'solvers'}
            onClick={() => {
              setProvisionTab('solvers');
              setFormError(null);
            }}
            className={`pb-2.5 border-b-2 -mb-px flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              provisionTab === 'solvers'
                ? 'border-[#5e6ad2] text-[#e5e5ee] font-medium'
                : 'border-transparent text-[#9a9aa2] hover:text-[#e5e5ee]'
            }`}
          >
            <Wrench className="w-3.5 h-3.5" />
            <span>求解器供应 ({tools.length})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={provisionTab === 'hosts'}
            onClick={() => {
              setProvisionTab('hosts');
              setFormError(null);
            }}
            className={`pb-2.5 border-b-2 -mb-px flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              provisionTab === 'hosts'
                ? 'border-[#5e6ad2] text-[#e5e5ee] font-medium'
                : 'border-transparent text-[#9a9aa2] hover:text-[#e5e5ee]'
            }`}
          >
            <ServerCog className="w-3.5 h-3.5" />
            <span>宿主机 Profile ({hosts.length})</span>
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {(notice || formError) && (
        <div
          className={`mx-8 mt-4 px-4 py-2.5 rounded-[6px] border text-[12px] flex items-center justify-between gap-3 ${
            formError
              ? 'bg-[#eb5757]/10 border-[#eb5757]/25 text-[#e57373]'
              : 'bg-[#27a66b]/10 border-[#27a66b]/25 text-[#27a66b]'
          }`}
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{formError || notice}</span>
          </span>
          {!formError && provisionTab === 'solvers' && (
            <button
              type="button"
              onClick={() => {
                setActiveTab('service-lifecycle');
                setActiveNavId('service-lifecycle');
              }}
              className="text-[12px] text-[#e5e5ee] underline cursor-pointer shrink-0 flex items-center gap-1"
            >
              <span>前往微服务研发封装</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          )}
          {!formError && provisionTab === 'hosts' && (
            <button
              type="button"
              onClick={() => {
                setActiveTab('capacity');
                setActiveNavId('ops-capacity');
              }}
              className="text-[12px] text-[#e5e5ee] underline cursor-pointer shrink-0 flex items-center gap-1"
            >
              <span>查看任务与主机视图</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          )}
        </div>
      )}

      {/* Edge-to-Edge Split Layout: Left Inventory List, Right Provision Form */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
        {/* Left List */}
        <div className="lg:col-span-7 border-r border-white/[0.06] overflow-y-auto px-8 py-6 space-y-3">
          {provisionTab === 'solvers' ? (
            <>
              <div className="flex items-center justify-between pb-2 border-b border-white/[0.06] text-[12px] text-[#9a9aa2]">
                <span>已纳管求解器底座清单 (tools/*.yaml)</span>
                <button
                  type="button"
                  onClick={() => openAiAssistant('shim')}
                  className="text-[#8b95e8] hover:text-[#e5e5ee] flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>AI 逆向解析手册</span>
                </button>
              </div>
              <div className="divide-y divide-white/[0.05]">
                {tools.map(t => (
                  <div
                    key={t.tool}
                    className="py-3 flex items-start justify-between gap-4 hover:bg-white/[0.035] px-2 rounded-[6px] transition-colors"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <span className="font-mono text-[13px] font-medium text-[#e5e5ee]">
                          {t.tool}
                        </span>
                        <span className="font-mono text-[12px] text-[#9a9aa2]">
                          {t.version.startsWith('v') ? t.version : `v${t.version}`}
                        </span>
                        <span className="text-[12px] text-[#5e636e]">·</span>
                        <span className="font-mono text-[11px] text-[#9a9aa2] uppercase">
                          {t.domain} / {t.os}
                        </span>
                      </div>
                      <p className="text-[12px] text-[#9a9aa2] line-clamp-2">{t.description}</p>
                      <div className="font-mono text-[11px] text-[#5e636e] flex items-center gap-2 truncate">
                        <BookOpen className="w-3 h-3 shrink-0" />
                        <span className="truncate">{t.docs}</span>
                      </div>
                    </div>
                    <div className="text-right font-mono text-[11px] text-[#9a9aa2] shrink-0 tabular-nums">
                      <div>{t.licenseType}</div>
                      <div className="text-[#5e636e] mt-0.5">{t.tokenCost} Tokens/job</div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center justify-between pb-2 border-b border-white/[0.06] text-[12px] text-[#9a9aa2]">
                <span>已接入计算宿主机清单 (Host Profiles)</span>
                <span className="font-mono text-[11px] text-[#5e636e]">
                  支持 node-locked ENI 锁定与闲时缩容到零
                </span>
              </div>
              <div className="divide-y divide-white/[0.05]">
                {hosts.map(h => (
                  <div
                    key={h.id}
                    className="py-3 flex items-start justify-between gap-4 hover:bg-white/[0.035] px-2 rounded-[6px] transition-colors"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <span className="text-[13px] font-medium text-[#e5e5ee]">{h.name}</span>
                        <span className="font-mono text-[12px] text-[#9a9aa2]">{h.id}</span>
                        <span className="text-[12px] text-[#5e636e]">·</span>
                        <span className="font-mono text-[11px] text-[#9a9aa2]">
                          {h.os} / {h.policies.runtimeConcurrency}
                        </span>
                      </div>
                      <div className="font-mono text-[11px] text-[#9a9aa2] flex flex-wrap items-center gap-3 tabular-nums">
                        <span className="flex items-center gap-1">
                          <Cpu className="w-3 h-3 text-[#5e636e]" />
                          CPU {h.resources.cpu.used}/{h.resources.cpu.total}C
                        </span>
                        <span className="flex items-center gap-1">
                          <HardDrive className="w-3 h-3 text-[#5e636e]" />
                          RAM {h.resources.memGiB.used}/{h.resources.memGiB.total}G
                        </span>
                        <span>
                          License {h.licenseBinding.availableTokens}/{h.licenseBinding.totalTokens} ({h.licenseBinding.tokenKey})
                        </span>
                      </div>
                      <div className="font-mono text-[11px] text-[#5e636e]">
                        已装工具：{h.installedTools.map(t => `${t.tool}@${t.version}`).join(', ')}
                      </div>
                    </div>
                    <span className="font-mono text-[11px] text-[#9a9aa2] shrink-0">
                      {h.state}
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Right Form */}
        <div className="lg:col-span-5 overflow-y-auto px-8 py-6 bg-[#13131c]/70">
          {provisionTab === 'solvers' ? (
            <form onSubmit={handleRegisterSolver} className="space-y-4">
              <div>
                <h2 className="text-[15px] font-medium text-[#e5e5ee]">登记新求解器工具底座</h2>
                <p className="text-[12px] text-[#9a9aa2] mt-0.5">
                  仅需提供最小元数据与手册 URI 快照，无需手写底层契约。
                </p>
              </div>

              <div className="space-y-3 text-[12px]">
                <div>
                  <label htmlFor="solver-id-input" className="block text-[#9a9aa2] mb-1">
                    求解器标识 (tool)
                  </label>
                  <input
                    id="solver-id-input"
                    type="text"
                    value={solverId}
                    onChange={e => setSolverId(e.target.value)}
                    placeholder="例如 starccm-cfd-solver"
                    className="w-full bg-[#13131c] border border-white/[0.08] rounded-[6px] px-3 py-2 text-[#e5e5ee] placeholder-[#5e636e] font-mono focus:outline-none focus:border-[#5e6ad2]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="solver-ver-input" className="block text-[#9a9aa2] mb-1">
                      版本号
                    </label>
                    <input
                      id="solver-ver-input"
                      type="text"
                      value={solverVersion}
                      onChange={e => setSolverVersion(e.target.value)}
                      className="w-full bg-[#13131c] border border-white/[0.08] rounded-[6px] px-3 py-2 text-[#e5e5ee] font-mono focus:outline-none focus:border-[#5e6ad2]"
                    />
                  </div>
                  <div>
                    <label htmlFor="solver-domain-select" className="block text-[#9a9aa2] mb-1">
                      物理场域
                    </label>
                    <select
                      id="solver-domain-select"
                      value={solverDomain}
                      onChange={e => setSolverDomain(e.target.value as ToolContract['domain'])}
                      className="w-full bg-[#13131c] border border-white/[0.08] rounded-[6px] px-3 py-2 text-[#e5e5ee] focus:outline-none focus:border-[#5e6ad2]"
                    >
                      <option value="fluid">fluid (流体)</option>
                      <option value="em">em (电磁)</option>
                      <option value="structural">structural (结构)</option>
                      <option value="multiphysics">multiphysics (多物理场)</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-12 gap-3">
                  <div className="col-span-4">
                    <label htmlFor="solver-os-select" className="block text-[#9a9aa2] mb-1">
                      宿主机 OS
                    </label>
                    <select
                      id="solver-os-select"
                      value={solverOs}
                      onChange={e => setSolverOs(e.target.value as ToolContract['os'])}
                      className="w-full bg-[#13131c] border border-white/[0.08] rounded-[6px] px-2.5 py-2 text-[#e5e5ee] focus:outline-none focus:border-[#5e6ad2]"
                    >
                      <option value="linux">Linux</option>
                      <option value="windows">Windows</option>
                    </select>
                  </div>
                  <div className="col-span-5">
                    <label htmlFor="solver-lic-select" className="block text-[#9a9aa2] mb-1">
                      License 模式
                    </label>
                    <select
                      id="solver-lic-select"
                      value={solverLicense}
                      onChange={e => setSolverLicense(e.target.value as ToolContract['licenseType'])}
                      className="w-full bg-[#13131c] border border-white/[0.08] rounded-[6px] px-2.5 py-2 text-[#e5e5ee] font-mono focus:outline-none focus:border-[#5e6ad2]"
                    >
                      <option value="license-server">license-server</option>
                      <option value="node-locked">node-locked</option>
                      <option value="open-source">open-source</option>
                    </select>
                  </div>
                  <div className="col-span-3">
                    <label htmlFor="solver-cost-input" className="block text-[#9a9aa2] mb-1">
                      Token 消耗
                    </label>
                    <input
                      id="solver-cost-input"
                      type="number"
                      min={0}
                      value={solverTokenCost}
                      onChange={e => setSolverTokenCost(Number(e.target.value))}
                      className="w-full bg-[#13131c] border border-white/[0.08] rounded-[6px] px-2.5 py-2 text-[#e5e5ee] font-mono tabular-nums focus:outline-none focus:border-[#5e6ad2]"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="solver-docs-input" className="block text-[#9a9aa2] mb-1">
                    手册快照 URI (可选)
                  </label>
                  <input
                    id="solver-docs-input"
                    type="text"
                    value={solverDocs}
                    onChange={e => setSolverDocs(e.target.value)}
                    placeholder="s3://cae-manuals/starccm-2025.pdf"
                    className="w-full bg-[#13131c] border border-white/[0.08] rounded-[6px] px-3 py-2 text-[#e5e5ee] placeholder-[#5e636e] font-mono focus:outline-none focus:border-[#5e6ad2]"
                  />
                </div>

                <div>
                  <label htmlFor="solver-desc-input" className="block text-[#9a9aa2] mb-1">
                    能力说明
                  </label>
                  <textarea
                    id="solver-desc-input"
                    rows={3}
                    value={solverDesc}
                    onChange={e => setSolverDesc(e.target.value)}
                    placeholder="描述求解器适用的网格格式、物理场收敛特点与静态 CLI 约定..."
                    className="w-full bg-[#13131c] border border-white/[0.08] rounded-[6px] px-3 py-2 text-[#e5e5ee] placeholder-[#5e636e] focus:outline-none focus:border-[#5e6ad2]"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full linear-btn-primary py-2 rounded-[6px] text-[13px] font-medium flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>提交供应登记并冻结手册</span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegisterHost} className="space-y-4">
              <div>
                <h2 className="text-[15px] font-medium text-[#e5e5ee]">注册算力宿主机 Profile</h2>
                <p className="text-[12px] text-[#9a9aa2] mt-0.5">
                  接入后的主机将自动纳入装箱调度与 API 运行态可用槽位统计。
                </p>
              </div>

              <div className="space-y-3 text-[12px]">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="host-id-input" className="block text-[#9a9aa2] mb-1">
                      宿主机 ID
                    </label>
                    <input
                      id="host-id-input"
                      type="text"
                      value={hostId}
                      onChange={e => setHostId(e.target.value)}
                      placeholder="例如 linux-hpc-cfd-04"
                      className="w-full bg-[#13131c] border border-white/[0.08] rounded-[6px] px-3 py-2 text-[#e5e5ee] placeholder-[#5e636e] font-mono focus:outline-none focus:border-[#5e6ad2]"
                    />
                  </div>
                  <div>
                    <label htmlFor="host-name-input" className="block text-[#9a9aa2] mb-1">
                      节点展示名称
                    </label>
                    <input
                      id="host-name-input"
                      type="text"
                      value={hostName}
                      onChange={e => setHostName(e.target.value)}
                      placeholder="例如 CFD 弹性节点 #04"
                      className="w-full bg-[#13131c] border border-white/[0.08] rounded-[6px] px-3 py-2 text-[#e5e5ee] placeholder-[#5e636e] focus:outline-none focus:border-[#5e6ad2]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label htmlFor="host-os-select" className="block text-[#9a9aa2] mb-1">
                      系统
                    </label>
                    <select
                      id="host-os-select"
                      value={hostOs}
                      onChange={e => setHostOs(e.target.value as 'linux' | 'windows')}
                      className="w-full bg-[#13131c] border border-white/[0.08] rounded-[6px] px-3 py-2 text-[#e5e5ee] focus:outline-none focus:border-[#5e6ad2]"
                    >
                      <option value="linux">Linux</option>
                      <option value="windows">Windows</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="host-cpu-input" className="block text-[#9a9aa2] mb-1">
                      CPU 核数
                    </label>
                    <input
                      id="host-cpu-input"
                      type="number"
                      min={4}
                      value={hostCpu}
                      onChange={e => setHostCpu(Number(e.target.value))}
                      className="w-full bg-[#13131c] border border-white/[0.08] rounded-[6px] px-3 py-2 text-[#e5e5ee] font-mono tabular-nums focus:outline-none focus:border-[#5e6ad2]"
                    />
                  </div>
                  <div>
                    <label htmlFor="host-mem-input" className="block text-[#9a9aa2] mb-1">
                      内存 (GiB)
                    </label>
                    <input
                      id="host-mem-input"
                      type="number"
                      min={16}
                      value={hostMem}
                      onChange={e => setHostMem(Number(e.target.value))}
                      className="w-full bg-[#13131c] border border-white/[0.08] rounded-[6px] px-3 py-2 text-[#e5e5ee] font-mono tabular-nums focus:outline-none focus:border-[#5e6ad2]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="host-concurrency-select" className="block text-[#9a9aa2] mb-1">
                      并发策略
                    </label>
                    <select
                      id="host-concurrency-select"
                      value={hostConcurrency}
                      onChange={e => setHostConcurrency(e.target.value as 'concurrent' | 'exclusive')}
                      className="w-full bg-[#13131c] border border-white/[0.08] rounded-[6px] px-3 py-2 text-[#e5e5ee] focus:outline-none focus:border-[#5e6ad2]"
                    >
                      <option value="concurrent">concurrent (多任务混部)</option>
                      <option value="exclusive">exclusive (单任务独占)</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="host-gpu-input" className="block text-[#9a9aa2] mb-1">
                      GPU 卡数
                    </label>
                    <input
                      id="host-gpu-input"
                      type="number"
                      min={0}
                      value={hostGpu}
                      onChange={e => setHostGpu(Number(e.target.value))}
                      className="w-full bg-[#13131c] border border-white/[0.08] rounded-[6px] px-3 py-2 text-[#e5e5ee] font-mono tabular-nums focus:outline-none focus:border-[#5e6ad2]"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="host-tool-select" className="block text-[#9a9aa2] mb-1">
                    预装求解器
                  </label>
                  <select
                    id="host-tool-select"
                    value={hostTool}
                    onChange={e => setHostTool(e.target.value)}
                    className="w-full bg-[#13131c] border border-white/[0.08] rounded-[6px] px-3 py-2 text-[#e5e5ee] font-mono focus:outline-none focus:border-[#5e6ad2]"
                  >
                    {tools.map(t => (
                      <option key={t.tool} value={t.tool}>
                        {t.tool} (v{t.version})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="host-tokenkey-input" className="block text-[#9a9aa2] mb-1">
                      License Key
                    </label>
                    <input
                      id="host-tokenkey-input"
                      type="text"
                      value={hostTokenKey}
                      onChange={e => setHostTokenKey(e.target.value)}
                      className="w-full bg-[#13131c] border border-white/[0.08] rounded-[6px] px-3 py-2 text-[#e5e5ee] font-mono focus:outline-none focus:border-[#5e6ad2]"
                    />
                  </div>
                  <div>
                    <label htmlFor="host-tokentotal-input" className="block text-[#9a9aa2] mb-1">
                      Token 配额总数
                    </label>
                    <input
                      id="host-tokentotal-input"
                      type="number"
                      min={1}
                      value={hostTokenTotal}
                      onChange={e => setHostTokenTotal(Number(e.target.value))}
                      className="w-full bg-[#13131c] border border-white/[0.08] rounded-[6px] px-3 py-2 text-[#e5e5ee] font-mono tabular-nums focus:outline-none focus:border-[#5e6ad2]"
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                className="w-full linear-btn-primary py-2 rounded-[6px] text-[13px] font-medium flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>上线宿主机并纳入调度池</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
