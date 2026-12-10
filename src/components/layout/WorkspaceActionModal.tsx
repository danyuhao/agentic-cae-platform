import React, { useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  ExternalApiAuthMode,
  WorkspaceDataSource,
  WorkspaceExternalApi,
  WorkspaceMemberRole
} from '../../types';
import { CheckCircle2, Database, GitBranch, Globe, Plus, UserPlus, X } from 'lucide-react';
import { BUSINESS_CODE_REPO, PLATFORM_CORE_REPO } from '../../data/mockData';

export const WorkspaceActionModal: React.FC = () => {
  const {
    workspaceModalMode,
    setWorkspaceModalMode,
    currentWorkspace,
    inviteWorkspaceMember,
    updateWorkspaceDatabase,
    updateWorkspaceGitRepo,
    createTeamWorkspace,
    addWorkspaceExternalApi
  } = useApp();

  const [email, setEmail] = useState('');
  const [memberName, setMemberName] = useState('');
  const [role, setRole] = useState<WorkspaceMemberRole>('Simulation');

  const [dbLabel, setDbLabel] = useState(currentWorkspace.dataSource.label);
  const [dbEngine, setDbEngine] = useState<WorkspaceDataSource['engine']>(
    currentWorkspace.dataSource.engine
  );
  const [dbUri, setDbUri] = useState(currentWorkspace.dataSource.connectionUri);
  const [dbSchema, setDbSchema] = useState(currentWorkspace.dataSource.schemaNamespace);

  const [repoName, setRepoName] = useState(currentWorkspace.gitRepo.repoName);
  const [repoBranch, setRepoBranch] = useState(currentWorkspace.gitRepo.branch);
  const [syncAgent, setSyncAgent] = useState(currentWorkspace.gitRepo.syncAgent);

  const [newWsName, setNewWsName] = useState('');
  const [newWsDesc, setNewWsDesc] = useState('');

  const [extApiName, setExtApiName] = useState('');
  const [extApiMethod, setExtApiMethod] = useState<WorkspaceExternalApi['method']>('POST');
  const [extApiUrl, setExtApiUrl] = useState('');
  const [extApiAuth, setExtApiAuth] = useState<ExternalApiAuthMode>('Bearer JWT');
  const [extApiPurpose, setExtApiPurpose] = useState('');

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setDbLabel(currentWorkspace.dataSource.label);
    setDbEngine(currentWorkspace.dataSource.engine);
    setDbUri(currentWorkspace.dataSource.connectionUri);
    setDbSchema(currentWorkspace.dataSource.schemaNamespace);
    setRepoName(currentWorkspace.gitRepo.repoName);
    setRepoBranch(currentWorkspace.gitRepo.branch);
    setSyncAgent(currentWorkspace.gitRepo.syncAgent);
    setExtApiName('');
    setExtApiMethod('POST');
    setExtApiUrl('');
    setExtApiAuth('Bearer JWT');
    setExtApiPurpose('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspaceModalMode, currentWorkspace.id]);

  useEffect(() => {
    if (!workspaceModalMode) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setWorkspaceModalMode(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [workspaceModalMode, setWorkspaceModalMode]);

  if (!workspaceModalMode) return null;

  const handleClose = () => {
    setWorkspaceModalMode(null);
  };

  const handleInviteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    const res = inviteWorkspaceMember({ email, name: memberName, role });
    if (!res.ok) {
      setErrorMsg(res.error);
      return;
    }
    setSuccessMsg(`已邀请 ${res.member.email} 加入 ${currentWorkspace.name}`);
    setEmail('');
    setMemberName('');
  };

  const handleDbSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    const res = updateWorkspaceDatabase({
      label: dbLabel,
      engine: dbEngine,
      connectionUri: dbUri,
      schemaNamespace: dbSchema
    });
    if (!res.ok) {
      setErrorMsg(res.error);
      return;
    }
    setSuccessMsg(`工作区数据源已绑定至 ${dbLabel}`);
  };

  const handleGitSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateWorkspaceGitRepo({ repoName, branch: repoBranch, syncAgent });
    setSuccessMsg(`代码仓已绑定至 ${repoName} (${repoBranch})`);
  };

  const handleCreateWsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const res = createTeamWorkspace({ name: newWsName, description: newWsDesc });
    if (!res.ok) {
      setErrorMsg(res.error);
      return;
    }
    setNewWsName('');
    setNewWsDesc('');
    setWorkspaceModalMode(null);
  };

  const handleExternalApiSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    const res = addWorkspaceExternalApi({
      name: extApiName,
      method: extApiMethod,
      endpointUrl: extApiUrl,
      authMode: extApiAuth,
      purpose: extApiPurpose
    });
    if (!res.ok) {
      setErrorMsg(res.error);
      return;
    }
    setSuccessMsg(`已在 ${currentWorkspace.name} 挂载外部 API「${res.api.name}」`);
    setExtApiName('');
    setExtApiUrl('');
    setExtApiPurpose('');
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={handleClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={
          workspaceModalMode === 'invite'
            ? '邀请成员加入工作区'
            : workspaceModalMode === 'database'
            ? '连接工作区数据库'
            : workspaceModalMode === 'git'
            ? '关联代码仓与数字员工'
            : workspaceModalMode === 'external-api'
            ? '接入工作区外部 API 资源'
            : '新建团队 Workspace'
        }
        onClick={e => e.stopPropagation()}
        className="w-full max-w-lg bg-[#191a23] border border-white/[0.1] rounded-[10px] shadow-2xl overflow-hidden"
      >
        <div className="px-5 py-3.5 border-b border-white/[0.06] flex items-center justify-between">
          <div className="flex items-center gap-2">
            {workspaceModalMode === 'invite' && <UserPlus className="w-4 h-4 text-[#9a9aa2]" />}
            {workspaceModalMode === 'database' && <Database className="w-4 h-4 text-[#9a9aa2]" />}
            {workspaceModalMode === 'git' && <GitBranch className="w-4 h-4 text-[#9a9aa2]" />}
            {workspaceModalMode === 'external-api' && <Globe className="w-4 h-4 text-[#9a9aa2]" />}
            {workspaceModalMode === 'create-ws' && <Plus className="w-4 h-4 text-[#9a9aa2]" />}
            <h2 className="text-[15px] font-medium text-[#e5e5ee]">
              {workspaceModalMode === 'invite' && `Invite · 邀请成员加入 ${currentWorkspace.name}`}
              {workspaceModalMode === 'database' && `连接自有数据库 · ${currentWorkspace.name}`}
              {workspaceModalMode === 'git' && `关联代码仓 · ${currentWorkspace.name}`}
              {workspaceModalMode === 'external-api' && `接入外部 API 资源 · ${currentWorkspace.name}`}
              {workspaceModalMode === 'create-ws' && '新建团队 Workspace'}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="关闭弹窗"
            className="text-[#9a9aa2] hover:text-[#e5e5ee] p-1 rounded-[6px] hover:bg-white/[0.05] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-[13px]">
          {(errorMsg || successMsg) && (
            <div
              className={`px-3.5 py-2 rounded-[6px] border text-[12px] flex items-center gap-2 ${
                errorMsg
                  ? 'bg-[#eb5757]/10 border-[#eb5757]/25 text-[#e57373]'
                  : 'bg-[#27a66b]/10 border-[#27a66b]/25 text-[#27a66b]'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>{errorMsg || successMsg}</span>
            </div>
          )}

          {workspaceModalMode === 'invite' && (
            <>
              <form onSubmit={handleInviteSubmit} className="space-y-3">
                <div>
                  <label htmlFor="invite-email" className="block text-[12px] text-[#9a9aa2] mb-1">
                    成员邮箱
                  </label>
                  <input
                    id="invite-email"
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="colleague@cae-lab.io"
                    className="w-full bg-[#13131c] border border-white/[0.08] rounded-[6px] px-3 py-2 text-[#e5e5ee] placeholder-[#5e636e] focus:outline-none focus:border-[#5e6ad2]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="invite-name" className="block text-[12px] text-[#9a9aa2] mb-1">
                      姓名备注 (可选)
                    </label>
                    <input
                      id="invite-name"
                      type="text"
                      value={memberName}
                      onChange={e => setMemberName(e.target.value)}
                      placeholder="例如 Alex Chen"
                      className="w-full bg-[#13131c] border border-white/[0.08] rounded-[6px] px-3 py-2 text-[#e5e5ee] placeholder-[#5e636e] focus:outline-none focus:border-[#5e6ad2]"
                    />
                  </div>
                  <div>
                    <label htmlFor="invite-role" className="block text-[12px] text-[#9a9aa2] mb-1">
                      工作区角色
                    </label>
                    <select
                      id="invite-role"
                      value={role}
                      onChange={e => setRole(e.target.value as WorkspaceMemberRole)}
                      className="w-full bg-[#13131c] border border-white/[0.08] rounded-[6px] px-3 py-2 text-[#e5e5ee] focus:outline-none focus:border-[#5e6ad2]"
                    >
                      <option value="Simulation">Simulation (仿真体验与调测)</option>
                      <option value="Dev">Dev (微服务与函数检视)</option>
                      <option value="Ops">Ops (工具供应与运维监控)</option>
                    </select>
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full linear-btn-primary py-2 rounded-[6px] text-[13px] font-medium cursor-pointer"
                >
                  发送邀请并分配空间权限
                </button>
              </form>

              <div className="pt-3 border-t border-white/[0.06] space-y-2">
                <div className="text-[12px] text-[#9a9aa2]">
                  当前工作区成员 ({currentWorkspace.members.length})
                </div>
                <div className="divide-y divide-white/[0.05] max-h-40 overflow-y-auto">
                  {currentWorkspace.members.map(m => (
                    <div key={m.id} className="py-2 flex items-center justify-between text-[12px]">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-6 h-6 rounded-full bg-white/[0.075] flex items-center justify-center text-[11px] font-medium text-[#e5e5ee] shrink-0">
                          {m.avatarInitials}
                        </span>
                        <div className="min-w-0">
                          <div className="text-[#e5e5ee] truncate">{m.name}</div>
                          <div className="text-[11px] text-[#5e636e] font-mono truncate">{m.email}</div>
                        </div>
                      </div>
                      <span className="font-mono text-[11px] text-[#9a9aa2] shrink-0">
                        {m.role} · {m.status === 'invited' ? '待加入' : '已激活'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {workspaceModalMode === 'database' && (
            <form onSubmit={handleDbSubmit} className="space-y-3">
              <p className="text-[12px] text-[#9a9aa2] leading-relaxed">
                工作流调测时将直接从所绑定的数据库读取几何、网格与工况边界；仿真收敛后可将输出 Artifact 与峰值指标同步写回该库。
              </p>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="ws-db-label" className="block text-[12px] text-[#9a9aa2] mb-1">
                    数据源名称
                  </label>
                  <input
                    id="ws-db-label"
                    type="text"
                    value={dbLabel}
                    onChange={e => setDbLabel(e.target.value)}
                    className="w-full bg-[#13131c] border border-white/[0.08] rounded-[6px] px-3 py-2 text-[#e5e5ee] focus:outline-none focus:border-[#5e6ad2]"
                  />
                </div>
                <div>
                  <label htmlFor="ws-db-engine" className="block text-[12px] text-[#9a9aa2] mb-1">
                    数据库引擎
                  </label>
                  <select
                    id="ws-db-engine"
                    value={dbEngine}
                    onChange={e => setDbEngine(e.target.value as WorkspaceDataSource['engine'])}
                    className="w-full bg-[#13131c] border border-white/[0.08] rounded-[6px] px-3 py-2 text-[#e5e5ee] focus:outline-none focus:border-[#5e6ad2]"
                  >
                    <option value="PostgreSQL">PostgreSQL</option>
                    <option value="磐石 BaaS SQL">磐石 BaaS SQL</option>
                    <option value="MySQL">MySQL</option>
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor="ws-db-uri" className="block text-[12px] text-[#9a9aa2] mb-1">
                  连接串 URI
                </label>
                <input
                  id="ws-db-uri"
                  type="text"
                  value={dbUri}
                  onChange={e => setDbUri(e.target.value)}
                  className="w-full bg-[#13131c] border border-white/[0.08] rounded-[6px] px-3 py-2 text-[#e5e5ee] font-mono text-[12px] focus:outline-none focus:border-[#5e6ad2]"
                />
              </div>
              <div>
                <label htmlFor="ws-db-schema" className="block text-[12px] text-[#9a9aa2] mb-1">
                  目标 Schema / 写回表空间
                </label>
                <input
                  id="ws-db-schema"
                  type="text"
                  value={dbSchema}
                  onChange={e => setDbSchema(e.target.value)}
                  className="w-full bg-[#13131c] border border-white/[0.08] rounded-[6px] px-3 py-2 text-[#e5e5ee] font-mono text-[12px] focus:outline-none focus:border-[#5e6ad2]"
                />
              </div>
              <button
                type="submit"
                className="w-full linear-btn-primary py-2 rounded-[6px] text-[13px] font-medium cursor-pointer"
              >
                保存并校验数据源连接
              </button>
            </form>
          )}

          {workspaceModalMode === 'git' && (
            <form onSubmit={handleGitSubmit} className="space-y-3">
              <p className="text-[12px] text-[#9a9aa2] leading-relaxed">
                业务代码（微服务 / 函数 / 服务 / 工作流）在业务仓开发并向其授权数字员工提交 PR；
                平台核心仓（Sidecar 网格 / 调度器）由人类主导维护，数字员工仅只读消费平台 API。
              </p>
              <div>
                <label htmlFor="ws-git-repo" className="block text-[12px] text-[#9a9aa2] mb-1">
                  业务代码仓地址
                </label>
                <input
                  id="ws-git-repo"
                  type="text"
                  value={repoName}
                  onChange={e => setRepoName(e.target.value)}
                  className="w-full bg-[#13131c] border border-white/[0.08] rounded-[6px] px-3 py-2 text-[#e5e5ee] font-mono text-[12px] focus:outline-none focus:border-[#5e6ad2]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="ws-git-branch" className="block text-[12px] text-[#9a9aa2] mb-1">
                    同步分支
                  </label>
                  <input
                    id="ws-git-branch"
                    type="text"
                    value={repoBranch}
                    onChange={e => setRepoBranch(e.target.value)}
                    className="w-full bg-[#13131c] border border-white/[0.08] rounded-[6px] px-3 py-2 text-[#e5e5ee] font-mono text-[12px] focus:outline-none focus:border-[#5e6ad2]"
                  />
                </div>
                <div>
                  <label htmlFor="ws-git-agent" className="block text-[12px] text-[#9a9aa2] mb-1">
                    托管数字员工
                  </label>
                  <select
                    id="ws-git-agent"
                    value={syncAgent}
                    onChange={e => setSyncAgent(e.target.value)}
                    className="w-full bg-[#13131c] border border-white/[0.08] rounded-[6px] px-3 py-2 text-[#e5e5ee] focus:outline-none focus:border-[#5e6ad2]"
                  >
                    <option value="Shim-Agent">Shim-Agent (开发·微服务/函数)</option>
                    <option value="Workflow-Agent">Workflow-Agent (开发·工作流)</option>
                  </select>
                </div>
              </div>

              {/* 双仓分离声明：业务仓可写，平台核心仓人主导 */}
              <div className="rounded-[6px] border border-white/[0.08] bg-white/[0.02] px-3 py-2.5 space-y-1.5">
                <div className="flex items-center justify-between gap-3 text-[12px]">
                  <span className="font-mono text-[#e5e5ee] truncate">{BUSINESS_CODE_REPO}</span>
                  <span className="shrink-0 text-[11px] text-[#8b95e8]">业务仓 · 数字员工可写</span>
                </div>
                <div className="flex items-center justify-between gap-3 text-[12px]">
                  <span className="font-mono text-[#9a9aa2] truncate">{PLATFORM_CORE_REPO}</span>
                  <span className="shrink-0 text-[11px] text-[#5e636e]">核心仓 · 人类主导，只读消费</span>
                </div>
              </div>

              <button
                type="submit"
                className="w-full linear-btn-primary py-2 rounded-[6px] text-[13px] font-medium cursor-pointer"
              >
                绑定业务仓并授权同步
              </button>
            </form>
          )}

          {workspaceModalMode === 'create-ws' && (
            <form onSubmit={handleCreateWsSubmit} className="space-y-3">
              <p className="text-[12px] text-[#9a9aa2] leading-relaxed">
                团队 Workspace 会独立划分工程模组、工作流、算力配额及默认数据库边界，支持随时切换和邀请团队成员协作。
              </p>
              <div>
                <label htmlFor="new-ws-name" className="block text-[12px] text-[#9a9aa2] mb-1">
                  团队 Workspace 名称
                </label>
                <input
                  id="new-ws-name"
                  type="text"
                  value={newWsName}
                  onChange={e => setNewWsName(e.target.value)}
                  placeholder="例如：热管理仿真团队"
                  className="w-full bg-[#13131c] border border-white/[0.08] rounded-[6px] px-3 py-2 text-[#e5e5ee] placeholder-[#5e636e] focus:outline-none focus:border-[#5e6ad2]"
                />
              </div>
              <div>
                <label htmlFor="new-ws-desc" className="block text-[12px] text-[#9a9aa2] mb-1">
                  空间用途说明 (可选)
                </label>
                <textarea
                  id="new-ws-desc"
                  rows={2}
                  value={newWsDesc}
                  onChange={e => setNewWsDesc(e.target.value)}
                  placeholder="用于隔离整车热管理模型数据、调度池与成员权限..."
                  className="w-full bg-[#13131c] border border-white/[0.08] rounded-[6px] px-3 py-2 text-[#e5e5ee] placeholder-[#5e636e] focus:outline-none focus:border-[#5e6ad2]"
                />
              </div>
              <button
                type="submit"
                className="w-full linear-btn-primary py-2 rounded-[6px] text-[13px] font-medium cursor-pointer"
              >
                创建并切换至此 Workspace
              </button>
            </form>
          )}

          {workspaceModalMode === 'external-api' && (
            <form onSubmit={handleExternalApiSubmit} className="space-y-3">
              <p className="text-[12px] text-[#9a9aa2] leading-relaxed">
                将外部业务网关、PLM/BOM 系统或遥测接口注册为当前工作空间的隔离资源，工作流节点与函数可安全授权调用。
              </p>
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label htmlFor="ext-api-name" className="block text-[12px] text-[#9a9aa2] mb-1">
                    外部 API 名称
                  </label>
                  <input
                    id="ext-api-name"
                    type="text"
                    value={extApiName}
                    onChange={e => setExtApiName(e.target.value)}
                    placeholder="例如：ERP 物料与工艺参数接口"
                    className="w-full bg-[#13131c] border border-white/[0.08] rounded-[6px] px-3 py-2 text-[#e5e5ee] placeholder-[#5e636e] focus:outline-none focus:border-[#5e6ad2]"
                  />
                </div>
                <div>
                  <label htmlFor="ext-api-method" className="block text-[12px] text-[#9a9aa2] mb-1">
                    请求方法
                  </label>
                  <select
                    id="ext-api-method"
                    value={extApiMethod}
                    onChange={e => setExtApiMethod(e.target.value as WorkspaceExternalApi['method'])}
                    className="w-full bg-[#13131c] border border-white/[0.08] rounded-[6px] px-3 py-2 text-[#e5e5ee] font-mono focus:outline-none focus:border-[#5e6ad2]"
                  >
                    <option value="POST">POST</option>
                    <option value="GET">GET</option>
                    <option value="PUT">PUT</option>
                    <option value="GRAPHQL">GRAPHQL</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="ext-api-url" className="block text-[12px] text-[#9a9aa2] mb-1">
                  Endpoint URL
                </label>
                <input
                  id="ext-api-url"
                  type="text"
                  value={extApiUrl}
                  onChange={e => setExtApiUrl(e.target.value)}
                  placeholder="https://plm.internal/api/v1/bom-sync"
                  className="w-full bg-[#13131c] border border-white/[0.08] rounded-[6px] px-3 py-2 text-[#e5e5ee] placeholder-[#5e636e] font-mono text-[12px] focus:outline-none focus:border-[#5e6ad2]"
                />
              </div>

              <div>
                <label htmlFor="ext-api-auth" className="block text-[12px] text-[#9a9aa2] mb-1">
                  鉴权协议
                </label>
                <select
                  id="ext-api-auth"
                  value={extApiAuth}
                  onChange={e => setExtApiAuth(e.target.value as ExternalApiAuthMode)}
                  className="w-full bg-[#13131c] border border-white/[0.08] rounded-[6px] px-3 py-2 text-[#e5e5ee] focus:outline-none focus:border-[#5e6ad2]"
                >
                  <option value="Bearer JWT">Bearer JWT</option>
                  <option value="API Key">API Key</option>
                  <option value="mTLS SPIFFE">mTLS SPIFFE</option>
                  <option value="OAuth2">OAuth2</option>
                </select>
              </div>

              <div>
                <label htmlFor="ext-api-purpose" className="block text-[12px] text-[#9a9aa2] mb-1">
                  用途说明 (可选)
                </label>
                <input
                  id="ext-api-purpose"
                  type="text"
                  value={extApiPurpose}
                  onChange={e => setExtApiPurpose(e.target.value)}
                  placeholder="描述工作流或函数如何消费或回调该外部接口..."
                  className="w-full bg-[#13131c] border border-white/[0.08] rounded-[6px] px-3 py-2 text-[#e5e5ee] placeholder-[#5e636e] focus:outline-none focus:border-[#5e6ad2]"
                />
              </div>

              <button
                type="submit"
                className="w-full linear-btn-primary py-2 rounded-[6px] text-[13px] font-medium cursor-pointer"
              >
                接入并隔离至当前工作空间
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
