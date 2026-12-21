import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Compass,
  FileStack,
  GraduationCap,
  Layers,
  Lightbulb,
  ListChecks,
  MousePointerClick,
  Palette,
  Scale,
  Search,
  Workflow,
  X
} from 'lucide-react';
import { UxKbCategory, UxKbFlow, UxKbItem, UxKbCase } from '../../types';
import { UX_KB_ITEMS, UX_KB_FLOWS, UX_KB_CASES, UX_KB_TOKENS } from '../../data/uxKbData';
import {
  UX_KB_CATEGORY_META,
  buildUxKbCategoryIndex,
  filterUxKbItems,
  resolveUxKbFlow,
  resolveUxKbRelated,
  resolveUxKbCaseRefs,
  resolveUxKbCaseItems,
  groupUxKbTokens,
  searchUxKb
} from '../../utils/uxKbUtils';

/**
 * UI/UX 设计知识库（12-11 新增，Documents 第五 tab；12-14 案例升级一等实体 + Token 速查）。
 * 四种访问模式：
 *  - 按分类：左侧八分类 rail → 中间卡片列表 → 右侧详情（365px Properties rail 同款）
 *  - 按流程：步骤时间线串联知识条目（改 UI 前自查 / 学习路径五步 / 设计顺序）
 *  - 按案例：案例一等实体（模板五段式：背景/问题/拍板/验证/复盘），与知识双向互链
 *  - Token 速查：design token 分组表格（底色/文本/边框/品牌/语义/字号/圆角/布局/数字间距）
 */

const CATEGORY_ICONS: Record<UxKbCategory, React.ComponentType<{ className?: string; strokeWidth?: number }>> = {
  ia: Layers,
  ixd: MousePointerClick,
  visual: Palette,
  principle: Scale,
  method: Compass,
  resource: BookOpen,
  practice: GraduationCap,
  checklist: ListChecks
};

/** 案例模板五段式（详情展示顺序与字段标签） */
const CASE_TEMPLATE: Array<{ field: keyof Pick<UxKbCase, 'background' | 'problem' | 'decision' | 'verification' | 'review'>; label: string }> = [
  { field: 'background', label: '背景' },
  { field: 'problem', label: '问题' },
  { field: 'decision', label: '拍板' },
  { field: 'verification', label: '验证' },
  { field: 'review', label: '复盘' }
];

export const UXKnowledgeView: React.FC = () => {
  const [mode, setMode] = useState<'category' | 'flow' | 'case' | 'token'>('category');
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<UxKbCategory>('ia');
  const [selectedFlowId, setSelectedFlowId] = useState<string>(UX_KB_FLOWS[0].id);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(null);

  const categoryIndex = useMemo(() => buildUxKbCategoryIndex(UX_KB_ITEMS), []);
  const visibleItems = useMemo(() => {
    const byCat = filterUxKbItems(UX_KB_ITEMS, selectedCategory);
    return searchUxKb(byCat, query);
  }, [selectedCategory, query]);

  const selectedFlow: UxKbFlow = UX_KB_FLOWS.find(f => f.id === selectedFlowId) ?? UX_KB_FLOWS[0];
  const resolvedFlow = useMemo(() => resolveUxKbFlow(selectedFlow, UX_KB_ITEMS), [selectedFlowId]);

  const selectedItem: UxKbItem | null = UX_KB_ITEMS.find(i => i.id === selectedItemId) ?? null;
  const selectedCase: UxKbCase | null = UX_KB_CASES.find(c => c.id === selectedCaseId) ?? null;
  const relatedItems = useMemo(
    () => (selectedItem ? resolveUxKbRelated(selectedItem, UX_KB_ITEMS) : []),
    [selectedItemId]
  );
  const linkedCases = useMemo(
    () => (selectedItem ? resolveUxKbCaseRefs(selectedItem, UX_KB_CASES) : []),
    [selectedItemId]
  );
  const linkedItems = useMemo(
    () => (selectedCase ? resolveUxKbCaseItems(selectedCase, UX_KB_ITEMS) : []),
    [selectedCaseId]
  );

  const categoryLabel = (key: UxKbCategory) => UX_KB_CATEGORY_META.find(m => m.key === key)?.label ?? key;

  // 详情互链：知识 ↔ 案例 双向跳转（互斥选中，同一块 365px rail）
  const openItem = (id: string) => {
    setSelectedItemId(id);
    setSelectedCaseId(null);
  };
  const openCase = (id: string) => {
    setSelectedCaseId(id);
    setSelectedItemId(null);
  };

  // =============================================================
  // 详情 rail（365px）：知识详情 / 案例详情二选一
  // =============================================================
  const renderItemDetail = (item: UxKbItem) => {
    const Icon = CATEGORY_ICONS[item.category];
    return (
      <div className="px-5 py-4 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-6 h-6 rounded-[6px] bg-[#5e6ad2]/20 flex items-center justify-center shrink-0">
              <Icon className="w-3.5 h-3.5 text-[#8b95e8]" strokeWidth={1.6} />
            </span>
            <span className="px-1.5 py-0.5 rounded-[4px] text-[10px] bg-white/[0.06] text-[#9a9aa2] shrink-0">
              {categoryLabel(item.category)}
            </span>
          </div>
          <button
            type="button"
            aria-label="关闭详情"
            onClick={() => setSelectedItemId(null)}
            className="p-1 rounded text-[#5e636e] hover:text-[#e5e5ee] hover:bg-white/[0.035] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="space-y-1.5">
          <h2 className="text-[15px] font-semibold text-[#e5e5ee] leading-snug">{item.title}</h2>
          <p className="text-[12px] text-[#9a9aa2]">{item.summary}</p>
        </div>

        <div className="space-y-2.5 border-t border-white/[0.06] pt-4">
          {item.body.map((p, idx) => (
            <p key={idx} className="text-[13px] text-[#c8c8d2] leading-relaxed">
              {p}
            </p>
          ))}
        </div>

        {linkedCases.length > 0 && (
          <div className="rounded-[6px] border border-[#f2c94c]/20 bg-[#f2c94c]/[0.06] px-3 py-2.5 space-y-1.5">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#f2c94c]">
              <Lightbulb className="w-3 h-3" />
              <span>平台实践案例</span>
            </div>
            <div className="space-y-1">
              {linkedCases.map(c => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => openCase(c.id)}
                  className="w-full px-2 py-1.5 rounded-[5px] flex items-center gap-2 text-left transition-colors cursor-pointer hover:bg-white/[0.05] group"
                >
                  <span className="px-1.5 py-0.5 rounded-[4px] text-[10px] bg-[#f2c94c]/15 text-[#f2c94c] shrink-0 font-mono">
                    {c.date}
                  </span>
                  <span className="text-[12px] text-[#c8c8d2] truncate group-hover:text-[#e5e5ee]">
                    {c.title}
                  </span>
                  <ArrowRight className="w-3 h-3 text-[#5e636e] ml-auto shrink-0" />
                </button>
              ))}
            </div>
          </div>
        )}

        {item.source && (
          <div className="text-[11px] text-[#5e636e]">
            出处：<span className="text-[#9a9aa2]">{item.source}</span>
          </div>
        )}

        <div className="flex items-center gap-1.5 flex-wrap">
          {item.tags.map(t => (
            <span key={t} className="px-1.5 py-0.5 rounded-[4px] text-[10px] bg-white/[0.05] text-[#9a9aa2]">
              {t}
            </span>
          ))}
        </div>

        {relatedItems.length > 0 && (
          <div className="border-t border-white/[0.06] pt-4 space-y-2">
            <span className="text-[11px] font-medium text-[#5e636e]">相关阅读</span>
            <div className="space-y-1">
              {relatedItems.map(rel => (
                <button
                  key={rel.id}
                  type="button"
                  onClick={() => openItem(rel.id)}
                  className="w-full h-8 px-2 rounded-[6px] flex items-center justify-between text-left text-[#9a9aa2] hover:bg-white/[0.035] hover:text-[#e5e5ee] transition-colors cursor-pointer group"
                >
                  <span className="text-[12px] truncate">{rel.title}</span>
                  <ArrowRight className="w-3 h-3 text-[#5e636e] group-hover:text-[#8b95e8] shrink-0" />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderCaseDetail = (kase: UxKbCase) => (
    <div className="px-5 py-4 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-6 h-6 rounded-[6px] bg-[#f2c94c]/15 flex items-center justify-center shrink-0">
            <FileStack className="w-3.5 h-3.5 text-[#f2c94c]" strokeWidth={1.6} />
          </span>
          <span className="px-1.5 py-0.5 rounded-[4px] text-[10px] bg-[#f2c94c]/15 text-[#f2c94c] shrink-0 font-mono">
            {kase.date}
          </span>
        </div>
        <button
          type="button"
          aria-label="关闭详情"
          onClick={() => setSelectedCaseId(null)}
          className="p-1 rounded text-[#5e636e] hover:text-[#e5e5ee] hover:bg-white/[0.035] transition-colors cursor-pointer shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <h2 className="text-[15px] font-semibold text-[#e5e5ee] leading-snug">{kase.title}</h2>

      {/* 案例模板五段式：背景 → 问题 → 拍板 → 验证 → 复盘 */}
      <div className="space-y-3 border-t border-white/[0.06] pt-4">
        {CASE_TEMPLATE.map(section => (
          <div key={section.field} className="space-y-1">
            <span className="text-[11px] font-medium text-[#5e636e]">{section.label}</span>
            <p className="text-[13px] text-[#c8c8d2] leading-relaxed">{kase[section.field]}</p>
          </div>
        ))}
      </div>

      {linkedItems.length > 0 && (
        <div className="border-t border-white/[0.06] pt-4 space-y-2">
          <span className="text-[11px] font-medium text-[#5e636e]">相关知识（{linkedItems.length}）</span>
          <div className="space-y-1">
            {linkedItems.map(item => (
              <button
                key={item.id}
                type="button"
                onClick={() => openItem(item.id)}
                className="w-full h-8 px-2 rounded-[6px] flex items-center justify-between text-left text-[#9a9aa2] hover:bg-white/[0.035] hover:text-[#e5e5ee] transition-colors cursor-pointer group"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="px-1.5 py-0.5 rounded-[4px] text-[10px] bg-[#5e6ad2]/20 text-[#8b95e8] shrink-0">
                    {categoryLabel(item.category)}
                  </span>
                  <span className="text-[12px] truncate">{item.title}</span>
                </div>
                <ArrowRight className="w-3 h-3 text-[#5e636e] group-hover:text-[#8b95e8] shrink-0" />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  const renderDetail = () => {
    if (!selectedItem && !selectedCase) return null;
    return (
      <aside className="w-[365px] shrink-0 border-l border-white/[0.06] overflow-y-auto">
        {selectedItem ? renderItemDetail(selectedItem) : null}
        {selectedCase ? renderCaseDetail(selectedCase) : null}
      </aside>
    );
  };

  // =============================================================
  // 知识卡片（分类模式列表 / 流程步骤内联引用共用）
  // =============================================================
  const renderCard = (item: UxKbItem) => {
    const Icon = CATEGORY_ICONS[item.category];
    const selected = selectedItemId === item.id;
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => openItem(item.id)}
        className={`w-full px-3 py-2.5 rounded-[6px] text-left transition-colors cursor-pointer border ${
          selected
            ? 'bg-white/[0.075] border-white/[0.12]'
            : 'bg-white/[0.02] border-white/[0.06] hover:bg-white/[0.045] hover:border-white/[0.09]'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-5 h-5 rounded-[5px] bg-[#5e6ad2]/20 flex items-center justify-center shrink-0">
            <Icon className="w-3 h-3 text-[#8b95e8]" strokeWidth={1.6} />
          </span>
          <span className="text-[13px] font-medium text-[#e5e5ee] truncate">{item.title}</span>
        </div>
        <p className="mt-1 pl-7 text-[12px] text-[#9a9aa2] truncate">{item.summary}</p>
        <div className="mt-1.5 pl-7 flex items-center gap-1.5 flex-wrap">
          {item.tags.slice(0, 3).map(t => (
            <span key={t} className="px-1.5 py-0.5 rounded-[4px] text-[10px] bg-white/[0.05] text-[#5e636e]">
              {t}
            </span>
          ))}
          {item.caseRefIds && item.caseRefIds.length > 0 && (
            <span className="px-1.5 py-0.5 rounded-[4px] text-[10px] bg-[#f2c94c]/15 text-[#f2c94c]">案例</span>
          )}
        </div>
      </button>
    );
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* 顶部：模式切换 + 搜索（分类模式生效） */}
      <div className="px-5 py-2.5 flex items-center gap-3 border-b border-white/[0.06] shrink-0">
        <span className="text-[13px] font-medium text-[#e5e5ee]">设计知识库 UI/UX</span>
        <div
          role="tablist"
          aria-label="访问模式"
          className="inline-flex items-center gap-0.5 rounded-full bg-white/[0.04] p-0.5"
        >
          {([
            { id: 'category', label: '按分类' },
            { id: 'flow', label: '按流程' },
            { id: 'case', label: '按案例' },
            { id: 'token', label: 'Token 速查' }
          ] as const).map(m => {
            const selected = mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setMode(m.id)}
                className={`px-3 py-1 rounded-full text-[12px] transition-colors cursor-pointer whitespace-nowrap ${
                  selected
                    ? 'bg-white/[0.1] text-[#e5e5ee] font-medium'
                    : 'text-[#9a9aa2] hover:text-[#e5e5ee] hover:bg-white/[0.035]'
                }`}
              >
                {m.label}
              </button>
            );
          })}
        </div>
        {mode === 'category' && (
          <div className="flex items-center gap-1.5 px-2 h-7 rounded-[6px] bg-white/[0.04] min-w-[200px]">
            <Search className="w-3 h-3 text-[#5e636e] shrink-0" />
            <input
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="搜索标题 / 摘要 / 标签"
              className="bg-transparent text-[12px] text-[#e5e5ee] placeholder:text-[#5e636e] focus:outline-none w-full"
            />
          </div>
        )}
      </div>

      <div className="flex-1 min-h-0 flex overflow-hidden">
        {mode === 'category' && (
          <>
            {/* 左：八分类 rail */}
            <aside className="w-[210px] shrink-0 border-r border-white/[0.06] overflow-y-auto">
              <div className="px-3 py-3 space-y-0.5">
                {categoryIndex.map(entry => {
                  const Icon = CATEGORY_ICONS[entry.key];
                  const selected = selectedCategory === entry.key;
                  return (
                    <button
                      key={entry.key}
                      type="button"
                      onClick={() => setSelectedCategory(entry.key)}
                      className={`w-full px-2 py-2 rounded-[6px] text-left transition-colors cursor-pointer ${
                        selected ? 'bg-white/[0.075]' : 'hover:bg-white/[0.035]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 min-w-0">
                        <div className="flex items-center gap-2 min-w-0">
                          <Icon
                            className={`w-3.5 h-3.5 shrink-0 ${selected ? 'text-[#e5e5ee]' : 'text-[#5e636e]'}`}
                            strokeWidth={1.6}
                          />
                          <span
                            className={`text-[13px] truncate ${selected ? 'text-[#e5e5ee] font-medium' : 'text-[#9a9aa2]'}`}
                          >
                            {entry.label}
                          </span>
                        </div>
                        <span className="text-[11px] font-mono tabular-nums text-[#5e636e] shrink-0">
                          {entry.count}
                        </span>
                      </div>
                      <p className="mt-0.5 pl-[22px] text-[11px] text-[#5e636e] truncate">{entry.description}</p>
                    </button>
                  );
                })}
              </div>
            </aside>

            {/* 中：条目卡片列表 */}
            <div className="flex-1 min-w-0 overflow-y-auto px-4 py-3">
              {visibleItems.length === 0 ? (
                <div className="h-full flex items-center justify-center text-[12px] text-[#5e636e]">
                  该分类下暂无匹配条目
                </div>
              ) : (
                <div className="max-w-[720px] space-y-2">{visibleItems.map(renderCard)}</div>
              )}
            </div>
          </>
        )}

        {mode === 'flow' && (
          <div className="flex-1 min-w-0 overflow-y-auto px-6 py-4">
            <div className="max-w-[720px]">
              <div className="flex items-center gap-1.5 flex-wrap mb-5">
                {UX_KB_FLOWS.map(f => {
                  const selected = selectedFlowId === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setSelectedFlowId(f.id)}
                      className={`px-3 py-1 rounded-full text-[12px] transition-colors cursor-pointer whitespace-nowrap ${
                        selected
                          ? 'bg-[#5e6ad2]/25 text-[#8b95e8] font-medium'
                          : 'bg-white/[0.04] text-[#9a9aa2] hover:text-[#e5e5ee] hover:bg-white/[0.07]'
                      }`}
                    >
                      {f.title}
                    </button>
                  );
                })}
              </div>

              <p className="text-[12px] text-[#9a9aa2] mb-5">{selectedFlow.description}</p>

              <div className="space-y-0">
                {resolvedFlow.steps.map((step, idx) => (
                  <div key={step.id} className="relative pl-8 pb-6">
                    {/* 时间线：节点 + 竖线 */}
                    <span className="absolute left-0 top-1 w-4 h-4 rounded-full bg-[#5e6ad2]/25 flex items-center justify-center">
                      <Workflow className="w-2.5 h-2.5 text-[#8b95e8]" />
                    </span>
                    {idx < resolvedFlow.steps.length - 1 && (
                      <span className="absolute left-[7px] top-6 bottom-0 w-px bg-white/[0.08]" />
                    )}
                    <div className="space-y-2">
                      <div className="text-[13px] font-medium text-[#e5e5ee]">{step.title}</div>
                      <p className="text-[12px] text-[#9a9aa2] leading-relaxed">{step.description}</p>
                      <div className="space-y-1.5 pt-1">
                        {step.items.map(item => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => openItem(item.id)}
                            className={`w-full px-2.5 py-2 rounded-[6px] flex items-center gap-2 text-left transition-colors cursor-pointer ${
                              selectedItemId === item.id
                                ? 'bg-white/[0.075]'
                                : 'bg-white/[0.02] hover:bg-white/[0.045]'
                            }`}
                          >
                            <span className="px-1.5 py-0.5 rounded-[4px] text-[10px] bg-[#5e6ad2]/20 text-[#8b95e8] shrink-0">
                              {categoryLabel(item.category)}
                            </span>
                            <span className="text-[12px] text-[#e5e5ee] truncate">{item.title}</span>
                            <ArrowRight className="w-3 h-3 text-[#5e636e] ml-auto shrink-0" />
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {mode === 'case' && (
          <div className="flex-1 min-w-0 overflow-y-auto px-4 py-3">
            <div className="max-w-[720px] space-y-2">
              {UX_KB_CASES.map(kase => {
                const selected = selectedCaseId === kase.id;
                return (
                  <button
                    key={kase.id}
                    type="button"
                    onClick={() => openCase(kase.id)}
                    className={`w-full px-3 py-2.5 rounded-[6px] text-left transition-colors cursor-pointer border ${
                      selected
                        ? 'bg-white/[0.075] border-white/[0.12]'
                        : 'bg-white/[0.02] border-white/[0.06] hover:bg-white/[0.045] hover:border-white/[0.09]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 min-w-0">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-5 h-5 rounded-[5px] bg-[#f2c94c]/15 flex items-center justify-center shrink-0">
                          <FileStack className="w-3 h-3 text-[#f2c94c]" strokeWidth={1.6} />
                        </span>
                        <span className="text-[13px] font-medium text-[#e5e5ee] truncate">{kase.title}</span>
                      </div>
                      <span className="px-1.5 py-0.5 rounded-[4px] text-[10px] bg-[#f2c94c]/15 text-[#f2c94c] shrink-0 font-mono">
                        {kase.date}
                      </span>
                    </div>
                    <p className="mt-1 pl-7 text-[12px] text-[#9a9aa2] truncate">{kase.problem}</p>
                    <div className="mt-1.5 pl-7 flex items-center gap-1.5">
                      <span className="px-1.5 py-0.5 rounded-[4px] text-[10px] bg-[#5e6ad2]/20 text-[#8b95e8]">
                        关联知识 {kase.itemIds.length}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {mode === 'token' && (
          <div className="flex-1 min-w-0 overflow-y-auto px-6 py-4">
            <div className="max-w-[860px]">
              {/* 说明：声明层与事实层并存 */}
              <div className="mb-5 rounded-[6px] border border-white/[0.06] bg-white/[0.02] px-3 py-2.5 text-[12px] text-[#9a9aa2] leading-relaxed">
                速查表含两类值：<span className="font-mono text-[#8b95e8]">--linear-*</span> 变量（index.css 声明层）
                与组件层事实硬编码值（de-facto）。当前组件层硬编码为主，变量一处未用；
                收敛清单见 docs/UI-Design-System.md §13。
              </div>
              <div className="space-y-6">
                {groupUxKbTokens(UX_KB_TOKENS).map(group => (
                  <div key={group.key}>
                    <div className="flex items-baseline gap-2 mb-2">
                      <span className="text-[13px] font-medium text-[#e5e5ee]">{group.label}</span>
                      <span className="text-[11px] text-[#5e636e]">{group.description}</span>
                      <span className="text-[11px] font-mono tabular-nums text-[#5e636e]">
                        {group.tokens.length}
                      </span>
                    </div>
                    <div className="rounded-[6px] border border-white/[0.06] overflow-hidden">
                      {group.tokens.map((t, idx) => {
                        const isColor = t.value.startsWith('#') || t.value.startsWith('rgba');
                        return (
                          <div
                            key={t.id}
                            className={`flex items-center gap-3 px-3 py-2 ${
                              idx % 2 === 0 ? 'bg-white/[0.02]' : ''
                            }`}
                          >
                            {isColor ? (
                              <span
                                aria-label={t.value}
                                className="w-3.5 h-3.5 rounded-[3px] border border-white/[0.12] shrink-0"
                                style={{ backgroundColor: t.value }}
                              />
                            ) : (
                              <span className="w-3.5 h-3.5 shrink-0 flex items-center justify-center text-[10px] text-[#5e636e]">
                                ─
                              </span>
                            )}
                            <span className="w-[220px] shrink-0 font-mono text-[12px] text-[#8b95e8] truncate">
                              {t.name}
                            </span>
                            <span className="w-[200px] shrink-0 font-mono text-[12px] text-[#c8c8d2] truncate">
                              {t.value}
                            </span>
                            <span className="text-[12px] text-[#9a9aa2] truncate">{t.usage}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 右：详情 rail（四种模式共用，知识/案例互斥选中） */}
        {renderDetail()}
      </div>
    </div>
  );
};
