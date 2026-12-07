import test from 'node:test';
import assert from 'node:assert/strict';
import {
  connectWorkspaceDatabase,
  createWorkspaceExternalApi,
  createWorkspaceFunction,
  getWorkspaceExternalApis,
  getWorkspaceFunctions,
  getWorkspaceModules,
  getWorkspaceWorkflows,
  inviteMemberToWorkspace,
  markWorkspaceDbSynced,
  switchWorkspaceFunctionBackend,
  toggleWorkspaceExternalApiStatus
} from './workspaceUtils';
import type {
  EngineeringModule,
  WorkflowContract,
  WorkspaceExternalApi,
  WorkspaceFunctionItem,
  WorkspaceProfile
} from '../types';

const sampleWorkspace: WorkspaceProfile = {
  id: 'ws-personal-test',
  name: '个人研发空间 · Y',
  shortCode: 'PY',
  kind: 'personal',
  description: 'Personal sandbox workspace',
  accentColor: '#5e6ad2',
  dataSource: {
    id: 'ds-1',
    label: '个人 Postgres 实验库',
    engine: 'PostgreSQL',
    connectionUri: 'postgres://y@localhost:5432/cae_lab',
    schemaNamespace: 'y_exp',
    syncStatus: 'connected',
    lastSyncAt: '10m ago'
  },
  gitRepo: {
    repoName: 'git@internal:cae/shims.git',
    branch: 'main',
    syncAgent: 'Shim-Agent'
  },
  computeQuota: {
    maxCpuCores: 32,
    maxTokens: 8,
    hostPoolLabel: 'dev-sandbox-pool'
  },
  moduleIds: ['DriveMotor-Model-800V'],
  workflowIds: ['wf-motor-thermal-stress'],
  functionIds: ['fn-y-1'],
  externalApiIds: ['ext-api-1'],
  members: [
    {
      id: 'm-1',
      name: 'CAE Lead',
      email: 'y67655@gmail.com',
      role: 'Owner',
      status: 'active',
      avatarInitials: 'Y'
    }
  ]
};

test('getWorkspaceModules, getWorkspaceWorkflows & getWorkspaceFunctions filter resources cleanly by workspace boundary', () => {
  const modules = [
    { id: 'DriveMotor-Model-800V' } as EngineeringModule,
    { id: 'AeroFoil-NACA0012' } as EngineeringModule
  ];
  const workflows = [
    { id: 'wf-motor-thermal-stress' } as WorkflowContract,
    { id: 'wf-fsi-wing-flutter' } as WorkflowContract
  ];
  const functions: WorkspaceFunctionItem[] = [
    {
      id: 'fn-y-1',
      workspaceId: 'ws-personal-test',
      name: 'ws.y.loss_mapper',
      runtimeBackend: 'Python Worker',
      entrypoint: 'ops.py:map_loss',
      description: 'Personal mapper',
      status: 'active',
      memoryMb: 256,
      timeoutSec: 15,
      updatedLabel: '5m ago'
    },
    {
      id: 'fn-aero-1',
      workspaceId: 'ws-team-aero',
      name: 'ws.aero.cp_integrator',
      runtimeBackend: 'WASM Edge',
      entrypoint: 'aero.wasm:integrate_cp',
      description: 'Aero integrator',
      status: 'active',
      memoryMb: 128,
      timeoutSec: 5,
      updatedLabel: '1h ago'
    }
  ];

  assert.equal(getWorkspaceModules(sampleWorkspace, modules).length, 1);
  assert.equal(getWorkspaceModules(sampleWorkspace, modules)[0].id, 'DriveMotor-Model-800V');
  assert.equal(getWorkspaceWorkflows(sampleWorkspace, workflows).length, 1);
  assert.equal(getWorkspaceWorkflows(sampleWorkspace, workflows)[0].id, 'wf-motor-thermal-stress');
  assert.equal(getWorkspaceFunctions(sampleWorkspace, functions).length, 1);
  assert.equal(getWorkspaceFunctions(sampleWorkspace, functions)[0].name, 'ws.y.loss_mapper');
});

test('createWorkspaceFunction and switchWorkspaceFunctionBackend create isolated functions and switch backend', () => {
  const invalid = createWorkspaceFunction(sampleWorkspace, {
    name: '',
    runtimeBackend: 'Python Worker',
    entrypoint: ''
  });
  assert.equal(invalid.ok, false);

  const created = createWorkspaceFunction(sampleWorkspace, {
    name: 'ws.y.hdf5_probe',
    runtimeBackend: 'FastAPI Sidecar',
    entrypoint: 'probe.py:extract_peak',
    memoryMb: 512,
    timeoutSec: 30
  });
  assert.equal(created.ok, true);
  if (created.ok) {
    assert.equal(created.fn.workspaceId, sampleWorkspace.id);
    assert.equal(created.workspace.functionIds.includes(created.fn.id), true);

    const updated = switchWorkspaceFunctionBackend([created.fn], created.fn.id, 'WASM Edge');
    assert.equal(updated[0].runtimeBackend, 'WASM Edge');
    assert.equal(updated[0].updatedLabel, 'just now');
  }
});

test('inviteMemberToWorkspace validates email, blocks duplicates, and adds invited member', () => {
  const invalid = inviteMemberToWorkspace(sampleWorkspace, { email: 'bad-email', role: 'Simulation' });
  assert.equal(invalid.ok, false);

  const dup = inviteMemberToWorkspace(sampleWorkspace, { email: 'y67655@gmail.com', role: 'Dev' });
  assert.equal(dup.ok, false);

  const valid = inviteMemberToWorkspace(sampleWorkspace, {
    email: 'alex.chen@cae.io',
    role: 'Simulation'
  });
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.workspace.members.length, 2);
    assert.equal(valid.member.status, 'invited');
    assert.equal(valid.member.role, 'Simulation');
  }
});

test('connectWorkspaceDatabase and markWorkspaceDbSynced update workspace DB binding', () => {
  const bad = connectWorkspaceDatabase(sampleWorkspace, {
    label: '',
    engine: 'PostgreSQL',
    connectionUri: '',
    schemaNamespace: 'public'
  });
  assert.equal(bad.ok, false);

  const good = connectWorkspaceDatabase(sampleWorkspace, {
    label: '自研仿真库 PG-02',
    engine: 'PostgreSQL',
    connectionUri: 'postgres://dev@10.2.8.15:5432/sim_exp',
    schemaNamespace: 'motor_v2'
  });
  assert.equal(good.ok, true);
  if (good.ok) {
    assert.equal(good.workspace.dataSource.schemaNamespace, 'motor_v2');
    const synced = markWorkspaceDbSynced(good.workspace, '刚刚 (已写入)');
    assert.equal(synced.dataSource.lastSyncAt, '刚刚 (已写入)');
  }
});

test('workspace external APIs filter by workspace, validate URLs, and toggle status', () => {
  const apis: WorkspaceExternalApi[] = [
    {
      id: 'ext-api-1',
      workspaceId: 'ws-personal-test',
      name: 'PLM BOM Webhook',
      method: 'POST',
      endpointUrl: 'https://plm.internal/api/v2/bom-sync',
      authMode: 'Bearer JWT',
      purpose: 'Sync CAD BOM parameters',
      status: 'active',
      lastSyncedLabel: '5m ago'
    },
    {
      id: 'ext-api-2',
      workspaceId: 'ws-team-aero',
      name: 'WindTunnel Telemetry Feed',
      method: 'GET',
      endpointUrl: 'https://tunnel.aero.internal/v1/stream',
      authMode: 'mTLS SPIFFE',
      purpose: 'Stream wind tunnel pressure',
      status: 'active',
      lastSyncedLabel: '1h ago'
    }
  ];

  const scoped = getWorkspaceExternalApis(sampleWorkspace, apis);
  assert.equal(scoped.length, 1);
  assert.equal(scoped[0].name, 'PLM BOM Webhook');

  const badUrl = createWorkspaceExternalApi(sampleWorkspace, {
    name: 'Invalid URL API',
    method: 'GET',
    endpointUrl: 'ftp://invalid-endpoint',
    authMode: 'API Key'
  });
  assert.equal(badUrl.ok, false);

  const created = createWorkspaceExternalApi(sampleWorkspace, {
    name: 'Material MatWeb Mirror',
    method: 'GET',
    endpointUrl: 'https://matdb.internal/v1/alloys',
    authMode: 'API Key'
  });
  assert.equal(created.ok, true);
  if (created.ok) {
    assert.equal(created.api.workspaceId, sampleWorkspace.id);
    assert.equal(created.workspace.externalApiIds?.includes(created.api.id), true);
    const paused = toggleWorkspaceExternalApiStatus([created.api], created.api.id);
    assert.equal(paused[0].status, 'paused');
  }
});
