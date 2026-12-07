import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  Activity,
  BookOpen,
  Bot,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Code2,
  Compass,
  Database,
  FileText,
  FolderKanban,
  GitBranch,
  GitPullRequest,
  Globe,
  Home,
  Inbox,
  Layers,
  ListTodo,
  MoreHorizontal,
  Plus,
  Search,
  Settings,
  ShieldAlert,
  SquarePen,
  Users,
  Wrench
} from 'lucide-react';

export const Sidebar: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    proposals,
    auditLogs,
    digitalTasks,
    setSelectedModuleId,
    setSelectedWorkflow,
    setSelectedTaskId,
    sidebarMode,
    setSidebarMode,
    activeNavId,
    setActiveNavId,
    setApisSubTab,
    setKnowledgeSubTab,
    setCapacitySubTab,
    setIsCommandPaletteOpen,
    workspaces,
    currentWorkspace,
    workspaceModules,
    workspaceWorkflows,
    workspaceFunctions,
    workspaceExternalApis,
    tools,
    switchWorkspace,
    setWorkspaceModalMode,
    gitPrs
  } = useApp();

  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({
    'ws-data': true
  });
  const [settingsSearch, setSettingsSearch] = useState('');
  const [isWorkspaceMenuOpen, setIsWorkspaceMenuOpen] = useState(false);
  const [opsMoreRect, setOpsMoreRect] = useState<{ top: number; left: number } | null>(null);
  const wsMenuRef = useRef<HTMLDivElement | null>(null);
  const opsMoreRef = useRef<HTMLDivElement | null>(null);
  const opsMoreTriggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!isWorkspaceMenuOpen && !opsMoreRect) return;
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (isWorkspaceMenuOpen && wsMenuRef.current && !wsMenuRef.current.contains(target)) {
        setIsWorkspaceMenuOpen(false);
      }
      if (
        opsMoreRect &&
        opsMoreRef.current &&
        !opsMoreRef.current.contains(target) &&
        opsMoreTriggerRef.current &&
        !opsMoreTriggerRef.current.contains(target)
      ) {
        setOpsMoreRect(null);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsWorkspaceMenuOpen(false);
        setOpsMoreRect(null);
      }
    };
    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isWorkspaceMenuOpen, opsMoreRect]);

  const toggleOpsMore = () => {
    if (opsMoreRect) {
      setOpsMoreRect(null);
      return;
    }
    const rect = opsMoreTriggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const maxTop = typeof window !== 'undefined' ? window.innerHeight - 240 : rect.top;
    setOpsMoreRect({
      top: Math.max(12, Math.min(rect.top - 6, maxTop)),
      left: rect.right + 8
    });
  };



  const pendingPrCount = gitPrs.filter(p => p.status === 'pending_review').length;
  const pendingProposalsCount = proposals.filter(p => p.status === 'pending_review').length;
  const recentDeniesCount = auditLogs.filter(l => l.decision === 'DENY').length;
  const inboxBadgeCount =
    pendingPrCount +
    pendingProposalsCount +
    recentDeniesCount +
    digitalTasks.filter(t => t.status === 'in_review').length;
  const activeIssuesCount = digitalTasks.filter(
    t => t.status === 'in_progress' || t.status === 'backlog'
  ).length;

  const toggleGroup = (key: string) => {
    setCollapsedGroups(prev => ({ ...prev, [key]: !prev[key] }));
  };

  // Unified Linear nav row renderer:
  // - All rows share identical 14px type, h-8 height, muted #8a8f98 inactive color
  // - STRICTLY single-button highlight: only highlights when activeNavId === navKey (after user click)
  const renderNavRow = ({
    navKey,
    label,
    icon: Icon,
    count,
    dot,
    onClick,
    indented = false,
    trailing
  }: {
    navKey: string;
    label: string;
    icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
    count?: number;
    dot?: boolean;
    onClick: () => void;
    indented?: boolean;
    trailing?: React.ReactNode;
  }) => {
    const isActive = activeNavId === navKey;

    return (
      <button
        key={navKey}
        type="button"
        onClick={onClick}
        className={`w-full h-8 ${
          indented ? 'pl-6 pr-2' : 'px-2'
        } rounded-[6px] flex items-center justify-between text-left transition-colors duration-75 focus:outline-none focus-visible:ring-1 focus-visible:ring-white/25 cursor-pointer group ${
          isActive
            ? 'bg-white/[0.08] text-[#f7f8f8]'
            : 'text-[#8a8f98] hover:bg-white/[0.045] hover:text-[#f7f8f8]'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0 pr-1">
          <Icon
            strokeWidth={1.5}
            className={`w-4 h-4 shrink-0 transition-colors ${
              isActive
                ? 'text-[#f7f8f8]'
                : 'text-[#8a8f98] group-hover:text-[#f7f8f8]'
            }`}
          />
          <span
            className={`text-[14px] truncate ${
              isActive ? 'font-medium text-[#f7f8f8]' : 'font-normal'
            }`}
          >
            {label}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {count !== undefined && count > 0 && (
            <span className="text-[12px] font-mono tabular-nums text-[#8a8f98]">
              {count}
            </span>
          )}
          {dot && <span className="w-1.5 h-1.5 rounded-full bg-[#8a8f98]" />}
          {trailing}
        </div>
      </button>
    );
  };

  // =========================================================================
  // SETTINGS CONTEXTUAL SUB-SIDEBAR
  // =========================================================================
  const settingsGroups = useMemo(
    () => [
      {
        title: '算力与工具供应',
        items: [
          {
            navKey: 'settings-provision',
            tabId: 'provision',
            label: '工具供应与主机',
            icon: Wrench
          }
        ]
      },
      {
        title: '数据与底座',
        items: [
          {
            navKey: 'settings-database',
            tabId: 'database',
            label: '元数据与磐石 BaaS SQL',
            icon: Database
          }
        ]
      },
      {
        title: '规范与架构',
        items: [
          {
            navKey: 'settings-arch',
            tabId: 'architecture',
            label: '平台架构与 ADR 蓝图',
            icon: Compass
          }
        ]
      }
    ],
    []
  );

  if (sidebarMode === 'settings') {
    const q = settingsSearch.trim().toLowerCase();
    const filteredGroups = settingsGroups
      .map(group => ({
        ...group,
        items: group.items.filter(
          item =>
            !q ||
            item.label.toLowerCase().includes(q) ||
            group.title.toLowerCase().includes(q) ||
            item.tabId.toLowerCase().includes(q)
        )
      }))
      .filter(group => group.items.length > 0);

    return (
      <aside
        aria-label="平台基础配置导航"
        className="w-[244px] bg-[#0d0e10] flex flex-col justify-between shrink-0 select-none px-3 py-3"
      >
        <div className="space-y-4">
          <button
            type="button"
            onClick={() => {
              setSidebarMode('main');
              if (['database', 'architecture', 'provision'].includes(activeTab)) {
                setActiveTab('inbox');
                setActiveNavId('inbox');
              }
            }}
            className="w-full h-8 px-2 rounded-[6px] flex items-center gap-2 text-[14px] text-[#8a8f98] hover:text-[#f7f8f8] hover:bg-white/[0.045] transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4 shrink-0" strokeWidth={1.6} />
            <span className="font-normal">返回工作台</span>
          </button>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#5e636e] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={settingsSearch}
              onChange={e => setSettingsSearch(e.target.value)}
              placeholder="Search settings..."
              aria-label="搜索设置项"
              className="w-full bg-[#15161a] border border-white/[0.08] rounded-[6px] pl-8 pr-2.5 py-1.5 text-[13px] text-[#f7f8f8] placeholder-[#5e636e] focus:outline-none focus:border-white/[0.16]"
            />
          </div>

          <nav aria-label="设置分组导航" className="space-y-5 pt-1">
            {filteredGroups.length === 0 ? (
              <div className="px-2 py-4 text-[13px] text-[#5e636e]">未找到匹配配置项</div>
            ) : (
              filteredGroups.map(group => (
                <div key={group.title} className="space-y-1">
                  <div className="px-2 py-1 text-[12px] font-medium text-[#5e636e]">
                    {group.title}
                  </div>
                  <div className="space-y-0.5">
                    {group.items.map(item =>
                      renderNavRow({
                        navKey: item.navKey,
                        label: item.label,
                        icon: item.icon,
                        onClick: () => {
                          setActiveNavId(item.navKey);
                          setActiveTab(item.tabId);
                        }
                      })
                    )}
                  </div>
                </div>
              ))
            )}
          </nav>
        </div>

        <div className="px-2 py-1.5 text-[12px] text-[#5e636e]">
          {currentWorkspace.name} · Apex CAE
        </div>
      </aside>
    );
  }

  const personalWorkspaces = workspaces.filter(w => w.kind === 'personal');
  const teamWorkspaces = workspaces.filter(w => w.kind === 'team');

  // =========================================================================
  // MAIN WORKSPACE SIDEBAR
  // =========================================================================
  return (
    <aside className="w-[244px] bg-[#0d0e10] flex flex-col justify-between shrink-0 select-none px-3 py-2.5 overflow-y-auto">
      <div>
        {/* Workspace Switcher Header */}
        <div ref={wsMenuRef} className="relative flex items-center justify-between px-1 py-0.5 mb-2">
          <button
            type="button"
            aria-expanded={isWorkspaceMenuOpen}
            aria-haspopup="menu"
            aria-label="切换工作区 Workspace"
            onClick={() => setIsWorkspaceMenuOpen(prev => !prev)}
            className="flex items-center gap-2 px-1 py-1 rounded-[6px] hover:bg-white/[0.045] transition-colors cursor-pointer min-w-0 flex-1 mr-1"
          >
            <div
              className="w-5 h-5 rounded-[5px] flex items-center justify-center text-[10px] font-medium text-white shrink-0"
              style={{ backgroundColor: currentWorkspace.accentColor }}
            >
              {currentWorkspace.shortCode}
            </div>
            <span className="text-[14px] font-medium text-[#d0d6e0] hover:text-[#f7f8f8] tracking-tight truncate">
              {currentWorkspace.name}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-[#8a8f98] shrink-0" />
          </button>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setIsCommandPaletteOpen(true)}
              title="搜索或跳转 (⌘K)"
              aria-label="搜索或跳转"
              className="w-7 h-7 rounded-[6px] flex items-center justify-center text-[#8a8f98] hover:text-[#f7f8f8] hover:bg-white/[0.05] transition-colors cursor-pointer"
            >
              <Search className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedTaskId(null);
                setActiveTab('my-issues');
                setActiveNavId('my-issues');
              }}
              title="查看或分发任务"
              aria-label="查看或分发任务"
              className="w-7 h-7 rounded-full bg-white/[0.06] border border-white/[0.08] flex items-center justify-center text-[#8a8f98] hover:text-[#f7f8f8] hover:bg-white/[0.1] transition-colors cursor-pointer"
            >
              <SquarePen className="w-3.5 h-3.5" />
            </button>
          </div>

          {isWorkspaceMenuOpen && (
            <div
              role="menu"
              aria-label="工作区列表"
              className="absolute left-0 top-10 w-[236px] z-40 bg-[#15161a] border border-white/[0.1] rounded-[8px] shadow-2xl py-1.5 text-[13px]"
            >
              <div className="px-3 py-1 text-[11px] font-medium text-[#5e636e]">
                个人空间 Personal
              </div>
              {personalWorkspaces.map(ws => (
                <button
                  key={ws.id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={ws.id === currentWorkspace.id}
                  onClick={() => {
                    switchWorkspace(ws.id);
                    setIsWorkspaceMenuOpen(false);
                  }}
                  className="w-full px-3 py-1.5 flex items-center justify-between text-left hover:bg-white/[0.05] text-[#d0d6e0] hover:text-[#f7f8f8] cursor-pointer"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-4 h-4 rounded-[4px] flex items-center justify-center text-[9px] font-medium text-white shrink-0"
                      style={{ backgroundColor: ws.accentColor }}
                    >
                      {ws.shortCode}
                    </span>
                    <span className="truncate">{ws.name}</span>
                  </div>
                  {ws.id === currentWorkspace.id && (
                    <Check className="w-3.5 h-3.5 text-[#f7f8f8] shrink-0" />
                  )}
                </button>
              ))}

              <div className="px-3 pt-2 pb-1 text-[11px] font-medium text-[#5e636e] border-t border-white/[0.06] mt-1">
                团队空间 Teams
              </div>
              {teamWorkspaces.map(ws => (
                <button
                  key={ws.id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={ws.id === currentWorkspace.id}
                  onClick={() => {
                    switchWorkspace(ws.id);
                    setIsWorkspaceMenuOpen(false);
                  }}
                  className="w-full px-3 py-1.5 flex items-center justify-between text-left hover:bg-white/[0.05] text-[#d0d6e0] hover:text-[#f7f8f8] cursor-pointer"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-4 h-4 rounded-[4px] flex items-center justify-center text-[9px] font-medium text-white shrink-0"
                      style={{ backgroundColor: ws.accentColor }}
                    >
                      {ws.shortCode}
                    </span>
                    <span className="truncate">{ws.name}</span>
                  </div>
                  {ws.id === currentWorkspace.id && (
                    <Check className="w-3.5 h-3.5 text-[#f7f8f8] shrink-0" />
                  )}
                </button>
              ))}

              <div className="border-t border-white/[0.06] mt-1.5 pt-1 space-y-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setIsWorkspaceMenuOpen(false);
                    setWorkspaceModalMode('create-ws');
                  }}
                  className="w-full px-3 py-1.5 flex items-center gap-2 text-left text-[#8a8f98] hover:text-[#f7f8f8] hover:bg-white/[0.05] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>新建团队 Workspace</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsWorkspaceMenuOpen(false);
                    setWorkspaceModalMode('invite');
                  }}
                  className="w-full px-3 py-1.5 flex items-center gap-2 text-left text-[#8a8f98] hover:text-[#f7f8f8] hover:bg-white/[0.05] cursor-pointer"
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>团队成员管理</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsWorkspaceMenuOpen(false);
                    setWorkspaceModalMode('database');
                  }}
                  className="w-full px-3 py-1.5 flex items-center gap-2 text-left text-[#8a8f98] hover:text-[#f7f8f8] hover:bg-white/[0.05] cursor-pointer"
                >
                  <Database className="w-3.5 h-3.5" />
                  <span>连接工作区数据库</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Navigation: Unified 14px sizing, zero permanent bright items, single-button active highlight */}
        <nav aria-label="主导航" className="space-y-2.5">
          {/* 1. Primary Work Queue + Documents + Digital Employees */}
          <div className="space-y-0.5">
            {renderNavRow({
              navKey: 'inbox',
              label: '收件箱 Inbox',
              icon: Inbox,
              count: inboxBadgeCount,
              onClick: () => {
                setActiveNavId('inbox');
                setActiveTab('inbox');
              }
            })}
            {renderNavRow({
              navKey: 'my-issues',
              label: '我的任务 My Issues',
              icon: ListTodo,
              count: activeIssuesCount,
              onClick: () => {
                setSelectedTaskId(null);
                setActiveNavId('my-issues');
                setActiveTab('my-issues');
              }
            })}
            {renderNavRow({
              navKey: 'service-lifecycle',
              label: '代码检视 Reviews',
              icon: GitPullRequest,
              count: pendingPrCount > 0 ? pendingPrCount : undefined,
              onClick: () => {
                setActiveNavId('service-lifecycle');
                setActiveTab('service-lifecycle');
              }
            })}

            {/* Documents Parent Directory (Above Digital Employee) */}
            <div className="space-y-0.5">
              <button
                type="button"
                onClick={() => toggleGroup('docs')}
                aria-expanded={!collapsedGroups['docs']}
                className="w-full h-8 px-2 rounded-[6px] flex items-center justify-between text-[14px] font-normal text-[#8a8f98] hover:bg-white/[0.045] hover:text-[#f7f8f8] transition-colors cursor-pointer group"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <FileText
                    className="w-4 h-4 text-[#8a8f98] group-hover:text-[#f7f8f8] shrink-0 transition-colors"
                    strokeWidth={1.5}
                  />
                  <span className="truncate">文档 Documents</span>
                </div>
                <span
                  className={`text-[10px] text-[#5e636e] transition-transform inline-block ${
                    collapsedGroups['docs'] ? '-rotate-90' : ''
                  }`}
                >
                  ▾
                </span>
              </button>

              {!collapsedGroups['docs'] && (
                <div className="space-y-0.5">
                  {renderNavRow({
                    navKey: 'apis',
                    label: 'APIs',
                    icon: FolderKanban,
                    indented: true,
                    onClick: () => {
                      setApisSubTab('pivot');
                      setActiveNavId('apis');
                      setActiveTab('registry');
                    }
                  })}
                  {renderNavRow({
                    navKey: 'docs-manuals',
                    label: '工具手册与开发知识',
                    icon: BookOpen,
                    indented: true,
                    onClick: () => {
                      setKnowledgeSubTab('manuals');
                      setActiveNavId('docs-manuals');
                      setActiveTab('knowledge');
                    }
                  })}
                  {renderNavRow({
                    navKey: 'docs-skills',
                    label: '模组规范与技能',
                    icon: Compass,
                    indented: true,
                    onClick: () => {
                      setKnowledgeSubTab('skills');
                      setActiveNavId('docs-skills');
                      setActiveTab('knowledge');
                    }
                  })}
                </div>
              )}
            </div>

            {renderNavRow({
              navKey: 'agent-hub',
              label: '数字员工 Agent',
              icon: Bot,
              onClick: () => {
                setActiveNavId('agent-hub');
                setActiveTab('agent-hub');
              }
            })}
          </div>

          {/* 2. Views (Task View, Audit View, More) */}
          <div className="space-y-0.5">
            <button
              type="button"
              onClick={() => toggleGroup('operations')}
              aria-expanded={!collapsedGroups['operations']}
              className="w-full px-2 py-1 flex items-center gap-1.5 text-[12px] font-medium text-[#5e636e] hover:text-[#8a8f98] transition-colors cursor-pointer"
            >
              <span>视图 Views</span>
              <span
                className={`text-[10px] transition-transform inline-block ${
                  collapsedGroups['operations'] ? '-rotate-90' : ''
                }`}
              >
                ▾
              </span>
            </button>

            {!collapsedGroups['operations'] && (
              <div className="space-y-0.5">
                {renderNavRow({
                  navKey: 'ops-tasks',
                  label: '任务视图',
                  icon: Activity,
                  onClick: () => {
                    setCapacitySubTab('tasks');
                    setActiveNavId('ops-tasks');
                    setActiveTab('capacity');
                  }
                })}
                {renderNavRow({
                  navKey: 'ops-audit',
                  label: '审计视图',
                  icon: ShieldAlert,
                  dot: recentDeniesCount > 0,
                  onClick: () => {
                    setActiveNavId('ops-audit');
                    setActiveTab('mesh-security');
                  }
                })}
                <button
                  ref={opsMoreTriggerRef}
                  type="button"
                  onClick={toggleOpsMore}
                  aria-expanded={Boolean(opsMoreRect)}
                  aria-haspopup="menu"
                  className={`w-full h-8 px-2 rounded-[6px] flex items-center justify-between text-[14px] font-normal transition-colors cursor-pointer group ${
                    opsMoreRect || activeNavId === 'ops-more'
                      ? 'bg-white/[0.08] text-[#f7f8f8]'
                      : 'text-[#8a8f98] hover:bg-white/[0.045] hover:text-[#f7f8f8]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <MoreHorizontal
                      className={`w-4 h-4 shrink-0 transition-colors ${
                        opsMoreRect || activeNavId === 'ops-more'
                          ? 'text-[#f7f8f8]'
                          : 'text-[#8a8f98] group-hover:text-[#f7f8f8]'
                      }`}
                      strokeWidth={1.5}
                    />
                    <span className="truncate">更多 More</span>
                  </div>
                  <ChevronRight className="w-3.5 h-3.5 text-[#5e636e] shrink-0" />
                </button>
              </div>
            )}
          </div>

          {/* 3. Workspace Overview, Workflows, Data, Functions & Bound Resources */}
          <div className="space-y-0.5">
            <div className="flex items-center justify-between px-2 py-1">
              <button
                type="button"
                onClick={() => toggleGroup('workspace-section')}
                aria-expanded={!collapsedGroups['workspace-section']}
                className="flex items-center gap-1.5 text-[12px] font-medium text-[#5e636e] hover:text-[#8a8f98] transition-colors cursor-pointer"
              >
                <span>工作空间 Workspace</span>
                <span
                  className={`text-[10px] transition-transform inline-block ${
                    collapsedGroups['workspace-section'] ? '-rotate-90' : ''
                  }`}
                >
                  ▾
                </span>
              </button>
              <button
                type="button"
                onClick={() => setWorkspaceModalMode('create-ws')}
                aria-label="新建团队 Workspace"
                title="新建团队 Workspace"
                className="w-5 h-5 rounded-[4px] flex items-center justify-center text-[#5e636e] hover:text-[#f7f8f8] hover:bg-white/[0.06] transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            {!collapsedGroups['workspace-section'] && (
              <div className="space-y-0.5">
                {renderNavRow({
                  navKey: 'ws-overview',
                  label: '概览 Overview',
                  icon: Home,
                  onClick: () => {
                    setActiveNavId('ws-overview');
                    setActiveTab('ws-overview');
                  }
                })}

                {/* Workspace-isolated Workflows */}
                {renderNavRow({
                  navKey: 'workflows',
                  label: '工作流编排与调测',
                  icon: GitBranch,
                  onClick: () => {
                    setActiveNavId('workflows');
                    setActiveTab('workflows');
                  }
                })}

                {/* Workspace-isolated Datasets & Scoped Workflows */}
                <div className="space-y-0.5">
                  <button
                    type="button"
                    onClick={() => toggleGroup('ws-data')}
                    aria-expanded={!collapsedGroups['ws-data']}
                    className="w-full h-8 px-2 rounded-[6px] flex items-center justify-between text-[14px] font-normal text-[#8a8f98] hover:bg-white/[0.045] hover:text-[#f7f8f8] transition-colors cursor-pointer group"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Layers
                        className="w-4 h-4 text-[#8a8f98] group-hover:text-[#f7f8f8] shrink-0 transition-colors"
                        strokeWidth={1.5}
                      />
                      <span className="truncate">
                        数据 ({workspaceModules.length})
                      </span>
                    </div>
                    <span
                      className={`text-[10px] text-[#5e636e] transition-transform inline-block ${
                        collapsedGroups['ws-data'] ? '-rotate-90' : ''
                      }`}
                    >
                      ▾
                    </span>
                  </button>

                  {!collapsedGroups['ws-data'] && (
                    <div className="space-y-0.5">
                      {workspaceModules.map(mod =>
                        renderNavRow({
                          navKey: `ws-mod-${mod.id}`,
                          label: mod.id.replace('-Model', ''),
                          icon: Layers,
                          indented: true,
                          onClick: () => {
                            setSelectedModuleId(mod.id);
                            setActiveNavId(`ws-mod-${mod.id}`);
                            setActiveTab('module-view');
                          }
                        })
                      )}
                      {workspaceWorkflows.map(wf =>
                        renderNavRow({
                          navKey: `ws-wf-${wf.id}`,
                          label: wf.name.split(' (')[0],
                          icon: GitBranch,
                          indented: true,
                          onClick: () => {
                            setSelectedWorkflow(wf);
                            setActiveNavId(`ws-wf-${wf.id}`);
                            setActiveTab('workflows');
                          }
                        })
                      )}
                    </div>
                  )}
                </div>

                {/* Workspace-isolated Lightweight Functions / Backends */}
                {renderNavRow({
                  navKey: 'ws-functions',
                  label: '函数',
                  icon: Code2,
                  count: workspaceFunctions.length,
                  onClick: () => {
                    setActiveNavId('ws-functions');
                    setActiveTab('ws-functions');
                  }
                })}

                {renderNavRow({
                  navKey: 'ws-db',
                  label: '连接的数据库',
                  icon: Database,
                  onClick: () => {
                    setWorkspaceModalMode('database');
                  }
                })}
                {renderNavRow({
                  navKey: 'ws-git',
                  label: '关联的代码仓',
                  icon: GitBranch,
                  onClick: () => {
                    setWorkspaceModalMode('git');
                  }
                })}
                {renderNavRow({
                  navKey: 'ws-external-api',
                  label: '外部 API',
                  icon: Globe,
                  count: workspaceExternalApis.length,
                  onClick: () => {
                    setWorkspaceModalMode('external-api');
                  }
                })}
              </div>
            )}
          </div>
        </nav>
        {/* Level-3 Floating Popover Menu for Operations -> More (Tool Provisioning, BaaS SQL, ADR) */}
        {opsMoreRect && (
          <div
            ref={opsMoreRef}
            role="menu"
            aria-label="更多运维与平台接入"
            style={{ top: `${opsMoreRect.top}px`, left: `${opsMoreRect.left}px` }}
            className="fixed w-[248px] z-50 bg-[#15161a] border border-white/[0.1] rounded-[8px] shadow-2xl py-1.5 text-[13px]"
          >
            <div className="px-3 py-1 text-[11px] font-medium text-[#5e636e]">
              平台接入与底座工具
            </div>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpsMoreRect(null);
                setActiveNavId('ops-more');
                setActiveTab('provision');
              }}
              className="w-full px-3 py-1.5 flex items-center justify-between text-left hover:bg-white/[0.05] text-[#d0d6e0] hover:text-[#f7f8f8] cursor-pointer"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Wrench className="w-3.5 h-3.5 text-[#8a8f98] shrink-0" />
                <span className="truncate">工具供应(接入) Provision</span>
              </div>
              <span className="text-[11px] font-mono tabular-nums text-[#5e636e] shrink-0">
                {tools.length}
              </span>
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpsMoreRect(null);
                setActiveNavId('ops-more');
                setActiveTab('database');
              }}
              className="w-full px-3 py-1.5 flex items-center gap-2.5 text-left hover:bg-white/[0.05] text-[#d0d6e0] hover:text-[#f7f8f8] cursor-pointer"
            >
              <Database className="w-3.5 h-3.5 text-[#8a8f98] shrink-0" />
              <span className="truncate">元数据与磐石 BaaS SQL</span>
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpsMoreRect(null);
                setActiveNavId('ops-more');
                setActiveTab('architecture');
              }}
              className="w-full px-3 py-1.5 flex items-center gap-2.5 text-left hover:bg-white/[0.05] text-[#d0d6e0] hover:text-[#f7f8f8] cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5 text-[#8a8f98] shrink-0" />
              <span className="truncate">平台架构与 ADR 蓝图</span>
            </button>
            <div className="border-t border-white/[0.06] mt-1.5 pt-1">
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpsMoreRect(null);
                  setSidebarMode('settings');
                  setActiveNavId('settings-provision');
                  setActiveTab('provision');
                }}
                className="w-full px-3 py-1.5 flex items-center gap-2.5 text-left text-[#8a8f98] hover:text-[#f7f8f8] hover:bg-white/[0.05] cursor-pointer"
              >
                <Settings className="w-3.5 h-3.5 shrink-0" />
                <span>进入完整平台配置 Settings</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Settings & Account Strip */}
      <div className="pt-2 space-y-0.5">
        {renderNavRow({
          navKey: 'settings-entry',
          label: '平台配置 Settings',
          icon: Settings,
          onClick: () => {
            setSidebarMode('settings');
            setActiveNavId('settings-provision');
            setActiveTab('provision');
          }
        })}
        <button
          type="button"
          onClick={() => {
            setSidebarMode('settings');
            setActiveNavId('settings-database');
            setActiveTab('database');
          }}
          className="w-full h-8 flex items-center justify-between px-2 rounded-[6px] hover:bg-white/[0.045] text-[#8a8f98] hover:text-[#f7f8f8] focus:outline-none focus-visible:ring-1 focus-visible:ring-white/25 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-5 h-5 rounded-full bg-white/[0.08] flex items-center justify-center text-[11px] font-medium text-[#d0d6e0] shrink-0">
              Y
            </div>
            <span className="text-[14px] truncate">CAE Lead</span>
          </div>
          <span className="text-[11px] font-mono text-[#5e636e] shrink-0">
            {currentWorkspace.shortCode}
          </span>
        </button>
      </div>
    </aside>
  );
};
