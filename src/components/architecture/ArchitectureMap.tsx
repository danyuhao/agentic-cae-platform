import React, { useState } from 'react';
import { UserJourneyWizard } from './UserJourneyWizard';
import { ArrowRight, Cpu } from 'lucide-react';

interface ComponentDetail {
  id: string;
  name: string;
  plane: string;
  role: string;
  adrs: string[];
  techStack: string;
  characteristics: string[];
}

export const ArchitectureMap: React.FC = () => {
  const [activeMainTab, setActiveMainTab] = useState<'journey_portal' | 'c4_blueprint'>('journey_portal');
  const [selectedView, setSelectedView] = useState<'l2_planes' | 'l1_context' | 'l3_lifecycle' | 'mesh_topography'>('l2_planes');
  const [selectedComponent, setSelectedComponent] = useState<ComponentDetail | null>({
    id: 'sidecar-runtime',
    name: 'Sidecar 运行时 (精简构建块 + PEP 网关)',
    plane: '运行时面 (Runtime Plane)',
    role: '旁挂在每一个工具微服务和工作流 Worker 旁，统一承担鉴权拦截、服务发现、BaaS 访问、License 申请与排队、进度上报与产物归档。',
    adrs: ['ADR-0008 轻量 Sidecar 运行时', 'ADR-0004 BaaS 数据与权限委托', 'ADR-0006 降级与 fail-closed'],
    techStack: 'Go + Traefik/Caddy (forward-auth) + Redis 队列',
    characteristics: [
      '在网络层强制鉴权，业务代码零侵入且不可绕过',
      '跨语言通用 (L 种语言只需维护 1 份 Sidecar 实现)',
      '默认 fail-closed 降级策略，保障数据与 License 资产安全'
    ]
  });

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden">
      {/* Edge-to-Edge Subheader Bar (Linear Style — no boxed card wrapper) */}
      <div className="px-6 py-3 border-b border-white/[0.06] flex flex-wrap items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3">
          <h1 className="text-[14px] font-medium text-[#f4f5f7] tracking-tight">
            平台概览与用户旅程
          </h1>
          <span className="text-white/20" aria-hidden="true">·</span>
          <span className="text-xs text-white/45">
            端到端作业流与 C4 四平面架构
          </span>
        </div>

        <div className="flex p-0.5 bg-[#0e0f11] border border-white/[0.06] rounded-md text-xs shrink-0">
          <button
            onClick={() => setActiveMainTab('journey_portal')}
            className={`px-3 py-1 rounded transition-colors cursor-pointer whitespace-nowrap ${
              activeMainTab === 'journey_portal'
                ? 'bg-white/[0.1] text-white font-medium'
                : 'text-white/45 hover:text-white/80'
            }`}
          >
            1. 用户操作旅程
          </button>
          <button
            onClick={() => setActiveMainTab('c4_blueprint')}
            className={`px-3 py-1 rounded transition-colors cursor-pointer whitespace-nowrap ${
              activeMainTab === 'c4_blueprint'
                ? 'bg-white/[0.1] text-white font-medium'
                : 'text-white/45 hover:text-white/80'
            }`}
          >
            2. 系统架构附录 (C4)
          </button>
        </div>
      </div>

      {activeMainTab === 'journey_portal' ? (
        <div className="flex-1 overflow-y-auto">
          {/* Open-Canvas Hero (no outer box card; topology schematic floats cleanly on the right) */}
          <div className="px-7 py-6 border-b border-white/[0.06] grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 space-y-4">
              <div className="space-y-2">
                <span className="text-[11px] font-mono text-[#7c87e6] block">
                  Agentic CAE Runtime
                </span>
                <h2 className="text-xl font-medium text-[#f4f5f7] tracking-tight leading-snug text-balance">
                  将异构商业求解器封装为标准微服务，实现多物理场闭环编排
                </h2>
                <p className="text-xs text-white/50 leading-relaxed max-w-lg">
                  通过 6-Hook 生命周期屏蔽命令行与节点锁差异，让算法编排、网络鉴权与算力调度在统一工作台内解耦协同。
                </p>
              </div>

              {/* Quiet inline text list — zero tile boxes */}
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-[11.5px] text-white/60">
                <span className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#7c87e6]" />
                  <span>6-Hook 微服务封装</span>
                </span>
                <span className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#27a66b]" />
                  <span>DSL / 画布双模闭环</span>
                </span>
                <span className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#e59325]" />
                  <span>Sidecar 鉴权 · 缩容保盘</span>
                </span>
              </div>
            </div>

            {/* Right: Floating Focal Topology Schematic */}
            <div className="lg:col-span-6 bg-[#101115] border border-white/[0.07] rounded-lg p-4">
              <div className="flex items-center justify-between text-[11px] mb-2.5">
                <span className="font-medium text-white/70 flex items-center gap-1.5">
                  <Cpu className="w-3.5 h-3.5 text-white/40" />
                  <span>四平面运行时拓扑</span>
                </span>
                <button
                  type="button"
                  onClick={() => setActiveMainTab('c4_blueprint')}
                  className="text-[11px] text-[#7c87e6] hover:text-[#98a2f2] flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <span>C4 蓝图</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>

              <svg
                viewBox="0 0 520 184"
                className="w-full h-auto max-h-[175px] select-none"
                role="img"
                aria-label="Agentic CAE 四平面运行时架构拓扑图"
              >
                <defs>
                  <pattern id="linear-grid" width="20" height="20" patternUnits="userSpaceOnUse">
                    <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(255,255,255,0.025)" strokeWidth="1" />
                  </pattern>
                  <marker id="arrow-accent" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#5e6ad2" />
                  </marker>
                  <marker id="arrow-muted" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="rgba(255,255,255,0.28)" />
                  </marker>
                </defs>

                <rect width="520" height="184" rx="4" fill="url(#linear-grid)" />

                <line x1="260" y1="36" x2="260" y2="52" stroke="#5e6ad2" strokeWidth="1.2" markerEnd="url(#arrow-accent)" />
                <line x1="150" y1="90" x2="150" y2="106" stroke="#5e6ad2" strokeWidth="1.2" markerEnd="url(#arrow-accent)" />
                <line x1="370" y1="90" x2="370" y2="106" stroke="rgba(255,255,255,0.28)" strokeWidth="1.2" markerEnd="url(#arrow-muted)" />
                <line x1="260" y1="142" x2="260" y2="154" stroke="rgba(255,255,255,0.2)" strokeWidth="1" strokeDasharray="3 2" />

                <rect x="24" y="8" width="472" height="28" rx="4" fill="#16171b" stroke="rgba(255,255,255,0.09)" />
                <circle cx="40" cy="22" r="2.5" fill="#7c87e6" />
                <text x="52" y="25.5" fill="#e5e7eb" fontSize="10.5" fontWeight="500">体验面</text>
                <text x="110" y="25.5" fill="rgba(255,255,255,0.48)" fontSize="9.5" fontFamily="monospace">
                  双模画布 / DSL   ·   LangGraph Agent   ·   审批发布门
                </text>

                <rect x="24" y="54" width="472" height="36" rx="4" fill="#181a22" stroke="rgba(94,106,210,0.45)" />
                <circle cx="40" cy="72" r="2.5" fill="#5e6ad2" />
                <text x="52" y="75.5" fill="#f4f5f7" fontSize="10.5" fontWeight="500">控制面</text>
                <rect x="122" y="61" width="84" height="22" rx="3" fill="#111216" stroke="rgba(255,255,255,0.08)" />
                <text x="164" y="75" textAnchor="middle" fill="#e5e7eb" fontSize="9.5" fontFamily="monospace">Temporal</text>
                <rect x="214" y="61" width="84" height="22" rx="3" fill="#111216" stroke="rgba(255,255,255,0.08)" />
                <text x="256" y="75" textAnchor="middle" fill="#e5e7eb" fontSize="9.5" fontFamily="monospace">Registry</text>
                <rect x="306" y="61" width="84" height="22" rx="3" fill="#111216" stroke="rgba(255,255,255,0.08)" />
                <text x="348" y="75" textAnchor="middle" fill="#e5e7eb" fontSize="9.5" fontFamily="monospace">PDP 裁决</text>
                <rect x="398" y="61" width="86" height="22" rx="3" fill="#111216" stroke="rgba(255,255,255,0.08)" />
                <text x="441" y="75" textAnchor="middle" fill="#e5e7eb" fontSize="9.5" fontFamily="monospace">装箱调度</text>

                <rect x="24" y="108" width="472" height="34" rx="4" fill="#16171b" stroke="rgba(39,166,107,0.32)" />
                <circle cx="40" cy="125" r="2.5" fill="#27a66b" />
                <text x="52" y="128.5" fill="#e5e7eb" fontSize="10.5" fontWeight="500">运行时</text>
                <rect x="115" y="114" width="110" height="22" rx="3" fill="#111216" stroke="rgba(255,255,255,0.07)" />
                <text x="170" y="128" textAnchor="middle" fill="rgba(255,255,255,0.82)" fontSize="9.5" fontFamily="monospace">PEP / Sidecar Mesh</text>
                <path d="M 227 125 L 247 125" stroke="#27a66b" strokeWidth="1.2" markerEnd="url(#arrow-muted)" />
                <rect x="251" y="114" width="112" height="22" rx="3" fill="#111216" stroke="rgba(255,255,255,0.07)" />
                <text x="307" y="128" textAnchor="middle" fill="rgba(255,255,255,0.82)" fontSize="9.5" fontFamily="monospace">6-Hook Tool Shim</text>
                <rect x="371" y="114" width="113" height="22" rx="3" fill="#111216" stroke="rgba(255,255,255,0.07)" />
                <text x="427" y="128" textAnchor="middle" fill="rgba(255,255,255,0.65)" fontSize="9.5" fontFamily="monospace">Host Agent (ENI)</text>

                <rect x="24" y="154" width="472" height="22" rx="4" fill="#131417" stroke="rgba(255,255,255,0.06)" />
                <circle cx="40" cy="165" r="2.2" fill="#e59325" />
                <text x="52" y="168.5" fill="rgba(255,255,255,0.75)" fontSize="10" fontWeight="500">数据面</text>
                <text x="110" y="168.5" fill="rgba(255,255,255,0.45)" fontSize="9.5" fontFamily="monospace">
                  磐石 BaaS (PG / S3)   ·   Lineage 血缘   ·   License 账本   ·   OTel 审计
                </text>
              </svg>
            </div>
          </div>

          <UserJourneyWizard />
        </div>
      ) : (
        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="px-6 py-2.5 border-b border-white/[0.06] flex items-center justify-between text-xs shrink-0">
            <span className="text-white/50 font-medium">C4 系统模型分层视图</span>
            <div className="flex p-0.5 bg-[#0e0f11] border border-white/[0.06] rounded-md">
              {[
                { id: 'l2_planes', label: 'L2 四平面容器' },
                { id: 'l1_context', label: 'L1 系统上下文' },
                { id: 'l3_lifecycle', label: 'L3 微服务生命周期' },
                { id: 'mesh_topography', label: '东西向工具网格' }
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setSelectedView(tab.id as any)}
                  className={`px-2.5 py-1 rounded transition-colors cursor-pointer whitespace-nowrap ${
                    selectedView === tab.id
                      ? 'bg-white/[0.1] text-white font-medium'
                      : 'text-white/45 hover:text-white/80'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 flex overflow-hidden">
            {/* Open Canvas Left */}
            <div className="flex-1 px-6 py-5 overflow-y-auto">
              {selectedView === 'l2_planes' && (
                <div className="divide-y divide-white/[0.06]">
                  {/* 体验面 */}
                  <div className="pb-5">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-white/90 font-medium text-xs flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#7c87e6]" />
                        <span>01 · 体验面 (Experience Plane)</span>
                      </span>
                      <span className="text-[11px] text-white/35 font-mono">BFF · Console · LangGraph</span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                      {[
                        {
                          id: 'console-bff',
                          title: '编排控制台 / BFF',
                          sub: '文本 DSL + 画布双模',
                          detail: {
                            id: 'console-bff',
                            name: '编排控制台 (Console / BFF)',
                            plane: '体验面',
                            role: '面向仿真工程师的可视化编排平台，提供文本 DSL 与图形画布双模编辑 round-trip (ADR-0016)，调试、提交与查看仿真结果。',
                            adrs: ['ADR-0016 文本 DSL 编辑事实来源', 'ADR-0009 编排控制台与外部 WebApp 边界'],
                            techStack: 'Python BFF + React SPA 双模编辑器',
                            characteristics: ['YAML 为唯一编辑事实来源', '坐标与视图状态不进入契约', '支持自然语言意图转 DSL 提案']
                          }
                        },
                        {
                          id: 'agent-svc',
                          title: 'Agent 服务',
                          sub: '多模态手册理解与提案生成',
                          detail: {
                            id: 'agent-svc',
                            name: 'Agent 服务 (LangGraph)',
                            plane: '体验面',
                            role: '意图理解、读多模态工具手册，生成微服务契约、测试集、桩应答与工作流提案 (ADR-0015)；以代理身份运行，产出提案而非直接落库。',
                            adrs: ['ADR-0015 Agent 框架选型 LangGraph', 'ADR-0007 契约逐级生成与评审流水线'],
                            techStack: 'Python + LangGraph + MaaS 大模型',
                            characteristics: ['铁律 4：Agent 产出的是提案不是结果', '自动抽取工具手册并生成测试桩', '通过评审门后方可冻结契约']
                          }
                        },
                        {
                          id: 'review-ui',
                          title: '审批 / 发布 UI',
                          sub: '沙箱校验、人工门禁与冻结',
                          detail: {
                            id: 'review-ui',
                            name: '审批 / 发布 UI (Review Gate)',
                            plane: '体验面',
                            role: '展示 Agent 提案的自动化校验结果（桩应答匹配、测试集、Schema），支持人工审批，审批通过后冻结契约并发布为只读 API。',
                            adrs: ['ADR-0007 契约逐级生成流水线', 'ADR-0011 轻量工具契约'],
                            techStack: 'Web UI + 审批工作流',
                            characteristics: ['展示测试桩通过率与参数 Diff', '人工签字批准门', '契约一经发布立即只读锁定']
                          }
                        }
                      ].map(item => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setSelectedComponent(item.detail)}
                          className={`text-left px-3.5 py-2.5 rounded-lg cursor-pointer transition-colors border ${
                            selectedComponent?.id === item.id
                              ? 'bg-[#1a1c24] border-[#5e6ad2]/70'
                              : 'bg-[#16171b]/70 border-white/[0.06] hover:border-white/[0.15]'
                          }`}
                        >
                          <div className="font-medium text-white/90 text-xs">{item.title}</div>
                          <div className="text-[11px] text-white/45 mt-0.5">{item.sub}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 控制面 */}
                  <div className="py-5">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-white/90 font-medium text-xs flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#5e6ad2]" />
                        <span>02 · 控制面 (Control Plane)</span>
                      </span>
                      <span className="text-[11px] text-white/35 font-mono">Temporal · PDP · Registry · Capacity</span>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
                      {[
                        {
                          id: 'wf-engine',
                          title: '工作流引擎',
                          sub: 'Temporal 状态权威',
                          detail: {
                            id: 'wf-engine',
                            name: '工作流引擎 (Temporal 权威协调)',
                            plane: '控制面',
                            role: '解析工作流 DSL，作为实例状态权威，负责跨服务调度与耦合循环；与能力目录、审批、配额、PDP 紧密集成。',
                            adrs: ['ADR-0001 工作流引擎选型 Temporal', 'ADR-0006 长时任务与 Checkpoint'],
                            techStack: 'Temporal Server (Go) + 关系状态存储',
                            characteristics: ['原生支持双向循环与收敛判据 (如 FSI)', '实例状态单一事实来源', '跨服务异步任务调度']
                          }
                        },
                        {
                          id: 'registry',
                          title: '能力目录',
                          sub: '三级契约视图索引',
                          detail: {
                            id: 'registry',
                            name: '能力目录 Registry',
                            plane: '控制面',
                            role: '注册与索引各层契约，提供工具视图 (tool.yaml + 手册 docs URI)、服务视图 (capabilities/*.yaml) 和工作流视图 (冻结一条龙 API)。',
                            adrs: ['ADR-0007 契约分层', 'ADR-0011 轻量工具契约'],
                            techStack: 'Go 薄域服务 + 元数据库',
                            characteristics: ['三级视图清晰解耦', '外部手册 URI 接入时快照冻结', '支撑 Agent 与引擎检索']
                          }
                        },
                        {
                          id: 'pdp',
                          title: '授权裁决 PDP',
                          sub: 'ReBAC + ABAC 裁决',
                          detail: {
                            id: 'pdp',
                            name: '授权裁决 PDP (ReBAC + ABAC)',
                            plane: '控制面',
                            role: '裁决层：查询作为事实来源的 BaaS 权限元组 (ReBAC)，并结合环境上下文与配额 (ABAC) 裁决，为 Sidecar PEP 提供快速应答。',
                            adrs: ['ADR-0004 磐石 BaaS 权限事实来源', 'ADR-0006 降级与 fail-closed'],
                            techStack: 'OpenFGA / BaaS 权限引擎 + ABAC 规则执行器',
                            characteristics: ['以模组 Module 为自然授权边界', '下沉到能力级细粒度鉴权', '默认 fail-closed 降级']
                          }
                        },
                        {
                          id: 'cap-mgr',
                          title: '容量与装箱',
                          sub: 'Host Profile 与保盘缩容',
                          detail: {
                            id: 'cap-mgr',
                            name: '主机与容量管理 (Capacity Manager)',
                            plane: '控制面',
                            role: '管理主机池与容器实例，维护 Host Profile、就绪状态与 drift，联动装箱调度算法；闲时触发缩容到零 (保留 EBS/固定 ENI)。',
                            adrs: ['ADR-0013 容量编排与弹性伸缩', 'ADR-0014 主机多工具共存与 Host Profile'],
                            techStack: 'Go + 云厂商 API 适配器',
                            characteristics: ['装箱调度 (资源 + License 联动)', '闲时缩容到零防 node-locked 失效', '就绪与心跳收敛']
                          }
                        }
                      ].map(item => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setSelectedComponent(item.detail)}
                          className={`text-left px-3.5 py-2.5 rounded-lg cursor-pointer transition-colors border ${
                            selectedComponent?.id === item.id
                              ? 'bg-[#1a1c24] border-[#5e6ad2]/70'
                              : 'bg-[#16171b]/70 border-white/[0.06] hover:border-white/[0.15]'
                          }`}
                        >
                          <div className="font-medium text-white/90 text-xs">{item.title}</div>
                          <div className="text-[11px] text-white/45 mt-0.5">{item.sub}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 运行时面 */}
                  <div className="py-5">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-white/90 font-medium text-xs flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#27a66b]" />
                        <span>03 · 运行时面 (Runtime Plane)</span>
                      </span>
                      <span className="text-[11px] text-white/35 font-mono">Tool Mesh · Sidecar · Host Agent</span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-2.5">
                      {[
                        {
                          id: 'gw-pep',
                          title: '轻量网关 / PEP',
                          sub: 'forward-auth 拦截',
                          detail: {
                            id: 'gw-pep',
                            name: '轻量网关 / PEP (Traefik/Caddy)',
                            plane: '运行时面',
                            role: '作为入站安全强制执行点 (PEP)，通过 forward-auth 机制向 PDP 请求授权，校验 SPIFFE / JWT 身份。',
                            adrs: ['ADR-0008 轻量网关 PEP', 'ADR-0004 权限事实来源'],
                            techStack: 'Traefik / Caddy 反向代理',
                            characteristics: ['不可绕过的网络层鉴权', '透明注入授权上下文', '全量请求输出审计流']
                          }
                        },
                        {
                          id: 'sidecar-runtime',
                          title: 'Sidecar 运行时',
                          sub: '8 大构建块与 License 账本',
                          detail: {
                            id: 'sidecar-runtime',
                            name: 'Sidecar 运行时 (8大精简构建块)',
                            plane: '运行时面',
                            role: '旁挂于微服务和 Worker 旁，包含服务调用、授权拦截、BaaS 数据库访问、密钥管理、消息队列、Temporal 执行块、产物挂载、License 交互。',
                            adrs: ['ADR-0008 轻量运行时组件', 'ADR-0002 工具三档位'],
                            techStack: 'Go 精简构建块 + 同 Pod/同机部署',
                            characteristics: ['业务代码零侵入', '多语言通用', '配置同构与集中审计']
                          }
                        },
                        {
                          id: 'tool-microservice',
                          title: '工具微服务',
                          sub: '6-Hook 驱动商业求解器',
                          detail: {
                            id: 'tool-microservice',
                            name: '工具微服务 (FastAPI / Go Shim)',
                            plane: '运行时面',
                            role: '按统一生命周期 (prepare / run / status / control / collect / describe) 封装，不含重二进制，按 runtime 字段适配执行机。',
                            adrs: ['ADR-0003 工具微服务适配 shim', 'ADR-0002 工具档位'],
                            techStack: 'FastAPI / Go + Subprocess CLI',
                            characteristics: ['统一生命周期接口', '进度正则解析隔离在内部', '长时任务异步状态机']
                          }
                        },
                        {
                          id: 'host-pool-agent',
                          title: 'Host Agent',
                          sub: '黄金镜像与 mTLS 心跳',
                          detail: {
                            id: 'host-pool-agent',
                            name: '主机池与 Host Agent',
                            plane: '运行时面',
                            role: 'Windows/Linux 常驻执行机 (EC2/HPC)，由黄金镜像 AMI 克隆；Host Agent 负责 mTLS 注册、心跳、就绪上报与白名单收敛。',
                            adrs: ['ADR-0012 黄金镜像与主机池', 'ADR-0013 Host Agent 管理'],
                            techStack: 'EC2 Windows/Linux + Go Host Agent',
                            characteristics: ['节点锁 node-locked 绑固定 ENI/IP', '平台不持有 root 凭据', '支持多工具共存']
                          }
                        }
                      ].map(item => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setSelectedComponent(item.detail)}
                          className={`text-left px-3.5 py-2.5 rounded-lg cursor-pointer transition-colors border ${
                            selectedComponent?.id === item.id
                              ? 'bg-[#1a1c24] border-[#5e6ad2]/70'
                              : 'bg-[#16171b]/70 border-white/[0.06] hover:border-white/[0.15]'
                          }`}
                        >
                          <div className="font-medium text-white/90 text-xs">{item.title}</div>
                          <div className="text-[11px] text-white/45 mt-0.5">{item.sub}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 数据面 */}
                  <div className="pt-5">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-white/90 font-medium text-xs flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#e59325]" />
                        <span>04 · 数据与基础设施面 (Data &amp; Infra Plane)</span>
                      </span>
                      <span className="text-[11px] text-white/35 font-mono">BaaS · Lineage · OTel · Redis</span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-2.5">
                      {[
                        {
                          id: 'baas-data',
                          title: '磐石 BaaS',
                          sub: 'DB / S3 / 权限真相源',
                          detail: {
                            id: 'baas-data',
                            name: '磐石 BaaS (数据与权限事实来源)',
                            plane: '数据与基础设施面',
                            role: '内部数据底座：提供元数据 DB、大文件对象存储、用户权限元组；是系统权限事实来源 (ADR-0004)。',
                            adrs: ['ADR-0004 磐石 BaaS 委托设计', 'ADR-0009 平台数据边界'],
                            techStack: 'PostgreSQL + S3 兼容对象存储 + IDP',
                            characteristics: ['平台业务数据委托外部', '权限元组单一真实来源', '支持大网格文件快速切片']
                          }
                        },
                        {
                          id: 'artifact-lineage',
                          title: 'Artifact & Lineage',
                          sub: '大文件产物与血缘图谱',
                          detail: {
                            id: 'artifact-lineage',
                            name: 'Artifact 产物库与 Lineage 血缘',
                            plane: '数据与基础设施面',
                            role: '存储网格、场、损耗等仿真产物；维护从 CAD 模型到温度场、热应力的完整全链路血缘图谱，支撑数据可复现与可审计。',
                            adrs: ['ADR-0006 Artifact 与 Lineage 追溯', 'ADR-0007 契约版本'],
                            techStack: 'Graph 元数据库 + 对象存储挂载',
                            characteristics: ['不可变 Artifact 版本化管理', '全生命周期追溯到人与工况', '支持多物理场切片对比']
                          }
                        },
                        {
                          id: 'queue-bus',
                          title: '队列与事件总线',
                          sub: '任务排队与进度推流',
                          detail: {
                            id: 'queue-bus',
                            name: '任务队列与消息总线',
                            plane: '数据与基础设施面',
                            role: '排队系统与事件总线，承载作业派发、进度广播、心跳与容量扩展信号。',
                            adrs: ['ADR-0008 Redis 队列实现', 'ADR-0013 调度联动'],
                            techStack: 'Redis Stream / Kafka 消息总线',
                            characteristics: ['长时作业解耦', '实时进度与状态推流', '削峰填谷']
                          }
                        },
                        {
                          id: 'otel-audit',
                          title: 'OTel 审计栈',
                          sub: 'Trace / 鉴权同源审计',
                          detail: {
                            id: 'otel-audit',
                            name: 'OTel 可观测栈与全链路审计',
                            plane: '数据与基础设施面',
                            role: 'OpenTelemetry Trace / Metric / Log 同源采集，与 PDP 授权拦截同源记录审计日志，做到操作可追溯到人。',
                            adrs: ['ADR-0004 审计不可绕过', 'ADR-0008 Sidecar OTel'],
                            techStack: 'OTel Collector + 审计时序库',
                            characteristics: ['TraceId 贯穿微服务与 Sidecar', '安全拒绝与允许全量审计', '实时耗时与瓶颈指标']
                          }
                        }
                      ].map(item => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setSelectedComponent(item.detail)}
                          className={`text-left px-3.5 py-2.5 rounded-lg cursor-pointer transition-colors border ${
                            selectedComponent?.id === item.id
                              ? 'bg-[#1a1c24] border-[#5e6ad2]/70'
                              : 'bg-[#16171b]/70 border-white/[0.06] hover:border-white/[0.15]'
                          }`}
                        >
                          <div className="font-medium text-white/90 text-xs">{item.title}</div>
                          <div className="text-[11px] text-white/45 mt-0.5">{item.sub}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {selectedView === 'l1_context' && (
                <div className="space-y-4">
                  <div className="text-xs text-white/50">
                    平台与外部应用、MaaS 大模型、磐石 BaaS、License 服务器及云主机的系统边界：
                  </div>

                  <div className="p-5 rounded-lg bg-[#101115] border border-white/[0.06]">
                    <svg viewBox="0 0 680 170" className="w-full h-auto" role="img" aria-label="L1 系统上下文交互图">
                      <defs>
                        <marker id="l1-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">
                          <path d="M 0 1 L 10 5 L 0 9 z" fill="#5e6ad2" />
                        </marker>
                      </defs>
                      <line x1="190" y1="85" x2="245" y2="85" stroke="#5e6ad2" strokeWidth="1.3" markerEnd="url(#l1-arrow)" />
                      <line x1="435" y1="85" x2="490" y2="85" stroke="#5e6ad2" strokeWidth="1.3" markerEnd="url(#l1-arrow)" />

                      <rect x="16" y="25" width="170" height="120" rx="6" fill="#16171b" stroke="rgba(255,255,255,0.08)" />
                      <text x="32" y="50" fill="#f4f5f7" fontSize="11.5" fontWeight="600">外部用户与应用</text>
                      <text x="32" y="74" fill="rgba(255,255,255,0.65)" fontSize="10">· 仿真工程师 (双模 DSL)</text>
                      <text x="32" y="96" fill="rgba(255,255,255,0.65)" fontSize="10">· 外部 WebApp (只读 API)</text>
                      <text x="32" y="118" fill="rgba(255,255,255,0.65)" fontSize="10">· 审批负责人 (契约签字)</text>

                      <rect x="250" y="16" width="180" height="138" rx="6" fill="#181a24" stroke="rgba(94,106,210,0.55)" />
                      <text x="340" y="42" textAnchor="middle" fill="#ffffff" fontSize="12" fontWeight="600">Agentic CAE 核心</text>
                      <line x1="270" y1="54" x2="410" y2="54" stroke="rgba(255,255,255,0.08)" />
                      <text x="270" y="75" fill="#9ca6f7" fontSize="10" fontFamily="monospace">控制面: Temporal · PDP</text>
                      <text x="270" y="98" fill="#46c289" fontSize="10" fontFamily="monospace">运行时: Sidecar · Shim</text>
                      <text x="270" y="121" fill="#eab354" fontSize="10" fontFamily="monospace">数据面: Lineage · OTel</text>

                      <rect x="494" y="25" width="170" height="120" rx="6" fill="#16171b" stroke="rgba(255,255,255,0.08)" />
                      <text x="510" y="50" fill="#f4f5f7" fontSize="11.5" fontWeight="600">外部底座与资源</text>
                      <text x="510" y="74" fill="rgba(255,255,255,0.65)" fontSize="10">· MaaS 大模型 (提案生成)</text>
                      <text x="510" y="96" fill="rgba(255,255,255,0.65)" fontSize="10">· 磐石 BaaS (权限/S3)</text>
                      <text x="510" y="118" fill="rgba(255,255,255,0.65)" fontSize="10">· License 池 &amp; 云主机</text>
                    </svg>
                  </div>
                </div>
              )}

              {selectedView === 'l3_lifecycle' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
                    <div className="font-medium text-xs text-white/90">
                      工具微服务统一 6-Hook 生命周期 (§4.1)
                    </div>
                    <span className="text-[11px] font-mono text-white/40">6 Standard Verbs</span>
                  </div>

                  <div className="divide-y divide-white/[0.06] border-b border-white/[0.06] text-xs">
                    {[
                      { name: '1. prepare', desc: '参数校验、网格提取与求解脚本生成' },
                      { name: '2. run', desc: '异步提交作业至 VM / HPC 执行机' },
                      { name: '3. status', desc: '流式正则解析百分比与迭代残差' },
                      { name: '4. control', desc: '支持 cancel / pause / resume / checkpoint' },
                      { name: '5. collect', desc: '归一化输出 Artifact 并写入血缘图' },
                      { name: '6. describe', desc: '暴露只读 capabilities/*.yaml 契约' }
                    ].map(op => (
                      <div key={op.name} className="py-3 grid grid-cols-12 gap-4 items-center">
                        <span className="col-span-3 text-[#9ca6f7] font-mono font-medium">{op.name}</span>
                        <span className="col-span-9 text-white/60">{op.desc}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {selectedView === 'mesh_topography' && (
                <div className="space-y-5">
                  <div className="pb-3 border-b border-white/[0.06] text-xs text-white/65">
                    <span className="font-medium text-white/90">工具网格 (Tool Mesh §5.5): </span>
                    节点是微服务，边是经各自 Sidecar 的东西向调用（A → A Sidecar → B Sidecar → B）；中心裁决点 (PDP、BaaS) 不属于网格边。
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                    <div className="space-y-2.5">
                      <div className="text-white/90 font-medium flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#27a66b]" />
                        <span>东西向 (East-West 跨服务协作)</span>
                      </div>
                      <p className="text-white/45 text-[11px] leading-relaxed">
                        Worker 与求解器微服务间的长任务调用，经 Sidecar mTLS 互信与 PEP 审计。
                      </p>
                      <div className="p-3 bg-[#0e0f11] border border-white/[0.06] rounded font-mono text-[11px] text-white/75">
                        Worker (Sidecar W) ⇄ Maxwell (Sidecar A) ⇄ Fluent (Sidecar B)
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      <div className="text-white/90 font-medium flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#5e6ad2]" />
                        <span>南北向 (North-South 外部边界)</span>
                      </div>
                      <p className="text-white/45 text-[11px] leading-relaxed">
                        外部应用经 Ingress API 接入；网格对外交互 License、云主机与 BaaS 对象库。
                      </p>
                      <div className="p-3 bg-[#0e0f11] border border-white/[0.06] rounded font-mono text-[11px] text-white/75">
                        WebApp → Ingress Gateway → Sidecar Egress → License / HPC
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Flat Edge-to-Edge Inspector Rail (nTop / Linear style) */}
            <div className="w-[310px] border-l border-white/[0.06] bg-[#111216] p-5 flex flex-col justify-between shrink-0 overflow-y-auto">
              {selectedComponent ? (
                <div className="space-y-5 text-xs">
                  <div className="pb-3 border-b border-white/[0.06]">
                    <span className="text-[11px] font-mono text-white/40 block">
                      {selectedComponent.plane}
                    </span>
                    <h3 className="text-[13px] font-medium text-white mt-1">
                      {selectedComponent.name}
                    </h3>
                  </div>

                  <p className="text-white/65 leading-relaxed">
                    {selectedComponent.role}
                  </p>

                  <div className="space-y-1.5 pt-1 border-t border-white/[0.06]">
                    <span className="text-[11px] font-medium text-white/45 block pt-2">
                      关联架构决策 (ADRs)
                    </span>
                    {selectedComponent.adrs.map(adr => (
                      <div key={adr} className="text-white/75 font-mono text-[11px] py-0.5">
                        · {adr}
                      </div>
                    ))}
                  </div>

                  <div className="space-y-1 pt-2 border-t border-white/[0.06]">
                    <span className="text-[11px] font-medium text-white/45 block">
                      选型与技术栈
                    </span>
                    <div className="text-white/80 font-mono text-[11px]">
                      {selectedComponent.techStack}
                    </div>
                  </div>

                  <div className="space-y-1.5 pt-2 border-t border-white/[0.06]">
                    <span className="text-[11px] font-medium text-white/45 block">
                      关键技术特征
                    </span>
                    <ul className="space-y-1 text-white/55 text-[11px]">
                      {selectedComponent.characteristics.map((c, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <span className="text-white/30">·</span>
                          <span>{c}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ) : (
                <div className="h-full flex items-center justify-center text-white/40 text-xs">
                  点击左侧任一节点查看详情
                </div>
              )}

              <div className="mt-4 pt-3 border-t border-white/[0.06] text-[11px] text-white/35 font-mono">
                Agentic CAE Spec
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
