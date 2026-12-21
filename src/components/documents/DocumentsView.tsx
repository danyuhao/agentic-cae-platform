import React from 'react';
import {
  ArrowRight,
  BookOpen,
  Boxes,
  Compass,
  FileStack,
  LayoutGrid,
  Network
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { RegistryView } from '../registry/RegistryView';
import { KnowledgeView } from '../knowledge/KnowledgeView';
import { ArchitectureMap } from '../architecture/ArchitectureMap';
import { UXKnowledgeView } from './UXKnowledgeView';
import { buildDocsRailItems } from '../../utils/docsHubUtils';
import { UX_KB_ITEMS } from '../../data/uxKbData';
import { INITIAL_AGENT_SKILLS } from '../../data/mockData';
import { DocumentsSubTab } from '../../types';

/**
 * 文档 Documents 主视图（12-10 用户拍板；12-16 左 rail + 文档首页整改）。
 * 12-16 拍板：顶部 pill tabs 删除——五个异质视图（注册中心/手册/规范/架构画布/知识库）
 * 用 pill 伪装成平行 tab 违反 Mintlify「tabs = 同一受众平行内容」语义，
 * 且与 Registry/Knowledge/UXKB 内部 tab 同形叠加、层级不可辨（同形异级）。
 * 改为经典 docs 形态（Mintlify Groups / Stripe 首页）：
 *  - 左侧 210px rail = 一级导航（UXKB 分类 rail 同形）：概览 + 五分区，各配 icon/描述/计数
 *  - 概览 = 文档首页 hub（Stripe Docs 按任务分栏卡片）：进门先看到全貌，卡片直达分区
 *  - 分区内部 tab = 二级导航（Registry 契约/工作流/工具/函数、Knowledge 手册/模组/技能）
 * 计数全部来自真实数据：apis=契约+工具、manuals=工具手册、skills=Agent Skills、uxkb=设计知识条数。
 */
const SECTION_ICONS: Record<
  DocumentsSubTab,
  React.ComponentType<{ className?: string; strokeWidth?: number }>
> = {
  overview: LayoutGrid,
  apis: Network,
  manuals: BookOpen,
  skills: Boxes,
  arch: Compass,
  uxkb: FileStack
};

export const DocumentsView: React.FC = () => {
  const { documentsSubTab, setDocumentsSubTab, setKnowledgeSubTab, tools, services } = useApp();

  const railItems = React.useMemo(
    () =>
      buildDocsRailItems({
        apis: services.length + tools.length,
        manuals: tools.length,
        skills: INITIAL_AGENT_SKILLS.length,
        arch: null,
        uxkb: UX_KB_ITEMS.length
      }),
    [tools.length, services.length]
  );

  const select = (id: DocumentsSubTab) => {
    setDocumentsSubTab(id);
    // Knowledge 子页与 Documents rail 联动，保证再次进入时落在对应分栏
    if (id === 'manuals') setKnowledgeSubTab('manuals');
    if (id === 'skills') setKnowledgeSubTab('skills');
  };

  // =============================================================
  // 概览首页 hub：五张分区卡片（Stripe Docs 按任务分栏形态）
  // =============================================================
  const renderOverview = () => (
    <div className="flex-1 min-w-0 overflow-y-auto px-6 py-6">
      <div className="max-w-[860px]">
        <h2 className="text-[15px] font-semibold text-[#e5e5ee]">文档 Documents</h2>
        <p className="mt-1 text-[12px] text-[#9a9aa2] leading-relaxed">
          平台文档统一入口：五个分区一览。点卡片进入对应分区，左侧 rail 随时切换。
        </p>

        <div className="mt-5 space-y-2">
          {railItems
            .filter(item => item.id !== 'overview')
            .map(item => {
              const Icon = SECTION_ICONS[item.id];
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => select(item.id)}
                  className="w-full px-4 py-3.5 rounded-[6px] text-left transition-colors cursor-pointer border bg-white/[0.02] border-white/[0.06] hover:bg-white/[0.045] hover:border-white/[0.09] group"
                >
                  <div className="flex items-center justify-between gap-3 min-w-0">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-7 h-7 rounded-[6px] bg-[#5e6ad2]/20 flex items-center justify-center shrink-0">
                        <Icon className="w-3.5 h-3.5 text-[#8b95e8]" strokeWidth={1.6} />
                      </span>
                      <span className="text-[13px] font-medium text-[#e5e5ee] truncate">
                        {item.label}
                      </span>
                      {item.count !== null && (
                        <span className="px-1.5 py-0.5 rounded-[4px] text-[10px] bg-white/[0.05] text-[#9a9aa2] font-mono tabular-nums shrink-0">
                          {item.count} 条
                        </span>
                      )}
                    </div>
                    <span className="flex items-center gap-1 text-[11px] text-[#5e636e] group-hover:text-[#8b95e8] transition-colors shrink-0">
                      <span>进入</span>
                      <ArrowRight className="w-3 h-3" />
                    </span>
                  </div>
                  <p className="mt-1.5 pl-[38px] text-[12px] text-[#9a9aa2] leading-relaxed">
                    {item.description}
                  </p>
                  <div className="mt-2 pl-[38px] flex items-center gap-1.5 flex-wrap">
                    {item.highlights.map(h => (
                      <span
                        key={h}
                        className="px-1.5 py-0.5 rounded-[4px] text-[10px] bg-white/[0.05] text-[#5e636e]"
                      >
                        {h}
                      </span>
                    ))}
                  </div>
                </button>
              );
            })}
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex-1 flex overflow-hidden">
      {/* 左：一级导航 rail（UXKB 分类 rail 同形，210px） */}
      <aside className="w-[210px] shrink-0 border-r border-white/[0.06] overflow-y-auto">
        <div className="px-3 py-3 space-y-0.5">
          {railItems.map(item => {
            const Icon = SECTION_ICONS[item.id];
            const selected = documentsSubTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => select(item.id)}
                className={`w-full px-2 py-2 rounded-[6px] text-left transition-colors cursor-pointer ${
                  selected ? 'bg-white/[0.075]' : 'hover:bg-white/[0.035]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 min-w-0">
                  <div className="flex items-center gap-2 min-w-0">
                    <Icon
                      className={`w-3.5 h-3.5 shrink-0 ${
                        selected ? 'text-[#e5e5ee]' : 'text-[#5e636e]'
                      }`}
                      strokeWidth={1.6}
                    />
                    <span
                      className={`text-[13px] truncate ${
                        selected ? 'text-[#e5e5ee] font-medium' : 'text-[#9a9aa2]'
                      }`}
                    >
                      {item.label}
                    </span>
                  </div>
                  {item.count !== null && (
                    <span className="text-[11px] font-mono tabular-nums text-[#5e636e] shrink-0">
                      {item.count}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 pl-[22px] text-[11px] text-[#5e636e] truncate">
                  {item.description}
                </p>
              </button>
            );
          })}
        </div>
      </aside>

      {/* 右：概览首页 / 分区视图（分区内部 tab = 二级导航） */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {documentsSubTab === 'overview' && renderOverview()}
        {documentsSubTab === 'apis' && <RegistryView />}
        {documentsSubTab === 'arch' && <ArchitectureMap />}
        {documentsSubTab === 'uxkb' && <UXKnowledgeView />}
        {(documentsSubTab === 'manuals' || documentsSubTab === 'skills') && <KnowledgeView />}
      </div>
    </div>
  );
};
