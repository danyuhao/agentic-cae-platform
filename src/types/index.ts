export type PlaneId = 'experience' | 'control' | 'runtime' | 'data' | 'external';

export type ToolTier = 'inline' | 'lightweight' | 'solver';
export type ToolRuntime = 'k8s' | 'vm' | 'hpc' | 'external';
export type ToolDomain = 'thermal' | 'structural' | 'fluid' | 'em' | 'multiphysics';

export interface ToolContract {
  tool: string;
  version: string;
  domain: ToolDomain;
  docs: string; // Multimodal docs URI snapshot
  owner: string;
  os: 'windows' | 'linux' | 'all';
  licenseType: 'license-server' | 'node-locked' | 'open-source';
  tokenCost: number;
  description: string;
  icon?: string;
}

export interface ServiceContract {
  tool: string;
  version: string;
  service: string;
  domain: ToolDomain;
  tier: ToolTier;
  runtime: ToolRuntime;
  os: 'windows' | 'linux';
  hostRequirement?: string;
  inputs: Array<{ name: string; type: 'artifact' | 'float' | 'int' | 'string' | 'boolean'; description: string; defaultVal?: any }>;
  outputs: Array<{ name: string; type: 'artifact' | 'float' | 'json'; description: string }>;
  resources: {
    cpu: number;
    mem: string;
    license: string;
    gpu: boolean;
  };
  progress: {
    parser: 'regex' | 'json';
    pattern: string;
  };
  lifecycle: {
    prepare: string;
    run: string;
    status: string;
    control: string;
    collect: string;
    describe: string;
  };
  status: 'active' | 'draft' | 'deprecated';
}

export interface ValidationCheckResult {
  ruleId: string;
  title: string;
  category: 'lifecycle' | 'schema' | 'telemetry' | 'resource' | 'security';
  status: 'pass' | 'fail' | 'warning';
  details: string;
}

export interface ServiceLifecycleItem {
  id: string;
  serviceContract: ServiceContract;
  stage: 'draft' | 'validating' | 'staging' | 'promoted' | 'deprecated';
  environment: 'development' | 'staging' | 'production';
  validationResults: ValidationCheckResult[];
  sandboxTest: {
    runId?: string;
    status: 'untested' | 'running' | 'passed' | 'failed';
    durationSec?: number;
    logSample?: string[];
    testedAt?: string;
  };
  deployedHost?: string;
  promotedAt?: string;
  promotedBy?: string;
  contractHash?: string;
}

export interface WorkflowNode {
  id: string;
  label: string;
  serviceId: string;
  tier: ToolTier;
  inputs: Record<string, any>;
  outputs: Record<string, any>;
  x?: number;
  y?: number;
  status?: 'idle' | 'preparing' | 'running' | 'paused' | 'collecting' | 'completed' | 'failed';
  progress?: number;
  currentIteration?: number;
  maxIterations?: number;
  residual?: number;
  checkpointId?: string;
  artifactRef?: string;
  executionLogs?: string[];
}

export interface WorkflowEdge {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string;
  targetHandle?: string;
  label?: string;
  type?: 'direct' | 'feedback_loop' | 'sync';
}

export interface EngineeringModule {
  id: string; // e.g. 'DriveMotor-Model-800V'
  name: string; // e.g. '800V 永磁同步驱动电机定转子总成'
  domain: string; // e.g. '新能源三电系统 / 电驱动'
  icon?: string;
  geometryAsset: {
    uri: string;
    format: string;
    fileSize: string;
    description: string;
  };
  meshAsset: {
    uri: string;
    elementCount: string;
    qualityMetrics: string;
  };
  materials: Array<{ component: string; grade: string; spec: string }>;
  boundaryConditions: Record<string, { label: string; value: any; unit: string; description: string; step?: number }>;
  linkedWorkflowId: string;
  baasProject: string;
  accessRole: string;
}

export interface WorkflowContract {
  id: string;
  name: string;
  version: string;
  module: string;
  description: string;
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
  rawYaml: string;
  frozenAt?: string;
  publishedApi: {
    endpoint: string;
    method: 'POST';
    tokenRequirement: string;
    samplePayload: any;
  };
  status: 'published' | 'draft' | 'under_review';
  temporalWorkflowCode?: string;
  couplingType?: string;
}

export interface HostProfile {
  id: string;
  name: string;
  os: 'windows' | 'linux';
  hostClass: string;
  resources: {
    cpu: { total: number; used: number };
    memGiB: { total: number; used: number };
    gpu: { total: number; used: number };
    diskGiB: { total: number; used: number };
  };
  installedTools: Array<{ tool: string; version: string; tier: ToolTier }>;
  licenseBinding: {
    type: 'node-locked' | 'server-token';
    ipOrMac?: string;
    availableTokens: number;
    totalTokens: number;
    tokenKey: string;
  };
  policies: {
    installCoexistence: 'shared' | 'exclusive';
    runtimeConcurrency: 'concurrent' | 'exclusive';
    isolation: 'process' | 'container' | 'vm';
  };
  state: 'ready' | 'busy' | 'drifting' | 'scaled_to_zero' | 'cold_starting';
  currentRunningJobId?: string;
  hostAgentVersion: string;
  lastHeartbeat: string;
}

export interface JobRequest {
  id: string;
  name: string;
  tool: string;
  version: string;
  requiredCpu: number;
  requiredMemGiB: number;
  requiredGpu: boolean;
  requiredToken: string;
  tokenCount: number;
  requestedBy: string;
  targetModule: string;
  priority: 'critical' | 'high' | 'normal' | 'batch';
}

export interface BinPackStep {
  step: number;
  title: string;
  rule: string;
  detail: string;
  passedCandidateIds: string[];
  rejectedCandidateIds: { id: string; reason: string }[];
}

export interface ArtifactItem {
  id: string;
  name: string;
  type: 'cad' | 'mesh' | 'loss_distribution' | 'temperature_field' | 'stress_strain' | 'report';
  size: string;
  generatedByService: string;
  generatedAt: string;
  upstreamArtifactIds: string[];
  visualType: 'heatmap' | 'contour' | 'cloud' | 'table';
  metadata: Record<string, any>;
}

export interface AuditRecord {
  id: string;
  timestamp: string;
  subject: string;
  role: string;
  action: string;
  resource: string;
  decision: 'ALLOW' | 'DENY';
  decisionTimeMs: number;
  failMode: 'normal' | 'fail-closed-trigger';
  details: string;
}

export interface AgentProposal {
  id: string;
  toolName: string;
  sourceDocUri: string;
  generatedContract: ServiceContract;
  testSuites: {
    name: string;
    inputs: Record<string, any>;
    expectedOutputs: Record<string, any>;
    status: 'pass' | 'fail' | 'pending';
  }[];
  stubMockResponses: Record<string, any>;
  schemaValid: boolean;
  status: 'pending_review' | 'approved' | 'rejected';
  generatedTimestamp: string;
  rationale: string;
}

export interface WorkflowRunRecord {
  runId: string;
  workflowId: string;
  workflowName: string;
  moduleId: string;
  moduleName: string;
  isDecoupledRun: boolean;
  status: 'completed' | 'running' | 'queued' | 'failed';
  triggeredBy: string;
  executionEngine: 'Temporal' | 'Kubeflow' | 'Ray';
  iterationCount: number;
  durationSeconds: number;
  injectedParameters: Record<string, any>;
  peakMetrics?: {
    maxTempC?: number;
    maxStressMpa?: number;
    cpuCoresUsed?: number;
    licenseTokens?: string;
  };
  outputArtifactId?: string;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  model?: string;
  status?: 'success' | 'fallback' | 'error';
  codeSnippet?: {
    language: string;
    code: string;
    title: string;
    type: 'shim' | 'workflow' | 'docker' | 'general';
  };
}

export interface ShimGenerationParams {
  toolName: string;
  solverType: string;
  cliPattern: string;
  licenseType: string;
  stopSignal: string;
  description: string;
}

export interface WorkflowGenerationParams {
  prompt: string;
  domain: string;
  couplingType: string;
  solvers: string[];
}

export type ToolHealthStatus = 'healthy' | 'degraded' | 'critical' | 'standby';

export interface ToolHealthMetric {
  toolId: string;
  name: string;
  domain: ToolDomain;
  version: string;
  status: ToolHealthStatus;
  latencyMs: number;
  p99LatencyMs: number;
  uptimePercent: number;
  lastHeartbeat: string;
  endpoint: string;
  protocol: 'gRPC / mTLS' | 'HTTP/2 PTY' | 'IPC / SharedMem';
  activeInstances: number;
  errorRate: number;
  latencyHistory: number[];
  hostName: string;
}

export interface WorkflowDebugLogEntry {
  id: string;
  timestamp: string;
  nodeId: string;
  nodeLabel: string;
  source: 'sidecar' | 'solver' | 'temporal';
  level: 'info' | 'success' | 'warn';
  message: string;
}

export interface WorkflowConvergenceCriterion {
  id: string;
  label: string;
  actual: string;
  threshold: string;
  passed: boolean;
}

export interface WorkflowRunSummary {
  runId: string;
  workflowId: string;
  workflowName: string;
  moduleId: string;
  moduleName: string;
  status: 'idle' | 'running' | 'paused' | 'converged' | 'warning';
  startedAt: string;
  completedAt?: string;
  durationSeconds: number;
  temporalStatus: string;
  metrics: {
    maxTempC?: number;
    maxStressMpa?: number;
    totalLossKw?: number;
    pressureDropKpa?: number;
    radialDeformationUm?: number;
    finalResidual: string;
  };
  criteria: WorkflowConvergenceCriterion[];
  producedArtifactIds: string[];
}
export type TaskStatus = 'backlog' | 'in_progress' | 'in_review' | 'done';
export type TaskCategory = 'service_edit' | 'workflow_edit' | 'simulation_run' | 'infra_ops';
export type TaskPriority = 'urgent' | 'high' | 'medium' | 'low';

export interface DigitalEmployee {
  id: string;
  name: string;
  handle: string;
  roleTitle: string;
  specialty: string;
  avatarCode: string;
  status: 'active' | 'idle';
  capabilities: string[];
  /** SDLC 交付维度：需求 / 开发 / 测试 / 检视 / 交付 */
  phase: '需求' | '开发' | '测试' | '检视' | '交付';
  /** 权限边界说明（业务仓可写；平台核心仓人主导、agent 只读消费） */
  scopeNote: string;
}

export interface TaskActivityItem {
  id: string;
  actor: string;
  actorType: 'human' | 'agent' | 'system';
  action: string;
  timestampLabel: string;
  detail?: string;
}

export interface DigitalTask {
  id: string;
  code: string; // e.g. CAE-104
  title: string;
  description: string;
  status: TaskStatus;
  category: TaskCategory;
  priority: TaskPriority;
  ownerName: string;
  delegateAgentId: string | null;
  departmentId: 'ev-powertrain' | 'aero-research' | 'platform-core';
  departmentLabel: string;
  moduleId?: string;
  linkedWorkflowId?: string;
  linkedServiceId?: string;
  labels: string[];
  createdMinutesAgo: number;
  updatedMinutesAgo: number;
  updatedLabel: string;
  createdLabel: string;
  sessionTitle: string;
  sessionState: 'running' | 'finished' | 'waiting';
  executionSummary: string;
  executionProgress?: number; // Shown strictly INSIDE task detail, never on list rows
  agentPlanSteps: Array<{ label: string; done: boolean }>;
  activities: TaskActivityItem[];
  relatedTaskCodes?: string[];
}

export type WorkspaceMemberRole = 'Owner' | 'Dev' | 'Ops' | 'Simulation';

export interface WorkspaceMember {
  id: string;
  name: string;
  email: string;
  role: WorkspaceMemberRole;
  status: 'active' | 'invited';
  avatarInitials: string;
}

export interface WorkspaceDataSource {
  id: string;
  label: string;
  engine: 'PostgreSQL' | '磐石 BaaS SQL' | 'MySQL';
  connectionUri: string;
  schemaNamespace: string;
  syncStatus: 'connected' | 'syncing';
  lastSyncAt: string;
}

export type WorkspaceFunctionBackend = 'Python Worker' | 'WASM Edge' | 'FastAPI Sidecar';

export interface WorkspaceFunctionItem {
  id: string;
  workspaceId: string | 'shared';
  name: string;
  runtimeBackend: WorkspaceFunctionBackend;
  entrypoint: string;
  description: string;
  status: 'active' | 'draft';
  memoryMb: number;
  timeoutSec: number;
  updatedLabel: string;
}

export type ExternalApiAuthMode = 'Bearer JWT' | 'API Key' | 'mTLS SPIFFE' | 'OAuth2';

export interface WorkspaceExternalApi {
  id: string;
  workspaceId: string;
  name: string;
  method: 'GET' | 'POST' | 'PUT' | 'GRAPHQL';
  endpointUrl: string;
  authMode: ExternalApiAuthMode;
  purpose: string;
  status: 'active' | 'paused';
  lastSyncedLabel: string;
}

export interface WorkspaceProfile {
  id: string;
  name: string;
  shortCode: string;
  kind: 'personal' | 'team';
  description: string;
  accentColor: string;
  dataSource: WorkspaceDataSource;
  gitRepo: {
    repoName: string;
    branch: string;
    syncAgent: string;
  };
  computeQuota: {
    maxCpuCores: number;
    maxTokens: number;
    hostPoolLabel: string;
  };
  moduleIds: string[];
  workflowIds: string[];
  functionIds: string[];
  externalApiIds?: string[];
  members: WorkspaceMember[];
}

export interface GitPrReviewItem {
  id: string;
  prNumber: number;
  title: string;
  kind: 'microservice' | 'function';
  repo: string;
  branch: string;
  commitSha: string;
  authorAgent: string;
  status: 'pending_review' | 'approved' | 'changes_requested';
  linkedLifecycleId?: string;
  diffStats: { filesChanged: number; additions: number; deletions: number };
  updatedLabel: string;
  summary: string;
  diffHunk: string;
}

