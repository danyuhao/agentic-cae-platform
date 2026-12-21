import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import {
  Search,
  X,
  GitBranch,
  FolderKanban,
  FileCheck2,
  Server,
  ServerCog,
  ShieldAlert,
  PackageCheck,
  Compass,
  Zap,
  Play,
  Pause,
  RotateCcw,
  ShieldCheck,
  Radio,
  Sparkles,
  BookOpen,
  ArrowRight,
  Flame,
  Boxes,
  Cpu,
  Layers,
  Terminal,
  Inbox,
  ListTodo,
  Bot
} from 'lucide-react';

interface CommandItem {
  id: string;
  category: string;
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  hotkey?: string;
  action: () => void;
}

export const CommandPalette: React.FC = () => {
  const {
    isCommandPaletteOpen,
    setIsCommandPaletteOpen,
    setActiveTab,
    startSimulation,
    pauseSimulation,
    resetSimulation,
    isSimulating,
    pingAllTools,
    failClosedActive,
    setFailClosedActive,
    openAiAssistant,
    setSelectedWorkflow,
    workflows,
    setActiveNavId,
    setCapacitySubTab,
    setApisSubTab,
    setKnowledgeSubTab,
    setDocumentsSubTab
  } = useApp();

  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isCommandPaletteOpen) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isCommandPaletteOpen]);

  const commands: CommandItem[] = [
    // Navigation
    {
      id: 'nav-inbox',
      category: '页面跳转 (Navigation)',
      title: '收件箱 Inbox (Triage & Delivery)',
      subtitle: '待裁决提案 · PEP 越权告警 · 数字员工待验收交付',
      icon: Inbox,
      hotkey: '⌘1',
      action: () => {
        setActiveTab('inbox');
        setIsCommandPaletteOpen(false);
      }
    },
    {
      id: 'nav-my-issues',
      category: '页面跳转 (Navigation)',
      title: 'Issues (Task & Digital Employee)',
      subtitle: '任务分发队列 · 按状态与时间窗口筛选 · 详情内嵌执行进展',
      icon: ListTodo,
      hotkey: '⌘2',
      action: () => {
        setActiveTab('my-issues');
        setIsCommandPaletteOpen(false);
      }
    },
    {
      id: 'nav-agent-hub',
      category: '页面跳转 (Navigation)',
      title: '数字员工工坊 Agent Hub',
      subtitle: 'Intake · Shim · Workflow · Test · Review · Delivery 名册负载与委派',
      icon: Bot,
      hotkey: '⌘5',
      action: () => {
        setActiveTab('agent-hub');
        setIsCommandPaletteOpen(false);
      }
    },
    {
      id: 'nav-ws-overview',
      category: '页面跳转 (Navigation)',
      title: '工作空间 · 概览 Overview',
      subtitle: '当前空间简介 · 外部 API 与资源绑定 · 成员管理',
      icon: Layers,
      action: () => {
        setActiveTab('ws-overview');
        setActiveNavId('ws-overview');
        setIsCommandPaletteOpen(false);
      }
    },
    {
      id: 'nav-workflows',
      category: '页面跳转 (Navigation)',
      title: '工作空间 · 工作流编排与调测',
      subtitle: '建工作流并连接数据库快速验证收敛 · 写回结果',
      icon: GitBranch,
      hotkey: '⌘7',
      action: () => {
        setActiveTab('workflows');
        setActiveNavId('workflows');
        setIsCommandPaletteOpen(false);
      }
    },
    {
      id: 'nav-ws-functions',
      category: '页面跳转 (Navigation)',
      title: '工作空间 · 函数与轻量后端',
      subtitle: '工作区隔离的 Python Worker / WASM Edge / FastAPI Sidecar 函数',
      icon: Terminal,
      action: () => {
        setActiveTab('ws-functions');
        setActiveNavId('ws-functions');
        setIsCommandPaletteOpen(false);
      }
    },
    {
      id: 'nav-registry',
      category: '页面跳转 (Navigation)',
      title: '文档 Documents · APIs 静态接口文档',
      subtitle: '供 App 与 Agent 消费的工作流 / 微服务 / 函数静态契约文档',
      icon: FolderKanban,
      hotkey: '⌘4',
      action: () => {
        setApisSubTab('pivot');
        setDocumentsSubTab('apis');
        setActiveTab('documents');
        setActiveNavId('documents');
        setIsCommandPaletteOpen(false);
      }
    },
    {
      id: 'nav-knowledge',
      category: '页面跳转 (Navigation)',
      title: '文档 Documents · 工具手册与开发知识',
      subtitle: '工具手册 · 模组边界规范 · 数字员工 Skills · C4 蓝图',
      icon: Compass,
      action: () => {
        setKnowledgeSubTab('manuals');
        setDocumentsSubTab('manuals');
        setActiveTab('documents');
        setActiveNavId('documents');
        setIsCommandPaletteOpen(false);
      }
    },
    {
      id: 'nav-uxkb',
      category: '页面跳转 (Navigation)',
      title: '文档 Documents · 设计知识库 UI/UX',
      subtitle: '八分类知识体系 · 三流程（自查 / 学习路径 / 设计顺序）· 平台实践案例互链',
      icon: Compass,
      action: () => {
        setDocumentsSubTab('uxkb');
        setActiveTab('documents');
        setActiveNavId('documents');
        setIsCommandPaletteOpen(false);
      }
    },
    {
      id: 'nav-lifecycle',
      category: '页面跳转 (Navigation)',
      title: '代码检视 Reviews (Git Reviews)',
      subtitle: '数字员工 Git PR 同步 · Diff 检视 · 门禁校验 · 合并发布',
      icon: PackageCheck,
      hotkey: '⌘3',
      action: () => {
        setActiveTab('service-lifecycle');
        setActiveNavId('service-lifecycle');
        setIsCommandPaletteOpen(false);
      }
    },
    {
      id: 'nav-ops-tasks',
      category: '页面跳转 (Navigation)',
      title: '视图 · 任务视图',
      subtitle: 'Temporal Durable 运行中与排队仿真实时作业队列',
      icon: ServerCog,
      hotkey: '⌘6',
      action: () => {
        setCapacitySubTab('tasks');
        setActiveTab('capacity');
        setActiveNavId('ops-capacity');
        setIsCommandPaletteOpen(false);
      }
    },
    {
      id: 'nav-mesh',
      category: '页面跳转 (Navigation)',
      title: '视图 · 审计视图',
      subtitle: 'OTel 运行日志 · 工具网格延迟 · PEP 拦截与 Fail-Closed',
      icon: ShieldAlert,
      hotkey: '⌘8',
      action: () => {
        setActiveTab('mesh-security');
        setActiveNavId('ops-mesh');
        setIsCommandPaletteOpen(false);
      }
    },
    {
      id: 'nav-hosts',
      category: '页面跳转 (Navigation)',
      title: '视图 · 主机视图',
      subtitle: '宿主机部署：OS · 已部署软件 · CPU/内存占用与余量',
      icon: Server,
      hotkey: '⌘9',
      action: () => {
        setActiveTab('hosts');
        setActiveNavId('ops-hosts');
        setIsCommandPaletteOpen(false);
      }
    },
    {
      id: 'nav-provision',
      category: '页面跳转 (Navigation)',
      title: '工具供应接入与主机注册 (Ops 看板)',
      subtitle: '求解器手册登记 · 算力宿主机上线与 License 账本配置',
      icon: Cpu,
      action: () => {
        setActiveTab('provision');
        setActiveNavId('ops-provision');
        setIsCommandPaletteOpen(false);
      }
    },
    {
      id: 'nav-arch',
      category: '页面跳转 (Navigation)',
      title: '文档 Documents · 平台架构与 ADR 蓝图',
      subtitle: 'C4 蓝图 · 用户旅程向导 · 架构决策记录',
      icon: Compass,
      action: () => {
        setDocumentsSubTab('arch');
        setActiveTab('documents');
        setActiveNavId('documents');
        setIsCommandPaletteOpen(false);
      }
    },

    // Solvers in Registry
    {
      id: 'solver-maxwell',
      category: 'CAE 解算器与工具手册 (Solvers)',
      title: 'ANSYS Maxwell 2024 R1 (电磁场求解器)',
      subtitle: '电磁损耗密度 P_loss, B-H 饱和曲线, 麦克斯韦应力张量',
      icon: Zap,
      action: () => {
        setActiveTab('registry');
        setIsCommandPaletteOpen(false);
      }
    },
    {
      id: 'solver-fluent',
      category: 'CAE 解算器与工具手册 (Solvers)',
      title: 'ANSYS Fluent 2024 R1 (热流体 CFD)',
      subtitle: '共轭传热 CHT, 流固耦合, 冷却油流道压力降 ΔP',
      icon: Flame,
      action: () => {
        setActiveTab('registry');
        setIsCommandPaletteOpen(false);
      }
    },
    {
      id: 'solver-abaqus',
      category: 'CAE 解算器与工具手册 (Solvers)',
      title: 'Dassault Abaqus Standard (非线性结构力学)',
      subtitle: '过盈配合应力, 离心力形变, 热应变耦合分析',
      icon: Boxes,
      action: () => {
        setActiveTab('registry');
        setIsCommandPaletteOpen(false);
      }
    },
    {
      id: 'solver-openfoam',
      category: 'CAE 解算器与工具手册 (Solvers)',
      title: 'OpenFOAM v2312 (开源 CFD 极简示范)',
      subtitle: 'simpleFoam / chtMultiRegionFoam 容器化解算',
      icon: Terminal,
      action: () => {
        setActiveTab('registry');
        setIsCommandPaletteOpen(false);
      }
    },

    // Simulation Controls
    {
      id: 'sim-run',
      category: '仿真流程控制 (Simulation)',
      title: isSimulating ? '暂停当前仿真 (保存 Checkpoint)' : '启动多物理场耦合仿真 (Run Workflow)',
      subtitle: 'Temporal 驱动 Maxwell ➔ Fluent ➔ Abaqus 闭环收敛',
      icon: isSimulating ? Pause : Play,
      hotkey: 'Space',
      action: () => {
        if (isSimulating) {
          pauseSimulation();
        } else {
          startSimulation();
        }
        setIsCommandPaletteOpen(false);
      }
    },
    {
      id: 'sim-reset',
      category: '仿真流程控制 (Simulation)',
      title: '重置仿真执行实例 (Reset Execution)',
      subtitle: '清理中间 Checkpoint 并将步数重置至 Step 0',
      icon: RotateCcw,
      action: () => {
        resetSimulation();
        setIsCommandPaletteOpen(false);
      }
    },
    {
      id: 'sim-wf-switch',
      category: '仿真流程控制 (Simulation)',
      title: '加载示例：动力电池液冷板热流耦合流',
      subtitle: 'Fluent CHT 求解流道压降与电芯最高温度分布',
      icon: Layers,
      action: () => {
        const wf = workflows.find(w => w.id === 'wf-battery-pack-thermal') || workflows[1];
        if (wf) setSelectedWorkflow(wf);
        setActiveTab('workflows');
        setIsCommandPaletteOpen(false);
      }
    },

    // Governance & Diagnostics
    {
      id: 'gov-ping-all',
      category: '安全与治理操作 (Governance)',
      title: '全局工具健康心跳探测 (Ping All Connected Tools)',
      subtitle: '向 Maxwell、Fluent、Abaqus 等所有连通工具发送高频探针',
      icon: Radio,
      action: () => {
        pingAllTools();
        setIsCommandPaletteOpen(false);
      }
    },
    {
      id: 'gov-fail-closed',
      category: '安全与治理操作 (Governance)',
      title: failClosedActive ? '恢复 PDP 正常裁决 (ReBAC 模式)' : '模拟 PDP 鉴权熔断 (启用 Fail-Closed 降级)',
      subtitle: '零信任安全验证：当策略裁决点离线时，所有工具调用坚决拒绝',
      icon: ShieldCheck,
      action: () => {
        setFailClosedActive(prev => !prev);
        setIsCommandPaletteOpen(false);
      }
    },
    {
      id: 'gov-ai-assistant',
      category: '安全与治理操作 (Governance)',
      title: '开启 CAE 架构协同助手 (AI Co-pilot)',
      subtitle: '支持 6-Hook 垫片代码生成、DSL 耦合流生成与工况诊断',
      icon: Sparkles,
      action: () => {
        openAiAssistant('chat');
        setIsCommandPaletteOpen(false);
      }
    }
  ];

  const filteredCommands = commands.filter(cmd => {
    if (!query.trim()) return true;
    const lower = query.toLowerCase();
    return (
      cmd.title.toLowerCase().includes(lower) ||
      cmd.subtitle.toLowerCase().includes(lower) ||
      cmd.category.toLowerCase().includes(lower) ||
      cmd.id.toLowerCase().includes(lower)
    );
  });

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => (prev < filteredCommands.length - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => (prev > 0 ? prev - 1 : filteredCommands.length - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredCommands[selectedIndex]) {
        filteredCommands[selectedIndex].action();
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setIsCommandPaletteOpen(false);
    }
  };

  if (!isCommandPaletteOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-start justify-center pt-24 px-4 select-none animate-in fade-in duration-100"
      onClick={() => setIsCommandPaletteOpen(false)}
    >
      <div
        className="w-full max-w-xl bg-[#0f1013] border border-white/[0.1] rounded-xl shadow-[0_20px_50px_rgba(0,0,0,0.8),0_0_0_1px_rgba(255,255,255,0.06)] overflow-hidden flex flex-col max-h-[70vh]"
        onClick={e => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        {/* Search Header */}
        <div className="flex items-center px-4 py-3 border-b border-white/[0.08] gap-3 bg-[#131418]">
          <Search className="w-4 h-4 text-white/40 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={e => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder="Type a command or search (e.g. Maxwell, 仿真, Ping, ⌘1)..."
            className="flex-1 bg-transparent text-[15px] text-white placeholder-white/40 focus:outline-none"
          />
          <button
            onClick={() => setIsCommandPaletteOpen(false)}
            className="text-white/40 hover:text-white/80 p-1 rounded-md hover:bg-white/[0.06] transition-colors"
          >
            <span className="linear-kbd text-[9px]">ESC</span>
          </button>
        </div>

        {/* Results List */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {filteredCommands.length === 0 ? (
            <div className="py-12 text-center text-[15px] text-white/40">
              No matching actions or tools found for "{query}"
            </div>
          ) : (
            filteredCommands.map((cmd, idx) => {
              const Icon = cmd.icon;
              const isSelected = idx === selectedIndex;

              return (
                <div
                  key={cmd.id}
                  onClick={() => cmd.action()}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`flex items-center justify-between px-3 py-2.5 rounded-lg cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-[#5e6ad2] text-white shadow-sm'
                      : 'text-white/80 hover:bg-white/[0.035]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0 pr-2">
                    <div
                      className={`p-1.5 rounded-md shrink-0 ${
                        isSelected
                          ? 'bg-white/20 text-white'
                          : 'bg-white/[0.05] text-white/60 border border-white/[0.06]'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="truncate">
                      <div className="text-xs font-medium truncate flex items-center gap-2">
                        <span>{cmd.title}</span>
                      </div>
                      <div
                        className={`text-[11px] truncate ${
                          isSelected ? 'text-white/80' : 'text-white/40'
                        }`}
                      >
                        {cmd.subtitle}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {cmd.hotkey && (
                      <span
                        className={`text-[11px] font-mono px-1.5 py-0.5 rounded ${
                          isSelected
                            ? 'bg-white/20 text-white border border-white/30'
                            : 'bg-white/[0.06] text-white/50 border border-white/[0.08]'
                        }`}
                      >
                        {cmd.hotkey}
                      </span>
                    )}
                    {isSelected && (
                      <ArrowRight className="w-3.5 h-3.5 text-white/80 shrink-0" />
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Linear-style Footer */}
        <div className="px-4 py-2 border-t border-white/[0.06] bg-[#0c0d10] flex items-center justify-between text-[11px] text-white/40">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <span className="linear-kbd">↑</span>
              <span className="linear-kbd">↓</span>
              <span>to navigate</span>
            </span>
            <span className="flex items-center gap-1">
              <span className="linear-kbd">↵</span>
              <span>to select</span>
            </span>
            <span className="flex items-center gap-1">
              <span className="linear-kbd">esc</span>
              <span>to dismiss</span>
            </span>
          </div>
          <span className="font-mono text-[11px] text-white/30">Apex Command ⌘K</span>
        </div>
      </div>
    </div>
  );
};
