import { DigitalTask, TaskCategory } from '../types';

export interface AgentChatMessage {
  id: string;
  role: 'user' | 'agent';
  agentName?: string;
  text: string;
  createdTaskCode?: string;
  createdTaskId?: string;
  timestampLabel: string;
}

export interface AgentThread {
  id: string;
  title: string;
  ageLabel: string;
  targetAgentId: string;
  messages: AgentChatMessage[];
}

export function inferAgentRoute(
  prompt: string,
  preferredAgentId: string | 'auto'
): {
  agentId: string;
  agentName: string;
  category: TaskCategory;
} {
  if (preferredAgentId === 'agent-shim-builder') {
    return {
      agentId: 'agent-shim-builder',
      agentName: 'Shim-Agent',
      category: 'service_edit'
    };
  }
  if (preferredAgentId === 'agent-workflow-arch') {
    return {
      agentId: 'agent-workflow-arch',
      agentName: 'Workflow-Agent',
      category: 'workflow_edit'
    };
  }
  if (preferredAgentId === 'agent-temporal-ops') {
    return {
      agentId: 'agent-temporal-ops',
      agentName: 'Runner-Agent',
      category: 'simulation_run'
    };
  }

  const lower = prompt.toLowerCase();
  if (
    lower.includes('工作流') ||
    lower.includes('workflow') ||
    lower.includes('耦合') ||
    lower.includes('解耦')
  ) {
    return {
      agentId: 'agent-workflow-arch',
      agentName: 'Workflow-Agent',
      category: 'workflow_edit'
    };
  }
  if (
    lower.includes('算力') ||
    lower.includes('调度') ||
    lower.includes('压测') ||
    lower.includes('收敛') ||
    lower.includes('仿真')
  ) {
    return {
      agentId: 'agent-temporal-ops',
      agentName: 'Runner-Agent',
      category: 'simulation_run'
    };
  }
  return {
    agentId: 'agent-shim-builder',
    agentName: 'Shim-Agent',
    category: 'service_edit'
  };
}

export function createInitialAgentThreads(tasks: DigitalTask[]): AgentThread[] {
  const fromTasks: AgentThread[] = tasks.slice(0, 3).map((t, idx) => ({
    id: `thread-${t.id}`,
    title: t.title,
    ageLabel: idx === 0 ? '18m' : idx === 1 ? '45m' : '2d',
    targetAgentId: t.delegateAgentId || 'agent-shim-builder',
    messages: [
      {
        id: `msg-u-${t.id}`,
        role: 'user',
        text: t.description,
        timestampLabel: t.createdLabel
      },
      {
        id: `msg-a-${t.id}`,
        role: 'agent',
        agentName:
          t.delegateAgentId === 'agent-workflow-arch'
            ? 'Workflow-Agent'
            : t.delegateAgentId === 'agent-temporal-ops'
            ? 'Runner-Agent'
            : 'Shim-Agent',
        text: t.executionSummary,
        createdTaskCode: t.code,
        createdTaskId: t.id,
        timestampLabel: t.updatedLabel
      }
    ]
  }));

  if (fromTasks.length === 0) {
    return [
      {
        id: 'thread-default-1',
        title: '自动同步 OpenFOAM v2312 6-Hook 驱动契约 PR',
        ageLabel: '2d',
        targetAgentId: 'agent-shim-builder',
        messages: []
      }
    ];
  }

  return fromTasks;
}

export function buildAgentReplyText(params: {
  agentName: string;
  workspaceName: string;
  gitRepo: string;
  dbSchema: string;
  taskCode: string;
  prompt: string;
}): string {
  const { agentName, workspaceName, gitRepo, dbSchema, taskCode, prompt } = params;
  if (agentName === 'Shim-Agent') {
    return `已接收指令并建档为 ${taskCode}。正在连接工作空间「${workspaceName}」关联代码仓 (${gitRepo})，按工具手册生成 6-Hook 契约与沙箱验证分支，稍后可在 Reviews 中检视 PR Diff。`;
  }
  if (agentName === 'Workflow-Agent') {
    return `已建立任务 ${taskCode}。正在基于当前空间数据库 schema (${dbSchema}) 校验输入模组与边界参数，生成多物理场耦合 DAG 拓扑并推送至「工作流编排与调测」画布。`;
  }
  return `已派发算力与收敛检查任务 ${taskCode}：「${prompt}」。正在对齐 Host Profile 资源水线与 License 账本，执行进度与日志将实时同步到 My Issues。`;
}
