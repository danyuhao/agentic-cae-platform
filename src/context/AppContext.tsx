import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import {
  ToolContract,
  ServiceContract,
  WorkflowContract,
  EngineeringModule,
  HostProfile,
  ArtifactItem,
  AuditRecord,
  AgentProposal,
  JobRequest,
  BinPackStep,
  WorkflowRunRecord,
  ServiceLifecycleItem,
  ToolHealthMetric,
  WorkflowDebugLogEntry,
  WorkflowRunSummary,
  DigitalEmployee,
  DigitalTask,
  TaskStatus,
  TaskCategory,
  TaskPriority,
  WorkspaceProfile,
  WorkspaceMember,
  WorkspaceMemberRole,
  WorkspaceDataSource,
  WorkspaceExternalApi,
  WorkspaceFunctionBackend,
  WorkspaceFunctionItem,
  ExternalApiAuthMode,
  GitPrReviewItem,
  CheckItem,
  RequirementTicket,
  DefectTicket,
  InterventionRecord,
  LeadItem,
  DocumentsSubTab
} from '../types';
import { AgentSession, createInitialSessions } from '../utils/agentSessionUtils';
import {
  INITIAL_TOOLS,
  INITIAL_SERVICES,
  INITIAL_WORKFLOWS,
  INITIAL_MODULES,
  INITIAL_HOSTS,
  INITIAL_ARTIFACTS,
  INITIAL_AUDIT_LOGS,
  INITIAL_PROPOSALS,
  INITIAL_WORKFLOW_RUNS,
  INITIAL_LIFECYCLE_SERVICES,
  INITIAL_TOOL_HEALTH,
  INITIAL_DIGITAL_EMPLOYEES,
  INITIAL_DIGITAL_TASKS,
  INITIAL_CHECK_ITEMS,
  INITIAL_REQUIREMENT_TICKETS,
  INITIAL_DEFECT_TICKETS,
  INITIAL_INTERVENTION_RECORDS,
  INITIAL_LEAD_ITEMS,
  INITIAL_WORKSPACES,
  INITIAL_WORKSPACE_FUNCTIONS,
  INITIAL_WORKSPACE_EXTERNAL_APIS,
  INITIAL_GIT_PRS
} from '../data/mockData';
import {
  buildInitialDebugLogs,
  createWorkflowRunRecord,
  evaluateWorkflowConvergence,
  generateStepLogEntries
} from '../utils/workflowDebugUtils';
import { toggleReviewer } from '../utils/gitPrUtils';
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
} from '../utils/workspaceUtils';

interface AppContextType {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  selectedWorkflow: WorkflowContract;
  setSelectedWorkflow: React.Dispatch<React.SetStateAction<WorkflowContract>>;
  workflows: WorkflowContract[];
  setWorkflows: React.Dispatch<React.SetStateAction<WorkflowContract[]>>;
  modules: EngineeringModule[];
  selectedModule: EngineeringModule;
  setSelectedModuleId: (id: string) => void;
  updateModuleBoundary: (moduleId: string, paramKey: string, newValue: number) => void;
  tools: ToolContract[];
  setTools: React.Dispatch<React.SetStateAction<ToolContract[]>>;
  services: ServiceContract[];
  setServices: React.Dispatch<React.SetStateAction<ServiceContract[]>>;
  hosts: HostProfile[];
  setHosts: React.Dispatch<React.SetStateAction<HostProfile[]>>;
  artifacts: ArtifactItem[];
  setArtifacts: React.Dispatch<React.SetStateAction<ArtifactItem[]>>;
  workflowRuns: WorkflowRunRecord[];
  setWorkflowRuns: React.Dispatch<React.SetStateAction<WorkflowRunRecord[]>>;
  addWorkflowRun: (run: WorkflowRunRecord) => void;
  lifecycleServices: ServiceLifecycleItem[];
  setLifecycleServices: React.Dispatch<React.SetStateAction<ServiceLifecycleItem[]>>;
  promoteServiceToProduction: (lifecycleId: string) => void;
  runContractValidation: (lifecycleId: string) => void;
  runSandboxTest: (lifecycleId: string) => void;
  updateLifecycleService: (lifecycleId: string, updated: Partial<ServiceLifecycleItem>) => void;
  packageNewService: (newService: ServiceLifecycleItem) => void;
  auditLogs: AuditRecord[];
  addAuditLog: (log: Omit<AuditRecord, 'id' | 'timestamp'>) => void;
  proposals: AgentProposal[];
  approveProposal: (proposalId: string) => void;
  rejectProposal: (proposalId: string) => void;
  activeSimulationNodeId: string | null;
  isSimulating: boolean;
  startSimulation: () => void;
  pauseSimulation: () => void;
  resetSimulation: () => void;
  simulationStep: number;
  simulationElapsedSec: number;
  currentRunId: string;
  debugLogs: WorkflowDebugLogEntry[];
  clearDebugLogs: () => void;
  lastRunSummary: WorkflowRunSummary;
  failClosedActive: boolean;
  setFailClosedActive: React.Dispatch<React.SetStateAction<boolean>>;
  selectedArtifactForModal: ArtifactItem | null;
  setSelectedArtifactForModal: (art: ArtifactItem | null) => void;
  runBinPackingSimulation: (job: JobRequest) => BinPackStep[];
  isAiAssistantOpen: boolean;
  setIsAiAssistantOpen: (open: boolean) => void;
  aiAssistantTab: 'chat' | 'shim' | 'workflow';
  setAiAssistantTab: (tab: 'chat' | 'shim' | 'workflow') => void;
  openAiAssistant: (tab?: 'chat' | 'shim' | 'workflow', initialPrompt?: string) => void;
  pendingAiPrompt: string;
  setPendingAiPrompt: (prompt: string) => void;
  generatedCustomShim: string | null;
  setGeneratedCustomShim: (code: string | null) => void;
  injectWorkflowConfig: (wfConfig: Partial<WorkflowContract>) => void;
  toolHealthMetrics: ToolHealthMetric[];
  setToolHealthMetrics: React.Dispatch<React.SetStateAction<ToolHealthMetric[]>>;
  pingTool: (toolId: string) => Promise<number>;
  pingAllTools: () => Promise<void>;
  isPingingAll: boolean;
  isCommandPaletteOpen: boolean;
  setIsCommandPaletteOpen: React.Dispatch<React.SetStateAction<boolean>>;
  digitalEmployees: DigitalEmployee[];
  digitalTasks: DigitalTask[];
  // ===== 数字团队模型：检查项册 / 三类单据 / 需求线索（IA-Design §3/§6）=====
  checkItems: CheckItem[];
  requirementTickets: RequirementTicket[];
  setRequirementTickets: React.Dispatch<React.SetStateAction<RequirementTicket[]>>;
  defectTickets: DefectTicket[];
  interventionRecords: InterventionRecord[];
  leadItems: LeadItem[];
  signTaskG1: (taskId: string) => void;
  approveTaskG2: (taskId: string) => void;
  rejectTaskG2: (taskId: string) => void;
  unblockTask: (taskId: string) => void;
  cancelTask: (taskId: string) => void;
  convertLead: (leadId: string) => void;
  closeRequirementTicket: (ticketId: string) => void;
  addRequirementTicket: (input: Omit<RequirementTicket, 'id' | 'status' | 'createdLabel'>) => void;
  selectedTaskId: string | null;
  setSelectedTaskId: React.Dispatch<React.SetStateAction<string | null>>;
  /** Inbox master-detail 全局选中态（12-11 拍板：侧栏 panel = 唯一 master 列表，
      主区 = 详情，两处列表冗余合并后选中态全局共享） */
  selectedEntry: { kind: 'pr' | 'task' | 'item'; id: string } | null;
  setSelectedEntry: React.Dispatch<React.SetStateAction<{ kind: 'pr' | 'task' | 'item'; id: string } | null>>;
  /** Review Gate：选中 PR 全局态（12-16 Linear 对齐：侧栏 panel master 列表 ↔ 主区详情共享） */
  selectedGitPrId: string | null;
  setSelectedGitPrId: React.Dispatch<React.SetStateAction<string | null>>;
  /** 侧栏 Reviews 聚类 filter（Linear：To review 默认 / Created） */
  gitPrPanelFilter: 'to_review' | 'created';
  setGitPrPanelFilter: React.Dispatch<React.SetStateAction<'to_review' | 'created'>>;
  sidebarMode: 'main' | 'settings';
  setSidebarMode: React.Dispatch<React.SetStateAction<'main' | 'settings'>>;
  activeNavId: string | null;
  setActiveNavId: React.Dispatch<React.SetStateAction<string | null>>;
  apisSubTab: 'pivot' | 'workflows' | 'tools' | 'functions' | 'checkitems';
  setApisSubTab: React.Dispatch<React.SetStateAction<'pivot' | 'workflows' | 'tools' | 'functions' | 'checkitems'>>;
  knowledgeSubTab: 'manuals' | 'modules' | 'skills' | 'blueprint';
  setKnowledgeSubTab: React.Dispatch<React.SetStateAction<'manuals' | 'modules' | 'skills' | 'blueprint'>>;
  documentsSubTab: DocumentsSubTab;
  setDocumentsSubTab: React.Dispatch<React.SetStateAction<DocumentsSubTab>>;
  agentSessions: AgentSession[];
  setAgentSessions: React.Dispatch<React.SetStateAction<AgentSession[]>>;
  activeAgentSessionId: string | null;
  setActiveAgentSessionId: React.Dispatch<React.SetStateAction<string | null>>;
  capacitySubTab: 'resources' | 'tasks';
  setCapacitySubTab: React.Dispatch<React.SetStateAction<'resources' | 'tasks'>>;
  createDigitalTask: (payload: {
    title: string;
    description: string;
    category: TaskCategory;
    priority: TaskPriority;
    delegateAgentId: string | null;
    departmentId: 'ev-powertrain' | 'aero-research' | 'platform-core';
    departmentLabel: string;
    moduleId?: string;
    linkedWorkflowId?: string;
    linkedServiceId?: string;
  }) => DigitalTask;
  updateTaskStatus: (taskId: string, status: TaskStatus) => void;
  delegateTaskToAgent: (taskId: string, agentId: string | null) => void;
  workspaces: WorkspaceProfile[];
  currentWorkspaceId: string;
  currentWorkspace: WorkspaceProfile;
  workspaceModules: EngineeringModule[];
  workspaceWorkflows: WorkflowContract[];
  allWorkspaceFunctions: WorkspaceFunctionItem[];
  workspaceFunctions: WorkspaceFunctionItem[];
  allWorkspaceExternalApis: WorkspaceExternalApi[];
  workspaceExternalApis: WorkspaceExternalApi[];
  addWorkspaceExternalApi: (payload: {
    name: string;
    method: WorkspaceExternalApi['method'];
    endpointUrl: string;
    authMode: ExternalApiAuthMode;
    purpose?: string;
  }) => { ok: true; api: WorkspaceExternalApi } | { ok: false; error: string };
  toggleExternalApiState: (apiId: string) => void;
  addWorkspaceFunction: (payload: {
    name: string;
    runtimeBackend: WorkspaceFunctionBackend;
    entrypoint: string;
    description?: string;
    memoryMb?: number;
    timeoutSec?: number;
  }) => { ok: true; fn: WorkspaceFunctionItem } | { ok: false; error: string };
  updateWorkspaceFunctionRuntime: (functionId: string, runtimeBackend: WorkspaceFunctionBackend) => void;
  switchWorkspace: (workspaceId: string) => void;
  createTeamWorkspace: (payload: { name: string; description?: string }) => { ok: true; workspace: WorkspaceProfile } | { ok: false; error: string };
  inviteWorkspaceMember: (payload: { email: string; name?: string; role: WorkspaceMemberRole }) => { ok: true; member: WorkspaceMember } | { ok: false; error: string };
  updateWorkspaceDatabase: (payload: { label: string; engine: WorkspaceDataSource['engine']; connectionUri: string; schemaNamespace: string }) => { ok: true } | { ok: false; error: string };
  updateWorkspaceGitRepo: (payload: { repoName: string; branch: string; syncAgent: string }) => void;
  syncWorkflowResultToDb: () => string;
  workspaceModalMode: 'invite' | 'database' | 'git' | 'create-ws' | 'external-api' | null;
  setWorkspaceModalMode: React.Dispatch<React.SetStateAction<'invite' | 'database' | 'git' | 'create-ws' | 'external-api' | null>>;
  gitPrs: GitPrReviewItem[];
  approveGitPr: (prId: string) => void;
  requestChangesGitPr: (prId: string) => void;
  /** 在 PR 概览发评论（Linear 底部评论框实测同款）——评论作为 commented 事件进 Activity 时间线 */
  addGitPrComment: (prId: string, body: string) => void;
  /** 指定/移除检视人（Linear Reviewers 行实测可交互——右栏高频操作，overview 不进 Diff 完成检视准备） */
  toggleGitPrReviewer: (prId: string, name: string) => void;
  /** 关联/取消关联 issue（Linear「+ Link issue」实测同款——overview 卡片内交互） */
  setGitPrLinkedIssue: (prId: string, label: string | null) => void;
  triggerAgentGitPrSync: () => GitPrReviewItem;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeTab, setActiveTab] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') return 'workflows';
    }
    return 'inbox';
  });
  const [tools, setTools] = useState<ToolContract[]>(INITIAL_TOOLS);
  const [services, setServices] = useState<ServiceContract[]>(INITIAL_SERVICES);
  const [workflows, setWorkflows] = useState<WorkflowContract[]>(INITIAL_WORKFLOWS);
  const [selectedWorkflow, setSelectedWorkflowState] = useState<WorkflowContract>(INITIAL_WORKFLOWS[0]);
  const [modules, setModules] = useState<EngineeringModule[]>(INITIAL_MODULES);
  const [selectedModule, setSelectedModule] = useState<EngineeringModule>(INITIAL_MODULES[0]);
  const [hosts, setHosts] = useState<HostProfile[]>(INITIAL_HOSTS);
  const [artifacts, setArtifacts] = useState<ArtifactItem[]>(INITIAL_ARTIFACTS);
  const [workflowRuns, setWorkflowRuns] = useState<WorkflowRunRecord[]>(INITIAL_WORKFLOW_RUNS);
  const [lifecycleServices, setLifecycleServices] = useState<ServiceLifecycleItem[]>(INITIAL_LIFECYCLE_SERVICES);
  const [auditLogs, setAuditLogs] = useState<AuditRecord[]>(INITIAL_AUDIT_LOGS);
  const [proposals, setProposals] = useState<AgentProposal[]>(INITIAL_PROPOSALS);
  const [selectedArtifactForModal, setSelectedArtifactForModal] = useState<ArtifactItem | null>(null);
  const [isAiAssistantOpen, setIsAiAssistantOpen] = useState<boolean>(false);
  const [aiAssistantTab, setAiAssistantTab] = useState<'chat' | 'shim' | 'workflow'>('chat');
  const [pendingAiPrompt, setPendingAiPrompt] = useState<string>('');
  const [generatedCustomShim, setGeneratedCustomShim] = useState<string | null>(null);
  const [toolHealthMetrics, setToolHealthMetrics] = useState<ToolHealthMetric[]>(INITIAL_TOOL_HEALTH);
  const [isPingingAll, setIsPingingAll] = useState<boolean>(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState<boolean>(false);
  const [digitalEmployees] = useState<DigitalEmployee[]>(INITIAL_DIGITAL_EMPLOYEES);
  const [digitalTasks, setDigitalTasks] = useState<DigitalTask[]>(INITIAL_DIGITAL_TASKS);
  const [checkItems] = useState<CheckItem[]>(INITIAL_CHECK_ITEMS);
  const [requirementTickets, setRequirementTickets] = useState<RequirementTicket[]>(
    INITIAL_REQUIREMENT_TICKETS
  );
  const [defectTickets] = useState<DefectTicket[]>(INITIAL_DEFECT_TICKETS);
  const [interventionRecords] = useState<InterventionRecord[]>(INITIAL_INTERVENTION_RECORDS);
  const [leadItems, setLeadItems] = useState<LeadItem[]>(INITIAL_LEAD_ITEMS);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [selectedEntry, setSelectedEntry] = useState<{ kind: 'pr' | 'task' | 'item'; id: string } | null>(null);
  const [sidebarMode, setSidebarMode] = useState<'main' | 'settings'>('main');
  const [activeNavId, setActiveNavId] = useState<string | null>(null);
  const [apisSubTab, setApisSubTab] = useState<'pivot' | 'workflows' | 'tools' | 'functions' | 'checkitems'>('pivot');
  const [knowledgeSubTab, setKnowledgeSubTab] = useState<'manuals' | 'modules' | 'skills' | 'blueprint'>('manuals');
  const [documentsSubTab, setDocumentsSubTab] = useState<DocumentsSubTab>('overview');
  // Workbench 会话提升到全局：Sidebar Workbench 聚类 panel 直接渲染会话管理列表（12-10 拍板）
  const [agentSessions, setAgentSessions] = useState<AgentSession[]>(() => createInitialSessions());
  const [activeAgentSessionId, setActiveAgentSessionId] = useState<string | null>(null);
  const [capacitySubTab, setCapacitySubTab] = useState<'resources' | 'tasks'>('tasks');
  const [workspaces, setWorkspaces] = useState<WorkspaceProfile[]>(INITIAL_WORKSPACES);
  const [allWorkspaceFunctions, setAllWorkspaceFunctions] = useState<WorkspaceFunctionItem[]>(
    INITIAL_WORKSPACE_FUNCTIONS
  );
  const [allWorkspaceExternalApis, setAllWorkspaceExternalApis] = useState<WorkspaceExternalApi[]>(
    INITIAL_WORKSPACE_EXTERNAL_APIS
  );
  const [currentWorkspaceId, setCurrentWorkspaceId] = useState<string>(INITIAL_WORKSPACES[0].id);
  const [workspaceModalMode, setWorkspaceModalMode] = useState<
    'invite' | 'database' | 'git' | 'create-ws' | 'external-api' | null
  >(null);
  const [gitPrs, setGitPrs] = useState<GitPrReviewItem[]>(INITIAL_GIT_PRS);
  // Review Gate 全局选中态：默认落在第一个待检视 PR（Linear To review 默认语义）
  const [selectedGitPrId, setSelectedGitPrId] = useState<string | null>(
    INITIAL_GIT_PRS.find(p => p.status === 'pending_review')?.id ?? INITIAL_GIT_PRS[0]?.id ?? null
  );
  const [gitPrPanelFilter, setGitPrPanelFilter] = useState<'to_review' | 'created'>('to_review');

  const currentWorkspace =
    workspaces.find(w => w.id === currentWorkspaceId) || workspaces[0];
  const workspaceModules = getWorkspaceModules(currentWorkspace, modules);
  const workspaceWorkflows = getWorkspaceWorkflows(currentWorkspace, workflows);
  const workspaceFunctions = getWorkspaceFunctions(currentWorkspace, allWorkspaceFunctions);
  const workspaceExternalApis = getWorkspaceExternalApis(currentWorkspace, allWorkspaceExternalApis);

  // Global keyboard shortcuts: ⌘K or Ctrl+K for Command Palette, ⌘1-⌘8 for tabs
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen(prev => !prev);
        return;
      }

      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey) {
        const tabMap: Record<string, { tab: string; nav: string }> = {
          '1': { tab: 'inbox', nav: 'inbox' },
          '2': { tab: 'my-issues', nav: 'my-issues' },
          '3': { tab: 'service-lifecycle', nav: 'service-lifecycle' },
          '4': { tab: 'documents', nav: 'documents' },
          '5': { tab: 'agent-hub', nav: 'agent-hub' },
          '6': { tab: 'capacity', nav: 'ops-capacity' },
          '7': { tab: 'workflows', nav: 'workflows' },
          '8': { tab: 'mesh-security', nav: 'ops-mesh' },
          '9': { tab: 'hosts', nav: 'ops-hosts' }
        };
        if (tabMap[e.key]) {
          e.preventDefault();
          setActiveTab(tabMap[e.key].tab);
          setActiveNavId(tabMap[e.key].nav);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const pingTool = async (toolId: string): Promise<number> => {
    return new Promise(resolve => {
      setTimeout(() => {
        let calculatedLatency = 20;
        setToolHealthMetrics(prev =>
          prev.map(item => {
            if (item.toolId !== toolId) return item;

            let delta = (Math.random() - 0.45) * 8;
            if (item.toolId === 'radioss-crash-solver') delta = (Math.random() - 0.3) * 30;
            if (item.toolId === 'abaqus-mech-solver') delta = (Math.random() - 0.4) * 16;
            if (item.toolId === 'mesh-field-interpolator') delta = (Math.random() - 0.5) * 2;

            let newLatency = Math.max(2, Math.round(item.latencyMs + delta));
            if (item.status === 'standby') {
              newLatency = Math.round(18 + Math.random() * 10);
            }
            calculatedLatency = newLatency;

            let newStatus: 'healthy' | 'degraded' | 'critical' | 'standby' = 'healthy';
            if (newLatency >= 150) {
              newStatus = 'critical';
            } else if (newLatency >= 50) {
              newStatus = 'degraded';
            }

            const updatedHistory = [...item.latencyHistory.slice(1), newLatency];

            return {
              ...item,
              latencyMs: newLatency,
              status: newStatus,
              lastHeartbeat: '刚刚 (0秒前)',
              latencyHistory: updatedHistory,
              p99LatencyMs: Math.max(...updatedHistory, Math.round(newLatency * 1.35))
            };
          })
        );
        resolve(calculatedLatency);
      }, 400);
    });
  };

  const pingAllTools = async (): Promise<void> => {
    setIsPingingAll(true);
    await new Promise(resolve => setTimeout(resolve, 600));
    setToolHealthMetrics(prev =>
      prev.map(item => {
        if (item.status === 'standby' && item.toolId === 'custom-fortran-solver') {
          return {
            ...item,
            lastHeartbeat: '刚刚已探测 (闲时就绪)'
          };
        }
        let delta = (Math.random() - 0.45) * 10;
        if (item.toolId === 'radioss-crash-solver') delta = (Math.random() - 0.2) * 25;
        if (item.toolId === 'abaqus-mech-solver') delta = (Math.random() - 0.4) * 12;
        if (item.toolId === 'mesh-field-interpolator') delta = (Math.random() - 0.5) * 1.5;

        const newLatency = Math.max(2, Math.round(item.latencyMs + delta));
        let newStatus: 'healthy' | 'degraded' | 'critical' | 'standby' = 'healthy';
        if (newLatency >= 150) {
          newStatus = 'critical';
        } else if (newLatency >= 50) {
          newStatus = 'degraded';
        }

        const updatedHistory = [...item.latencyHistory.slice(1), newLatency];

        return {
          ...item,
          latencyMs: newLatency,
          status: newStatus,
          lastHeartbeat: '刚刚 (全量巡检完成)',
          latencyHistory: updatedHistory,
          p99LatencyMs: Math.max(...updatedHistory, Math.round(newLatency * 1.3))
        };
      })
    );
    setIsPingingAll(false);
  };

  const openAiAssistant = (tab: 'chat' | 'shim' | 'workflow' = 'chat', initialPrompt?: string) => {
    setAiAssistantTab(tab);
    if (initialPrompt) {
      setPendingAiPrompt(initialPrompt);
    }
    setIsAiAssistantOpen(true);
  };

  const injectWorkflowConfig = (wfConfig: Partial<WorkflowContract>) => {
    const newId = wfConfig.id || `wf-ai-${Date.now().toString(36)}`;
    const newWf: WorkflowContract = {
      id: newId,
      name: wfConfig.name || 'AI 合成工作流',
      version: 'v1.0.0-ai',
      module: selectedModule.id,
      description: wfConfig.description || '由 Gemini 3.8 Flash Agentic 合成生成',
      nodes: wfConfig.nodes || [],
      edges: wfConfig.edges || [],
      rawYaml: wfConfig.rawYaml || '# AI Generated Temporal Workflow\nversion: "2.4"\nengine: "Temporal"',
      publishedApi: {
        endpoint: `/api/v1/workflows/${newId}/execute`,
        method: 'POST',
        tokenRequirement: 'Bearer caetoken_ai_delegate',
        samplePayload: { runMode: 'durable', maxIterations: 8 }
      },
      couplingType: wfConfig.couplingType || 'strong-coupling',
      status: 'draft',
      temporalWorkflowCode: wfConfig.temporalWorkflowCode || ''
    };
    setWorkflows(prev => [newWf, ...prev]);
    setSelectedWorkflow(newWf);
    setActiveTab('workflows');
    addAuditLog({
      subject: 'Agentic CAE AI Assistant',
      role: 'ai-architect-agent',
      action: 'AI_WORKFLOW_INJECTED',
      resource: `workflow://${newId}`,
      decision: 'ALLOW',
      decisionTimeMs: 14,
      failMode: 'normal',
      details: `成功将 AI 生成的多物理场工作流 [${newWf.name}] 注入当前工程画布`
    });
  };

  const addWorkflowRun = (run: WorkflowRunRecord) => {
    setWorkflowRuns(prev => [run, ...prev]);
  };

  const setSelectedWorkflow: React.Dispatch<React.SetStateAction<WorkflowContract>> = (
    wfOrUpdater: React.SetStateAction<WorkflowContract>
  ) => {
    if (typeof wfOrUpdater === 'function') {
      setSelectedWorkflowState(prev => {
        const next = wfOrUpdater(prev);
        const linkedMod = modules.find(m => m.id === next.module || m.linkedWorkflowId === next.id);
        if (linkedMod && linkedMod.id !== selectedModule.id) {
          setSelectedModule(linkedMod);
        }
        return next;
      });
    } else {
      setSelectedWorkflowState(wfOrUpdater);
      const linkedMod = modules.find(m => m.id === wfOrUpdater.module || m.linkedWorkflowId === wfOrUpdater.id) || selectedModule;
      if (linkedMod) {
        setSelectedModule(linkedMod);
      }
      setDebugLogs(buildInitialDebugLogs(wfOrUpdater));
      setLastRunSummary(
        evaluateWorkflowConvergence(
          wfOrUpdater,
          linkedMod,
          0,
          `run-${wfOrUpdater.id.slice(-6)}-preview`,
          new Date().toLocaleTimeString('zh-CN', { hour12: false })
        )
      );
    }
  };

  const setSelectedModuleId = (modId: string) => {
    const target = modules.find(m => m.id === modId);
    if (!target) return;
    setSelectedModule(target);
    const linkedWf = workflows.find(w => w.id === target.linkedWorkflowId || w.module === target.id) || selectedWorkflow;
    if (linkedWf) {
      setSelectedWorkflowState(linkedWf);
      setDebugLogs(buildInitialDebugLogs(linkedWf));
      setLastRunSummary(
        evaluateWorkflowConvergence(
          linkedWf,
          target,
          simulationElapsedSec,
          currentRunId,
          new Date().toLocaleTimeString('zh-CN', { hour12: false })
        )
      );
    }
  };

  const updateModuleBoundary = (moduleId: string, paramKey: string, newValue: number) => {
    setModules(prev =>
      prev.map(m => {
        if (m.id !== moduleId) return m;
        return {
          ...m,
          boundaryConditions: {
            ...m.boundaryConditions,
            [paramKey]: {
              ...m.boundaryConditions[paramKey],
              value: newValue
            }
          }
        };
      })
    );

    setSelectedModule(prev => {
      if (prev.id !== moduleId) return prev;
      return {
        ...prev,
        boundaryConditions: {
          ...prev.boundaryConditions,
          [paramKey]: {
            ...prev.boundaryConditions[paramKey],
            value: newValue
          }
        }
      };
    });

    // Also sync into selectedWorkflow nodes if appropriate
    setSelectedWorkflowState(prev => {
      const updatedNodes = prev.nodes.map(node => {
        if (node.inputs && paramKey in node.inputs) {
          return {
            ...node,
            inputs: {
              ...node.inputs,
              [paramKey]: newValue
            }
          };
        }
        return node;
      });
      return {
        ...prev,
        nodes: updatedNodes
      };
    });
  };

  const [isSimulating, setIsSimulating] = useState<boolean>(false);
  const [simulationStep, setSimulationStep] = useState<number>(0);
  const [simulationElapsedSec, setSimulationElapsedSec] = useState<number>(4);
  const [currentRunId, setCurrentRunId] = useState<string>('run-20261118-live01');
  const [activeSimulationNodeId, setActiveSimulationNodeId] = useState<string | null>('node-3-fluent');
  const [debugLogs, setDebugLogs] = useState<WorkflowDebugLogEntry[]>(() =>
    buildInitialDebugLogs(INITIAL_WORKFLOWS[0])
  );
  const [lastRunSummary, setLastRunSummary] = useState<WorkflowRunSummary>(() =>
    evaluateWorkflowConvergence(
      INITIAL_WORKFLOWS[0],
      INITIAL_MODULES[0],
      4,
      'run-20261118-live01',
      '10:14:00'
    )
  );
  const [failClosedActive, setFailClosedActive] = useState<boolean>(false);

  const selectedWorkflowRef = useRef(selectedWorkflow);
  selectedWorkflowRef.current = selectedWorkflow;
  const selectedModuleRef = useRef(selectedModule);
  selectedModuleRef.current = selectedModule;
  const elapsedRef = useRef(simulationElapsedSec);
  elapsedRef.current = simulationElapsedSec;
  const runIdRef = useRef(currentRunId);
  runIdRef.current = currentRunId;

  const clearDebugLogs = () => {
    setDebugLogs([]);
  };

  const addAuditLog = (log: Omit<AuditRecord, 'id' | 'timestamp'>) => {
    const newRecord: AuditRecord = {
      ...log,
      id: `aud-${Date.now().toString().slice(-4)}`,
      timestamp: new Date().toLocaleTimeString('zh-CN', { hour12: false })
    };
    setAuditLogs(prev => [newRecord, ...prev]);
  };

  const approveProposal = (proposalId: string) => {
    const prop = proposals.find(p => p.id === proposalId);
    if (!prop) return;

    // Update proposal status
    setProposals(prev =>
      prev.map(p => (p.id === proposalId ? { ...p, status: 'approved' } : p))
    );

    // Register into services catalog
    const newService: ServiceContract = {
      ...prop.generatedContract,
      status: 'active'
    };
    setServices(prev => [newService, ...prev]);

    // Add audit log
    addAuditLog({
      subject: 'user:reviewer-lead@cae.internal',
      role: 'Approval-Lead',
      action: 'service:freeze_and_register',
      resource: `capability:${newService.service}`,
      decision: 'ALLOW',
      decisionTimeMs: 1.5,
      failMode: 'normal',
      details: `审批通过 Agent 提案，契约 ${newService.service}@${newService.version} 冻结并注册进能力目录服务视图`
    });
  };

  const rejectProposal = (proposalId: string) => {
    setProposals(prev =>
      prev.map(p => (p.id === proposalId ? { ...p, status: 'rejected' } : p))
    );
    addAuditLog({
      subject: 'user:reviewer-lead@cae.internal',
      role: 'Approval-Lead',
      action: 'service:reject_proposal',
      resource: `proposal:${proposalId}`,
      decision: 'DENY',
      decisionTimeMs: 1.1,
      failMode: 'normal',
      details: `提案 ${proposalId} 未通过人工评审，退回 Agent 重新根据手册微调`
    });
  };

  const runContractValidation = (lifecycleId: string) => {
    setLifecycleServices(prev =>
      prev.map(item => {
        if (item.id !== lifecycleId) return item;
        const c = item.serviceContract;
        const hooksValid = Boolean(
          c.lifecycle.prepare && c.lifecycle.run && c.lifecycle.status &&
          c.lifecycle.control && c.lifecycle.collect && c.lifecycle.describe
        );
        const ioValid = c.inputs.length > 0 && c.outputs.length > 0 &&
          c.inputs.every(i => ['artifact', 'float', 'int', 'string', 'boolean'].includes(i.type));
        const telemetryValid = Boolean(c.progress && c.progress.pattern && c.progress.pattern.length > 3);
        const resourcesValid = c.resources.cpu > 0 && Boolean(c.resources.license);
        const securityValid = c.runtime === 'k8s' || c.runtime === 'vm';

        const validationResults: any[] = [
          {
            ruleId: 'VAL-01',
            title: '6 大生命周期钩子完整性检查 (/prepare, /run, /status, /control, /collect, /describe)',
            category: 'lifecycle',
            status: hooksValid ? 'pass' : 'fail',
            details: hooksValid ? '全部 6 个标准生命周期 RPC 路由端点声明齐全' : '缺少必要的生命周期钩子路由'
          },
          {
            ruleId: 'VAL-02',
            title: '输入输出参数类型与契约声明 (I/O Schema & Artifact Reference)',
            category: 'schema',
            status: ioValid ? 'pass' : 'fail',
            details: ioValid ? `包含 ${c.inputs.length} 项强类型输入与 ${c.outputs.length} 项输出声明` : '输入或输出类型定义缺失'
          },
          {
            ruleId: 'VAL-03',
            title: '进度遥测正则/JSON解析器健全性 (Progress Telemetry Parser)',
            category: 'telemetry',
            status: telemetryValid ? (c.progress.pattern.includes('(') ? 'pass' : 'warning') : 'fail',
            details: telemetryValid ? `解析模式为 ${c.progress.parser}，匹配规则: ${c.progress.pattern}` : '未配置进度解析规则'
          },
          {
            ruleId: 'VAL-04',
            title: '计算配额与装箱调度策略 (Resource Quota & License Binding)',
            category: 'resource',
            status: resourcesValid ? 'pass' : 'fail',
            details: resourcesValid ? `CPU: ${c.resources.cpu}核, 内存: ${c.resources.mem}, License: ${c.resources.license}` : '未声明 CPU/内存或 License 需求'
          },
          {
            ruleId: 'VAL-05',
            title: 'Sidecar 零信任 PEP 拦截与最小特权策略 (Zero-Trust Ready)',
            category: 'security',
            status: securityValid ? 'pass' : 'fail',
            details: 'Sidecar 拦截网关已启用，无特权隔离模式生效'
          }
        ];

        return {
          ...item,
          stage: 'validating',
          validationResults
        };
      })
    );

    addAuditLog({
      subject: 'user:y67655@gmail.com',
      role: 'Service-Packaging-Engineer',
      action: 'service:validate_contract',
      resource: `service:${lifecycleId}`,
      decision: 'ALLOW',
      decisionTimeMs: 1.2,
      failMode: 'normal',
      details: `对微服务 ${lifecycleId} 执行能力目录契约自动化静态扫描与类型校验`
    });
  };

  const runSandboxTest = (lifecycleId: string) => {
    setLifecycleServices(prev =>
      prev.map(item => {
        if (item.id !== lifecycleId) return item;
        return {
          ...item,
          stage: 'staging',
          environment: 'staging',
          sandboxTest: {
            runId: `sb-${item.serviceContract.service}-${Date.now().toString().slice(-4)}`,
            status: 'running',
            testedAt: new Date().toLocaleTimeString()
          }
        };
      })
    );

    setTimeout(() => {
      setLifecycleServices(prev =>
        prev.map(item => {
          if (item.id !== lifecycleId) return item;
          return {
            ...item,
            stage: 'staging',
            sandboxTest: {
              ...item.sandboxTest,
              status: 'passed',
              durationSec: +(Math.random() * 5 + 8).toFixed(1),
              logSample: [
                `2026-10-28 [Sidecar-Sandbox] Initializing ${item.serviceContract.service} runtime container`,
                `2026-10-28 [Sidecar] Hook /v1/prepare: input artifacts cached in sandbox workspace`,
                `2026-10-28 [Solver] Child process launched with PID ${Math.floor(Math.random() * 8000 + 1000)}`,
                `2026-10-28 [Telemetry] Status probe matched pattern: ${item.serviceContract.progress.pattern}`,
                `2026-10-28 [Sidecar] Hook /v1/collect: Output artifacts sealed and verified`,
                `2026-10-28 [Sandbox] Simulation sandbox execution completed cleanly (exit code 0)`
              ]
            }
          };
        })
      );
    }, 1200);

    addAuditLog({
      subject: 'user:y67655@gmail.com',
      role: 'Service-Packaging-Engineer',
      action: 'service:sandbox_test_run',
      resource: `service:${lifecycleId}`,
      decision: 'ALLOW',
      decisionTimeMs: 2.8,
      failMode: 'normal',
      details: `在沙箱隔离环境中执行微服务 ${lifecycleId} 冒烟测试并检验遥测探针`
    });
  };

  const promoteServiceToProduction = (lifecycleId: string) => {
    let promotedContract: ServiceContract | null = null;
    const contractHash = `sha256:${Array.from({length: 64}, () => Math.floor(Math.random() * 16).toString(16)).join('')}`;

    setLifecycleServices(prev =>
      prev.map(item => {
        if (item.id !== lifecycleId) return item;
        const updatedContract: ServiceContract = {
          ...item.serviceContract,
          status: 'active'
        };
        promotedContract = updatedContract;
        return {
          ...item,
          stage: 'promoted',
          environment: 'production',
          serviceContract: updatedContract,
          promotedAt: new Date().toLocaleString(),
          promotedBy: 'lead-architect@cae.internal',
          contractHash
        };
      })
    );

    // Register into services catalog so it immediately appears in RegistryView & WorkflowStudio
    if (promotedContract) {
      const contract = promotedContract as ServiceContract;
      setServices(prev => {
        const exists = prev.some(s => s.service === contract.service);
        if (exists) {
          return prev.map(s => s.service === contract.service ? contract : s);
        }
        return [contract, ...prev];
      });

      addAuditLog({
        subject: 'user:y67655@gmail.com',
        role: 'Chief-Architect',
        action: 'service:promote_to_production',
        resource: `service:${contract.service}`,
        decision: 'ALLOW',
        decisionTimeMs: 1.9,
        failMode: 'normal',
        details: `微服务 ${contract.service} 通过契约校验与沙箱测试，契约已冻结 (${contractHash.slice(0, 16)}...) 并正式发布至生产能力目录 Registry`
      });
    }
  };

  const updateLifecycleService = (lifecycleId: string, updated: Partial<ServiceLifecycleItem>) => {
    setLifecycleServices(prev =>
      prev.map(item => (item.id === lifecycleId ? { ...item, ...updated } : item))
    );
  };

  const packageNewService = (newService: ServiceLifecycleItem) => {
    setLifecycleServices(prev => [newService, ...prev]);
  };

  // Simulation timer loop for workflow execution
  useEffect(() => {
    if (!isSimulating) return;

    const timer = setInterval(() => {
      const prevWf = selectedWorkflowRef.current;
      const curMod = selectedModuleRef.current;
      const currentNodes = [...prevWf.nodes];
      const nowTime = new Date().toLocaleTimeString('zh-CN', { hour12: false });
      const nextElapsed = elapsedRef.current + 1;
      setSimulationElapsedSec(nextElapsed);

      const activeIndex = currentNodes.findIndex(
        n => n.status === 'running' || n.status === 'preparing'
      );

      const appendLogs = (entries: WorkflowDebugLogEntry[]) => {
        if (entries.length === 0) return;
        setDebugLogs(prev => [...prev, ...entries].slice(-120));
      };

      const finishWorkflowRun = (completedWf: WorkflowContract) => {
        setIsSimulating(false);
        setActiveSimulationNodeId(null);
        const summary = evaluateWorkflowConvergence(
          completedWf,
          curMod,
          nextElapsed,
          runIdRef.current,
          lastRunSummary.startedAt,
          nowTime
        );
        setLastRunSummary(summary);

        const completedAtFull = `${new Date().toISOString().slice(0, 10)} ${nowTime}`;
        const runRecord = createWorkflowRunRecord(completedWf, curMod, summary, completedAtFull);
        setWorkflowRuns(prev => [runRecord, ...prev]);

        appendLogs([
          {
            id: `dbg-finish-${Date.now()}`,
            timestamp: nowTime,
            nodeId: 'temporal-orchestrator',
            nodeLabel: 'Temporal 协调器',
            source: 'temporal',
            level: summary.status === 'converged' ? 'success' : 'warn',
            message: `[Temporal] 工作流调试完成 (${summary.status.toUpperCase()}) | 耗时 ${nextElapsed}s | 已归档至 workflow_runs (${runRecord.runId})`
          }
        ]);

        addAuditLog({
          subject: 'spiffe://cae.mesh/orchestrator/temporal-client',
          role: 'Temporal-Orchestrator',
          action: 'workflow:execution_completed',
          resource: `workflow:${completedWf.id}`,
          decision: 'ALLOW',
          decisionTimeMs: 1.4,
          failMode: 'normal',
          details: `工作流 [${completedWf.name}] 执行完成 (${summary.status.toUpperCase()})，峰值温升 ${summary.metrics.maxTempC ?? '-'}°C，峰值应力 ${summary.metrics.maxStressMpa ?? '-'} MPa，已写入 run=${runRecord.runId}`
        });
      };

      if (activeIndex === -1) {
        const nextIdleIndex = currentNodes.findIndex(n => n.status === 'idle');
        if (nextIdleIndex !== -1) {
          const targetNode = currentNodes[nextIdleIndex];
          const initProg = targetNode.tier === 'inline' ? 50 : 25;
          const stepOut = generateStepLogEntries(targetNode, 0, initProg, curMod, nowTime, nextElapsed);
          currentNodes[nextIdleIndex] = {
            ...targetNode,
            status: 'running',
            progress: initProg,
            currentIteration: stepOut.currentIteration,
            maxIterations: stepOut.maxIterations,
            residual: stepOut.residual,
            executionLogs: [...(targetNode.executionLogs || []), ...stepOut.rawMessages]
          };
          const updatedWf = { ...prevWf, nodes: currentNodes };
          setSelectedWorkflowState(updatedWf);
          setActiveSimulationNodeId(targetNode.id);
          setSimulationStep(nextIdleIndex + 1);
          appendLogs(stepOut.debugEntries);
          setLastRunSummary(
            evaluateWorkflowConvergence(updatedWf, curMod, nextElapsed, runIdRef.current, lastRunSummary.startedAt)
          );
        } else {
          finishWorkflowRun(prevWf);
        }
      } else {
        const node = currentNodes[activeIndex];
        const currentProg = node.progress || 0;
        if (currentProg >= 100) {
          currentNodes[activeIndex] = {
            ...node,
            status: 'completed'
          };
          if (activeIndex + 1 < currentNodes.length) {
            const nextNode = currentNodes[activeIndex + 1];
            const initProg = nextNode.tier === 'inline' ? 50 : 30;
            const stepOut = generateStepLogEntries(nextNode, 0, initProg, curMod, nowTime, nextElapsed);
            currentNodes[activeIndex + 1] = {
              ...nextNode,
              status: 'running',
              progress: initProg,
              currentIteration: stepOut.currentIteration,
              maxIterations: stepOut.maxIterations,
              residual: stepOut.residual,
              executionLogs: [...(nextNode.executionLogs || []), ...stepOut.rawMessages]
            };
            const updatedWf = { ...prevWf, nodes: currentNodes };
            setSelectedWorkflowState(updatedWf);
            setActiveSimulationNodeId(nextNode.id);
            setSimulationStep(activeIndex + 2);
            appendLogs(stepOut.debugEntries);
            setLastRunSummary(
              evaluateWorkflowConvergence(updatedWf, curMod, nextElapsed, runIdRef.current, lastRunSummary.startedAt)
            );
          } else {
            const updatedWf = { ...prevWf, nodes: currentNodes };
            setSelectedWorkflowState(updatedWf);
            finishWorkflowRun(updatedWf);
          }
        } else {
          const stepIncrement = node.tier === 'inline' ? 50 : 34;
          const nextProg = Math.min(100, currentProg + stepIncrement);
          const stepOut = generateStepLogEntries(node, currentProg, nextProg, curMod, nowTime, nextElapsed);
          currentNodes[activeIndex] = {
            ...node,
            status: nextProg >= 100 ? 'completed' : 'running',
            progress: nextProg,
            currentIteration: stepOut.currentIteration,
            maxIterations: stepOut.maxIterations,
            residual: stepOut.residual,
            executionLogs: [...(node.executionLogs || []), ...stepOut.rawMessages]
          };
          appendLogs(stepOut.debugEntries);

          if (nextProg >= 100 && activeIndex + 1 >= currentNodes.length) {
            const updatedWf = { ...prevWf, nodes: currentNodes };
            setSelectedWorkflowState(updatedWf);
            finishWorkflowRun(updatedWf);
          } else {
            const updatedWf = { ...prevWf, nodes: currentNodes };
            setSelectedWorkflowState(updatedWf);
            setLastRunSummary(
              evaluateWorkflowConvergence(updatedWf, curMod, nextElapsed, runIdRef.current, lastRunSummary.startedAt)
            );
          }
        }
      }
    }, 750);

    return () => clearInterval(timer);
  }, [isSimulating]);

  const startSimulation = () => {
    const nowTime = new Date().toLocaleTimeString('zh-CN', { hour12: false });
    const allDone = selectedWorkflow.nodes.every(n => n.status === 'completed');
    const newRunId = `run-${Date.now().toString(36).slice(-6)}`;

    let baseWorkflow = selectedWorkflow;
    if (allDone) {
      baseWorkflow = {
        ...selectedWorkflow,
        nodes: selectedWorkflow.nodes.map(n => ({
          ...n,
          status: 'idle',
          progress: 0,
          executionLogs: []
        }))
      };
      setSelectedWorkflowState(baseWorkflow);
      setSimulationStep(0);
      setSimulationElapsedSec(0);
      setActiveSimulationNodeId(null);
      setCurrentRunId(newRunId);
      setDebugLogs([
        {
          id: `dbg-start-${Date.now()}`,
          timestamp: nowTime,
          nodeId: 'temporal-orchestrator',
          nodeLabel: 'Temporal 协调器',
          source: 'temporal',
          level: 'info',
          message: `[Temporal] 启动全新调试运行 ${newRunId} · 绑定模组 [${selectedModule.id}]`
        }
      ]);
      setLastRunSummary({
        ...evaluateWorkflowConvergence(baseWorkflow, selectedModule, 0, newRunId, nowTime),
        status: 'running'
      });
    } else {
      setDebugLogs(prev => [
        ...prev,
        {
          id: `dbg-resume-${Date.now()}`,
          timestamp: nowTime,
          nodeId: 'temporal-orchestrator',
          nodeLabel: 'Temporal 协调器',
          source: 'temporal',
          level: 'info',
          message: `[Temporal] 触发/继续调试运行 ${currentRunId} · 当前活跃模组 [${selectedModule.id}]`
        }
      ]);
      setLastRunSummary(prev => ({
        ...prev,
        status: 'running',
        temporalStatus: 'RUNNING · Temporal Durable Activity 执行中'
      }));
    }

    setIsSimulating(true);
    addAuditLog({
      subject: 'spiffe://cae.mesh/orchestrator/temporal-client',
      role: 'Temporal-Orchestrator',
      action: 'workflow:start_execution',
      resource: `workflow:${selectedWorkflow.id}`,
      decision: 'ALLOW',
      decisionTimeMs: 1.8,
      failMode: 'normal',
      details: `启动工作流调度：实例状态权威已在 Temporal 控制面建账，各活动挂载对应 Sidecar`
    });
  };

  const pauseSimulation = () => {
    const nowTime = new Date().toLocaleTimeString('zh-CN', { hour12: false });
    setIsSimulating(false);
    setDebugLogs(prev => [
      ...prev,
      {
        id: `dbg-pause-${Date.now()}`,
        timestamp: nowTime,
        nodeId: 'temporal-orchestrator',
        nodeLabel: 'Temporal 协调器',
        source: 'temporal',
        level: 'warn',
        message: `[Temporal] 收到用户暂停信号，已保存 Checkpoint 快照`
      }
    ]);
    setLastRunSummary(prev => ({
      ...prev,
      status: 'paused',
      temporalStatus: 'PAUSED · Checkpoint 已持久化至 PostgreSQL'
    }));
    addAuditLog({
      subject: 'user:y67655@gmail.com',
      role: 'Simulation-Engineer',
      action: 'workflow:pause_execution',
      resource: `workflow:${selectedWorkflow.id}`,
      decision: 'ALLOW',
      decisionTimeMs: 0.9,
      failMode: 'normal',
      details: `用户下发 pause 信号：Sidecar 保留当前子进程 checkpoint 与已产生 Artifact`
    });
  };

  const resetSimulation = () => {
    const nowTime = new Date().toLocaleTimeString('zh-CN', { hour12: false });
    const resetRunId = `run-${Date.now().toString(36).slice(-6)}`;
    setIsSimulating(false);
    setSimulationStep(0);
    setSimulationElapsedSec(0);
    setActiveSimulationNodeId(null);
    setCurrentRunId(resetRunId);
    const resetWf: WorkflowContract = {
      ...selectedWorkflow,
      nodes: selectedWorkflow.nodes.map(n => ({
        ...n,
        status: 'idle',
        progress: 0,
        executionLogs: []
      }))
    };
    setSelectedWorkflowState(resetWf);
    setDebugLogs([
      {
        id: `dbg-reset-${Date.now()}`,
        timestamp: nowTime,
        nodeId: 'temporal-orchestrator',
        nodeLabel: 'Temporal 协调器',
        source: 'temporal',
        level: 'info',
        message: `[Temporal] 已重置工作流执行状态与节点进度，等待下次运行触发`
      }
    ]);
    setLastRunSummary(
      evaluateWorkflowConvergence(resetWf, selectedModule, 0, resetRunId, nowTime)
    );
  };

  // Bin-packing simulation implementation
  const runBinPackingSimulation = (job: JobRequest): BinPackStep[] => {
    const steps: BinPackStep[] = [];

    // Step 1: 运行策略过滤 (Exclusive Lock vs Concurrent)
    const step1Passed: string[] = [];
    const step1Rejected: { id: string; reason: string }[] = [];

    hosts.forEach(h => {
      if (h.state === 'scaled_to_zero') {
        step1Rejected.push({ id: h.id, reason: '主机处于闲时缩容到零 (Scaled-to-Zero) 状态，需唤醒启动' });
      } else if (h.policies.runtimeConcurrency === 'exclusive' && h.resources.cpu.used > 0) {
        step1Rejected.push({ id: h.id, reason: '运行策略为 runtime: exclusive 且当前已有独占作业运行' });
      } else {
        step1Passed.push(h.id);
      }
    });

    steps.push({
      step: 1,
      title: '第 1 步：运行策略与就绪检查 (F0 阶段)',
      rule: '排除未就绪/缩容节点；对 runtime: exclusive 主机检查是否有同机并发作业',
      detail: `待选主机 ${hosts.length} 台，候选就绪 ${step1Passed.length} 台`,
      passedCandidateIds: step1Passed,
      rejectedCandidateIds: step1Rejected
    });

    // Step 2: 已安装工具与版本匹配
    const step2Passed: string[] = [];
    const step2Rejected: { id: string; reason: string }[] = [];

    step1Passed.forEach(hostId => {
      const h = hosts.find(item => item.id === hostId)!;
      const hasTool = h.installedTools.some(
        t => t.tool === job.tool && (job.version ? t.version === job.version : true)
      );
      if (hasTool) {
        step2Passed.push(h.id);
      } else {
        step2Rejected.push({
          id: h.id,
          reason: `未安装目标工具或版本不匹配 (期望 ${job.tool}@${job.version || 'any'})`
        });
      }
    });

    steps.push({
      step: 2,
      title: '第 2 步：已装工具过滤 (F1 阶段)',
      rule: '根据 Host Profile 筛选已预装目标工具版本的主机',
      detail: `通过工具匹配 ${step2Passed.length} 台`,
      passedCandidateIds: step2Passed,
      rejectedCandidateIds: step2Rejected
    });

    // Step 3: 硬件资源账本余量检查 (CPU / 内存 / GPU)
    const step3Passed: string[] = [];
    const step3Rejected: { id: string; reason: string }[] = [];

    step2Passed.forEach(hostId => {
      const h = hosts.find(item => item.id === hostId)!;
      const availCpu = h.resources.cpu.total - h.resources.cpu.used;
      const availMem = h.resources.memGiB.total - h.resources.memGiB.used;
      const availGpu = h.resources.gpu.total - h.resources.gpu.used;

      if (availCpu < job.requiredCpu) {
        step3Rejected.push({ id: h.id, reason: `CPU 算力不足 (可用 ${availCpu}C < 需求 ${job.requiredCpu}C)` });
      } else if (availMem < job.requiredMemGiB) {
        step3Rejected.push({ id: h.id, reason: `内存不足 (可用 ${availMem}GiB < 需求 ${job.requiredMemGiB}GiB)` });
      } else if (job.requiredGpu && availGpu < 1) {
        step3Rejected.push({ id: h.id, reason: `GPU 显卡不足 (可用 0 卡)` });
      } else {
        step3Passed.push(h.id);
      }
    });

    steps.push({
      step: 3,
      title: '第 3 步：硬件资源账本扣减 (F2 阶段)',
      rule: '检查物理 CPU 核心数、内存 GiB、GPU 卡数余量是否满足装箱需求',
      detail: `硬件容量达标 ${step3Passed.length} 台`,
      passedCandidateIds: step3Passed,
      rejectedCandidateIds: step3Rejected
    });

    // Step 4: License 账本与 Token 余量
    const step4Passed: string[] = [];
    const step4Rejected: { id: string; reason: string }[] = [];

    step3Passed.forEach(hostId => {
      const h = hosts.find(item => item.id === hostId)!;
      if (h.licenseBinding.availableTokens < job.tokenCount) {
        step4Rejected.push({
          id: h.id,
          reason: `License Token 余量不足 (可用 ${h.licenseBinding.availableTokens} < 所需 ${job.tokenCount} token)`
        });
      } else {
        step4Passed.push(h.id);
      }
    });

    steps.push({
      step: 4,
      title: '第 4 步：License 账本校验 (F3 阶段)',
      rule: '核实 Central License Server 或 node-locked 许可证剩余可用 Token 数量',
      detail: `License 满足 ${step4Passed.length} 台`,
      passedCandidateIds: step4Passed,
      rejectedCandidateIds: step4Rejected
    });

    // Step 5: 最优装箱选择 (Pack)
    const bestHostId = step4Passed[0];
    steps.push({
      step: 5,
      title: '第 5 步：装箱决策与派发 (Pack & Run 阶段)',
      rule: '按资源碎片最小化与 NUMA 亲和度评分选出最优宿主机，派发作业',
      detail: bestHostId
        ? `成功装箱！作业派发至主机 [${bestHostId}]，Sidecar 同步占用资源与 License 账本`
        : '装箱未命中任何主机，作业自动进入队列 (Queue) 排队等待资源与 License 释放',
      passedCandidateIds: bestHostId ? [bestHostId] : [],
      rejectedCandidateIds: []
    });

    return steps;
  };

  const createDigitalTask = (payload: {
    title: string;
    description: string;
    category: TaskCategory;
    priority: TaskPriority;
    delegateAgentId: string | null;
    departmentId: 'ev-powertrain' | 'aero-research' | 'platform-core';
    departmentLabel: string;
    moduleId?: string;
    linkedWorkflowId?: string;
    linkedServiceId?: string;
  }): DigitalTask => {
    const nextNum = 105 + digitalTasks.length - INITIAL_DIGITAL_TASKS.length;
    const code = `CAE-${nextNum}`;
    const agent = payload.delegateAgentId
      ? digitalEmployees.find(a => a.id === payload.delegateAgentId)
      : undefined;
    const categoryLabelMap: Record<TaskCategory, string> = {
      service_edit: '微服务编辑',
      workflow_edit: '工作流编排',
      simulation_run: '仿真执行',
      infra_ops: '平台运维'
    };
    const isDelegated = Boolean(agent);

    const newTask: DigitalTask = {
      id: `task-${Date.now().toString(36)}`,
      code,
      title: payload.title,
      description: payload.description || '由平台工程师分发至数字员工异步执行。',
      status: isDelegated ? 'in_progress' : 'backlog',
      category: payload.category,
      priority: payload.priority,
      ownerName: 'CAE Lead',
      delegateAgentId: payload.delegateAgentId,
      departmentId: payload.departmentId,
      departmentLabel: payload.departmentLabel,
      moduleId: payload.moduleId,
      linkedWorkflowId: payload.linkedWorkflowId,
      linkedServiceId: payload.linkedServiceId,
      labels: [categoryLabelMap[payload.category]],
      createdMinutesAgo: 0,
      updatedMinutesAgo: 0,
      updatedLabel: 'just now',
      createdLabel: 'just now',
      sessionTitle: agent ? `${agent.name} Session · active` : '待委派数字员工',
      sessionState: isDelegated ? 'running' : 'waiting',
      executionSummary: agent
        ? `${agent.name} 已接管任务并启动上下文分析与自动化检查。`
        : '尚未指派数字员工，可在右侧 Properties 委派。',
      executionProgress: isDelegated ? 18 : 0,
      agentPlanSteps: [
        { label: `解析任务需求：${categoryLabelMap[payload.category]}`, done: true },
        { label: agent ? `由 ${agent.name} 生成方案与执行沙箱校验` : '等待指派数字员工', done: false },
        { label: '提交结果等待人工验收', done: false }
      ],
      activities: [
        {
          id: `act-${Date.now()}-1`,
          actor: 'CAE Lead',
          actorType: 'human',
          action: 'created task',
          timestampLabel: 'just now'
        },
        ...(agent
          ? [
              {
                id: `act-${Date.now()}-2`,
                actor: 'CAE Lead',
                actorType: 'human' as const,
                action: `delegated to ${agent.name}`,
                timestampLabel: 'just now'
              }
            ]
          : [])
      ],
      github: {
        repo: 'cae/business-apps',
        number: nextNum,
        url: `https://github.com/cae/business-apps/issues/${nextNum}`,
        state: 'open'
      },
      state7: isDelegated ? 'executing' : 'draft',
      tier: 'light',
      reworkCount: 0,
      quota: { machineHours: 10, tokens: 500_000, usedMachineHours: 0, usedTokens: 0 },
      baseline: 'none'
    };

    setDigitalTasks(prev => [newTask, ...prev]);
    addAuditLog({
      subject: 'user:cae-lead@cae.internal',
      role: 'Platform-Architect',
      action: 'task:dispatch',
      resource: `task:${code}`,
      decision: 'ALLOW',
      decisionTimeMs: 0.8,
      failMode: 'normal',
      details: agent
        ? `创建任务 ${code} 并委派给数字员工 ${agent.name}`
        : `创建待委派任务 ${code}`
    });
    return newTask;
  };

  // ===== 门禁与生命周期动作（IA-Design §3/§5，七态迁移走 utils/requirementUtils 判定）=====
  const transitionTaskState7 = (taskId: string, fn: (t: DigitalTask) => DigitalTask) => {
    setDigitalTasks(prev => prev.map(t => (t.id === taskId ? fn(t) : t)));
  };

  /** G1 签字：草稿/待签 → 执行中（未关闭澄清单的阻塞由视图层 checkG1Signable 提示） */
  const signTaskG1 = (taskId: string) => {
    transitionTaskState7(taskId, t =>
      t.state7 === 'draft' || t.state7 === 'pending-sign'
        ? { ...t, state7: 'executing', status: 'in_progress' }
        : t
    );
  };

  /** G2 放行：待批 → 已交付（正式基线未补签由视图层 checkG2Approvable 拦截） */
  const approveTaskG2 = (taskId: string) => {
    transitionTaskState7(taskId, t =>
      t.state7 === 'pending-approval'
        ? { ...t, state7: 'delivered', status: 'done', github: { ...t.github, state: 'closed' } }
        : t
    );
  };

  /** G2 退回：待批 → 执行中 */
  const rejectTaskG2 = (taskId: string) => {
    transitionTaskState7(taskId, t =>
      t.state7 === 'pending-approval' ? { ...t, state7: 'executing' } : t
    );
  };

  /** 解除阻塞 → 执行中，返工计数清零（核心任务解冻需人执行，轻量由 Intake 重置） */
  const unblockTask = (taskId: string) => {
    transitionTaskState7(taskId, t =>
      t.state7 === 'blocked' ? { ...t, state7: 'executing', reworkCount: 0 } : t
    );
  };

  /** 终止：任意活跃态 → 取消 */
  const cancelTask = (taskId: string) => {
    transitionTaskState7(taskId, t =>
      t.state7 !== 'delivered' && t.state7 !== 'cancelled'
        ? { ...t, state7: 'cancelled', github: { ...t.github, state: 'closed' } }
        : t
    );
  };

  /** 需求线索转化：生成草稿态需求线（gh#N 血缘），材料作为来源挂进追溯链 */
  const convertLead = (leadId: string) => {
    const lead = leadItems.find(l => l.id === leadId);
    if (!lead || lead.status !== 'pending') return;
    const nextNum = 105 + digitalTasks.length - INITIAL_DIGITAL_TASKS.length;
    const newTask: DigitalTask = {
      id: `task-${Date.now().toString(36)}`,
      code: `CAE-${nextNum}`,
      title: lead.summary.length > 30 ? `${lead.summary.slice(0, 30)}…` : lead.summary,
      description: lead.draft,
      status: 'backlog',
      category: 'workflow_edit',
      priority: 'medium',
      ownerName: 'CAE Lead',
      delegateAgentId: null,
      departmentId: 'platform-core',
      departmentLabel: '平台核心部',
      labels: ['需求线索转化'],
      createdMinutesAgo: 0,
      updatedMinutesAgo: 0,
      updatedLabel: 'just now',
      createdLabel: 'just now',
      sessionTitle: '待委派数字员工',
      sessionState: 'waiting',
      executionSummary: `来源渠道：${lead.sourceChannel}。Intake 草案待收敛规格后发起 G1。`,
      executionProgress: 0,
      agentPlanSteps: [{ label: '等待 Intake 收敛规格', done: false }],
      activities: [
        {
          id: `act-${Date.now()}-lead`,
          actor: 'Intake',
          actorType: 'agent',
          action: `converted lead from ${lead.sourceChannel}`,
          timestampLabel: 'just now'
        }
      ],
      github: {
        repo: 'cae/business-apps',
        number: nextNum,
        url: `https://github.com/cae/business-apps/issues/${nextNum}`,
        state: 'open'
      },
      state7: 'draft',
      tier: 'light',
      reworkCount: 0,
      quota: { machineHours: 10, tokens: 500_000, usedMachineHours: 0, usedTokens: 0 },
      baseline: 'none'
    };
    setDigitalTasks(prev => [newTask, ...prev]);
    setLeadItems(prev =>
      prev.map(l => (l.id === leadId ? { ...l, status: 'converted', convertedTaskId: newTask.id } : l))
    );
  };

  const closeRequirementTicket = (ticketId: string) => {
    setRequirementTickets(prev => prev.map(t => (t.id === ticketId ? { ...t, status: 'closed' } : t)));
  };

  /** 登记需求单；变更型影响验收 → 退回待签重走 G1 */
  const addRequirementTicket = (input: Omit<RequirementTicket, 'id' | 'status' | 'createdLabel'>) => {
    const ticket: RequirementTicket = {
      ...input,
      id: `rt-${Date.now().toString(36)}`,
      status: 'open',
      createdLabel: 'just now'
    };
    setRequirementTickets(prev => [ticket, ...prev]);
    if (input.kind === 'change' && input.affectsAcceptance) {
      transitionTaskState7(input.taskId, t =>
        t.state7 === 'executing' || t.state7 === 'blocked' || t.state7 === 'pending-approval'
          ? { ...t, state7: 'pending-sign' }
          : t
      );
    }
  };

  const updateTaskStatus = (taskId: string, status: TaskStatus) => {
    const statusLabelMap: Record<TaskStatus, string> = {
      backlog: '待委派 (Backlog)',
      in_progress: '执行中 (In Progress)',
      in_review: '待验收 (In Review)',
      done: '已完成 (Done)'
    };
    setDigitalTasks(prev =>
      prev.map(t => {
        if (t.id !== taskId) return t;
        return {
          ...t,
          status,
          updatedMinutesAgo: 0,
          updatedLabel: 'just now',
          sessionState: status === 'done' || status === 'in_review' ? 'finished' : t.delegateAgentId ? 'running' : 'waiting',
          executionProgress: status === 'done' ? 100 : status === 'in_review' ? 95 : t.executionProgress ?? 30,
          activities: [
            ...t.activities,
            {
              id: `act-${Date.now()}`,
              actor: 'CAE Lead',
              actorType: 'human',
              action: `changed status to ${statusLabelMap[status]}`,
              timestampLabel: 'just now'
            }
          ]
        };
      })
    );
  };

  const delegateTaskToAgent = (taskId: string, agentId: string | null) => {
    const agent = agentId ? digitalEmployees.find(a => a.id === agentId) : null;
    setDigitalTasks(prev =>
      prev.map(t => {
        if (t.id !== taskId) return t;
        const nextStatus: TaskStatus = agent && t.status === 'backlog' ? 'in_progress' : t.status;
        return {
          ...t,
          delegateAgentId: agentId,
          status: nextStatus,
          updatedMinutesAgo: 0,
          updatedLabel: 'just now',
          sessionTitle: agent ? `${agent.name} Session · active` : '待委派数字员工',
          sessionState: agent ? 'running' : 'waiting',
          executionSummary: agent
            ? `${agent.name} 已接管执行，正在异步推进工作步骤。`
            : '已取消委派，等待重新指派数字员工。',
          executionProgress: agent ? Math.max(t.executionProgress ?? 0, 25) : 0,
          activities: [
            ...t.activities,
            {
              id: `act-${Date.now()}`,
              actor: 'CAE Lead',
              actorType: 'human',
              action: agent ? `delegated to ${agent.name}` : 'cleared digital employee delegate',
              timestampLabel: 'just now'
            }
          ]
        };
      })
    );
  };

  const switchWorkspace = (workspaceId: string) => {
    const target = workspaces.find(w => w.id === workspaceId);
    if (!target) return;
    setCurrentWorkspaceId(workspaceId);
    const scopedMods = getWorkspaceModules(target, modules);
    const scopedWfs = getWorkspaceWorkflows(target, workflows);
    if (scopedMods.length > 0 && !scopedMods.some(m => m.id === selectedModule.id)) {
      setSelectedModule(scopedMods[0]);
    }
    if (scopedWfs.length > 0 && !scopedWfs.some(w => w.id === selectedWorkflow.id)) {
      setSelectedWorkflowState(scopedWfs[0]);
    }
    addAuditLog({
      subject: 'user:y67655@gmail.com',
      role: 'Workspace-Member',
      action: `workspace:switch:${target.id}`,
      resource: `datasource:${target.dataSource.label}`,
      decision: 'ALLOW',
      decisionTimeMs: 0.9,
      failMode: 'normal',
      details: `切换至工作区 [${target.name}]，已隔离加载数据源 ${target.dataSource.connectionUri} (配额 ${target.computeQuota.maxCpuCores}C)`
    });
  };

  const createTeamWorkspace = (payload: { name: string; description?: string }) => {
    const cleanName = payload.name.trim();
    if (!cleanName) {
      return { ok: false as const, error: '请输入团队 Workspace 名称' };
    }
    const shortCode = cleanName.replace(/[^A-Za-z0-9\u4e00-\u9fa5]/g, '').slice(0, 2).toUpperCase() || 'TW';
    const newWs: WorkspaceProfile = {
      id: `ws-team-${Date.now().toString(36)}`,
      name: cleanName,
      shortCode,
      kind: 'team',
      description: payload.description?.trim() || '新建团队工作区：独立隔离模型数据、算力配额与仿真流。',
      accentColor: '#5e6ad2',
      dataSource: {
        id: `ds-${Date.now().toString(36)}`,
        label: `${cleanName} · 默认隔离库`,
        engine: 'PostgreSQL',
        connectionUri: `postgres://team@db.internal:5432/${shortCode.toLowerCase()}_workspace`,
        schemaNamespace: `${shortCode.toLowerCase()}_sim`,
        syncStatus: 'connected',
        lastSyncAt: '刚刚初始化'
      },
      gitRepo: {
        repoName: `git@internal:cae-teams/${shortCode.toLowerCase()}-shims.git`,
        branch: 'main',
        syncAgent: 'Shim-Agent'
      },
      computeQuota: {
        maxCpuCores: 128,
        maxTokens: 16,
        hostPoolLabel: 'team-shared-pool'
      },
      moduleIds: [selectedModule.id],
      workflowIds: [selectedWorkflow.id],
      functionIds: [],
      members: [
        {
          id: 'mem-owner',
          name: 'CAE Lead',
          email: 'y67655@gmail.com',
          role: 'Owner',
          status: 'active',
          avatarInitials: 'Y'
        }
      ]
    };
    setWorkspaces(prev => [...prev, newWs]);
    setCurrentWorkspaceId(newWs.id);
    addAuditLog({
      subject: 'user:y67655@gmail.com',
      role: 'Workspace-Owner',
      action: 'workspace:create',
      resource: `workspace:${newWs.id}`,
      decision: 'ALLOW',
      decisionTimeMs: 1.5,
      failMode: 'normal',
      details: `创建新团队工作区 [${newWs.name}] 并初始化独立数据库 Schema (${newWs.dataSource.schemaNamespace})`
    });
    return { ok: true as const, workspace: newWs };
  };

  const addWorkspaceExternalApi = (payload: {
    name: string;
    method: WorkspaceExternalApi['method'];
    endpointUrl: string;
    authMode: ExternalApiAuthMode;
    purpose?: string;
  }) => {
    const res = createWorkspaceExternalApi(currentWorkspace, payload);
    if (!res.ok) return res;
    setAllWorkspaceExternalApis(prev => [res.api, ...prev]);
    setWorkspaces(prev =>
      prev.map(w => (w.id === currentWorkspace.id ? res.workspace : w))
    );
    addAuditLog({
      subject: 'user:y67655@gmail.com',
      role: 'Workspace-Member',
      action: 'workspace:register_external_api',
      resource: `external-api:${res.api.name}`,
      decision: 'ALLOW',
      decisionTimeMs: 1.4,
      failMode: 'normal',
      details: `在工作区 [${currentWorkspace.name}] 接入外部 API 资源 ${res.api.method} ${res.api.endpointUrl}`
    });
    return { ok: true as const, api: res.api };
  };

  const toggleExternalApiState = (apiId: string) => {
    setAllWorkspaceExternalApis(prev => toggleWorkspaceExternalApiStatus(prev, apiId));
    const api = allWorkspaceExternalApis.find(a => a.id === apiId);
    if (api) {
      addAuditLog({
        subject: 'user:y67655@gmail.com',
        role: 'Workspace-Member',
        action: 'workspace:toggle_external_api',
        resource: `external-api:${api.name}`,
        decision: 'ALLOW',
        decisionTimeMs: 0.8,
        failMode: 'normal',
        details: `切换外部 API [${api.name}] 状态为 ${api.status === 'active' ? 'paused' : 'active'}`
      });
    }
  };

  const addWorkspaceFunction = (payload: {
    name: string;
    runtimeBackend: WorkspaceFunctionBackend;
    entrypoint: string;
    description?: string;
    memoryMb?: number;
    timeoutSec?: number;
  }) => {
    const res = createWorkspaceFunction(currentWorkspace, payload);
    if (!res.ok) return res;
    setAllWorkspaceFunctions(prev => [res.fn, ...prev]);
    setWorkspaces(prev =>
      prev.map(w => (w.id === currentWorkspace.id ? res.workspace : w))
    );
    addAuditLog({
      subject: 'user:y67655@gmail.com',
      role: 'Workspace-Member',
      action: 'workspace:create_function',
      resource: `function:${res.fn.name}`,
      decision: 'ALLOW',
      decisionTimeMs: 1.2,
      failMode: 'normal',
      details: `在工作区 [${currentWorkspace.name}] 注册轻量函数 ${res.fn.name} (${res.fn.runtimeBackend})`
    });
    return { ok: true as const, fn: res.fn };
  };

  const updateWorkspaceFunctionRuntime = (
    functionId: string,
    runtimeBackend: WorkspaceFunctionBackend
  ) => {
    setAllWorkspaceFunctions(prev =>
      switchWorkspaceFunctionBackend(prev, functionId, runtimeBackend)
    );
    const fn = allWorkspaceFunctions.find(f => f.id === functionId);
    if (fn) {
      addAuditLog({
        subject: 'user:y67655@gmail.com',
        role: 'Workspace-Member',
        action: 'workspace:switch_function_runtime',
        resource: `function:${fn.name}`,
        decision: 'ALLOW',
        decisionTimeMs: 0.9,
        failMode: 'normal',
        details: `切换空间函数 [${fn.name}] 运行后端为 ${runtimeBackend}`
      });
    }
  };

  const inviteWorkspaceMember = (payload: {
    email: string;
    name?: string;
    role: WorkspaceMemberRole;
  }) => {
    const res = inviteMemberToWorkspace(currentWorkspace, payload);
    if (!res.ok) return res;
    setWorkspaces(prev =>
      prev.map(w => (w.id === currentWorkspace.id ? res.workspace : w))
    );
    addAuditLog({
      subject: 'user:y67655@gmail.com',
      role: 'Workspace-Admin',
      action: 'workspace:invite_member',
      resource: `workspace:${currentWorkspace.id}`,
      decision: 'ALLOW',
      decisionTimeMs: 1.2,
      failMode: 'normal',
      details: `已向 ${res.member.email} 发送工作区 [${currentWorkspace.name}] 邀请 (角色: ${res.member.role})`
    });
    return { ok: true as const, member: res.member };
  };

  const updateWorkspaceDatabase = (payload: {
    label: string;
    engine: WorkspaceDataSource['engine'];
    connectionUri: string;
    schemaNamespace: string;
  }) => {
    const res = connectWorkspaceDatabase(currentWorkspace, payload);
    if (!res.ok) return res;
    setWorkspaces(prev =>
      prev.map(w => (w.id === currentWorkspace.id ? res.workspace : w))
    );
    addAuditLog({
      subject: 'user:y67655@gmail.com',
      role: 'Workspace-Member',
      action: 'datasource:connect',
      resource: `datasource:${payload.label}`,
      decision: 'ALLOW',
      decisionTimeMs: 2.1,
      failMode: 'normal',
      details: `工作区 [${currentWorkspace.name}] 已挂载自有数据库 ${payload.connectionUri} (schema: ${payload.schemaNamespace})`
    });
    return { ok: true as const };
  };

  const updateWorkspaceGitRepo = (payload: {
    repoName: string;
    branch: string;
    syncAgent: string;
  }) => {
    setWorkspaces(prev =>
      prev.map(w =>
        w.id === currentWorkspace.id
          ? {
              ...w,
              gitRepo: {
                repoName: payload.repoName.trim() || w.gitRepo.repoName,
                branch: payload.branch.trim() || w.gitRepo.branch,
                syncAgent: payload.syncAgent
              }
            }
          : w
      )
    );
    addAuditLog({
      subject: 'user:y67655@gmail.com',
      role: 'Workspace-Dev',
      action: 'git:bind_repo',
      resource: `repo:${payload.repoName}`,
      decision: 'ALLOW',
      decisionTimeMs: 1.1,
      failMode: 'normal',
      details: `已为 [${currentWorkspace.name}] 绑定代码仓 ${payload.repoName} (${payload.branch})，授权数字员工 ${payload.syncAgent} 自动提交 PR`
    });
  };

  const syncWorkflowResultToDb = () => {
    const syncTime = `刚刚写回 ${currentWorkspace.dataSource.schemaNamespace}`;
    setWorkspaces(prev =>
      prev.map(w =>
        w.id === currentWorkspace.id ? markWorkspaceDbSynced(w, syncTime) : w
      )
    );
    addAuditLog({
      subject: 'control:temporal-sync',
      role: 'Workspace-DataSync',
      action: 'datasource:writeback_simulation',
      resource: `datasource:${currentWorkspace.dataSource.label}`,
      decision: 'ALLOW',
      decisionTimeMs: 3.4,
      failMode: 'normal',
      details: `已将仿真结果 (${selectedWorkflow.name} · 峰值温升 ${lastRunSummary.metrics.maxTempC ?? 74.2}°C) 同步写回工作区数据库 ${currentWorkspace.dataSource.connectionUri}`
    });
    return `已写回 ${currentWorkspace.dataSource.label} (${currentWorkspace.dataSource.schemaNamespace})`;
  };

  const approveGitPr = (prId: string) => {
    const pr = gitPrs.find(p => p.id === prId);
    if (!pr) return;
    setGitPrs(prev =>
      prev.map(p => (p.id === prId ? { ...p, status: 'approved', updatedLabel: 'just now' } : p))
    );
    if (pr.linkedLifecycleId) {
      promoteServiceToProduction(pr.linkedLifecycleId);
    }
    addAuditLog({
      subject: 'user:y67655@gmail.com',
      role: 'Tech-Lead-Reviewer',
      action: `git:approve_pr:#${pr.prNumber}`,
      resource: `repo:${pr.repo}`,
      decision: 'ALLOW',
      decisionTimeMs: 1.8,
      failMode: 'normal',
      details: `已检视并合并数字员工 PR #${pr.prNumber} (${pr.title})，自动冻结契约并发布至 APIs`
    });
  };

  const requestChangesGitPr = (prId: string) => {
    const pr = gitPrs.find(p => p.id === prId);
    if (!pr) return;
    setGitPrs(prev =>
      prev.map(p =>
        p.id === prId ? { ...p, status: 'changes_requested', updatedLabel: 'just now' } : p
      )
    );
    addAuditLog({
      subject: 'user:y67655@gmail.com',
      role: 'Tech-Lead-Reviewer',
      action: `git:request_changes:#${pr.prNumber}`,
      resource: `repo:${pr.repo}`,
      decision: 'ALLOW',
      decisionTimeMs: 1.1,
      failMode: 'normal',
      details: `已将 PR #${pr.prNumber} 退回 ${pr.authorAgent}，等待后台重跑代码仓单元测试`
    });
  };

  /** 在 PR 概览发评论——评论作为 commented 事件进 Activity 时间线（Linear 底部评论框实测同款） */
  const addGitPrComment = (prId: string, body: string) => {
    const text = body.trim();
    if (!text) return;
    const pr = gitPrs.find(p => p.id === prId);
    if (!pr) return;
    setGitPrs(prev =>
      prev.map(p =>
        p.id === prId
          ? {
              ...p,
              updatedLabel: 'just now',
              activity: [
                ...p.activity,
                {
                  id: `${p.id}-c${p.activity.length + 1}`,
                  actor: '余浩',
                  action: 'commented',
                  detail: text,
                  timeLabel: 'just now'
                }
              ]
            }
          : p
      )
    );
    addAuditLog({
      subject: 'user:y67655@gmail.com',
      role: 'Tech-Lead-Reviewer',
      action: `git:comment_pr:#${pr.prNumber}`,
      resource: `repo:${pr.repo}`,
      decision: 'ALLOW',
      decisionTimeMs: 0.9,
      failMode: 'normal',
      details: `已在 PR #${pr.prNumber} 发表检视评论（${text.length} 字）`
    });
  };

  /** 指定/移除检视人（右栏 Reviewers 行高频交互；空态回退 Linear 实测 Not requested） */
  const toggleGitPrReviewer = (prId: string, name: string) => {
    const pr = gitPrs.find(p => p.id === prId);
    if (!pr) return;
    setGitPrs(prev =>
      prev.map(p => (p.id === prId ? { ...p, reviewers: toggleReviewer(p.reviewers, name) } : p))
    );
    addAuditLog({
      subject: 'user:y67655@gmail.com',
      role: 'Tech-Lead-Reviewer',
      action: `git:toggle_reviewer:#${pr.prNumber}`,
      resource: `repo:${pr.repo}`,
      decision: 'ALLOW',
      decisionTimeMs: 0.6,
      failMode: 'normal',
      details: pr.reviewers.includes(name)
        ? `已移除 PR #${pr.prNumber} 检视人 ${name}`
        : `已指定 PR #${pr.prNumber} 检视人 ${name}`
    });
  };

  /** 关联/取消关联 issue（overview Link issue 卡片交互；候选池 = mock 已有 issue 号） */
  const setGitPrLinkedIssue = (prId: string, label: string | null) => {
    const pr = gitPrs.find(p => p.id === prId);
    if (!pr) return;
    setGitPrs(prev =>
      prev.map(p =>
        p.id === prId
          ? { ...p, linkedIssueLabel: label === null ? undefined : label, updatedLabel: 'just now' }
          : p
      )
    );
    addAuditLog({
      subject: 'user:y67655@gmail.com',
      role: 'Tech-Lead-Reviewer',
      action: label === null ? `git:unlink_issue:#${pr.prNumber}` : `git:link_issue:#${pr.prNumber}`,
      resource: `repo:${pr.repo}`,
      decision: 'ALLOW',
      decisionTimeMs: 0.5,
      failMode: 'normal',
      details:
        label === null
          ? `已取消 PR #${pr.prNumber} 的关联 issue`
          : `已将 PR #${pr.prNumber} 关联至 issue ${label}`
    });
  };

  const triggerAgentGitPrSync = () => {
    const nextNum = Math.max(...gitPrs.map(p => p.prNumber), 145) + 1;
    const newPr: GitPrReviewItem = {
      id: `pr-${nextNum}`,
      prNumber: nextNum,
      title: `feat(starccm): 同步 ${currentWorkspace.gitRepo.branch} 新增多相流 6-Hook 驱动 PR`,
      kind: 'microservice',
      repo: currentWorkspace.gitRepo.repoName.replace(/^git@internal:/, '').replace(/\.git$/, ''),
      branch: `agent/sync-${nextNum}`,
      commitSha: Math.random().toString(16).slice(2, 9),
      authorAgent: currentWorkspace.gitRepo.syncAgent,
      status: 'pending_review',
      diffStats: { filesChanged: 3, additions: 142, deletions: 9 },
      updatedLabel: 'just now',
      summary: `${currentWorkspace.gitRepo.syncAgent} 已自动拉取 ${currentWorkspace.gitRepo.repoName} 最新提交，生成 6-Hook 契约并完成后台单测，等待研发检视。`,
      baseBranch: 'master',
      author: '余浩',
      hasConflicts: false,
      reviewers: ['余浩'],
      files: [
        { path: 'capabilities/starccm-multiphase.yaml', additions: 9, deletions: 0, category: 'implementation' },
        { path: 'shims/starccm_multiphase/driver.py', additions: 108, deletions: 9, category: 'implementation' },
        { path: 'tests/test_starccm_multiphase.py', additions: 25, deletions: 0, category: 'tests' }
      ],
      activity: [
        { id: `pr${nextNum}-e1`, actor: '余浩', action: 'Opened this review', timeLabel: 'just now' },
        { id: `pr${nextNum}-e2`, actor: currentWorkspace.gitRepo.syncAgent, action: 'pushed 1 commit', detail: '生成 6-Hook 契约', timeLabel: 'just now' }
      ],
      diffHunk: `--- a/capabilities/starccm-multiphase.yaml\n+++ b/capabilities/starccm-multiphase.yaml\n@@ -1,4 +1,9 @@\n service: starccm-multiphase-service\n+lifecycle:\n+  prepare: /v1/prepare\n+  run: /v1/run\n+  status: /v1/status\n+  collect: /v1/collect`
    };
    setGitPrs(prev => [newPr, ...prev]);
    addAuditLog({
      subject: `agent:${currentWorkspace.gitRepo.syncAgent}`,
      role: 'Digital-Employee-Dev',
      action: `git:push_pr:#${nextNum}`,
      resource: `repo:${newPr.repo}`,
      decision: 'ALLOW',
      decisionTimeMs: 2.6,
      failMode: 'normal',
      details: `${currentWorkspace.gitRepo.syncAgent} 已在代码仓自动提交 PR #${nextNum}，推送至研发检视队列`
    });
    return newPr;
  };

  return (
    <AppContext.Provider
      value={{
        activeTab,
        setActiveTab,
        selectedWorkflow,
        setSelectedWorkflow,
        workflows,
        setWorkflows,
        modules,
        selectedModule,
        setSelectedModuleId,
        updateModuleBoundary,
        tools,
        setTools,
        services,
        setServices,
        hosts,
        setHosts,
        artifacts,
        setArtifacts,
        workflowRuns,
        setWorkflowRuns,
        addWorkflowRun,
        lifecycleServices,
        setLifecycleServices,
        promoteServiceToProduction,
        runContractValidation,
        runSandboxTest,
        updateLifecycleService,
        packageNewService,
        auditLogs,
        addAuditLog,
        proposals,
        approveProposal,
        rejectProposal,
        activeSimulationNodeId,
        isSimulating,
        startSimulation,
        pauseSimulation,
        resetSimulation,
        simulationStep,
        simulationElapsedSec,
        currentRunId,
        debugLogs,
        clearDebugLogs,
        lastRunSummary,
        failClosedActive,
        setFailClosedActive,
        selectedArtifactForModal,
        setSelectedArtifactForModal,
        runBinPackingSimulation,
        isAiAssistantOpen,
        setIsAiAssistantOpen,
        aiAssistantTab,
        setAiAssistantTab,
        openAiAssistant,
        pendingAiPrompt,
        setPendingAiPrompt,
        generatedCustomShim,
        setGeneratedCustomShim,
        injectWorkflowConfig,
        toolHealthMetrics,
        setToolHealthMetrics,
        pingTool,
        pingAllTools,
        isPingingAll,
        isCommandPaletteOpen,
        setIsCommandPaletteOpen,
        digitalEmployees,
        digitalTasks,
        checkItems,
        requirementTickets,
        setRequirementTickets,
        defectTickets,
        interventionRecords,
        leadItems,
        signTaskG1,
        approveTaskG2,
        rejectTaskG2,
        unblockTask,
        cancelTask,
        convertLead,
        closeRequirementTicket,
        addRequirementTicket,
        selectedTaskId,
        setSelectedTaskId,
        selectedEntry,
        selectedGitPrId,
        setSelectedGitPrId,
        gitPrPanelFilter,
        setGitPrPanelFilter,
        setSelectedEntry,
        sidebarMode,
        setSidebarMode,
        activeNavId,
        setActiveNavId,
        apisSubTab,
        setApisSubTab,
        knowledgeSubTab,
        setKnowledgeSubTab,
        documentsSubTab,
        setDocumentsSubTab,
        agentSessions,
        setAgentSessions,
        activeAgentSessionId,
        setActiveAgentSessionId,
        capacitySubTab,
        setCapacitySubTab,
        createDigitalTask,
        updateTaskStatus,
        delegateTaskToAgent,
        workspaces,
        currentWorkspaceId,
        currentWorkspace,
        workspaceModules,
        workspaceWorkflows,
        allWorkspaceFunctions,
        workspaceFunctions,
        allWorkspaceExternalApis,
        workspaceExternalApis,
        addWorkspaceExternalApi,
        toggleExternalApiState,
        addWorkspaceFunction,
        updateWorkspaceFunctionRuntime,
        switchWorkspace,
        createTeamWorkspace,
        inviteWorkspaceMember,
        updateWorkspaceDatabase,
        updateWorkspaceGitRepo,
        syncWorkflowResultToDb,
        workspaceModalMode,
        setWorkspaceModalMode,
        gitPrs,
        approveGitPr,
        requestChangesGitPr,
        addGitPrComment,
        toggleGitPrReviewer,
        setGitPrLinkedIssue,
        triggerAgentGitPrSync
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
