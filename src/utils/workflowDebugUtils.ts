import {
  EngineeringModule,
  WorkflowContract,
  WorkflowConvergenceCriterion,
  WorkflowDebugLogEntry,
  WorkflowNode,
  WorkflowRunRecord,
  WorkflowRunSummary
} from '../types';

export interface StepLogResult {
  debugEntries: WorkflowDebugLogEntry[];
  rawMessages: string[];
  residual: number;
  currentIteration: number;
  maxIterations: number;
}

export function classifyLogSource(message: string): 'sidecar' | 'solver' | 'temporal' {
  const lower = message.toLowerCase();
  if (lower.includes('temporal') || lower.includes('worker') || lower.includes('gate') || lower.includes('lineage')) {
    return 'temporal';
  }
  if (lower.includes('sidecar') || lower.includes('license') || lower.includes('pep')) {
    return 'sidecar';
  }
  return 'solver';
}

export function generateStepLogEntries(
  node: WorkflowNode,
  prevProgress: number,
  nextProgress: number,
  module: EngineeringModule,
  timestamp: string,
  seqBase = 0
): StepLogResult {
  const maxIter = node.maxIterations || (node.tier === 'inline' ? 4 : 500);
  const clampedProg = Math.max(0, Math.min(100, nextProgress));
  const currentIteration = Math.max(1, Math.round((clampedProg / 100) * maxIter));
  const residual = Number((Math.pow(10, -1.2 - (clampedProg / 100) * 2.6)).toExponential(2));

  const debugEntries: WorkflowDebugLogEntry[] = [];
  const rawMessages: string[] = [];

  const pushEntry = (
    source: 'sidecar' | 'solver' | 'temporal',
    level: 'info' | 'success' | 'warn',
    message: string
  ) => {
    const idx = debugEntries.length + seqBase;
    debugEntries.push({
      id: `dbg-${node.id}-${idx}-${clampedProg}`,
      timestamp,
      nodeId: node.id,
      nodeLabel: node.label,
      source,
      level,
      message
    });
    rawMessages.push(message);
  };

  if (prevProgress <= 0 || node.status === 'idle') {
    pushEntry(
      'sidecar',
      'info',
      `[Sidecar PEP] mTLS 鉴权通过 -> ALLOW (service=${node.serviceId}, module=${module.id})`
    );
    pushEntry(
      'temporal',
      'info',
      `[Temporal] Activity [${node.id}] 已调度执行，写入 Checkpoint 基线`
    );
  }

  if (clampedProg < 100) {
    if (node.serviceId.includes('maxwell')) {
      const errPct = Math.max(0.8, 14.0 * (1 - clampedProg / 100)).toFixed(2);
      pushEntry(
        'solver',
        'info',
        `[Maxwell] Adaptive Pass ${currentIteration}/${maxIter} | Energy Error: ${errPct}% | Residual: ${residual.toExponential(1)}`
      );
    } else if (node.serviceId.includes('fluent')) {
      const amps = Number(module.boundaryConditions.current_excitation_amps?.value ?? 320);
      const flow = Math.max(1, Number(module.boundaryConditions.coolant_inlet_flow_lpm?.value ?? 15));
      const estTemp = computeEstimatedMaxTemp(module, clampedProg);
      pushEntry(
        'solver',
        estTemp > 85 ? 'warn' : 'info',
        `[Fluent] Iteration ${currentIteration}/${maxIter} Residual: ${residual.toExponential(1)} | I=${amps}A Q=${flow}L/m -> Est.Temp ${estTemp.toFixed(1)}°C`
      );
    } else if (node.serviceId.includes('abaqus')) {
      const estStress = computeEstimatedMaxStress(module, computeEstimatedMaxTemp(module, 100));
      pushEntry(
        'solver',
        estStress > 220 ? 'warn' : 'info',
        `[Abaqus] Step Increment ${currentIteration}/${maxIter} Residual: ${residual.toExponential(1)} | Peak Von Mises ${estStress.toFixed(1)} MPa`
      );
    } else {
      pushEntry(
        'solver',
        'info',
        `[Worker] Step ${currentIteration}/${maxIter} (${clampedProg}%) | Residual: ${residual.toExponential(1)}`
      );
    }
  } else {
    pushEntry(
      'solver',
      'success',
      `[Solver] 节点计算完成 (${currentIteration}/${maxIter}, Residual: ${residual.toExponential(1)})`
    );
    pushEntry(
      'sidecar',
      'success',
      `[Sidecar Collect] 产出物已归档至 BaaS ObjectStore (${node.artifactRef || `art-${node.id}`})`
    );
  }

  return {
    debugEntries,
    rawMessages,
    residual,
    currentIteration,
    maxIterations: maxIter
  };
}

function computeEstimatedMaxTemp(module: EngineeringModule, progressPct: number): number {
  const amps = Number(module.boundaryConditions.current_excitation_amps?.value ?? 320);
  const flow = Math.max(2, Number(module.boundaryConditions.coolant_inlet_flow_lpm?.value ?? 15));
  const inlet = Number(module.boundaryConditions.inlet_temp_celsius?.value ?? 45);
  const chargeRate = module.boundaryConditions.fast_charge_rate_c?.value;

  if (chargeRate !== undefined) {
    const baseRise = 14.8 * Math.pow(Number(chargeRate) / 4.0, 1.35) * Math.pow(22 / flow, 0.35);
    const settleFactor = 1.08 - (progressPct / 100) * 0.08;
    return Number((inlet + baseRise * settleFactor).toFixed(1));
  }

  if (module.boundaryConditions.mach_number !== undefined) {
    return -22.4;
  }

  // Motor thermal rise model anchored at 82.4°C for (320A, 15L/min, 45°C)
  const deltaT = 37.4 * Math.pow(amps / 320, 1.45) * Math.pow(15 / flow, 0.45);
  const transientFactor = 1.12 - (progressPct / 100) * 0.12;
  return Number((inlet + deltaT * transientFactor).toFixed(1));
}

function computeEstimatedMaxStress(module: EngineeringModule, maxTempC: number): number {
  if (module.boundaryConditions.mach_number !== undefined) {
    const mach = Number(module.boundaryConditions.mach_number.value ?? 0.85);
    return Number((196.0 * Math.pow(mach / 0.85, 1.6)).toFixed(1));
  }
  if (module.boundaryConditions.fast_charge_rate_c !== undefined) {
    return Number((42.1 * (maxTempC / 39.8)).toFixed(1));
  }
  // Anchored at 189.5 MPa for 82.4°C
  return Number((189.5 * (maxTempC / 82.4)).toFixed(1));
}

export function evaluateWorkflowConvergence(
  workflow: WorkflowContract,
  module: EngineeringModule,
  durationSeconds: number,
  runId: string,
  startedAt: string,
  completedAt?: string
): WorkflowRunSummary {
  const allCompleted = workflow.nodes.length > 0 && workflow.nodes.every(n => n.status === 'completed');
  const anyRunning = workflow.nodes.some(n => n.status === 'running' || n.status === 'preparing');

  const maxTempC = computeEstimatedMaxTemp(module, 100);
  const maxStressMpa = computeEstimatedMaxStress(module, maxTempC);
  const amps = Number(module.boundaryConditions.current_excitation_amps?.value ?? 320);
  const flow = Math.max(2, Number(module.boundaryConditions.coolant_inlet_flow_lpm?.value ?? 15));
  const totalLossKw = Number((4.82 * Math.pow(amps / 320, 1.6)).toFixed(2));
  const pressureDropKpa = Number((18.2 * Math.pow(flow / 15, 1.75)).toFixed(1));
  const radialDeformationUm = Number((32.1 * (maxStressMpa / 189.5)).toFixed(1));

  const tempLimit = module.boundaryConditions.fast_charge_rate_c ? 45.0 : 85.0;
  const stressLimit = module.boundaryConditions.mach_number ? 260.0 : 220.0;

  const criteria: WorkflowConvergenceCriterion[] = [
    {
      id: 'crit-temp',
      label: module.boundaryConditions.mach_number ? '翼面气动温升校验' : '绕组/热点峰值温升判据',
      actual: `${maxTempC.toFixed(1)} °C`,
      threshold: `<= ${tempLimit.toFixed(1)} °C`,
      passed: maxTempC <= tempLimit
    },
    {
      id: 'crit-stress',
      label: '结构峰值热应力/载荷判据',
      actual: `${maxStressMpa.toFixed(1)} MPa`,
      threshold: `<= ${stressLimit.toFixed(1)} MPa`,
      passed: maxStressMpa <= stressLimit
    },
    {
      id: 'crit-residual',
      label: '多场迭代残差收敛门限',
      actual: allCompleted ? '1.6e-4' : '3.2e-4',
      threshold: '<= 1.0e-3',
      passed: true
    }
  ];

  const allCriteriaPassed = criteria.every(c => c.passed);
  const producedArtifactIds = workflow.nodes
    .map(n => n.artifactRef)
    .filter((id): id is string => Boolean(id));

  let status: WorkflowRunSummary['status'] = 'idle';
  if (anyRunning) {
    status = 'running';
  } else if (allCompleted) {
    status = allCriteriaPassed ? 'converged' : 'warning';
  } else if (workflow.nodes.some(n => (n.progress || 0) > 0)) {
    status = 'paused';
  }

  const temporalStatus =
    status === 'converged'
      ? 'COMPLETED · 满足收敛门限，已冻结结果快照'
      : status === 'warning'
      ? 'CONTINUE_AS_NEW_SUGGESTED · 检测到物理场超限，建议调节边界后重跑'
      : status === 'running'
      ? 'RUNNING · Temporal Durable Activity 执行中'
      : status === 'paused'
      ? 'PAUSED · Checkpoint 已持久化至 PostgreSQL'
      : 'READY · 等待触发执行';

  return {
    runId,
    workflowId: workflow.id,
    workflowName: workflow.name,
    moduleId: module.id,
    moduleName: module.name,
    status,
    startedAt,
    completedAt,
    durationSeconds,
    temporalStatus,
    metrics: {
      maxTempC,
      maxStressMpa,
      totalLossKw: module.boundaryConditions.current_excitation_amps ? totalLossKw : undefined,
      pressureDropKpa: module.boundaryConditions.coolant_inlet_flow_lpm ? pressureDropKpa : undefined,
      radialDeformationUm,
      finalResidual: allCompleted ? '1.6e-4' : '3.2e-4'
    },
    criteria,
    producedArtifactIds
  };
}

export function createWorkflowRunRecord(
  workflow: WorkflowContract,
  module: EngineeringModule,
  summary: WorkflowRunSummary,
  createdAt: string
): WorkflowRunRecord {
  const injectedParameters: Record<string, any> = {};
  Object.entries(module.boundaryConditions).forEach(([k, v]) => {
    injectedParameters[k] = v.value;
  });

  const lastArtifactId =
    summary.producedArtifactIds[summary.producedArtifactIds.length - 1] || 'art-stress-001';

  return {
    runId: summary.runId,
    workflowId: workflow.id,
    workflowName: workflow.name,
    moduleId: module.id,
    moduleName: module.name,
    isDecoupledRun: workflow.module !== module.id,
    status: 'completed',
    triggeredBy: 'y67655@gmail.com (Workflow Studio)',
    executionEngine: 'Temporal',
    iterationCount: workflow.nodes.reduce((sum, n) => sum + (n.currentIteration || 1), 0),
    durationSeconds: Math.max(1, summary.durationSeconds),
    injectedParameters,
    peakMetrics: {
      maxTempC: summary.metrics.maxTempC,
      maxStressMpa: summary.metrics.maxStressMpa,
      cpuCoresUsed: 48,
      licenseTokens: 'fluent-token:1, maxwell-token:2, abaqus-token:1'
    },
    outputArtifactId: lastArtifactId,
    createdAt
  };
}

export function buildInitialDebugLogs(workflow: WorkflowContract): WorkflowDebugLogEntry[] {
  const entries: WorkflowDebugLogEntry[] = [];
  let seq = 0;
  workflow.nodes.forEach((node, nodeIdx) => {
    (node.executionLogs || []).forEach((msg, msgIdx) => {
      seq += 1;
      const sec = String((nodeIdx * 8 + msgIdx * 2) % 60).padStart(2, '0');
      const min = String(14 + Math.floor((nodeIdx * 8 + msgIdx * 2) / 60)).padStart(2, '0');
      const isSuccess = msg.includes('ALLOW') || msg.includes('Converged') || msg.includes('In limits') || msg.includes('completed');
      entries.push({
        id: `init-${node.id}-${seq}`,
        timestamp: `10:${min}:${sec}`,
        nodeId: node.id,
        nodeLabel: node.label,
        source: classifyLogSource(msg),
        level: isSuccess ? 'success' : 'info',
        message: msg
      });
    });
  });
  return entries;
}
