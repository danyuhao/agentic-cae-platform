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
  // ===== 数字团队模型扩展（docs/IA-Design.md §3.1）=====
  github: GithubIssueRef; // 真实代码仓血缘（cae/business-apps#N）
  state7: RequirementState7; // 七态状态机
  tier: TaskTier; // 分级：轻量 ≤5 轮 / 核心 ≤3 轮
  reworkCount: number; // 返工轮次计数
  quota: TaskQuota; // 配额与用量（80% 预警）
  baseline: BaselineStatus; // 基线状态（准基线未补签则不过 G2）
}

// ===== 需求线扩展类型（IA-Design §3.1）=====
export interface GithubIssueRef {
  repo: string; // e.g. 'cae/business-apps'
  number: number;
  url: string;
  state: 'open' | 'closed';
}

export type RequirementState7 =
  | 'draft' // 草稿
  | 'pending-sign' // 待签（G1 前）
  | 'executing' // 执行中
  | 'blocked' // 阻塞（返工超限 / 超配额）
  | 'pending-approval' // 待批（G2 前）
  | 'delivered' // 已交付
  | 'cancelled'; // 取消

export type TaskTier = 'light' | 'core';

export type BaselineStatus = 'none' | 'provisional' | 'official';

export interface TaskQuota {
  machineHours: number; // 分配机时
  tokens: number; // 分配 token
  usedMachineHours: number;
  usedTokens: number;
}

// ===== 检查项（IA-Design §6：ID · 触发时机 · 校验逻辑 · 拦截动作 · 规则来源）=====
export interface CheckItem {
  id: string; // e.g. 'CHK-001'
  trigger: string; // 触发时机
  logic: string; // 校验逻辑
  action: string; // 拦截动作
  source: string; // 规则来源（事故转化 / 人工沉淀 / 排查材料起草）
  enabled: boolean;
}

// ===== 三类单据（IA-Design §6）=====
export type RequirementTicketKind = 'clarify' | 'change';

export interface RequirementTicket {
  id: string;
  kind: RequirementTicketKind;
  taskId: string; // 挂在已有需求线上
  title: string;
  detail: string;
  status: 'open' | 'closed';
  affectsAcceptance?: boolean; // 变更型：影响验收则需退回待签重走 G1
  expectedFormat?: string; // 澄清型：期望回复格式
  createdLabel: string;
}

export interface DefectTicket {
  id: string;
  taskId: string;
  severity: 'P0' | 'P1' | 'P2' | 'P3';
  summary: string;
  reproduce: string; // 复现路径
  expected: string; // 预期输出
  actual: string; // 实际输出
  evidence: string; // 现场日志证据
  reworkCount: number; // 当前返工轮次
  status: 'open' | 'fixed';
  createdLabel: string;
}

export interface InterventionRecord {
  id: string;
  taskId: string;
  initiator: string; // 发起人（人类负责人）
  targetAgent: string; // 目标 agent handle
  kind: 'correction' | 'override'; // 纠错 / 改判
  baseVersion: string; // 锁定的版本基底
  resultVersion?: string; // 修复后的新版本
  gateResult?: 'passed' | 'failed'; // 重跑门禁结果（直通引发的失败计入度量）
  note: string;
  createdLabel: string;
}

// ===== Inbox 需求线索（候选材料，非单据，IA-Design §5）=====
export interface LeadItem {
  id: string;
  sourceChannel: string; // 来源渠道（企业通信频道 / 线上问题系统）
  summary: string; // 原始内容摘要
  draft: string; // Intake 整理的规格草案
  status: 'pending' | 'converted';
  convertedTaskId?: string; // 转化后生成的需求线
  createdLabel: string;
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

/** PR 文件分类（Linear Review Properties 实测：Implementation / Tests / Documentation / Assets） */
export type GitPrFileCategory = 'implementation' | 'tests' | 'documentation' | 'assets';

/** Diff 单个文件行：路径 + 增减统计 + 分类（用于 Diff 文件列表与 Properties 分类统计） */
export interface GitPrFile {
  path: string;
  additions: number;
  deletions: number;
  category: GitPrFileCategory;
  /** 该文件含合并冲突标记（右栏 Conflicts 定位、Diff 列表红色标记的数据依据） */
  conflicted?: boolean;
}

/** Overview Activity 时间线事件（Linear：Opened by → pushed N commits → committed hash + message） */
export interface GitPrActivityEvent {
  id: string;
  actor: string;
  action: string;
  /** commit hash / 提交说明等可选细节 */
  detail?: string;
  timeLabel: string;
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
  /** 目标分支（Linear 详情头：master ← branch） */
  baseBranch: string;
  /** 人类作者（Linear：Opened by 余浩） */
  author: string;
  /** 冲突徽章（Linear 列表行红色 X：Branch has conflicts） */
  hasConflicts: boolean;
  /** 关联 issue chip；缺省 = No issue */
  linkedIssueLabel?: string;
  /** Properties：检视人 */
  reviewers: string[];
  /** Diff 文件列表 + Properties 分类统计（求和与 diffStats 一致） */
  files: GitPrFile[];
  /** Overview Activity 时间线 */
  activity: GitPrActivityEvent[];
}


// ===== UI/UX 设计知识库（12-11 新增：Documents 第五 tab「设计知识库」）=====
/** 八分类：信息架构 / 交互设计 / 视觉设计 / 设计原则 / 方法论 / 书单资源 / 练习路径 / 自查清单 */
export type UxKbCategory =
  | 'ia'
  | 'ixd'
  | 'visual'
  | 'principle'
  | 'method'
  | 'resource'
  | 'practice'
  | 'checklist';

export interface UxKbItem {
  id: string;
  category: UxKbCategory;
  title: string;
  /** 一句话摘要（卡片形态展示） */
  summary: string;
  /** 正文段落 */
  body: string[];
  tags: string[];
  /** 关联案例 id 列表（案例为一等实体 UxKbCase，双向互链，12-14 升级） */
  caseRefIds?: string[];
  /** 出处（书 / 定律 / 网站），可选 */
  source?: string;
  relatedIds: string[];
}

/**
 * 案例一等实体（12-14 升级）：知识库第三种访问模式「按案例」。
 * 案例模板五段式：背景 → 问题 → 拍板 → 验证 → 复盘。
 * itemIds 为反链——与 UxKbItem.caseRefIds 保持双向一致（有数据完整性测试保证）。
 */
/** Design Token 分组（12-14 新增：知识库第四种访问模式「Token 速查」） */
export type UxKbTokenGroup =
  | 'surface'
  | 'text'
  | 'border'
  | 'brand'
  | 'semantic'
  | 'type'
  | 'radius'
  | 'layout'
  | 'numeric';

/** 单个 design token：name = --linear-* 变量名或组件层事实类名，value = 实际值 */
export interface UxKbToken {
  id: string;
  group: UxKbTokenGroup;
  name: string;
  value: string;
  /** 用在哪（真实使用位置） */
  usage: string;
}

export interface UxKbCase {
  id: string;
  title: string;
  /** 拍板日期（'12-11'）或 '既有实践' */
  date: string;
  /** 模板①背景：当时界面的形态 */
  background: string;
  /** 模板②问题：为什么冗余/错位/难用 */
  problem: string;
  /** 模板③拍板：最终怎么改 */
  decision: string;
  /** 模板④验证：怎么确认改对了（lint/test/curl/对照截图） */
  verification: string;
  /** 模板⑤复盘：学到了什么，下次怎么用 */
  review: string;
  /** 反链相关知识条目 id（与条目 caseRefIds 双向一致） */
  itemIds: string[];
}

export interface UxKbFlowStep {
  id: string;
  title: string;
  description: string;
  /** 该步骤关联的知识条目 id */
  itemIds: string[];
}

/** 流程：以步骤串联知识条目（「改 UI 前自查」「学习路径五步」「设计顺序 IA→IxD→Visual」） */
export interface UxKbFlow {
  id: string;
  title: string;
  description: string;
  steps: UxKbFlowStep[];
}

// ===== Documents 文档视图（12-16 新增：左 rail + 文档首页 hub 整改） =====

/** Documents 子 tab：overview = 文档首页（12-16 新增），其余五项为分区 */
export type DocumentsSubTab = 'overview' | 'apis' | 'manuals' | 'skills' | 'arch' | 'uxkb';

/** 文档分区静态描述（不含 overview；计数由 utils 从真实数据动态合并） */
export interface DocsHubSection {
  id: Exclude<DocumentsSubTab, 'overview'>;
  label: string;
  /** 一句话说明这个分区装什么 */
  description: string;
  /** 内含内容示例（首页卡片上展示 2-3 条） */
  highlights: string[];
}

/** rail 条目 = 静态描述 + 动态计数（overview 计数为 null） */
export interface DocsRailItem {
  id: DocumentsSubTab;
  label: string;
  description: string;
  highlights: string[];
  count: number | null;
}

/** 各分区动态计数输入（来源 AppContext 真实数据；arch 画布视图无条目概念，允许 null） */
export interface DocsSectionCounts {
  apis: number;
  manuals: number;
  skills: number;
  arch: number | null;
  uxkb: number;
}

// ===== Agent Skill 目录条目（12-16 自 KnowledgeView 硬编码数组提取到数据层） =====
/** 任务类别（与 createDigitalTask 的 category 对齐） */
export type AgentSkillCategory = 'service_edit' | 'workflow_edit' | 'simulation_run';

export interface AgentSkill {
  id: string;
  name: string;
  agentId: string;
  agentName: string;
  triggerDesc: string;
  tags: string[];
  defaultTaskTitle: string;
  category: AgentSkillCategory;
}
