import React from 'react';
import { useApp } from '../../context/AppContext';
import {
  Boxes,
  Code2,
  Database,
  FolderKanban,
  GitBranch,
  Globe,
  Plus,
  Settings,
  UserPlus,
  Wrench
} from 'lucide-react';

export const WorkspaceOverview: React.FC = () => {
  const {
    currentWorkspace,
    workspaceModules,
    workspaceWorkflows,
    workspaceFunctions,
    workspaceExternalApis,
    toggleExternalApiState,
    setWorkspaceModalMode,
    setActiveTab,
    setActiveNavId,
    setSelectedModuleId
  } = useApp();

  const goToTab = (tab: string, navId: string) => {
    setActiveTab(tab);
    setActiveNavId(navId);
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#13131c] overflow-y-auto">
      {/* Top Sub-Navigation Pills matching Linear Overview / Workflows / Functions / Members */}
      <div className="px-8 py-3.5 border-b border-white/[0.06] flex flex-wrap items-center justify-between gap-4 shrink-0">
        <div role="tablist" aria-label="工作空间视图" className="flex items-center gap-2 text-[13px]">
          <button
            type="button"
            role="tab"
            aria-selected={true}
            className="px-3 py-1 rounded-full bg-white/[0.075] border border-white/[0.1] text-[#e5e5ee] font-medium cursor-pointer transition-colors"
          >
            Overview
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={false}
            onClick={() => goToTab('workflows', 'workflows')}
            className="px-3 py-1 rounded-full border border-white/[0.06] text-[#9a9aa2] hover:text-[#e5e5ee] hover:border-white/[0.12] cursor-pointer transition-colors"
          >
            工作流 ({workspaceWorkflows.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={false}
            onClick={() => goToTab('ws-functions', 'ws-functions')}
            className="px-3 py-1 rounded-full border border-white/[0.06] text-[#9a9aa2] hover:text-[#e5e5ee] hover:border-white/[0.12] cursor-pointer transition-colors"
          >
            函数 ({workspaceFunctions.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={false}
            onClick={() => setWorkspaceModalMode('invite')}
            className="px-3 py-1 rounded-full border border-white/[0.06] text-[#9a9aa2] hover:text-[#e5e5ee] hover:border-white/[0.12] cursor-pointer transition-colors"
          >
            成员 ({currentWorkspace.members.length})
          </button>
        </div>

        <span className="text-[12px] font-mono text-[#5e636e]">
          {currentWorkspace.kind === 'personal' ? 'Personal Workspace' : 'Team Workspace'}
        </span>
      </div>

      {/* Main 2-Column Linear Canvas (Left: Identity + Resources, Right: Members + Go to Rail) */}
      <div className="flex-1 w-full max-w-[980px] mx-auto px-8 lg:px-14 py-12 lg:py-16">
        <div className="flex flex-col lg:flex-row items-start justify-between gap-12 lg:gap-20">
          {/* Left Main Column */}
          <div className="flex-1 min-w-0 w-full space-y-12">
            {/* Workspace Identity Header */}
            <div className="space-y-4">
              <div className="flex items-center gap-3.5">
                <div
                  className="w-8 h-8 rounded-[7px] flex items-center justify-center text-[12px] font-medium text-white shrink-0"
                  style={{ backgroundColor: currentWorkspace.accentColor }}
                >
                  {currentWorkspace.shortCode}
                </div>
                <h1 className="text-[22px] font-medium text-[#e5e5ee] tracking-tight truncate">
                  {currentWorkspace.name}
                </h1>
              </div>

              <p className="text-[15px] text-[#9a9aa2] leading-relaxed max-w-[540px]">
                {currentWorkspace.description}
              </p>
            </div>

            {/* Workspace Resources Section (Database, Git Repo, External APIs, Modules) */}
            <section className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-[15px] font-medium text-[#e5e5ee]">
                    资源 Workspace resources
                  </h2>
                  <p className="text-[13px] text-[#9a9aa2] mt-0.5">
                    当前工作空间隔离绑定的自有数据库、外部 API 接口、关联代码仓与仿真模组资产。
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setWorkspaceModalMode('external-api')}
                    aria-label="接入外部 API 资源"
                    title="接入外部 API 资源"
                    className="h-7 px-2.5 rounded-full bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.07] flex items-center gap-1 text-[12px] text-[#e5e5ee] hover:text-[#e5e5ee] transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>外部 API</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setWorkspaceModalMode('database')}
                    aria-label="连接或更新数据库"
                    title="连接或更新数据库"
                    className="w-7 h-7 rounded-full bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.07] flex items-center justify-center text-[#9a9aa2] hover:text-[#e5e5ee] transition-colors cursor-pointer"
                  >
                    <Database className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setWorkspaceModalMode('git')}
                    aria-label="关联或更新代码仓"
                    title="关联或更新代码仓"
                    className="w-7 h-7 rounded-full bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.07] flex items-center justify-center text-[#9a9aa2] hover:text-[#e5e5ee] transition-colors cursor-pointer"
                  >
                    <FolderKanban className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="divide-y divide-white/[0.06] border-y border-white/[0.06]">
                {/* Connected Database */}
                <button
                  type="button"
                  onClick={() => setWorkspaceModalMode('database')}
                  className="w-full py-3.5 flex items-center justify-between gap-4 text-left hover:bg-white/[0.035] px-1 transition-colors cursor-pointer group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Database className="w-4 h-4 text-[#9a9aa2] group-hover:text-[#e5e5ee] shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[13px] font-medium text-[#e5e5ee] group-hover:text-[#e5e5ee] truncate">
                        {currentWorkspace.dataSource.label}
                      </div>
                      <div className="text-[12px] font-mono text-[#5e636e] truncate">
                        {currentWorkspace.dataSource.engine} · schema:{currentWorkspace.dataSource.schemaNamespace}
                      </div>
                    </div>
                  </div>
                  <span className="text-[12px] font-mono text-[#27a66b] shrink-0">
                    {currentWorkspace.dataSource.lastSyncAt}
                  </span>
                </button>

                {/* Linked Git Repo */}
                <button
                  type="button"
                  onClick={() => setWorkspaceModalMode('git')}
                  className="w-full py-3.5 flex items-center justify-between gap-4 text-left hover:bg-white/[0.035] px-1 transition-colors cursor-pointer group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <GitBranch className="w-4 h-4 text-[#9a9aa2] group-hover:text-[#e5e5ee] shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[13px] font-medium text-[#e5e5ee] group-hover:text-[#e5e5ee] truncate font-mono">
                        {currentWorkspace.gitRepo.repoName}
                      </div>
                      <div className="text-[12px] font-mono text-[#5e636e] truncate">
                        分支 {currentWorkspace.gitRepo.branch} · {currentWorkspace.gitRepo.syncAgent} 自动同步 PR
                      </div>
                    </div>
                  </div>
                  <span className="text-[12px] font-mono text-[#9a9aa2] shrink-0">
                    {currentWorkspace.gitRepo.branch}
                  </span>
                </button>

                {/* Workspace-Scoped External APIs */}
                {workspaceExternalApis.map(api => (
                  <div
                    key={api.id}
                    className="w-full py-3.5 flex items-center justify-between gap-4 px-1 hover:bg-white/[0.035] transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Globe className="w-4 h-4 text-[#9a9aa2] shrink-0" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-[13px] font-medium text-[#e5e5ee] truncate">
                            {api.name}
                          </span>
                          <span className="text-[11px] font-mono text-[#9a9aa2]">
                            {api.method}
                          </span>
                        </div>
                        <div className="text-[12px] font-mono text-[#5e636e] truncate">
                          {api.endpointUrl} · {api.authMode}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleExternalApiState(api.id)}
                      aria-label={`切换外部 API ${api.name} 状态`}
                      className={`text-[12px] font-mono shrink-0 px-2 py-0.5 rounded-[5px] border transition-colors cursor-pointer ${
                        api.status === 'active'
                          ? 'text-[#27a66b] border-[#27a66b]/25 hover:bg-[#27a66b]/10'
                          : 'text-[#9a9aa2] border-white/[0.08] hover:bg-white/[0.05]'
                      }`}
                    >
                      {api.status === 'active' ? '已连通' : '已停用'}
                    </button>
                  </div>
                ))}

                {/* Scoped Engineering Modules */}
                {workspaceModules.map(mod => (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => {
                      setSelectedModuleId(mod.id);
                      goToTab('module-view', `ws-mod-${mod.id}`);
                    }}
                    className="w-full py-3.5 flex items-center justify-between gap-4 text-left hover:bg-white/[0.035] px-1 transition-colors cursor-pointer group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Boxes className="w-4 h-4 text-[#9a9aa2] group-hover:text-[#e5e5ee] shrink-0" />
                      <div className="min-w-0">
                        <div className="text-[13px] font-medium text-[#e5e5ee] group-hover:text-[#e5e5ee] truncate">
                          {mod.name}
                        </div>
                        <div className="text-[12px] font-mono text-[#5e636e] truncate">
                          {mod.id} · {mod.meshAsset.elementCount}
                        </div>
                      </div>
                    </div>
                    <span className="text-[12px] font-mono text-[#9a9aa2] shrink-0">
                      {mod.domain}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          </div>

          {/* Right Metadata & Quick Links Rail (Linear Go-to style) */}
          <aside className="w-full lg:w-[230px] shrink-0 space-y-8 pt-1">
            {/* Members */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-medium text-[#9a9aa2]">
                  成员 Members ({currentWorkspace.members.length})
                </span>
                <button
                  type="button"
                  onClick={() => setWorkspaceModalMode('invite')}
                  className="text-[12px] text-[#9a9aa2] hover:text-[#e5e5ee] transition-colors cursor-pointer"
                >
                  管理
                </button>
              </div>
              <div className="flex items-center flex-wrap gap-2">
                {currentWorkspace.members.map(member => (
                  <div
                    key={member.id}
                    title={`${member.name} (${member.role})`}
                    className="w-7 h-7 rounded-full bg-[#2482c5] text-white text-[11px] font-medium flex items-center justify-center border border-[#13131c]"
                  >
                    {member.avatarInitials}
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => setWorkspaceModalMode('invite')}
                  aria-label="邀请或管理团队成员"
                  title="邀请成员"
                  className="w-7 h-7 rounded-full bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-[#9a9aa2] hover:text-[#e5e5ee] flex items-center justify-center transition-colors cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Go to Quick Links */}
            <div className="space-y-2.5">
              <div className="text-[12px] font-medium text-[#9a9aa2]">前往 Go to</div>
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => goToTab('workflows', 'workflows')}
                  className="w-full py-1.5 px-2 -mx-2 rounded-[6px] flex items-center gap-2.5 text-[13px] text-[#e5e5ee] hover:text-[#e5e5ee] hover:bg-white/[0.035] transition-colors cursor-pointer text-left"
                >
                  <GitBranch className="w-4 h-4 text-[#9a9aa2] shrink-0" />
                  <span>工作流编排与调测</span>
                </button>

                <button
                  type="button"
                  onClick={() => goToTab('ws-functions', 'ws-functions')}
                  className="w-full py-1.5 px-2 -mx-2 rounded-[6px] flex items-center gap-2.5 text-[13px] text-[#e5e5ee] hover:text-[#e5e5ee] hover:bg-white/[0.035] transition-colors cursor-pointer text-left"
                >
                  <Code2 className="w-4 h-4 text-[#9a9aa2] shrink-0" />
                  <span>函数与轻量后端</span>
                </button>

                <button
                  type="button"
                  onClick={() => setWorkspaceModalMode('external-api')}
                  className="w-full py-1.5 px-2 -mx-2 rounded-[6px] flex items-center gap-2.5 text-[13px] text-[#e5e5ee] hover:text-[#e5e5ee] hover:bg-white/[0.035] transition-colors cursor-pointer text-left"
                >
                  <Globe className="w-4 h-4 text-[#9a9aa2] shrink-0" />
                  <span>接入外部 API 资源</span>
                </button>

                <button
                  type="button"
                  onClick={() => setWorkspaceModalMode('database')}
                  className="w-full py-1.5 px-2 -mx-2 rounded-[6px] flex items-center gap-2.5 text-[13px] text-[#e5e5ee] hover:text-[#e5e5ee] hover:bg-white/[0.035] transition-colors cursor-pointer text-left"
                >
                  <Database className="w-4 h-4 text-[#9a9aa2] shrink-0" />
                  <span>连接数据库</span>
                </button>

                <button
                  type="button"
                  onClick={() => setWorkspaceModalMode('git')}
                  className="w-full py-1.5 px-2 -mx-2 rounded-[6px] flex items-center gap-2.5 text-[13px] text-[#e5e5ee] hover:text-[#e5e5ee] hover:bg-white/[0.035] transition-colors cursor-pointer text-left"
                >
                  <FolderKanban className="w-4 h-4 text-[#9a9aa2] shrink-0" />
                  <span>关联代码仓与 Agent</span>
                </button>

                <button
                  type="button"
                  onClick={() => goToTab('provision', 'ops-provision')}
                  className="w-full py-1.5 px-2 -mx-2 rounded-[6px] flex items-center gap-2.5 text-[13px] text-[#e5e5ee] hover:text-[#e5e5ee] hover:bg-white/[0.035] transition-colors cursor-pointer text-left"
                >
                  <Wrench className="w-4 h-4 text-[#9a9aa2] shrink-0" />
                  <span>工具供应与接入</span>
                </button>

                <button
                  type="button"
                  onClick={() => goToTab('provision', 'settings-provision')}
                  className="w-full py-1.5 px-2 -mx-2 rounded-[6px] flex items-center gap-2.5 text-[13px] text-[#e5e5ee] hover:text-[#e5e5ee] hover:bg-white/[0.035] transition-colors cursor-pointer text-left"
                >
                  <Settings className="w-4 h-4 text-[#9a9aa2] shrink-0" />
                  <span>工作空间与设置</span>
                </button>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};
