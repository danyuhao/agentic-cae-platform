import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAgentReplyText,
  createInitialAgentThreads,
  inferAgentRoute
} from './agentThreadUtils';
import type { DigitalTask } from '../types';

test('inferAgentRoute routes prompts automatically or honors explicit agent selection', () => {
  const wfRoute = inferAgentRoute('请帮我解耦并创建自动化工作流', 'auto');
  assert.equal(wfRoute.agentId, 'agent-workflow-arch');
  assert.equal(wfRoute.category, 'workflow_edit');

  const opsRoute = inferAgentRoute('巡检历史收敛指标与算力调度', 'auto');
  assert.equal(opsRoute.agentId, 'agent-temporal-ops');
  assert.equal(opsRoute.category, 'simulation_run');

  const explicit = inferAgentRoute('任意文本', 'agent-shim-builder');
  assert.equal(explicit.agentName, 'Shim-Agent');
  assert.equal(explicit.category, 'service_edit');
});

test('createInitialAgentThreads and buildAgentReplyText generate structured Linear-style agent threads', () => {
  const sampleTasks = [
    {
      id: 'task-104',
      code: 'CAE-104',
      title: '自动提取 OpenFOAM 驱动契约',
      description: '提取 6-Hook 路由',
      delegateAgentId: 'agent-shim-builder',
      executionSummary: '已完成契约抽取并打开 PR #142',
      createdLabel: '3h ago',
      updatedLabel: '18m ago'
    }
  ] as DigitalTask[];

  const threads = createInitialAgentThreads(sampleTasks);
  assert.equal(threads.length, 1);
  assert.equal(threads[0].messages.length, 2);
  assert.equal(threads[0].messages[1].createdTaskCode, 'CAE-104');

  const reply = buildAgentReplyText({
    agentName: 'Workflow-Agent',
    workspaceName: '个人研发空间 · Y',
    gitRepo: 'git@internal:cae/shims.git',
    dbSchema: 'exp_motor_v2',
    taskCode: 'CAE-105',
    prompt: '创建热电耦合工作流'
  });
  assert.equal(reply.includes('CAE-105'), true);
  assert.equal(reply.includes('exp_motor_v2'), true);
});
