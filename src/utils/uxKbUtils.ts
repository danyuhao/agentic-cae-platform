import { UxKbCategory, UxKbFlow, UxKbFlowStep, UxKbItem, UxKbCase, UxKbToken, UxKbTokenGroup } from '../types';

/**
 * UI/UX 设计知识库纯函数（12-11 新增）。
 * 分层习惯：数据在 data/uxKbData.ts，逻辑在此，UI 在 documents/UXKnowledgeView.tsx。
 */

/** 八分类固定顺序与白话名 + icon 语义 */
export const UX_KB_CATEGORY_META: Array<{
  key: UxKbCategory;
  label: string;
  description: string;
}> = [
  { key: 'ia', label: '信息架构', description: '分类、命名、导航、冗余' },
  { key: 'ixd', label: '交互设计', description: '心智模型、状态、操作成本' },
  { key: 'visual', label: '视觉设计', description: '层级、一致性、密度、色彩' },
  { key: 'principle', label: '设计原则', description: 'Hick / Fitts / Jakob 等定律' },
  { key: 'method', label: '方法论', description: '标杆实测、自查四问、迭代' },
  { key: 'resource', label: '书单资源', description: '书 / 网站 / Design System' },
  { key: 'practice', label: '练习路径', description: '临摹、拆解、复盘、dogfooding' },
  { key: 'checklist', label: '自查清单', description: '可直接执行的核对表' }
];

/** 分类索引：固定顺序返回每个分类的计数（count=0 也返回，保证侧栏稳定） */
export function buildUxKbCategoryIndex(
  items: UxKbItem[]
): Array<{ key: UxKbCategory; label: string; description: string; count: number }> {
  return UX_KB_CATEGORY_META.map(meta => ({
    ...meta,
    count: items.filter(i => i.category === meta.key).length
  }));
}

/** 按分类过滤条目 */
export function filterUxKbItems(items: UxKbItem[], category: UxKbCategory): UxKbItem[] {
  return items.filter(i => i.category === category);
}

/** 流程步骤解析：把 itemIds 解析为完整条目（保持 steps 内声明顺序） */
export interface UxKbResolvedStep extends UxKbFlowStep {
  items: UxKbItem[];
}

export function resolveUxKbFlow(flow: UxKbFlow, items: UxKbItem[]): {
  flow: UxKbFlow;
  steps: UxKbResolvedStep[];
} {
  const byId = new Map(items.map(i => [i.id, i] as const));
  return {
    flow,
    steps: flow.steps.map(s => ({
      ...s,
      items: s.itemIds.map(id => byId.get(id)).filter((x): x is UxKbItem => !!x)
    }))
  };
}

/** 简单检索：标题 / 摘要 / 标签 命中（大小写不敏感） */
export function searchUxKb(items: UxKbItem[], query: string): UxKbItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return items;
  return items.filter(
    i =>
      i.title.toLowerCase().includes(q) ||
      i.summary.toLowerCase().includes(q) ||
      i.tags.some(t => t.toLowerCase().includes(q))
  );
}

/** 相关条目解析（详情页底部"相关阅读"） */
export function resolveUxKbRelated(item: UxKbItem, items: UxKbItem[]): UxKbItem[] {
  const byId = new Map(items.map(i => [i.id, i] as const));
  return item.relatedIds.map(id => byId.get(id)).filter((x): x is UxKbItem => !!x);
}

/** 知识条目 → 关联案例解析（保持 caseRefIds 声明顺序） */
export function resolveUxKbCaseRefs(item: UxKbItem, cases: UxKbCase[]): UxKbCase[] {
  const byId = new Map(cases.map(c => [c.id, c] as const));
  return (item.caseRefIds ?? []).map(id => byId.get(id)).filter((x): x is UxKbCase => !!x);
}

/** 案例 → 反链知识条目解析（保持 itemIds 声明顺序） */
export function resolveUxKbCaseItems(kase: UxKbCase, items: UxKbItem[]): UxKbItem[] {
  const byId = new Map(items.map(i => [i.id, i] as const));
  return kase.itemIds.map(id => byId.get(id)).filter((x): x is UxKbItem => !!x);
}

/** Token 分组固定顺序与白话名（12-14 新增「Token 速查」模式） */
export const UX_KB_TOKEN_GROUP_META: Array<{ key: UxKbTokenGroup; label: string; description: string }> = [
  { key: 'surface', label: '底色与状态', description: 'bg / hover / 选中 / 卡片 / 输入框' },
  { key: 'text', label: '文本层级', description: '三级文本阶梯 + 正文基准' },
  { key: 'border', label: '边框分隔', description: 'hairline / 选中边框' },
  { key: 'brand', label: '品牌靛蓝', description: 'accent / 徽章文字 / 徽章底' },
  { key: 'semantic', label: '语义色', description: '决策/告警/验收/平台等徽章色' },
  { key: 'type', label: '字号与字重', description: '字号阶梯 11/12/13/15 + 字重 400/500/600' },
  { key: 'radius', label: '圆角', description: '4/5/6px + pill' },
  { key: 'layout', label: '布局尺寸', description: 'rail / panel / 行高 / 列宽' },
  { key: 'numeric', label: '数字与间距', description: '等宽数字 / 行距 / 内边距' }
];

/** 按分组归集 token（固定顺序，count 随数据） */
export function groupUxKbTokens(
  tokens: UxKbToken[]
): Array<{ key: UxKbTokenGroup; label: string; description: string; tokens: UxKbToken[] }> {
  return UX_KB_TOKEN_GROUP_META.map(meta => ({
    ...meta,
    tokens: tokens.filter(t => t.group === meta.key)
  }));
}
