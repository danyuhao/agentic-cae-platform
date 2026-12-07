import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildInitialDebugLogs,
  classifyLogSource,
  createWorkflowRunRecord,
  evaluateWorkflowConvergence,
  generateStepLogEntries
} from './workflowDebugUtils.ts';
import { EngineeringModule, WorkflowContract } from '../types/index.ts';

const mockModule: EngineeringModule = {
  id: 'DriveMotor-Model-800V',
  name: '800V 永磁同步驱动电机定转子总成',
  domain: '电驱动',
  geometryAsset: {
    uri: 's3://baas/motor.step',
    format: 'STEP',
    fileSize: '142 MB',
    description: 'Motor CAD'
  },
  meshAsset: {
    uri: 's3://baas/motor.msh',
    elementCount: '842,100',
    qualityMetrics: 'Orthogonal > 0.38'
  },
  materials: [],
  boundaryConditions: {
    current_excitation_amps: { label: '相电流', value: 320, unit: 'A', description: 'Phase amps' },
    coolant_inlet_flow_lpm: { label: '冷却流量', value: 15, unit: 'L/min', description: 'Coolant flow' },
    inlet_temp_celsius: { label: '进水温度', value: 45, unit: '°C', description: 'Inlet temp' }
  },
  linkedWorkflowId: 'wf-motor-thermal-stress',
  baasProject: 'EV-2026',
  accessRole: 'ROLE_SIMULATION_ENGINEER'
};

const mockWorkflow: WorkflowContract = {
  id: 'wf-motor-thermal-stress',
  name: '电机多物理场耦合自动化流',
  version: '1.2.0',
  module: 'DriveMotor-Model-800V',
  description: 'Test workflow',
  nodes: [
    {
      id: 'node-1-em',
      label: 'Maxwell 电磁损耗计算',
      serviceId: 'maxwell-em-service',
      tier: 'solver',
      inputs: {},
      outputs: {},
      status: 'completed',
      progress: 100,
      currentIteration: 8,
      artifactRef: 'art-em-loss-001',
      executionLogs: ['[Sidecar PEP] ALLOW (3ms)', '[Maxwell] Converged']
    },
    {
      id: 'node-3-fluent',
      label: 'Fluent 流体与温度场计算',
      serviceId: 'fluent-thermal-service',
      tier: 'solver',
      inputs: {},
      outputs: {},
      status: 'completed',
      progress: 100,
      currentIteration: 500,
      artifactRef: 'art-fluent-temp-003',
      executionLogs: ['[Temporal] Activity started']
    }
  ],
  edges: [],
  rawYaml: 'workflow: test',
  publishedApi: {
    endpoint: '/api/v1/workflows/test/execute',
    method: 'POST',
    tokenRequirement: 'Bearer token',
    samplePayload: {}
  },
  status: 'published'
};

test('classifyLogSource identifies sidecar, temporal, and solver logs', () => {
  assert.equal(classifyLogSource('[Sidecar PEP] Check -> ALLOW'), 'sidecar');
  assert.equal(classifyLogSource('[Temporal] Activity checkpoint saved'), 'temporal');
  assert.equal(classifyLogSource('[Fluent] Iteration 100/500 Residual: 1e-3'), 'solver');
});

test('generateStepLogEntries emits initial sidecar/temporal logs and completion artifacts', () => {
  const startStep = generateStepLogEntries(
    { ...mockWorkflow.nodes[1], status: 'idle', progress: 0 },
    0,
    25,
    mockModule,
    '10:15:01'
  );
  assert.equal(startStep.debugEntries.length, 3);
  assert.equal(startStep.debugEntries[0].source, 'sidecar');
  assert.equal(startStep.debugEntries[1].source, 'temporal');
  assert.equal(startStep.debugEntries[2].source, 'solver');

  const doneStep = generateStepLogEntries(
    { ...mockWorkflow.nodes[1], status: 'running', progress: 75 },
    75,
    100,
    mockModule,
    '10:15:05'
  );
  assert.equal(doneStep.debugEntries.length, 2);
  assert.ok(doneStep.debugEntries.every(e => e.level === 'success'));
  assert.match(doneStep.debugEntries[1].message, /art-fluent-temp-003/);
});

test('evaluateWorkflowConvergence returns converged for nominal 320A motor boundary', () => {
  const summary = evaluateWorkflowConvergence(
    mockWorkflow,
    mockModule,
    12,
    'run-test-001',
    '10:15:00',
    '10:15:12'
  );
  assert.equal(summary.status, 'converged');
  assert.equal(summary.metrics.maxTempC, 82.4);
  assert.equal(summary.metrics.maxStressMpa, 189.5);
  assert.equal(summary.criteria.every(c => c.passed), true);
  assert.deepEqual(summary.producedArtifactIds, ['art-em-loss-001', 'art-fluent-temp-003']);
});

test('evaluateWorkflowConvergence flags warning when boundary current overheats winding', () => {
  const hotModule: EngineeringModule = {
    ...mockModule,
    boundaryConditions: {
      ...mockModule.boundaryConditions,
      current_excitation_amps: { ...mockModule.boundaryConditions.current_excitation_amps, value: 450 }
    }
  };
  const summary = evaluateWorkflowConvergence(
    mockWorkflow,
    hotModule,
    14,
    'run-test-hot',
    '10:20:00',
    '10:20:14'
  );
  assert.equal(summary.status, 'warning');
  assert.ok((summary.metrics.maxTempC || 0) > 85);
  assert.equal(summary.criteria.find(c => c.id === 'crit-temp')?.passed, false);
});

test('createWorkflowRunRecord builds valid WorkflowRunRecord for DatabaseConsole', () => {
  const summary = evaluateWorkflowConvergence(
    mockWorkflow,
    mockModule,
    10,
    'run-db-001',
    '10:30:00',
    '10:30:10'
  );
  const record = createWorkflowRunRecord(mockWorkflow, mockModule, summary, '2026-11-18 10:30:10');
  assert.equal(record.runId, 'run-db-001');
  assert.equal(record.status, 'completed');
  assert.equal(record.executionEngine, 'Temporal');
  assert.equal(record.peakMetrics?.maxTempC, 82.4);
  assert.equal(record.outputArtifactId, 'art-fluent-temp-003');
});

test('buildInitialDebugLogs converts static node executionLogs into structured entries', () => {
  const logs = buildInitialDebugLogs(mockWorkflow);
  assert.equal(logs.length, 3);
  assert.equal(logs[0].nodeId, 'node-1-em');
  assert.equal(logs[2].source, 'temporal');
});
