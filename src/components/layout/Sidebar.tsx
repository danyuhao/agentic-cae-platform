import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { CreateIssueModal } from './CreateIssueModal';
import type { GitPrReviewItem } from '../../types';
import {
  Activity,
  ArrowUpDown,
  Bot,
  Check,
  ChevronDown,
  ChevronLeft,
  Code2,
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
  SlidersHorizontal,
  Filter,
  Square,
  CheckSquare,
  SquarePen,
  Users,
  Wrench,
  X
} from 'lucide-react';
import { buildApiPivotRows, buildInboxFlatList } from '../../utils/inventoryUtils';
import {
  GIT_PR_PANEL_FILTERS,
  GIT_PR_STATE_META,
  GIT_PR_ORDERING_OPTIONS,
  GIT_PR_GROUPING_OPTIONS,
  GIT_PR_DISPLAY_PROPS,
  filterGitPrsByPanel,
  groupGitPrsByState,
  resolveGitPrStateColor,
  resolveGitPrRowProps,
  sortGitPrs,
  applyGitPrQuickFilters,
  countActiveGitPrFilters,
  resolveGitPrFilterOptions,
  DEFAULT_GIT_PR_QUICK_FILTERS,
  GitPrQuickFilters,
  GitPrOrdering,
  GitPrGrouping,
  GitPrDisplayProp
} from '../../utils/gitPrUtils';

export const Sidebar: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    proposals,
    auditLogs,
    digitalTasks,
    leadItems,
    interventionRecords,
    setSelectedModuleId,
    setSelectedWorkflow,
    setSelectedTaskId,
    selectedEntry,
    setSelectedEntry,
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
    selectedGitPrId,
    setSelectedGitPrId,
    gitPrPanelFilter,
    setGitPrPanelFilter,
    agentSessions,
    activeAgentSessionId,
    setActiveAgentSessionId,
    workflowRuns,
    workflows,
    services,
    toolHealthMetrics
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

  // Inbox 统一扁平通知列表（侧栏 panel = 唯一 master 列表，12-11 拍板对齐 Linear）
  const inboxFlatItems = useMemo(
    () =>
      buildInboxFlatList({
        digitalTasks,
        leadItems,
        interventionRecords,
        gitPrs,
        proposals,
        auditLogs,
        workflowRuns,
        workflows,
        hosts,
        apiRows: buildApiPivotRows({ workflows, services, hosts, workflowRuns, toolHealthMetrics })
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [digitalTasks, leadItems, interventionRecords, gitPrs, proposals, auditLogs, workflowRuns, workflows, hosts, services, toolHealthMetrics]
  );

  const toggleGroup = (key: string) => {
    setCollapsedGroups(prev => ({ ...prev, [key]: !prev[key] }));
  };

  // Compose 新建任务弹窗（12-16 Linear compose 截图实测复刻，CreateIssueModal）
  const [isComposeOpen, setIsComposeOpen] = useState(false);

  // Reviews 聚类：Add filter 下拉与快捷过滤器本地态（12-16 Linear 实测复刻）
  const [prFilterMenuOpen, setPrFilterMenuOpen] = useState(false);
  const [prFilterQuery, setPrFilterQuery] = useState('');
  const [prExpandedDim, setPrExpandedDim] = useState<string | null>(null);
  const [prQuickFilters, setPrQuickFilters] = useState<GitPrQuickFilters>(DEFAULT_GIT_PR_QUICK_FILTERS);
  const [prFilterPos, setPrFilterPos] = useState<{ top: number; left: number } | null>(null);
  const prFilterMenuRef = useRef<HTMLDivElement>(null);
  const prFilterBtnRef = useRef<HTMLButtonElement>(null);
  const openPrFilterMenu = () => {
    const rect = prFilterBtnRef.current?.getBoundingClientRect();
    // Linear Add filter 实测锚点：below 下坠 + 左缘对齐触发按钮（视觉锚定，下拉标准形态）；
    // 按钮在 pills 行最右端，popover 仅覆盖列表右缘窄条带，与 Linear 截图一致
    setPrFilterPos(rect ? { top: rect.bottom + 4, left: rect.left } : { top: 96, left: 260 });
    setPrFilterMenuOpen(prev => !prev);
  };
  useEffect(() => {
    if (!prFilterMenuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (prFilterMenuRef.current && !prFilterMenuRef.current.contains(e.target as Node)) {
        setPrFilterMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [prFilterMenuOpen]);

  // Reviews 聚类：Display options 弹出层（Linear 标题行右侧 sliders icon 实测；
  // 弹出层 fixed 定位到 panel 右侧主区上方——Linear 实测不遮挡列表）
  const [prDisplayMenuOpen, setPrDisplayMenuOpen] = useState(false);
  const [prDisplayPos, setPrDisplayPos] = useState<{ top: number; left: number } | null>(null);
  const [prOrdering, setPrOrdering] = useState<GitPrOrdering>('updated');
  const [prGrouping, setPrGrouping] = useState<GitPrGrouping>('state');
  const [prDisplayExpanded, setPrDisplayExpanded] = useState<'grouping' | 'ordering' | null>(null);
  // Display properties chips：默认选中两枚对齐 Linear 截图实测（Opened/Merged/Closed + Agent & bot activity）
  const [prDisplayProps, setPrDisplayProps] = useState<Set<GitPrDisplayProp>>(
    () => new Set<GitPrDisplayProp>(['stateDates', 'agentActivity'])
  );
  const prDisplayMenuRef = useRef<HTMLDivElement>(null);
  const prDisplayBtnRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!prDisplayMenuOpen) return;
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      const inMenu = prDisplayMenuRef.current && prDisplayMenuRef.current.contains(target);
      const inBtn = prDisplayBtnRef.current && prDisplayBtnRef.current.contains(target);
      if (!inMenu && !inBtn) setPrDisplayMenuOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [prDisplayMenuOpen]);

  const openPrDisplayMenu = () => {
    const rect = prDisplayBtnRef.current?.getBoundingClientRect();
    // 12-16 拍板：与下方 Add filter 按钮同款锚点——弹出层左上角对齐触发按钮左下角
    // （top 锚按钮下缘、left 锚按钮左缘），同排按钮行为一致
    setPrDisplayPos(
      rect ? { top: rect.bottom + 4, left: rect.left } : { top: 64, left: 220 }
    );
    setPrDisplayMenuOpen(prev => !prev);
  };

  // Reviews 聚类派生列表：panel filter → 快捷过滤 → 排序 → Open/Merged 分组
  const prFilteredList = applyGitPrQuickFilters(
    filterGitPrsByPanel(gitPrs, gitPrPanelFilter),
    prQuickFilters
  );
  const prSortedList = sortGitPrs(prFilteredList, prOrdering);
  const prGroups = groupGitPrsByState(prSortedList);
  const prFilterOpts = resolveGitPrFilterOptions(gitPrs);
  const activePrFilterCount = countActiveGitPrFilters(prQuickFilters);

  /** PR 行渲染（分组与平铺两种形态共用）：第一行 PR icon 随 state 着色 + 标题 + 冲突 X +
      年龄 + issue chip；第二行 = Display options 勾选的 Display properties（Linear 实测行属性 chips） */
  const renderGitPrRow = (pr: GitPrReviewItem) => {
    const selected = selectedGitPrId === pr.id;
    const rowProps = resolveGitPrRowProps(pr, prDisplayProps);
    return (
      <button
        key={pr.id}
        type="button"
        onClick={() => {
          setSelectedGitPrId(pr.id);
          setActiveNavId('service-lifecycle');
          setActiveTab('service-lifecycle');
        }}
        className={`w-full px-2 py-1.5 rounded-[5px] text-left transition-colors cursor-pointer ${
          selected ? 'bg-white/[0.075]' : 'hover:bg-white/[0.035]'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <GitPullRequest
            className="w-3.5 h-3.5 shrink-0"
            style={{ color: resolveGitPrStateColor(pr.status) }}
          />
          <span className={`text-[12px] truncate ${selected ? 'text-[#e5e5ee]' : 'text-[#c8c8d2]'}`}>
            {pr.title}
          </span>
          {pr.hasConflicts && (
            <span
              role="img"
              aria-label="Branch has conflicts"
              className="shrink-0 text-[#e57373]"
              title="分支存在冲突"
            >
              <X className="w-3 h-3" />
            </span>
          )}
          <span className="ml-auto text-[11px] font-mono tabular-nums text-[#5e636e] shrink-0">
            {pr.updatedLabel.replace(' ago', '')}
          </span>
          {/* 关联 issue chip（Linear 实测：无关联常驻暗淡「No issue ›」） */}
          {pr.linkedIssueLabel ? (
            <span className="px-1 py-0 rounded-[3px] text-[10px] bg-[#5e6ad2]/20 text-[#8b95e8] shrink-0">
              {pr.linkedIssueLabel}
            </span>
          ) : (
            <span className="text-[10px] text-[#5e636e] shrink-0 flex items-center">
              No issue <span aria-hidden="true">›</span>
            </span>
          )}
        </div>
        {/* Display properties 第二行（勾选才渲染，固定 chips 顺序，来源 resolveGitPrRowProps） */}
        {rowProps.length > 0 && (
          <div className="ml-5 mt-1 flex flex-wrap items-center gap-1">
            {rowProps.map(prop => (
              <span
                key={prop.key}
                className="px-1 py-0 rounded-[3px] text-[10px] bg-white/[0.05] text-[#9a9aa2] truncate max-w-[110px]"
              >
                {prop.text}
              </span>
            ))}
          </div>
        )}
      </button>
    );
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

  // Panel 标题 = 当前聚类名（12-11 拍板：对齐 Linear 实测——标题显示
  // Home / Inbox / Workbench / Reviews，不再重复显示 workspace 名；
  // workspace 切换保留在标题左侧 avatar 与 rail avatar 上）
  const railTitle =
    railKey === 'home'
      ? 'Home'
      : railKey === 'inbox'
        ? 'Inbox'
        : railKey === 'agent'
          ? 'Workbench'
          : railKey === 'reviews'
            ? 'Reviews'
            : railKey === 'ops'
              ? 'Ops'
              : 'Settings';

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

        {btn('home', 'Home（Issues · Documents · Workspace）', Home, () => {
          setSidebarMode('main');
          setActiveNavId('my-issues');
          setActiveTab('my-issues');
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
              if (activeTab === 'provision') {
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
              {railTitle}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-[#9a9aa2] shrink-0" />
          </button>

          <div className="relative flex items-center gap-1 shrink-0">
            {/* Display options（Linear 实测：h2 Reviews 标题右侧 sliders icon，
                aria-label="Display options"，aria-haspopup="dialog"；仅 Reviews 聚类渲染） */}
            {railKey === 'reviews' && (
              <button
                ref={prDisplayBtnRef}
                type="button"
                aria-label="Display options"
                aria-haspopup="dialog"
                aria-expanded={prDisplayMenuOpen}
                title="Reviews 显示配置"
                onClick={openPrDisplayMenu}
                className={`w-7 h-7 rounded-[6px] flex items-center justify-center transition-colors cursor-pointer ${
                  prDisplayMenuOpen
                    ? 'bg-white/[0.075] text-[#e5e5ee]'
                    : 'text-[#9a9aa2] hover:text-[#e5e5ee] hover:bg-white/[0.05]'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
              </button>
            )}
            {/* 12-16 拍板：标题行搜索按钮删除（与 Rail ⌘K 全局搜索重复）——
                Linear 实测 Reviews panel 标题右侧只有 Display options + Compose 两个按钮 */}
            <button
              type="button"
              onClick={() => setIsComposeOpen(true)}
              title="新建任务 Create issue"
              aria-label="新建任务"
              className="w-7 h-7 rounded-full bg-white/[0.06] border border-white/[0.08] flex items-center justify-center text-[#9a9aa2] hover:text-[#e5e5ee] hover:bg-white/[0.1] transition-colors cursor-pointer"
            >
              <SquarePen className="w-3.5 h-3.5" />
            </button>

            {/* Display options 弹出层（Linear 截图实测结构：Grouping/Sub-grouping/Ordering/
                Closed reviews/Show drafts/Show snoozed/Badge count/Display properties chips；
                fixed 定位到 panel 右侧主区上方，不遮挡列表） */}
            {railKey === 'reviews' && prDisplayMenuOpen && prDisplayPos && (
              <div
                ref={prDisplayMenuRef}
                role="dialog"
                aria-label="Display options"
                style={{ position: 'fixed', top: prDisplayPos.top, left: prDisplayPos.left }}
                className="z-50 w-[300px] rounded-[10px] border border-white/[0.09] bg-[#1b1c26] shadow-2xl overflow-hidden"
              >
                {/* Grouping / Sub-grouping / Ordering（Linear 截图实测三段行） */}
                <div className="px-3 py-2.5 space-y-1">
                  {/* Grouping 行 */}
                  <div>
                    <button
                      type="button"
                      aria-expanded={prDisplayExpanded === 'grouping'}
                      onClick={() =>
                        setPrDisplayExpanded(prev => (prev === 'grouping' ? null : 'grouping'))
                      }
                      className="w-full py-1 flex items-center justify-between gap-3 text-left cursor-pointer"
                    >
                      <span className="text-[12px] text-[#9a9aa2]">Grouping</span>
                      <span className="px-2 py-1 rounded-[6px] bg-white/[0.06] text-[12px] text-[#e5e5ee] flex items-center gap-1.5">
                        {GIT_PR_GROUPING_OPTIONS.find(o => o.key === prGrouping)!.label}
                        <ChevronDown
                          className={`w-3 h-3 text-[#5e636e] transition-transform ${prDisplayExpanded === 'grouping' ? 'rotate-180' : ''}`}
                        />
                      </span>
                    </button>
                    {prDisplayExpanded === 'grouping' && (
                      <div className="px-1 pb-1 space-y-0.5">
                        {GIT_PR_GROUPING_OPTIONS.map(opt => (
                          <button
                            key={opt.key}
                            type="button"
                            onClick={() => {
                              setPrGrouping(opt.key);
                              setPrDisplayExpanded(null);
                            }}
                            className={`w-full px-2 py-1 rounded-[5px] text-left text-[12px] flex items-center justify-between transition-colors cursor-pointer ${
                              prGrouping === opt.key
                                ? 'bg-[#5e6ad2]/20 text-[#8b95e8]'
                                : 'text-[#9a9aa2] hover:bg-white/[0.035]'
                            }`}
                          >
                            <span>{opt.label}</span>
                            {prGrouping === opt.key && <Check className="w-3 h-3" />}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Sub-grouping 行（mock 无子分组维度，常驻禁用标注） */}
                  <div
                    title="mock 无子分组维度"
                    className="w-full py-1 flex items-center justify-between gap-3 opacity-50 cursor-not-allowed"
                  >
                    <span className="text-[12px] text-[#9a9aa2]">Sub-grouping</span>
                    <span className="px-2 py-1 rounded-[6px] bg-white/[0.06] text-[12px] text-[#5e636e] flex items-center gap-1.5">
                      No grouping
                      <ChevronDown className="w-3 h-3" />
                    </span>
                  </div>

                  {/* Ordering 行（带排序方向 icon，Linear 截图实测） */}
                  <div>
                    <button
                      type="button"
                      aria-expanded={prDisplayExpanded === 'ordering'}
                      onClick={() =>
                        setPrDisplayExpanded(prev => (prev === 'ordering' ? null : 'ordering'))
                      }
                      className="w-full py-1 flex items-center justify-between gap-3 text-left cursor-pointer"
                    >
                      <span className="text-[12px] text-[#9a9aa2] flex items-center gap-1.5">
                        Ordering
                        <ArrowUpDown className="w-3 h-3 text-[#5e636e]" />
                      </span>
                      <span className="px-2 py-1 rounded-[6px] bg-white/[0.06] text-[12px] text-[#e5e5ee] flex items-center gap-1.5">
                        {GIT_PR_ORDERING_OPTIONS.find(o => o.key === prOrdering)!.label}
                        <ChevronDown
                          className={`w-3 h-3 text-[#5e636e] transition-transform ${prDisplayExpanded === 'ordering' ? 'rotate-180' : ''}`}
                        />
                      </span>
                    </button>
                    {prDisplayExpanded === 'ordering' && (
                      <div className="px-1 pb-1 space-y-0.5">
                        {GIT_PR_ORDERING_OPTIONS.map(opt => (
                          <button
                            key={opt.key}
                            type="button"
                            onClick={() => {
                              setPrOrdering(opt.key);
                              setPrDisplayExpanded(null);
                            }}
                            className={`w-full px-2 py-1 rounded-[5px] text-left text-[12px] flex items-center justify-between transition-colors cursor-pointer ${
                              prOrdering === opt.key
                                ? 'bg-[#5e6ad2]/20 text-[#8b95e8]'
                                : 'text-[#9a9aa2] hover:bg-white/[0.035]'
                            }`}
                          >
                            <span>{opt.label}</span>
                            {prOrdering === opt.key && <Check className="w-3 h-3" />}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Closed reviews / Show drafts / Show snoozed / Badge count（截图实测；
                    mock 无 closed/draft/snooze 数据，常驻禁用标注） */}
                <div className="px-3 py-2.5 border-t border-white/[0.06] space-y-1">
                  <div
                    title="当前 mock 无 Closed PR 数据"
                    className="w-full py-1 flex items-center justify-between gap-3 opacity-50 cursor-not-allowed"
                  >
                    <span className="text-[12px] text-[#9a9aa2]">Closed reviews</span>
                    <span className="px-2 py-1 rounded-[6px] bg-white/[0.06] text-[12px] text-[#5e636e] flex items-center gap-1.5">
                      Past week
                      <ChevronDown className="w-3 h-3" />
                    </span>
                  </div>
                  {(['Show drafts', 'Show snoozed reviews'] as const).map(label => (
                    <div
                      key={label}
                      title="mock 无此字段"
                      className="w-full py-1 flex items-center justify-between gap-3 opacity-50 cursor-not-allowed"
                    >
                      <span className="text-[12px] text-[#9a9aa2]">{label}</span>
                      <span
                        role="switch"
                        aria-checked="false"
                        aria-label={label}
                        className="w-7 h-4 rounded-full bg-white/[0.08] flex items-center px-0.5"
                      >
                        <span className="w-3 h-3 rounded-full bg-[#5e636e]" />
                      </span>
                    </div>
                  ))}
                  <div
                    title="mock 仅一档"
                    className="w-full py-1 flex items-center justify-between gap-3 opacity-50 cursor-not-allowed"
                  >
                    <span className="text-[12px] text-[#9a9aa2]">Badge count</span>
                    <span className="px-2 py-1 rounded-[6px] bg-white/[0.06] text-[12px] text-[#5e636e] flex items-center gap-1.5">
                      All
                      <ChevronDown className="w-3 h-3" />
                    </span>
                  </div>
                </div>

                {/* Display properties chips（Linear 截图实测 12 枚；supported 可勾选，
                    不支持的常驻禁用标注） */}
                <div className="px-3 py-2.5 border-t border-white/[0.06]">
                  <div className="text-[11px] text-[#5e636e] mb-2">Display properties</div>
                  <div className="flex flex-wrap gap-1.5">
                    {GIT_PR_DISPLAY_PROPS.map(meta => {
                      const active = meta.supported && prDisplayProps.has(meta.key);
                      return (
                        <button
                          key={meta.key}
                          type="button"
                          disabled={!meta.supported}
                          title={meta.supported ? meta.label : `${meta.label}（mock 无字段）`}
                          aria-pressed={active}
                          onClick={() => {
                            if (!meta.supported) return;
                            setPrDisplayProps(prev => {
                              const next = new Set(prev);
                              if (next.has(meta.key)) next.delete(meta.key);
                              else next.add(meta.key);
                              return next;
                            });
                          }}
                          className={`px-2.5 py-1 rounded-full text-[11px] transition-colors ${
                            !meta.supported
                              ? 'text-[#5e636e] bg-white/[0.03] opacity-50 cursor-not-allowed'
                              : active
                              ? 'bg-white/[0.14] text-[#e5e5ee] cursor-pointer'
                              : 'text-[#9a9aa2] bg-white/[0.05] hover:bg-white/[0.09] cursor-pointer'
                          }`}
                        >
                          {meta.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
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
          {/* Home 聚类（spotlight：Issues 个人 + Documents 个人工作依赖，
              对齐 Linear 实测 Home panel 两行结构——个人 Workspace 树已删除（12-11 拍板：
              数据/函数/连接等资产入口是无意义重复信息；工作流 ⌘7、概览/函数走 ⌘K）） */}
          {railKey === 'home' && (
          <div className="space-y-0.5">
            {renderNavRow({
              navKey: 'my-issues',
              label: 'Issues',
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

          {/* Inbox 独立聚类（spotlight：panel = 扁平邮件列表，不分类——
              12-11 拍板对齐 Linear 实测：正常 inbox 就是邮件列表，
              顶部不再加「通知」分组标题） */}
          {railKey === 'inbox' && (
          <div className="space-y-0.5">
            {inboxFlatItems.map(f => {
              const selected =
                f.entryKind && selectedEntry?.kind === f.entryKind && selectedEntry.id === f.entryId;
              return (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  // 有详情映射 → 全局选中（Linear master-detail：panel 列表唯一 master）
                  if (f.entryKind && f.entryId) {
                    setSelectedEntry({ kind: f.entryKind, id: f.entryId });
                    if (f.entryKind === 'task') setSelectedTaskId(f.entryId);
                  } else if (f.leadId) {
                    setActiveTab('home');
                    return;
                  }
                  setActiveNavId('inbox');
                  setActiveTab('inbox');
                }}
                className={`w-full px-2 py-2 rounded-[6px] text-left transition-colors cursor-pointer ${
                  selected ? 'bg-white/[0.075]' : 'hover:bg-white/[0.035]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 min-w-0">
                  <div className="flex items-center gap-2 min-w-0">
                    {f.iconKind === 'bot' ? (
                      <span
                        aria-label={f.actorName || 'agent'}
                        className="w-[18px] h-[18px] rounded-full bg-[#5e6ad2]/20 flex items-center justify-center shrink-0"
                      >
                        <Bot className="w-2.5 h-2.5 text-[#8b95e8]" />
                      </span>
                    ) : f.iconKind === 'human' ? (
                      <span
                        aria-label={f.actorName || 'user'}
                        className="w-[18px] h-[18px] rounded-full bg-[#5e6ad2] flex items-center justify-center text-[9px] font-medium text-white shrink-0"
                      >
                        {(f.actorName || '?').charAt(0)}
                      </span>
                    ) : f.iconKind === 'gate' || f.iconKind === 'alert' ? (
                      <span
                        aria-label={f.actorName || 'system'}
                        className="w-[18px] h-[18px] rounded-full bg-[#f2c94c]/15 flex items-center justify-center shrink-0"
                      >
                        <ShieldAlert className="w-2.5 h-2.5 text-[#f2c94c]" />
                      </span>
                    ) : (
                      <span
                        aria-label={f.actorName || 'system'}
                        className="w-[18px] h-[18px] rounded-full bg-[#5e6ad2]/20 flex items-center justify-center shrink-0"
                      >
                        <Activity className="w-2.5 h-2.5 text-[#8b95e8]" />
                      </span>
                    )}
                    <span className="text-[13px] font-medium text-[#e5e5ee] truncate">
                      {f.title}
                    </span>
                  </div>
                  <span className="text-[11px] font-mono text-[#5e636e] shrink-0">
                    {f.timeLabel}
                  </span>
                </div>
                <div className="mt-1 pl-[26px] flex items-center gap-1.5 min-w-0">
                  <span className="text-[12px] text-[#9a9aa2] truncate flex-1">
                    {f.subtitle}
                  </span>
                  {/* 类型 label 徽章（不分类，徽章区分——12-11 拍板） */}
                  <span className={`px-1.5 py-0.5 rounded-[4px] text-[10px] shrink-0 ${f.labelCls}`}>
                    {f.label}
                  </span>
                </div>
              </button>
              );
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

          {/* Review Gate 聚类（12-16 Linear 实测复刻：胶囊 pills + Add Filter 下拉 + Open/Merged 可折叠分组 + master 列表） */}
          {railKey === 'reviews' && (
          <div className="space-y-0.5">
            {/* 胶囊 pills：待我检视 / 我发起的（Linear 截图实测 segmented pills 形态） */}
            <div className="px-2 pb-2 flex items-center gap-1.5">
              <div
                role="tablist"
                aria-label="Reviews 筛选"
                className="inline-flex items-center gap-0.5 rounded-full bg-white/[0.04] p-0.5"
              >
                {GIT_PR_PANEL_FILTERS.map(f => {
                  const selected = gitPrPanelFilter === f.key;
                  return (
                    <button
                      key={f.key}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => {
                        setGitPrPanelFilter(f.key);
                        setActiveNavId('service-lifecycle');
                        setActiveTab('service-lifecycle');
                      }}
                      className={`px-3 py-1 rounded-full text-[12px] transition-colors cursor-pointer whitespace-nowrap ${
                        selected
                          ? 'bg-white/[0.1] text-[#e5e5ee] font-medium'
                          : 'text-[#9a9aa2] hover:text-[#e5e5ee] hover:bg-white/[0.035]'
                      }`}
                    >
                      {f.label}
                    </button>
                  );
                })}
              </div>

              {/* Add filter 按钮 + 下拉（Linear 实测：aria-label="Add filter"，漏斗 icon，
                  位置在 Created pill 之后；宽度 216px 锚 right-0 保证不出 244px panel 左缘） */}
              <div className="relative ml-auto" ref={prFilterMenuRef}>
                <button
                  ref={prFilterBtnRef}
                  type="button"
                  aria-label="Add filter"
                  aria-expanded={prFilterMenuOpen}
                  onClick={openPrFilterMenu}
                  className={`relative w-7 h-7 rounded-[6px] flex items-center justify-center transition-colors cursor-pointer ${
                    prFilterMenuOpen
                      ? 'bg-white/[0.075] text-[#e5e5ee]'
                      : 'text-[#5e636e] hover:text-[#e5e5ee] hover:bg-white/[0.035]'
                  }`}
                >
                  <Filter className="w-3.5 h-3.5" />
                  {activePrFilterCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[14px] h-[14px] px-0.5 rounded-full bg-[#5e6ad2] text-[9px] font-mono text-white flex items-center justify-center">
                      {activePrFilterCount}
                    </span>
                  )}
                </button>

                {prFilterMenuOpen && prFilterPos && (
                  <div
                    style={{ position: 'fixed', top: prFilterPos.top, left: prFilterPos.left }}
                    className="z-50 w-[260px] rounded-[8px] border border-white/[0.09] bg-[#191a23] shadow-2xl overflow-hidden"
                  >
                    <div className="px-3 py-2 border-b border-white/[0.06] flex items-center gap-2">
                      <input
                        value={prFilterQuery}
                        onChange={e => setPrFilterQuery(e.target.value)}
                        placeholder="Add Filter…"
                        aria-label="搜索过滤维度"
                        className="flex-1 bg-transparent text-[12px] text-[#e5e5ee] placeholder:text-[#5e636e] focus:outline-none"
                      />
                      <kbd className="linear-kbd">F</kbd>
                    </div>
                    <button
                      type="button"
                      disabled
                      title="mock 未实现"
                      className="w-full px-3 py-2 text-left text-[12px] text-[#5e636e] opacity-60 cursor-not-allowed border-b border-white/[0.06]"
                    >
                      Advanced filter
                    </button>

                    {/* 支持维度（数据可支撑 5 维） */}
                    {([
                      {
                        key: 'status',
                        label: 'Status',
                        active: prQuickFilters.status !== null,
                        options: GIT_PR_STATE_META.map(s => ({ value: s.key as string, label: s.label }))
                      },
                      {
                        key: 'author',
                        label: 'Author',
                        active: prQuickFilters.author !== null,
                        options: prFilterOpts.authors.map(a => ({ value: a, label: a }))
                      },
                      {
                        key: 'reviewer',
                        label: 'Reviewers',
                        active: prQuickFilters.reviewer !== null,
                        options: prFilterOpts.reviewers.map(r => ({ value: r, label: r }))
                      }
                    ] as Array<{ key: string; label: string; active: boolean; options: Array<{ value: string; label: string }> }>)
                      .filter(d => !prFilterQuery || d.label.toLowerCase().includes(prFilterQuery.toLowerCase()))
                      .map(dim => (
                        <div key={dim.key} className="border-b border-white/[0.04]">
                          <button
                            type="button"
                            aria-expanded={prExpandedDim === dim.key}
                            onClick={() => setPrExpandedDim(prev => (prev === dim.key ? null : dim.key))}
                            className={`w-full px-3 py-2 flex items-center justify-between text-left text-[12px] transition-colors cursor-pointer ${
                              dim.active ? 'text-[#e5e5ee]' : 'text-[#9a9aa2] hover:text-[#e5e5ee]'
                            }`}
                          >
                            <span>{dim.label}</span>
                            <div className="flex items-center gap-1.5">
                              {dim.active && <span className="w-1.5 h-1.5 rounded-full bg-[#5e6ad2]" />}
                              <ChevronDown
                                className={`w-3 h-3 text-[#5e636e] transition-transform ${prExpandedDim === dim.key ? '' : '-rotate-90'}`}
                              />
                            </div>
                          </button>
                          {prExpandedDim === dim.key && (
                            <div className="px-3 pb-2 space-y-0.5">
                              {dim.options.map(opt => {
                                const selected =
                                  dim.key === 'status'
                                    ? prQuickFilters.status === opt.value
                                    : dim.key === 'author'
                                    ? prQuickFilters.author === opt.value
                                    : prQuickFilters.reviewer === opt.value;
                                return (
                                  <button
                                    key={opt.value}
                                    type="button"
                                    onClick={() =>
                                      setPrQuickFilters(prev => ({
                                        ...prev,
                                        [dim.key]:
                                          dim.key === 'status'
                                            ? selected
                                              ? null
                                              : (opt.value as 'open' | 'merged')
                                            : selected
                                            ? null
                                            : opt.value
                                      }))
                                    }
                                    className={`w-full px-2 py-1 rounded-[5px] text-left text-[11px] flex items-center justify-between transition-colors cursor-pointer ${
                                      selected
                                        ? 'bg-[#5e6ad2]/20 text-[#8b95e8]'
                                        : 'text-[#9a9aa2] hover:bg-white/[0.035]'
                                    }`}
                                  >
                                    <span>{opt.label}</span>
                                    {selected && <Check className="w-3 h-3" />}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      ))}

                    {/* 布尔维度：Has conflicts / Quick to review */}
                    {([
                      { key: 'hasConflicts' as const, label: 'Has conflicts' },
                      { key: 'quick' as const, label: 'Quick to review' }
                    ])
                      .filter(d => !prFilterQuery || d.label.toLowerCase().includes(prFilterQuery.toLowerCase()))
                      .map(dim => (
                        <button
                          key={dim.key}
                          type="button"
                          onClick={() => setPrQuickFilters(prev => ({ ...prev, [dim.key]: !prev[dim.key] }))}
                          className="w-full px-3 py-2 flex items-center justify-between text-left text-[12px] text-[#9a9aa2] hover:text-[#e5e5ee] transition-colors cursor-pointer border-b border-white/[0.04]"
                        >
                          <span>{dim.label}</span>
                          {prQuickFilters[dim.key] ? (
                            <CheckSquare className="w-3.5 h-3.5 text-[#5e6ad2]" />
                          ) : (
                            <Square className="w-3.5 h-3.5 text-[#5e636e]" />
                          )}
                        </button>
                      ))}

                    {/* 禁用维度（mock 数据未覆盖，Linear 实测常驻同款列出） */}
                    {['Merge status', 'Checks', 'Size', 'Passed to me', 'GitHub team reviewers', 'Approved by', 'Approvals', 'Changes requested by', 'Decision']
                      .filter(label => !prFilterQuery || label.toLowerCase().includes(prFilterQuery.toLowerCase()))
                      .map(label => (
                        <div
                          key={label}
                          title="mock 数据未覆盖此维度"
                          className="px-3 py-2 text-[12px] text-[#5e636e] opacity-50 cursor-not-allowed"
                        >
                          {label}
                        </div>
                      ))}

                    {activePrFilterCount > 0 && (
                      <button
                        type="button"
                        onClick={() => setPrQuickFilters(DEFAULT_GIT_PR_QUICK_FILTERS)}
                        className="w-full px-3 py-2 text-[11px] text-[#8b95e8] hover:bg-white/[0.035] transition-colors cursor-pointer border-t border-white/[0.06]"
                      >
                        Clear all filters（{activePrFilterCount}）
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* master 列表：Grouping=State 按 Open/Merged 分组（Linear「Open 1 ⌄」实测可折叠），
                Grouping=None 平铺（Display options 推导项） */}
            {prGrouping === 'state'
              ? prGroups.map(group => {
                  const collapseKey = `pr-state-${group.key}`;
                  const collapsed = !!collapsedGroups[collapseKey];
                  return (
                    <div key={group.key}>
                      <button
                        type="button"
                        onClick={() => toggleGroup(collapseKey)}
                        aria-expanded={!collapsed}
                        className="w-full px-2 pb-1 pt-1 flex items-center gap-1.5 text-left"
                      >
                        <span className="text-[11px] font-medium text-[#5e636e]">{group.label}</span>
                        <span className="text-[11px] font-mono tabular-nums text-[#5e636e]">
                          {group.items.length}
                        </span>
                        <ChevronDown
                          className={`w-3 h-3 text-[#5e636e] transition-transform ${collapsed ? '-rotate-90' : ''}`}
                        />
                      </button>
                      {!collapsed && group.items.map(pr => renderGitPrRow(pr))}
                    </div>
                  );
                })
              : prSortedList.map(pr => renderGitPrRow(pr))}
            {prSortedList.length === 0 && (
              <div className="px-2 py-4 text-center text-[11px] text-[#5e636e]">当前过滤下暂无 PR</div>
            )}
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

                {/* Workspace-isolated Workflows（12-11 拍板：两条工作流从数据组挪回——
                    电机多物理场耦合/气动弹性仿真是工作流，不是数据） */}
                {renderNavRow({
                  navKey: 'workflows',
                  label: '工作流编排与调测',
                  icon: GitBranch,
                  onClick: () => {
                    setActiveNavId('workflows');
                    setActiveTab('workflows');
                  }
                })}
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
            setActiveNavId('settings-provision');
            setActiveTab('provision');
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

      {/* Compose 新建任务弹窗（Linear compose 实测复刻，fixed 居中不依赖 panel 布局） */}
      <CreateIssueModal open={isComposeOpen} onClose={() => setIsComposeOpen(false)} />
    </div>
  );
};
