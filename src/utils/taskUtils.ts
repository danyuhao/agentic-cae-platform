import { DigitalTask, TaskStatus, WorkflowContract } from '../types';

export type TaskStatusTab = 'all' | TaskStatus;
export type TaskTimeSort = 'updated_desc' | 'created_desc' | 'last_24h' | 'last_7d';
export type TaskDelegateFilter = 'all' | 'delegated' | 'unassigned';
/** 门禁队列过滤（12-16 拍板：G1/G2 队列并入 Issues——state7 过滤，g1=待签/g2=待批） */
export type TaskGateFilter = 'all' | 'g1' | 'g2';

export function filterAndSortTasks({
  tasks,
  statusTab,
  timeSort,
  delegateFilter,
  searchQuery,
  gateFilter = 'all'
}: {
  tasks: DigitalTask[];
  statusTab: TaskStatusTab;
  timeSort: TaskTimeSort;
  delegateFilter: TaskDelegateFilter;
  searchQuery: string;
  gateFilter?: TaskGateFilter;
}): DigitalTask[] {
  const q = searchQuery.trim().toLowerCase();

  const filtered = tasks.filter(task => {
    if (statusTab !== 'all' && task.status !== statusTab) {
      return false;
    }
    if (gateFilter === 'g1' && task.state7 !== 'pending-sign') {
      return false;
    }
    if (gateFilter === 'g2' && task.state7 !== 'pending-approval') {
      return false;
    }
    if (delegateFilter === 'delegated' && !task.delegateAgentId) {
      return false;
    }
    if (delegateFilter === 'unassigned' && Boolean(task.delegateAgentId)) {
      return false;
    }
    if (timeSort === 'last_24h' && task.updatedMinutesAgo > 24 * 60) {
      return false;
    }
    if (timeSort === 'last_7d' && task.updatedMinutesAgo > 7 * 24 * 60) {
      return false;
    }
    if (q) {
      const hay = `${task.code} ${task.title} ${task.departmentLabel} ${task.labels.join(' ')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return [...filtered].sort((a, b) => {
    if (timeSort === 'created_desc') {
      return a.createdMinutesAgo - b.createdMinutesAgo;
    }
    return a.updatedMinutesAgo - b.updatedMinutesAgo;
  });
}

export function resolveLiveTaskExecution(
  task: DigitalTask,
  workflows: WorkflowContract[]
): {
  sessionState: DigitalTask['sessionState'];
  progress: number;
  summary: string;
} {
  if (task.category === 'simulation_run' && task.linkedWorkflowId && task.status === 'in_progress') {
    const wf = workflows.find(w => w.id === task.linkedWorkflowId);
    if (wf) {
      const total = wf.nodes.length || 1;
      const avgPct = Math.round(
        wf.nodes.reduce((sum, n) => sum + (n.progress || 0), 0) / total
      );
      const activeNode = wf.nodes.find(n => n.status === 'running' || n.status === 'preparing');
      const allCompleted = wf.nodes.every(n => n.status === 'completed');

      if (allCompleted) {
        return {
          sessionState: 'finished',
          progress: 100,
          summary: `Temporal 工作流全部 ${total} 个物理场节点已完成计算，等待归档验收。`
        };
      }

      if (activeNode) {
        return {
          sessionState: 'running',
          progress: avgPct,
          summary: `Temporal 正在执行 ${activeNode.label} (${activeNode.progress || 0}%) · 整条流综合进度 ${avgPct}%`
        };
      }
    }
  }

  return {
    sessionState: task.sessionState,
    progress: task.executionProgress ?? (task.status === 'done' ? 100 : 0),
    summary: task.executionSummary
  };
}
