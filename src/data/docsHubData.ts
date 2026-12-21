import { DocsHubSection } from '../types';

/**
 * 文档首页五个分区的静态文案（12-16 新增，DocumentsView 左 rail + 首页 hub）。
 * 计数不在此声明，由 utils/docsHubUtils 从 AppContext 真实数据动态合并。
 * highlights 写能力描述，不写具体条目名（条目是动态数据）。
 */
export const DOCS_HUB_SECTIONS: DocsHubSection[] = [
  {
    id: 'apis',
    label: 'APIs',
    description: 'API 注册中心：静态契约、工作流、工具与函数的统一目录',
    highlights: ['静态契约目录', '工作流契约', '工具与函数注册']
  },
  {
    id: 'manuals',
    label: '工具手册与开发知识',
    description: 'CLI 求解器与平台工具的使用手册、领域开发知识',
    highlights: ['按工具组织的手册', '领域开发知识', '全文检索']
  },
  {
    id: 'skills',
    label: '模组规范与技能',
    description: '工程模组知识与数字员工的 Agent Skills 技能目录',
    highlights: ['模组知识', 'Agent Skills 技能', '技能触发与派发']
  },
  {
    id: 'arch',
    label: '平台架构与 ADR 蓝图',
    description: 'C4 L1/L2 架构地图，每个组件可溯源到 ADR 决策',
    highlights: ['C4 分层视图', 'ADR 决策溯源', '层级下钻']
  },
  {
    id: 'uxkb',
    label: '设计知识库 UI/UX',
    description: '平台自身的设计方法论：知识、流程、案例与 Token 速查',
    highlights: ['按分类 / 按流程 / 按案例', 'Token 速查', '知识与案例互链']
  }
];
