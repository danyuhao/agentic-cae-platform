import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { ArrowRight, CheckCircle2, Copy, Check } from 'lucide-react';

interface JourneyStep {
  step: number;
  shortTitle: string;
  title: string;
  role: 'engineer' | 'ops';
  targetTab: string;
  actionButtonLabel: string;
  details: {
    objective: string;
    inputs: string;
    outputs: string;
    mechanism: string;
    snippet: string;
    snippetLang: 'yaml' | 'bash' | 'json';
  };
}

export const UserJourneyWizard: React.FC = () => {
  const { setActiveTab, modules, selectedModule, setSelectedModuleId } = useApp();
  const [activePersona, setActivePersona] = useState<'engineer' | 'ops'>('engineer');
  const [activeStepIndex, setActiveStepIndex] = useState<number>(0);
  const [copiedSnippet, setCopiedSnippet] = useState(false);

  const engineerSteps: JourneyStep[] = [
    {
      step: 1,
      shortTitle: '选定工程模组',
      title: '第 1 步 · 选定工程模组与物理边界',
      role: 'engineer',
      targetTab: 'workflows',
      actionButtonLabel: '前往多场编排',
      details: {
        objective: '以工程模组 (Module) 锁定几何、网格资产与磐石 BaaS 数据授权边界。',
        inputs: `${selectedModule.id} · CAD ${selectedModule.geometryAsset.fileSize} · 网格 ${selectedModule.meshAsset.elementCount.split(' ')[0]}`,
        outputs: `边界上下文 JSON · 权限 ${selectedModule.accessRole}`,
        mechanism: `BaaS 按项目 [${selectedModule.baasProject}] 执行数据隔离与权限校验。`,
        snippet: `module: ${selectedModule.id}
domain: ${selectedModule.domain}
geometry:
  uri: ${selectedModule.geometryAsset.uri}
  format: ${selectedModule.geometryAsset.format}
mesh:
  uri: ${selectedModule.meshAsset.uri}
  elements: ${selectedModule.meshAsset.elementCount}
boundary_conditions:
${Object.entries(selectedModule.boundaryConditions).map(([k, v]) => `  ${k}: ${v.value} # ${v.unit}`).join('\n')}`,
        snippetLang: 'yaml'
      }
    },
    {
      step: 2,
      shortTitle: '双模耦合编排',
      title: '第 2 步 · 多物理场双模工作流编排',
      role: 'engineer',
      targetTab: 'workflows',
      actionButtonLabel: '在双模画布中编排',
      details: {
        objective: '串联 Maxwell 电磁、网格插值、Fluent 流体传热与 Abaqus 结构应力。',
        inputs: '已冻结服务目录 capabilities/*.yaml 与场映射边',
        outputs: 'workflows/wf-motor-thermal-stress.yaml',
        mechanism: '文本 DSL 与画布双向无损同步，视图坐标不污染契约。',
        snippet: `workflow: wf-motor-thermal-stress
version: 1.2.0
nodes:
  - id: node-1-em
    service: maxwell-em-service
  - id: node-2-interp
    service: inline-mesh-interpolator
  - id: node-3-fluent
    service: fluent-thermal-service
  - id: node-4-abaqus
    service: abaqus-thermal-stress-service`,
        snippetLang: 'yaml'
      }
    },
    {
      step: 3,
      shortTitle: '智能装箱调度',
      title: '第 3 步 · 算力与 License 联合装箱调度',
      role: 'engineer',
      targetTab: 'capacity',
      actionButtonLabel: '查看装箱调度',
      details: {
        objective: '结合主机画像与 License Token 账本排队派发，消除长作业算力争抢。',
        inputs: '16 Cores · 64 GiB RAM · 2 Maxwell Tokens',
        outputs: '派发至 ec2-cae-win-01 (strategy: concurrent)',
        mechanism: '策略过滤 → 工具匹配 → 资源扣减 → License 核验 → 最优派发。',
        snippet: `DISPATCH_JOB --id=job-em-8812 \\
  --target-host=ec2-cae-win-01 \\
  --lease-tokens=maxwell-token:2 \\
  --reserved-cores=16 \\
  --memory=64GiB`,
        snippetLang: 'bash'
      }
    },
    {
      step: 4,
      shortTitle: 'Sidecar 鉴权流式跑',
      title: '第 4 步 · Sidecar 鉴权与生命周期执行',
      role: 'engineer',
      targetTab: 'mesh-security',
      actionButtonLabel: '查看 Sidecar 审计',
      details: {
        objective: '网络层强制执行 PEP 授权裁决，流式驱动 6-Hook 求解与残差解析。',
        inputs: 'SPIFFE/mTLS 身份凭证 + 作业载荷',
        outputs: 'PEP ALLOW (3ms) · 实时步长百分比与残差遥测',
        mechanism: 'Traefik forward-auth 请求 PDP，默认 fail-closed 防越权。',
        snippet: `[Sidecar PEP] Check(alice, run, maxwell-em) -> ALLOW (3ms)
[Maxwell] Adaptive Pass 1/8 | Energy Error: 12.4%
[Maxwell] Adaptive Pass 5/8 | Energy Error: 2.1%
[Maxwell] Adaptive Pass 8/8 | Energy Error: 0.78% (Converged)`,
        snippetLang: 'bash'
      }
    },
    {
      step: 5,
      shortTitle: 'Temporal 闭环迭代',
      title: '第 5 步 · 收敛判定与 Temporal 闭环迭代',
      role: 'engineer',
      targetTab: 'workflows',
      actionButtonLabel: '观察闭环收敛判据',
      details: {
        objective: '自动校核温升与热应力阈值，未收敛则触发 continue-as-new 调参重算。',
        inputs: '最高温升 82.4°C · 最大应力 189.5 MPa',
        outputs: 'ALL_PASS (安全余量 13.8%) · 结束循环',
        mechanism: 'Temporal 状态持久化与 Checkpoint 断点续算。',
        snippet: `if (temp_celsius <= 85.0 && stress_mpa <= 220.0) {
  workflow.complete({ status: "CONVERGED", margin: 0.138 });
} else {
  workflow.continueAsNew({
    iteration: current_iter + 1,
    slot_width_mm: adjust(0.2)
  });
}`,
        snippetLang: 'json'
      }
    },
    {
      step: 6,
      shortTitle: '产物血缘与只读 API',
      title: '第 6 步 · 场数据血缘沉淀与只读 API 发布',
      role: 'engineer',
      targetTab: 'registry',
      actionButtonLabel: '体验一条龙 API',
      details: {
        objective: '沉淀不可篡改仿真产物 Lineage，工作流冻结为一条龙 REST API。',
        inputs: '收敛网格、温度场与热应力最终产物',
        outputs: 'DriveMotor_800V_Loss.h5 · 固化只读服务契约',
        mechanism: '发布即冻结输入输出 Schema，支持外部系统直接集成。',
        snippet: `POST /api/v1/workflows/wf-motor-thermal-stress/execute
Authorization: Bearer <TOKEN>

{
  "moduleId": "DriveMotor-Model-800V",
  "parameters": { "current_excitation_amps": 320, "coolant_flow_lpm": 15 }
}`,
        snippetLang: 'json'
      }
    }
  ];

  const opsSteps: JourneyStep[] = [
    {
      step: 1,
      shortTitle: '黄金镜像固化',
      title: '第 1 步 · 黄金镜像制作与 Host Agent 注入',
      role: 'ops',
      targetTab: 'capacity',
      actionButtonLabel: '查看主机池画像',
      details: {
        objective: '预装求解器与 Host Agent 生成版本化 AMI，一次封装弹性克隆。',
        inputs: 'Windows/Linux 基础镜像 + 静默安装脚本',
        outputs: 'AMI ami-cae-win-v2024.2 · Host Agent v2.4',
        mechanism: '镜像不耦合业务数据，支持节点快速就绪与安全审计。',
        snippet: `setup.exe -silent -install_dir="C:\\CAE\\Solvers\\Maxwell"
host-agent.exe --register --hub="mesh.internal:8443"
aws ec2 create-image --instance-id i-0849204 --name "AMI-CAE-2024"`,
        snippetLang: 'bash'
      }
    },
    {
      step: 2,
      shortTitle: '登记极简契约',
      title: '第 2 步 · 登记极简工具契约与手册快照',
      role: 'ops',
      targetTab: 'registry',
      actionButtonLabel: '查看工具目录',
      details: {
        objective: '运维仅提交工具版本与多模态手册 URI，无需手写海量参数表。',
        inputs: '工具名、版本、License 成本与手册 URI',
        outputs: 'tools/maxwell-em-solver/tool.yaml',
        mechanism: '接入时自动抓取并冻结外部手册哈希快照。',
        snippet: `tool: maxwell-em-solver
version: 2024.2
domain: em
docs: https://docs.ansys.internal/maxwell/2024r2/manual.pdf
license: license-server (cost: 2 token)`,
        snippetLang: 'yaml'
      }
    },
    {
      step: 3,
      shortTitle: 'Agent 抽取提案',
      title: '第 3 步 · Agent 自动生成微服务契约与测试桩',
      role: 'ops',
      targetTab: 'service-lifecycle',
      actionButtonLabel: '查看研发门禁台',
      details: {
        objective: 'LangGraph 阅读手册自动抽取 6-Hook 契约、正则解析器与测试集。',
        inputs: '多模态手册快照 + 典型工程算例',
        outputs: 'capabilities/maxwell-em-service.yaml 提案',
        mechanism: 'Agent 仅产出待审提案，经门禁沙箱校验后方可入库。',
        snippet: `tool: maxwell-em-solver
service: maxwell-em-service
tier: solver
runtime: vm
progress:
  parser: regex
  pattern: "Adaptive Pass\\\\s+(\\\\d+)/(\\\\d+)"`,
        snippetLang: 'yaml'
      }
    },
    {
      step: 4,
      shortTitle: '沙箱校验与审批',
      title: '第 4 步 · 自动化测试校验与人工审批门',
      role: 'ops',
      targetTab: 'service-lifecycle',
      actionButtonLabel: '前往审批门签字',
      details: {
        objective: '自动执行基准测试与 Schema 校验，负责人签字批准后发布。',
        inputs: '基准用例 + 边界异常测试用例',
        outputs: '100% PASS 报告 + approved_by 签名令牌',
        mechanism: '未通过沙箱或未获人工批准的提案无法进入生产目录。',
        snippet: `TEST_SUITE: test_naca0012_benchmark ... PASS (0.42s)
TEST_SUITE: test_empty_stl_validation ... PASS (0.11s)
SCHEMA_CHECK: capabilities/maxwell-em-service.yaml ... VALID
REVIEW_GATE: [APPROVE & FREEZE]`,
        snippetLang: 'bash'
      }
    },
    {
      step: 5,
      shortTitle: '契约冻结上线',
      title: '第 5 步 · 契约只读冻结与目录广播',
      role: 'ops',
      targetTab: 'registry',
      actionButtonLabel: '查看已发布目录',
      details: {
        objective: '契约冻结消除版本漂移，向工具网格广播标准微服务能力。',
        inputs: '已签字 capabilities/<service>.yaml',
        outputs: '状态 ACTIVE · 注册进全局能力目录',
        mechanism: '发布即锁定契约不可更改，编排画布立即可检索调用。',
        snippet: `REGISTER_CAPABILITY:
  id: maxwell-em-service@2024.2
  status: ACTIVE
  frozen_at: "2026-10-27T08:00:00Z"
  spiffe_id: "spiffe://cae.mesh/services/maxwell-em"`,
        snippetLang: 'yaml'
      }
    },
    {
      step: 6,
      shortTitle: '主机缩容到零',
      title: '第 6 步 · Host Profile 纳管与闲时缩容保盘',
      role: 'ops',
      targetTab: 'capacity',
      actionButtonLabel: '管控主机缩容策略',
      details: {
        objective: '无作业超阈值自动休眠停机省费，同时锁定 EBS 与固定 ENI 防锁失效。',
        inputs: 'Host Class + shared/exclusive 并发策略',
        outputs: 'READY / SCALED_TO_ZERO 状态收敛',
        mechanism: 'Host Agent 维持 mTLS 心跳，下次装箱时毫秒唤醒。',
        snippet: `host: ec2-cae-win-01
license_binding:
  type: node-locked
  fixed_eni: eni-04829fa821
idle_scale_to_zero:
  enabled: true
  idle_timeout_min: 30
  preserve_ebs: vol-09f821a`,
        snippetLang: 'yaml'
      }
    }
  ];

  const currentSteps = activePersona === 'engineer' ? engineerSteps : opsSteps;
  const currentStep = currentSteps[activeStepIndex] || currentSteps[0];

  const handleCopySnippet = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(currentStep.details.snippet).catch(() => {});
    }
    setCopiedSnippet(true);
    setTimeout(() => setCopiedSnippet(false), 1500);
  };

  return (
    <div className="px-7 py-5 space-y-5">
      {/* Flat Header + Persona Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <h2 className="text-[15px] font-medium text-[#e5e5ee]">
            交互式业务全流程
          </h2>
          <span className="text-white/20" aria-hidden="true">·</span>
          <span className="text-xs text-white/45">
            点击步骤查看关键契约与控制面行为
          </span>
        </div>

        <div className="flex p-0.5 bg-[#13131c] border border-white/[0.06] rounded-md text-xs">
          <button
            onClick={() => {
              setActivePersona('engineer');
              setActiveStepIndex(0);
            }}
            className={`px-3 py-1 rounded transition-colors cursor-pointer whitespace-nowrap ${
              activePersona === 'engineer'
                ? 'bg-white/[0.1] text-white font-medium'
                : 'text-white/45 hover:text-white/80'
            }`}
          >
            仿真工程师 (建模求解)
          </button>
          <button
            onClick={() => {
              setActivePersona('ops');
              setActiveStepIndex(0);
            }}
            className={`px-3 py-1 rounded transition-colors cursor-pointer whitespace-nowrap ${
              activePersona === 'ops'
                ? 'bg-white/[0.1] text-white font-medium'
                : 'text-white/45 hover:text-white/80'
            }`}
          >
            平台运维研发 (封装纳管)
          </button>
        </div>
      </div>

      {/* Linear-style Underlined Step Tab Rail (replaces 6 tile boxes) */}
      <div className="flex items-center overflow-x-auto border-b border-white/[0.06] gap-6">
        {currentSteps.map((s, idx) => {
          const isActive = activeStepIndex === idx;
          const isPassed = activeStepIndex > idx;

          return (
            <button
              type="button"
              key={s.step}
              onClick={() => setActiveStepIndex(idx)}
              className={`pb-2.5 pt-1 text-left cursor-pointer transition-colors relative flex items-center gap-2 whitespace-nowrap shrink-0 border-b-2 -mb-px ${
                isActive
                  ? 'border-[#5e6ad2] text-white'
                  : 'border-transparent text-white/45 hover:text-white/80'
              }`}
            >
              <span
                className={`text-[11px] font-mono tabular-nums ${
                  isActive ? 'text-[#8e98f5]' : 'text-white/35'
                }`}
              >
                0{s.step}
              </span>
              <span className="text-xs font-medium">{s.shortTitle}</span>
              {isPassed && <CheckCircle2 className="w-3 h-3 text-[#27a66b]" />}
            </button>
          );
        })}
      </div>

      {/* Open-Canvas 2-Column Split Detail (Zero outer card wrapper) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch pt-1">
        {/* Left: Open Context + Hairline KV */}
        <div className="lg:col-span-6 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-[15px] font-medium text-[#e5e5ee]">
                {currentStep.title}
              </h3>
              <button
                onClick={() => setActiveTab(currentStep.targetTab)}
                className="linear-btn-secondary px-3 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
              >
                <span>{currentStep.actionButtonLabel}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <p className="text-xs text-white/60 leading-relaxed">
              {currentStep.details.objective}
            </p>

            {/* Hairline Key-Value List */}
            <div className="divide-y divide-white/[0.06] border-y border-white/[0.06] text-xs">
              <div className="py-2.5 grid grid-cols-12 gap-3 items-baseline">
                <span className="col-span-3 text-[11px] text-white/40">输入依赖</span>
                <span className="col-span-9 font-mono text-[11px] text-white/85 leading-relaxed">
                  {currentStep.details.inputs}
                </span>
              </div>
              <div className="py-2.5 grid grid-cols-12 gap-3 items-baseline">
                <span className="col-span-3 text-[11px] text-white/40">产出资产</span>
                <span className="col-span-9 font-mono text-[11px] text-[#7c87e6] leading-relaxed">
                  {currentStep.details.outputs}
                </span>
              </div>
              <div className="py-2.5 grid grid-cols-12 gap-3 items-baseline">
                <span className="col-span-3 text-[11px] text-white/40">执行机制</span>
                <span className="col-span-9 text-[11px] text-white/65 leading-relaxed">
                  {currentStep.details.mechanism}
                </span>
              </div>
            </div>

            {/* Flat Module Selector List on Step 1 (no nested tile boxes) */}
            {activePersona === 'engineer' && activeStepIndex === 0 && (
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-white/45 font-medium">切换当前工程模组</span>
                  <span className="font-mono text-white/35">{selectedModule.id}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-white/[0.06] border border-white/[0.06] rounded-md overflow-hidden">
                  {modules.map(mod => {
                    const isSelected = selectedModule.id === mod.id;
                    const shortName = mod.id.includes('DriveMotor')
                      ? '800V 驱动电机'
                      : mod.id.includes('AeroFoil')
                      ? 'NACA0012 机翼'
                      : '800V 动力电池包';
                    return (
                      <button
                        type="button"
                        key={mod.id}
                        onClick={() => setSelectedModuleId(mod.id)}
                        className={`text-left px-3 py-2 cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-white/[0.06] text-white'
                            : 'bg-transparent text-white/65 hover:bg-white/[0.035]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="text-xs font-medium truncate">{shortName}</span>
                          <span
                            className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                              isSelected ? 'bg-[#5e6ad2]' : 'bg-white/20'
                            }`}
                          />
                        </div>
                        <div className="mt-0.5 text-[11px] font-mono tabular-nums text-white/40 truncate">
                          {mod.geometryAsset.fileSize} · {mod.meshAsset.elementCount.split(' ')[0]}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between pt-2 text-xs">
            <button
              disabled={activeStepIndex === 0}
              onClick={() => setActiveStepIndex(prev => Math.max(0, prev - 1))}
              className="linear-btn-ghost px-2.5 py-1 rounded text-xs cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
            >
              ← 上一步
            </button>

            <span className="font-mono tabular-nums text-white/40 text-[11px]">
              {activeStepIndex + 1} / {currentSteps.length}
            </span>

            <button
              disabled={activeStepIndex === currentSteps.length - 1}
              onClick={() => setActiveStepIndex(prev => Math.min(currentSteps.length - 1, prev + 1))}
              className="linear-btn-ghost px-2.5 py-1 rounded text-xs cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
            >
              下一步 →
            </button>
          </div>
        </div>

        {/* Right: Single Floating Focal Contract Terminal */}
        <div className="lg:col-span-6 bg-[#13131c] border border-white/[0.07] rounded-lg flex flex-col overflow-hidden">
          <div className="px-3.5 py-2 border-b border-white/[0.06] flex items-center justify-between text-[11px]">
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#5e6ad2]" />
              <span className="font-mono text-white/70">
                {currentStep.details.snippetLang === 'yaml'
                  ? 'contract-spec.yaml'
                  : currentStep.details.snippetLang === 'bash'
                  ? 'runtime-trace.log'
                  : 'orchestrator-payload.json'}
              </span>
            </div>

            <button
              type="button"
              onClick={handleCopySnippet}
              className="text-white/45 hover:text-white flex items-center gap-1 cursor-pointer transition-colors"
              aria-label="复制片段"
            >
              {copiedSnippet ? (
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

          <pre className="p-4 font-mono text-[11.5px] text-white/80 leading-relaxed overflow-x-auto flex-1">
            {currentStep.details.snippet}
          </pre>
        </div>
      </div>
    </div>
  );
};
