import { DocsRailItem, DocsHubSection, DocsSectionCounts } from '../types';
import { DOCS_HUB_SECTIONS } from '../data/docsHubData';

/** 概览条目固定置顶（文档首页，无计数） */
export const DOCS_OVERVIEW_ITEM: DocsRailItem = {
  id: 'overview',
  label: '概览',
  description: '文档首页：五个分区一览',
  highlights: [],
  count: null
};

/**
 * rail 条目组装：固定顺序 overview + 五分区，计数来自真实数据。
 * 分区顺序即 DOCS_HUB_SECTIONS 声明顺序。
 */
export function buildDocsRailItems(
  counts: DocsSectionCounts,
  sections: DocsHubSection[] = DOCS_HUB_SECTIONS
): DocsRailItem[] {
  return [DOCS_OVERVIEW_ITEM, ...sections.map(s => ({ ...s, count: counts[s.id] }))];
}
