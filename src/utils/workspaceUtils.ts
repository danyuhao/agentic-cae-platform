import {
  EngineeringModule,
  ExternalApiAuthMode,
  WorkflowContract,
  WorkspaceDataSource,
  WorkspaceExternalApi,
  WorkspaceFunctionBackend,
  WorkspaceFunctionItem,
  WorkspaceMember,
  WorkspaceMemberRole,
  WorkspaceProfile
} from '../types';

export function getWorkspaceModules(
  workspace: WorkspaceProfile | undefined,
  modules: EngineeringModule[]
): EngineeringModule[] {
  if (!workspace || workspace.moduleIds.length === 0) return modules;
  const scoped = modules.filter(m => workspace.moduleIds.includes(m.id));
  return scoped.length > 0 ? scoped : modules;
}

export function getWorkspaceWorkflows(
  workspace: WorkspaceProfile | undefined,
  workflows: WorkflowContract[]
): WorkflowContract[] {
  if (!workspace || workspace.workflowIds.length === 0) return workflows;
  const scoped = workflows.filter(w => workspace.workflowIds.includes(w.id));
  return scoped.length > 0 ? scoped : workflows;
}

export function getWorkspaceFunctions(
  workspace: WorkspaceProfile | undefined,
  functions: WorkspaceFunctionItem[]
): WorkspaceFunctionItem[] {
  if (!workspace) return functions;
  const scoped = functions.filter(
    fn => fn.workspaceId === workspace.id || workspace.functionIds.includes(fn.id)
  );
  return scoped;
}

export function getWorkspaceExternalApis(
  workspace: WorkspaceProfile | undefined,
  externalApis: WorkspaceExternalApi[]
): WorkspaceExternalApi[] {
  if (!workspace) return externalApis;
  return externalApis.filter(
    api =>
      api.workspaceId === workspace.id ||
      Boolean(workspace.externalApiIds?.includes(api.id))
  );
}

export function createWorkspaceExternalApi(
  workspace: WorkspaceProfile,
  payload: {
    name: string;
    method: WorkspaceExternalApi['method'];
    endpointUrl: string;
    authMode: ExternalApiAuthMode;
    purpose?: string;
  }
):
  | { ok: true; api: WorkspaceExternalApi; workspace: WorkspaceProfile }
  | { ok: false; error: string } {
  const cleanName = payload.name.trim();
  const cleanEndpoint = payload.endpointUrl.trim();
  if (!cleanName || !cleanEndpoint) {
    return { ok: false, error: '请填写外部 API 名称与访问地址 (Endpoint URL)' };
  }
  if (!/^https?:\/\//i.test(cleanEndpoint)) {
    return { ok: false, error: 'Endpoint URL 需以 http:// 或 https:// 开头' };
  }

  const newApi: WorkspaceExternalApi = {
    id: `ext-api-${Date.now().toString(36)}`,
    workspaceId: workspace.id,
    name: cleanName,
    method: payload.method,
    endpointUrl: cleanEndpoint,
    authMode: payload.authMode,
    purpose:
      payload.purpose?.trim() ||
      `工作区「${workspace.name}」外部接口资源，用于仿真输入拉取或收敛结果回调。`,
    status: 'active',
    lastSyncedLabel: 'just now'
  };

  return {
    ok: true,
    api: newApi,
    workspace: {
      ...workspace,
      externalApiIds: [newApi.id, ...(workspace.externalApiIds || [])]
    }
  };
}

export function toggleWorkspaceExternalApiStatus(
  apis: WorkspaceExternalApi[],
  apiId: string
): WorkspaceExternalApi[] {
  return apis.map(api =>
    api.id === apiId
      ? {
          ...api,
          status: api.status === 'active' ? 'paused' : 'active',
          lastSyncedLabel: 'just now'
        }
      : api
  );
}

export function createWorkspaceFunction(
  workspace: WorkspaceProfile,
  payload: {
    name: string;
    runtimeBackend: WorkspaceFunctionBackend;
    entrypoint: string;
    description?: string;
    memoryMb?: number;
    timeoutSec?: number;
  }
):
  | { ok: true; fn: WorkspaceFunctionItem; workspace: WorkspaceProfile }
  | { ok: false; error: string } {
  const cleanName = payload.name.trim();
  const cleanEntry = payload.entrypoint.trim();
  if (!cleanName || !cleanEntry) {
    return { ok: false, error: '请填写函数名称与入口符号 (Entrypoint)' };
  }

  const newFn: WorkspaceFunctionItem = {
    id: `fn-${Date.now().toString(36)}`,
    workspaceId: workspace.id,
    name: cleanName,
    runtimeBackend: payload.runtimeBackend,
    entrypoint: cleanEntry,
    description:
      payload.description?.trim() ||
      `工作区隔离定制轻量级函数，仅在「${workspace.name}」数据与算力边界内运行。`,
    status: 'active',
    memoryMb: Math.max(64, Number(payload.memoryMb) || 256),
    timeoutSec: Math.max(1, Number(payload.timeoutSec) || 15),
    updatedLabel: 'just now'
  };

  return {
    ok: true,
    fn: newFn,
    workspace: {
      ...workspace,
      functionIds: [newFn.id, ...workspace.functionIds]
    }
  };
}

export function switchWorkspaceFunctionBackend(
  functions: WorkspaceFunctionItem[],
  functionId: string,
  runtimeBackend: WorkspaceFunctionBackend
): WorkspaceFunctionItem[] {
  return functions.map(fn =>
    fn.id === functionId
      ? { ...fn, runtimeBackend, updatedLabel: 'just now' }
      : fn
  );
}

export function inviteMemberToWorkspace(
  workspace: WorkspaceProfile,
  payload: { email: string; name?: string; role: WorkspaceMemberRole }
): { ok: true; workspace: WorkspaceProfile; member: WorkspaceMember } | { ok: false; error: string } {
  const cleanEmail = payload.email.trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes('@')) {
    return { ok: false, error: '请输入有效的成员邮箱地址' };
  }
  if (workspace.members.some(m => m.email.toLowerCase() === cleanEmail)) {
    return { ok: false, error: `${cleanEmail} 已在当前工作区成员列表中` };
  }

  const derivedName = (payload.name || cleanEmail.split('@')[0] || 'Member').trim();
  const initials = derivedName
    .split(/[\s._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(p => p[0]?.toUpperCase() || '')
    .join('') || 'M';

  const newMember: WorkspaceMember = {
    id: `mem-${Date.now().toString(36)}`,
    name: derivedName,
    email: cleanEmail,
    role: payload.role,
    status: 'invited',
    avatarInitials: initials
  };

  return {
    ok: true,
    member: newMember,
    workspace: {
      ...workspace,
      members: [...workspace.members, newMember]
    }
  };
}

export function connectWorkspaceDatabase(
  workspace: WorkspaceProfile,
  payload: {
    label: string;
    engine: WorkspaceDataSource['engine'];
    connectionUri: string;
    schemaNamespace: string;
  }
): { ok: true; workspace: WorkspaceProfile } | { ok: false; error: string } {
  const label = payload.label.trim();
  const uri = payload.connectionUri.trim();
  const schema = payload.schemaNamespace.trim() || 'public';

  if (!label || !uri) {
    return { ok: false, error: '请填写数据源名称与连接地址 URI' };
  }

  return {
    ok: true,
    workspace: {
      ...workspace,
      dataSource: {
        ...workspace.dataSource,
        label,
        engine: payload.engine,
        connectionUri: uri,
        schemaNamespace: schema,
        syncStatus: 'connected',
        lastSyncAt: '刚刚 (连接校验通过)'
      }
    }
  };
}

export function markWorkspaceDbSynced(
  workspace: WorkspaceProfile,
  timestampLabel = '刚刚 (结果已写回)'
): WorkspaceProfile {
  return {
    ...workspace,
    dataSource: {
      ...workspace.dataSource,
      syncStatus: 'connected',
      lastSyncAt: timestampLabel
    }
  };
}
