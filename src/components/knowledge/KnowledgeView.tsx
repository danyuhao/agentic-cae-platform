import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { ArchitectureMap } from '../architecture/ArchitectureMap';
import {
  ArrowRight,
  BookOpen,
  Bot,
  Compass,
  Layers,
  Plus,
  Search,
  Sparkles
} from 'lucide-react';

export const KnowledgeView: React.FC = () => {
  const {
    tools,
    modules,
    digitalEmployees,
    knowledgeSubTab,
    setKnowledgeSubTab,
    setSelectedModuleId,
    setActiveTab,
    setActiveNavId,
    createDigitalTask,
    setSelectedTaskId,
    openAiAssistant
  } = useApp();

  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();

  const agentSkills = [
    {
      id: 'skill-shim-extractor',
      name: '6-Hook 微服务垫片提取 (6-Hook Shim Extractor)',
      agentId: 'agent-shim-builder',
      agentName: 'Shim-Agent',
      triggerDesc: '读取商业/开源求解器手册，自动抽取 /prepare /run /status /control /collect /describe 契约与正则进度表达式。',
      tags: ['Tool Manual', 'FastAPI', 'Sandbox'],
      defaultTaskTitle: '基于 OpenFOAM 手册补充压力场切片输出契约',
      category: 'service_edit' as const
    },
    {
      id: 'skill-workflow-decouple',
      name: '多物理场工作流解耦编排 (Multiphysics DAG Decoupling)',
      agentId: 'agent-workflow-arch',
      agentName: 'Workflow-Agent',
      triggerDesc: '将物理场 DAG 与具体工程模组（几何/网格/边界）解耦，生成 Temporal Continue-as-New 闭环收敛流。',
      tags: ['Temporal DSL', 'RBF 插值', '模组复用'],
      defaultTaskTitle: '为 DriveMotor-800V 合成降阶快速热评估工作流',
      category: 'workflow_edit' as const
    },
    {
      id: 'skill-binpack-audit',
      name: '算力装箱与 License 账本巡检 (Bin-Pack & License Ops)',
      agentId: 'agent-temporal-ops',
      agentName: 'Runner-Agent',
      triggerDesc: '按 Host Profile 资源与 License 余量执行 F0–F3 装箱过滤，并在闲时触发 Scaled-to-Zero 保留 ENI。',
      tags: ['Host Profile', 'node-locked', 'Lineage'],
      defaultTaskTitle: '核查 ec2-cae-win-01 节点锁余量并执行回归验证',
      category: 'simulation_run' as const
    }
  ];

  const dispatchFromKnowledge = (
    title: string,
    description: string,
    agentId: string,
    category: 'service_edit' | 'workflow_edit' | 'simulation_run',
    moduleId?: string
  ) => {
    const task = createDigitalTask({
      title,
      description,
      category,
      priority: 'medium',
      delegateAgentId: agentId,
      departmentId: moduleId?.includes('AeroFoil') ? 'aero-research' : 'ev-powertrain',
      departmentLabel: moduleId?.includes('AeroFoil') ? '航空气动部' : '电驱与三电部',
      moduleId,
      linkedWorkflowId: category === 'service_edit' ? undefined : 'wf-motor-thermal-stress'
    });
    setSelectedTaskId(task.id);
    setActiveTab('my-issues');
    setActiveNavId('my-issues');
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#121316]">
      {/* Subheader Navigation */}
      <div className="px-8 pt-4 border-b border-white/[0.06] flex flex-col gap-3 shrink-0">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-0.5">
            <h1 className="text-[16px] font-medium text-[#f7f8f8] tracking-tight">
              Documents &amp; Knowledge · 手册、模组规范与数字员工技能
            </h1>
            <p className="text-[12px] text-[#8a8f98]">
              沉淀求解器工具手册、工程模组边界知识与 Agent 可调用 Skills，支撑自动化封装与工作流复用。
            </p>
          </div>

          {knowledgeSubTab !== 'blueprint' && (
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#5e636e] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="检索手册、模组或技能..."
                aria-label="检索知识库"
                className="w-56 bg-white/[0.03] border border-white/[0.07] rounded-[6px] pl-8 pr-3 py-1.5 text-[12px] text-[#f7f8f8] placeholder-[#5e636e] focus:outline-none focus:border-white/[0.16]"
              />
            </div>
          )}
        </div>

        <div role="tablist" aria-label="知识库分类" className="flex items-center gap-6 text-[13px]">
          {[
            { id: 'manuals', label: '工具手册', icon: BookOpen },
            { id: 'modules', label: '模组知识', icon: Layers },
            { id: 'skills', label: 'Agent Skills', icon: Bot },
            { id: 'blueprint', label: '平台架构蓝图', icon: Compass }
          ].map(tab => {
            const Icon = tab.icon;
            const active = knowledgeSubTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                aria-selected={active}
                type="button"
                onClick={() => setKnowledgeSubTab(tab.id as any)}
                className={`pb-2.5 border-b-2 -mb-px flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'border-[#5e6ad2] text-[#f7f8f8] font-medium'
                    : 'border-transparent text-[#8a8f98] hover:text-[#d0d6e0]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content */}
      {knowledgeSubTab === 'blueprint' ? (
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
          <ArchitectureMap />
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto">
          <div className="max-w-[920px] mx-auto px-8 lg:px-14 py-9 space-y-6">
            {/* 1. Tool Manuals */}
            {knowledgeSubTab === 'manuals' && (
              <div className="divide-y divide-white/[0.06] border-y border-white/[0.06]">
                {tools
                  .filter(
                    t =>
                      !q ||
                      t.tool.toLowerCase().includes(q) ||
                      t.description.toLowerCase().includes(q) ||
                      t.domain.toLowerCase().includes(q)
                  )
                  .map(tool => (
                    <div
                      key={tool.tool}
                      className="py-4.5 px-2 -mx-2 rounded-[6px] hover:bg-white/[0.025] transition-colors flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                    >
                      <div className="space-y-1.5 min-w-0 flex-1">
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <span className="text-[14px] font-medium text-[#f7f8f8]">
                            {tool.tool}
                          </span>
                          <span className="text-[12px] font-mono text-[#8a8f98]">
                            {tool.version}
                          </span>
                          <span className="text-[12px] text-[#5e636e]">·</span>
                          <span className="text-[12px] font-mono text-[#8a8f98]">
                            {tool.os} · {tool.licenseType}
                          </span>
                        </div>
                        <p className="text-[13px] text-[#8a8f98] leading-relaxed">{tool.description}</p>
                        <div className="text-[12px] font-mono text-[#5e636e] truncate">
                          手册源：{tool.docs}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => openAiAssistant('shim', `基于 ${tool.tool} 手册提取 6-Hook 垫片`)}
                          className="px-2.5 py-1.5 rounded-[6px] text-[12px] text-[#8a8f98] hover:text-[#f7f8f8] hover:bg-white/[0.05] flex items-center gap-1.5 cursor-pointer transition-colors"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>AI 预览</span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            dispatchFromKnowledge(
                              `基于 ${tool.tool} (${tool.version}) 手册更新 6-Hook 微服务封装`,
                              `参考知识库文档 ${tool.docs}，核查输入参数与正则解析模式并验证沙箱测试。`,
                              'agent-shim-builder',
                              'service_edit'
                            )
                          }
                          className="px-3 py-1.5 rounded-[6px] bg-white/[0.05] hover:bg-white/[0.1] text-[12px] text-[#f7f8f8] flex items-center gap-1.5 cursor-pointer transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>派发 Shim-Agent</span>
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            )}

            {/* 2. Module Knowledge */}
            {knowledgeSubTab === 'modules' && (
              <div className="divide-y divide-white/[0.06] border-y border-white/[0.06]">
                {modules
                  .filter(
                    m =>
                      !q ||
                      m.id.toLowerCase().includes(q) ||
                      m.name.toLowerCase().includes(q) ||
                      m.domain.toLowerCase().includes(q)
                  )
                  .map(mod => (
                    <div
                      key={mod.id}
                      className="py-4.5 px-2 -mx-2 rounded-[6px] hover:bg-white/[0.025] transition-colors flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                    >
                      <div className="space-y-1.5 min-w-0 flex-1">
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <span className="text-[14px] font-medium text-[#f7f8f8]">
                            {mod.name}
                          </span>
                          <span className="font-mono text-[12px] text-[#8a8f98]">{mod.id}</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2.5 text-[12px] text-[#8a8f98]">
                          <span>{mod.domain}</span>
                          <span>·</span>
                          <span>网格：{mod.meshAsset.elementCount}</span>
                          <span>·</span>
                          <span>BaaS 隔离域：{mod.baasProject}</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px] text-[#5e636e] pt-0.5">
                          {mod.materials.map((mat, i) => (
                            <React.Fragment key={i}>
                              {i > 0 && <span aria-hidden="true">·</span>}
                              <span className="text-[#a0a6b2]">
                                {mat.component}: {mat.grade}
                              </span>
                            </React.Fragment>
                          ))}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedModuleId(mod.id);
                            setActiveTab('module-view');
                            setActiveNavId(`ws-mod-${mod.id}`);
                          }}
                          className="px-3 py-1.5 rounded-[6px] bg-white/[0.05] hover:bg-white/[0.1] text-[12px] text-[#f7f8f8] flex items-center gap-1.5 cursor-pointer transition-colors"
                        >
                          <span>打开模组工作区</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            )}

            {/* 3. Agent Skills */}
            {knowledgeSubTab === 'skills' && (
              <div className="divide-y divide-white/[0.06] border-y border-white/[0.06]">
                {agentSkills
                  .filter(
                    s =>
                      !q ||
                      s.name.toLowerCase().includes(q) ||
                      s.triggerDesc.toLowerCase().includes(q) ||
                      s.agentName.toLowerCase().includes(q)
                  )
                  .map(skill => {
                    const agent = digitalEmployees.find(a => a.id === skill.agentId);
                    return (
                      <div
                        key={skill.id}
                        className="py-5 px-2 -mx-2 rounded-[6px] hover:bg-white/[0.025] transition-colors flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                      >
                        <div className="space-y-1.5 min-w-0 flex-1">
                          <div className="flex items-center gap-2.5 flex-wrap">
                            <span className="text-[14px] font-medium text-[#f7f8f8]">
                              {skill.name}
                            </span>
                            <span className="text-[12px] text-[#8b95e8] font-mono">
                              · {agent?.name || skill.agentName}
                            </span>
                          </div>
                          <p className="text-[13px] text-[#8a8f98] leading-relaxed">{skill.triggerDesc}</p>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] font-mono text-[#5e636e] pt-0.5">
                            {skill.tags.map((tag, i) => (
                              <React.Fragment key={tag}>
                                {i > 0 && <span aria-hidden="true">·</span>}
                                <span className="text-[#8a8f98]">{tag}</span>
                              </React.Fragment>
                            ))}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            dispatchFromKnowledge(
                              skill.defaultTaskTitle,
                              `调用知识库技能 [${skill.id}] 执行：${skill.triggerDesc}`,
                              skill.agentId,
                              skill.category,
                              'DriveMotor-Model-800V'
                            )
                          }
                          className="px-3 py-1.5 rounded-[6px] bg-white/[0.05] hover:bg-white/[0.1] text-[12px] text-[#f7f8f8] flex items-center gap-1.5 cursor-pointer transition-colors shrink-0"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>使用技能派发任务</span>
                        </button>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
