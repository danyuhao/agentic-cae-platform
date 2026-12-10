import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  Activity,
  Bot,
  Check,
  ChevronDown,
  ChevronLeft,
  Code2,
  Compass,
  Database,
  FileText,
  GitBranch,
  GitPullRequest,
  Globe,
  Home,
  Inbox,
  Layers,
  Link2,
  ListTodo,
  Plus,
  Search,
  Server,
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
    setCapacitySubTab,
    setIsCommandPaletteOpen,
    workspaces,
    currentWorkspace,
    workspaceModules,
    workspaceWorkflows,
    workspaceFunctions,
    workspaceExternalApis,
    tools,
    hosts,
    switchWorkspace,
    setWorkspaceModalMode,
    gitPrs,
    agentSessions,
    activeAgentSessionId,
    setActiveAgentSessionId
  } = useApp();

  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({
    'ws-data': true
  });
  const [settingsSearch, setSettingsSearch] = useState('');
  const [isWorkspaceMenuOpen, setIsWorkspaceMenuOpen] = useState(false);
  const wsMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isWorkspaceMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (wsMenuRef.current && !wsMenuRef.current.contains(target)) {
        setIsWorkspaceMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsWorkspaceMenuOpen(false);
    };
    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isWorkspaceMenuOpen]);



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
  // - All rows share identical 14px type, h-8 height, muted #9a9aa2 inactive color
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
        } rounded-[6px] flex items-center justify-between text-left transition-colors duration-100 focus:outline-none focus-visible:ring-1 focus-visible:ring-white/25 cursor-pointer group ${
          isActive
            ? 'bg-white/[0.075] text-[#e5e5ee]'
            : 'text-[#9a9aa2] hover:bg-white/[0.035] hover:text-[#e5e5ee]'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0 pr-1">
          <Icon
            strokeWidth={1.5}
            className={`w-4 h-4 shrink-0 transition-colors ${
              isActive
                ? 'text-[#e5e5ee]'
                : 'text-[#9a9aa2] group-hover:text-[#e5e5ee]'
            }`}
          />
          <span
            className={`text-[15px] truncate ${
              isActive ? 'font-medium text-[#e5e5ee]' : 'font-normal'
            }`}
          >
            {label}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {count !== undefined && count > 0 && (
            <span className="text-[12px] font-mono tabular-nums text-[#9a9aa2]">
              {count}
            </span>
          )}
          {dot && <span className="w-1.5 h-1.5 rounded-full bg-[#9a9aa2]" />}
          {trailing}
        </div>
      </button>
    );
  };

  // =========================================================================
  // OUTER ICON RAIL（12-10 用户拍板：Linear 实测双层侧栏形态 + 聚类重排）
  // 顺序：avatar → Home → Inbox（独立）→ Workbench(Agent) → Review Gate →
  //       Ops → divider → 全局搜索 → Settings（沉底）。
  // Home 聚类 = Issues(个人) + Documents(个人工作依赖) + 个人 Workspace 树。
  // =========================================================================
  const railKey = (() => {
    if (sidebarMode === 'settings') return 'settings';
    const id = activeNavId || '';
    if (id === 'inbox') return 'inbox';
    if (id === 'service-lifecycle') return 'reviews';
    if (id === 'agent-hub') return 'agent';
    if (id.startsWith('ops-')) return 'ops';
    // home 兜底：my-issues / documents / ws-* / workflows / 空值
    return 'home';
  })();

  const renderRail = () => {
    const btn = (
      key: string,
      label: string,
      Icon: React.ComponentType<{ className?: string; strokeWidth?: number }>,
      onClick: () => void,
      dot?: boolean
    ) => {
      const isActive = railKey === key;
      return (
        <button
          key={key}
          type="button"
          onClick={onClick}
          title={label}
          aria-label={label}
          aria-current={isActive ? 'page' : undefined}
          className={`relative w-8 h-8 rounded-[8px] flex items-center justify-center transition-colors cursor-pointer ${
            isActive
              ? 'bg-white/[0.1] text-[#e5e5ee]'
              : 'text-[#9a9aa2] hover:bg-white/[0.05] hover:text-[#e5e5ee]'
          }`}
        >
          <Icon className="w-[18px] h-[18px]" strokeWidth={1.5} />
          {dot && (
            <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[#5e6ad2]" />
          )}
        </button>
      );
    };

    return (
      <div
        role="navigation"
        aria-label="聚类导航 Rail"
        className="w-12 shrink-0 bg-[#13131c] border-r border-white/[0.06] flex flex-col items-center py-2 gap-1"
      >
        {/* Workspace avatar（与 panel 头部 switcher 同数据源，点击开工作区菜单） */}
        <button
          type="button"
          onClick={() => {
            setSidebarMode('main');
            setIsWorkspaceMenuOpen(true);
          }}
          title={`${currentWorkspace.name}（切换工作区）`}
          aria-label="切换工作区 Workspace"
          className="w-8 h-8 rounded-[8px] flex items-center justify-center text-[11px] font-medium text-white mb-2 cursor-pointer hover:opacity-90 transition-opacity shrink-0"
          style={{ backgroundColor: currentWorkspace.accentColor }}
        >
          {currentWorkspace.shortCode}
        </button>

        {btn('home', 'Home（Issues · Documents · 个人 Workspace）', Home, () => {
          setSidebarMode('main');
          setCollapsedGroups(prev => ({ ...prev, 'workspace-section': false }));
          setActiveNavId('ws-overview');
          setActiveTab('ws-overview');
        })}
        {btn('inbox', '收件箱 Inbox', Inbox, () => {
          setSidebarMode('main');
          setActiveNavId('inbox');
          setActiveTab('inbox');
        }, inboxBadgeCount > 0)}
        {btn('agent', 'Agentic Workbench（数字员工）', Bot, () => {
          setSidebarMode('main');
          setActiveNavId('agent-hub');
          setActiveTab('agent-hub');
        })}
        {btn('reviews', 'Review Gate 代码检视', GitPullRequest, () => {
          setSidebarMode('main');
          setActiveNavId('service-lifecycle');
          setActiveTab('service-lifecycle');
        }, pendingPrCount > 0)}
        {btn('ops', '平台运维看板 Ops', Server, () => {
          setSidebarMode('main');
          setCollapsedGroups(prev => ({ ...prev, 'ops-board': false }));
          setCapacitySubTab('tasks');
          setActiveNavId('ops-capacity');
          setActiveTab('capacity');
        }, recentDeniesCount > 0)}

        <div className="w-6 h-px bg-white/[0.08] my-1.5 shrink-0" />
        {btn('search', '全局搜索 (⌘K)', Search, () => setIsCommandPaletteOpen(true))}

        <div className="mt-auto">
          {btn('settings', '平台配置 Settings', Settings, () => {
            setSidebarMode('settings');
            setActiveNavId('settings-provision');
            setActiveTab('provision');
          })}
        </div>
      </div>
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
      <div className="flex h-full shrink-0">
        {renderRail()}
        <aside
          aria-label="平台基础配置导航"
          className="w-[244px] bg-[#13131c] flex flex-col justify-between shrink-0 select-none px-3 py-3"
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
            className="w-full h-8 px-2 rounded-[6px] flex items-center gap-2 text-[15px] text-[#9a9aa2] hover:text-[#e5e5ee] hover:bg-white/[0.035] transition-colors cursor-pointer"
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
              className="w-full bg-[#191a23] border border-white/[0.08] rounded-[6px] pl-8 pr-2.5 py-1.5 text-[13px] text-[#e5e5ee] placeholder-[#5e636e] focus:outline-none focus:border-white/[0.16]"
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
      </div>
    );
  }

  const personalWorkspaces = workspaces.filter(w => w.kind === 'personal');
  const teamWorkspaces = workspaces.filter(w => w.kind === 'team');

  // =========================================================================
  // MAIN WORKSPACE SIDEBAR
  // =========================================================================
  return (
    <div className="flex h-full shrink-0">
      {renderRail()}
      <aside className="w-[244px] bg-[#13131c] flex flex-col justify-between shrink-0 select-none px-3 py-2.5 overflow-y-auto">
      <div>
        {/* Workspace Switcher Header */}
        <div ref={wsMenuRef} className="relative flex items-center justify-between px-1 py-0.5 mb-2">
          <button
            type="button"
            aria-expanded={isWorkspaceMenuOpen}
            aria-haspopup="menu"
            aria-label="切换工作区 Workspace"
            onClick={() => setIsWorkspaceMenuOpen(prev => !prev)}
            className="flex items-center gap-2 px-1 py-1 rounded-[6px] hover:bg-white/[0.035] transition-colors cursor-pointer min-w-0 flex-1 mr-1"
          >
            <div
              className="w-5 h-5 rounded-[5px] flex items-center justify-center text-[11px] font-medium text-white shrink-0"
              style={{ backgroundColor: currentWorkspace.accentColor }}
            >
              {currentWorkspace.shortCode}
            </div>
            <span className="text-[15px] font-medium text-[#e5e5ee] hover:text-[#e5e5ee] tracking-tight truncate">
              {currentWorkspace.name}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-[#9a9aa2] shrink-0" />
          </button>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setIsCommandPaletteOpen(true)}
              title="搜索或跳转 (⌘K)"
              aria-label="搜索或跳转"
              className="w-7 h-7 rounded-[6px] flex items-center justify-center text-[#9a9aa2] hover:text-[#e5e5ee] hover:bg-white/[0.05] transition-colors cursor-pointer"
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
              className="w-7 h-7 rounded-full bg-white/[0.06] border border-white/[0.08] flex items-center justify-center text-[#9a9aa2] hover:text-[#e5e5ee] hover:bg-white/[0.1] transition-colors cursor-pointer"
            >
              <SquarePen className="w-3.5 h-3.5" />
            </button>
          </div>

          {isWorkspaceMenuOpen && (
            <div
              role="menu"
              aria-label="工作区列表"
              className="absolute left-0 top-10 w-[236px] z-40 bg-[#191a23] border border-white/[0.1] rounded-[8px] shadow-2xl py-1.5 text-[13px]"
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
                  className="w-full px-3 py-1.5 flex items-center justify-between text-left hover:bg-white/[0.05] text-[#e5e5ee] hover:text-[#e5e5ee] cursor-pointer"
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
                    <Check className="w-3.5 h-3.5 text-[#e5e5ee] shrink-0" />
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
                  className="w-full px-3 py-1.5 flex items-center justify-between text-left hover:bg-white/[0.05] text-[#e5e5ee] hover:text-[#e5e5ee] cursor-pointer"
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
                    <Check className="w-3.5 h-3.5 text-[#e5e5ee] shrink-0" />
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
                  className="w-full px-3 py-1.5 flex items-center gap-2 text-left text-[#9a9aa2] hover:text-[#e5e5ee] hover:bg-white/[0.05] cursor-pointer"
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
                  className="w-full px-3 py-1.5 flex items-center gap-2 text-left text-[#9a9aa2] hover:text-[#e5e5ee] hover:bg-white/[0.05] cursor-pointer"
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
                  className="w-full px-3 py-1.5 flex items-center gap-2 text-left text-[#9a9aa2] hover:text-[#e5e5ee] hover:bg-white/[0.05] cursor-pointer"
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
          {/* Home 聚类（spotlight：Issues 个人 + Documents 个人工作依赖 +
              个人 Workspace 树——Linear 实测 Home panel 结构） */}
          {railKey === 'home' && (
          <div className="space-y-0.5">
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
            {/* Documents 单项直达：APIs/手册/规范 由主视图 tab item 承载，
                侧栏不再展开子组（12-10 用户拍板） */}
            {renderNavRow({
              navKey: 'documents',
              label: '文档 Documents',
              icon: FileText,
              onClick: () => {
                setActiveNavId('documents');
                setActiveTab('documents');
              }
            })}
          </div>
          )}

          {/* Inbox 独立聚类（与 Home 分离，spotlight 单项） */}
          {railKey === 'inbox' && (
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
          </div>
          )}

          {/* Agentic Workbench 聚类（spotlight：直接就是会话管理列表，
              Linear Workbench 实测语义——不作为一个"栏目页"存在） */}
          {railKey === 'agent' && (
          <div className="space-y-0.5">
            <div className="px-2 py-1 flex items-center justify-between">
              <span className="text-[12px] font-medium text-[#5e636e]">
                Sessions ({agentSessions.length})
              </span>
              <button
                type="button"
                aria-label="New chat（新建草稿会话）"
                title="New chat（新建草稿会话）"
                onClick={() => {
                  setSidebarMode('main');
                  setActiveAgentSessionId(null);
                  setActiveNavId('agent-hub');
                  setActiveTab('agent-hub');
                }}
                className="w-5 h-5 rounded-[4px] flex items-center justify-center text-[#5e636e] hover:text-[#e5e5ee] hover:bg-white/[0.06] transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
            {agentSessions.map(session => {
              const selected = activeAgentSessionId === session.id;
              return (
                <button
                  key={session.id}
                  type="button"
                  onClick={() => {
                    setSidebarMode('main');
                    setActiveAgentSessionId(session.id);
                    setActiveNavId('agent-hub');
                    setActiveTab('agent-hub');
                  }}
                  className={`w-full px-2 py-1.5 rounded-[6px] text-left transition-colors cursor-pointer ${
                    selected ? 'bg-white/[0.075]' : 'hover:bg-white/[0.035]'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                        session.status === 'working'
                          ? 'bg-[#5e6ad2] animate-pulse'
                          : 'bg-[#27a66b]'
                      }`}
                    />
                    <span className="text-[13px] text-[#e5e5ee] truncate">{session.title}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2 mt-0.5 pl-3.5">
                    <span className="text-[11px] text-[#9a9aa2] truncate">
                      {session.issueCode} · {session.delegatedTo}
                    </span>
                    <span className="text-[11px] font-mono tabular-nums text-[#5e636e] shrink-0">
                      {session.ageLabel}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
          )}

          {/* Review Gate 聚类（spotlight 单项） */}
          {railKey === 'reviews' && (
          <div className="space-y-0.5">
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
          </div>
          )}

          {/* 2. Workspace Overview, Workflows, Data, Functions & Bound Resources
              （spotlight：个人 Workspace 树挂在 Home 聚类下） */}
          {railKey === 'home' && (
          <div className="space-y-0.5">
            <div className="flex items-center justify-between px-2 py-1">
              <button
                type="button"
                onClick={() => toggleGroup('workspace-section')}
                aria-expanded={!collapsedGroups['workspace-section']}
                className="flex items-center gap-1.5 text-[12px] font-medium text-[#5e636e] hover:text-[#9a9aa2] transition-colors cursor-pointer"
              >
                <span>工作空间 Workspace</span>
                <span
                  className={`text-[11px] transition-transform inline-block ${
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
                className="w-5 h-5 rounded-[4px] flex items-center justify-center text-[#5e636e] hover:text-[#e5e5ee] hover:bg-white/[0.06] transition-colors cursor-pointer"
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
                    className="w-full h-8 px-2 rounded-[6px] flex items-center justify-between text-[15px] font-normal text-[#9a9aa2] hover:bg-white/[0.035] hover:text-[#e5e5ee] transition-colors cursor-pointer group"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Layers
                        className="w-4 h-4 text-[#9a9aa2] group-hover:text-[#e5e5ee] shrink-0 transition-colors"
                        strokeWidth={1.5}
                      />
                      <span className="truncate">
                        数据 ({workspaceModules.length})
                      </span>
                    </div>
                    <span
                      className={`text-[11px] text-[#5e636e] transition-transform inline-block ${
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

                {/* Workspace-scoped external connections, grouped under "连接 Connect" */}
                <div className="space-y-0.5">
                  <button
                    type="button"
                    onClick={() => toggleGroup('ws-connect')}
                    aria-expanded={!collapsedGroups['ws-connect']}
                    className="w-full h-8 px-2 rounded-[6px] flex items-center justify-between text-[15px] font-normal text-[#9a9aa2] hover:bg-white/[0.035] hover:text-[#e5e5ee] transition-colors cursor-pointer group"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Link2
                        className="w-4 h-4 text-[#9a9aa2] group-hover:text-[#e5e5ee] shrink-0 transition-colors"
                        strokeWidth={1.5}
                      />
                      <span className="truncate">连接 Connect ({2 + workspaceExternalApis.length})</span>
                    </div>
                    <span
                      className={`text-[11px] text-[#5e636e] transition-transform inline-block ${
                        collapsedGroups['ws-connect'] ? '-rotate-90' : ''
                      }`}
                    >
                      ▾
                    </span>
                  </button>

                  {!collapsedGroups['ws-connect'] && (
                    <div className="space-y-0.5">
                      {renderNavRow({
                        navKey: 'ws-db',
                        label: '数据库',
                        icon: Database,
                        indented: true,
                        onClick: () => {
                          setWorkspaceModalMode('database');
                        }
                      })}
                      {renderNavRow({
                        navKey: 'ws-git',
                        label: '代码仓',
                        icon: GitBranch,
                        indented: true,
                        onClick: () => {
                          setWorkspaceModalMode('git');
                        }
                      })}
                      {renderNavRow({
                        navKey: 'ws-external-api',
                        label: '外部 API',
                        icon: Globe,
                        count: workspaceExternalApis.length,
                        indented: true,
                        onClick: () => {
                          setWorkspaceModalMode('external-api');
                        }
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
          )}

          {/* 3. 平台运维看板（spotlight 单组视图：仅 rail 聚类为 ops 时渲染） */}
          {railKey === 'ops' && (
          <div className="space-y-0.5">
            <button
              type="button"
              onClick={() => toggleGroup('ops-board')}
              aria-expanded={!collapsedGroups['ops-board']}
              className="w-full px-2 py-1 flex items-center gap-1.5 text-[12px] font-medium text-[#5e636e] hover:text-[#9a9aa2] transition-colors cursor-pointer"
            >
              <span>平台运维看板 Ops</span>
              <span
                className={`text-[11px] transition-transform inline-block ${
                  collapsedGroups['ops-board'] ? '-rotate-90' : ''
                }`}
              >
                ▾
              </span>
            </button>

            {!collapsedGroups['ops-board'] && (
              <div className="space-y-0.5">
                {renderNavRow({
                  navKey: 'ops-capacity',
                  label: '容量装箱调度',
                  icon: Activity,
                  onClick: () => {
                    setCapacitySubTab('tasks');
                    setActiveNavId('ops-capacity');
                    setActiveTab('capacity');
                  }
                })}
                {renderNavRow({
                  navKey: 'ops-hosts',
                  label: '主机视图',
                  icon: Server,
                  count: hosts.length > 0 ? hosts.length : undefined,
                  onClick: () => {
                    setActiveNavId('ops-hosts');
                    setActiveTab('hosts');
                  }
                })}
                {renderNavRow({
                  navKey: 'ops-mesh',
                  label: 'Sidecar 网格与审计',
                  icon: ShieldAlert,
                  dot: recentDeniesCount > 0,
                  onClick: () => {
                    setActiveNavId('ops-mesh');
                    setActiveTab('mesh-security');
                  }
                })}
                {renderNavRow({
                  navKey: 'ops-provision',
                  label: '工具供应接入',
                  icon: Wrench,
                  count: tools.length > 0 ? tools.length : undefined,
                  onClick: () => {
                    setActiveNavId('ops-provision');
                    setActiveTab('provision');
                  }
                })}
                {renderNavRow({
                  navKey: 'ops-baas',
                  label: '元数据与磐石 BaaS SQL',
                  icon: Database,
                  onClick: () => {
                    setActiveNavId('ops-baas');
                    setActiveTab('database');
                  }
                })}
                {renderNavRow({
                  navKey: 'ops-arch',
                  label: '平台架构与 ADR 蓝图',
                  icon: Compass,
                  onClick: () => {
                    setActiveNavId('ops-arch');
                    setActiveTab('architecture');
                  }
                })}
              </div>
            )}
          </div>
          )}
        </nav>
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
          className="w-full h-8 flex items-center justify-between px-2 rounded-[6px] hover:bg-white/[0.035] text-[#9a9aa2] hover:text-[#e5e5ee] focus:outline-none focus-visible:ring-1 focus-visible:ring-white/25 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-5 h-5 rounded-full bg-white/[0.075] flex items-center justify-center text-[11px] font-medium text-[#e5e5ee] shrink-0">
              Y
            </div>
            <span className="text-[15px] truncate">CAE Lead</span>
          </div>
          <span className="text-[11px] font-mono text-[#5e636e] shrink-0">
            {currentWorkspace.shortCode}
          </span>
        </button>
      </div>
      </aside>
    </div>
  );
};
