import React from 'react';
import { useApp } from '../../context/AppContext';
import { RegistryView } from '../registry/RegistryView';
import { KnowledgeView } from '../knowledge/KnowledgeView';

/**
 * 文档 Documents 主视图（12-10 用户拍板）。
 * 侧栏聚类里 Documents 为单项直达，不再展开子组；
 * APIs / 工具手册 / 模组规范 按主视图顶部 tab item 承载（Linear Projects 实测形态）。
 * APIs 语义 = API 注册中心（RegistryView，自带 静态契约/工作流/工具/函数 子 tab）。
 */
export const DocumentsView: React.FC = () => {
  const { documentsSubTab, setDocumentsSubTab, setKnowledgeSubTab } = useApp();

  const tabs: Array<{ id: 'apis' | 'manuals' | 'skills'; label: string }> = [
    { id: 'apis', label: 'APIs' },
    { id: 'manuals', label: '工具手册与开发知识' },
    { id: 'skills', label: '模组规范与技能' }
  ];

  const select = (id: 'apis' | 'manuals' | 'skills') => {
    setDocumentsSubTab(id);
    // Knowledge 子页与 Documents tab item 联动，保证再次进入时落在对应分栏
    if (id === 'manuals') setKnowledgeSubTab('manuals');
    if (id === 'skills') setKnowledgeSubTab('skills');
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Documents tab item（Linear "All projects" pill 实测：顶部一行 segmented pills） */}
      <div className="px-5 py-2.5 flex items-center gap-3 border-b border-white/[0.06] shrink-0">
        <span className="text-[13px] font-medium text-[#e5e5ee]">文档 Documents</span>
        <div
          role="tablist"
          aria-label="文档分类"
          className="inline-flex items-center gap-0.5 rounded-full bg-white/[0.04] p-0.5"
        >
          {tabs.map(t => {
            const selected = documentsSubTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => select(t.id)}
                className={`px-3 py-1 rounded-full text-[12px] transition-colors cursor-pointer whitespace-nowrap ${
                  selected
                    ? 'bg-white/[0.1] text-[#e5e5ee] font-medium'
                    : 'text-[#9a9aa2] hover:text-[#e5e5ee] hover:bg-white/[0.035]'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex-1 flex flex-col overflow-hidden">
        {documentsSubTab === 'apis' && <RegistryView />}
        {documentsSubTab !== 'apis' && <KnowledgeView />}
      </div>
    </div>
  );
};
