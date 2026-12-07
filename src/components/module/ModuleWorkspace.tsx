import React from 'react';
import { useApp } from '../../context/AppContext';
import { ArrowRight, GitBranch, Layers, Plus } from 'lucide-react';

export const ModuleWorkspace: React.FC = () => {
  const {
    selectedModule,
    workflows,
    digitalTasks,
    updateModuleBoundary,
    setSelectedWorkflow,
    setActiveTab,
    setSelectedTaskId,
    createDigitalTask
  } = useApp();

  const linkedWorkflow =
    workflows.find(w => w.id === selectedModule.linkedWorkflowId) || workflows[0];
  const moduleTasks = digitalTasks.filter(t => t.moduleId === selectedModule.id);

  const handleOpenWorkflow = () => {
    if (linkedWorkflow) {
      setSelectedWorkflow(linkedWorkflow);
    }
    setActiveTab('workflows');
  };

  const handleDispatchModuleRun = () => {
    const task = createDigitalTask({
      title: `运行 ${selectedModule.id} 边界条件回归校验`,
      description: `针对工程模组「${selectedModule.name}」触发自动化多场耦合求解并验收峰值参数。`,
      category: 'simulation_run',
      priority: 'high',
      delegateAgentId: 'agent-temporal-ops',
      departmentId: selectedModule.id.includes('AeroFoil') ? 'aero-research' : 'ev-powertrain',
      departmentLabel: selectedModule.id.includes('AeroFoil') ? '航空气动部' : '电驱与三电部',
      moduleId: selectedModule.id,
      linkedWorkflowId: linkedWorkflow?.id
    });
    setSelectedTaskId(task.id);
    setActiveTab('my-issues');
  };

  return (
    <div className="flex-1 min-h-0 overflow-y-auto bg-[#121316]">
      <div className="max-w-[920px] mx-auto px-8 lg:px-14 py-10 space-y-10">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/[0.06] pb-6">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-[12px] text-[#8a8f98]">
              <Layers className="w-3.5 h-3.5 text-[#8b95e8]" />
              <span>{selectedModule.domain}</span>
              <span>·</span>
              <span className="font-mono text-[#d0d6e0]">{selectedModule.id}</span>
            </div>
            <h1 className="text-[18px] font-medium text-[#f7f8f8] tracking-tight">
              {selectedModule.name}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDispatchModuleRun}
              className="linear-btn-secondary px-3 py-1.5 rounded-[6px] text-[12px] flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>派发给 Runner-Agent</span>
            </button>
            <button
              type="button"
              onClick={handleOpenWorkflow}
              className="linear-btn-primary px-3 py-1.5 rounded-[6px] text-[12px] font-medium flex items-center gap-1.5 cursor-pointer"
            >
              <GitBranch className="w-3.5 h-3.5" />
              <span>进入耦合工作流画布</span>
            </button>
          </div>
        </div>

        {/* Geometry / Mesh / BaaS Hairline Overview */}
        <div className="grid grid-cols-1 md:grid-cols-3 border-y border-white/[0.06] divide-y md:divide-y-0 md:divide-x divide-white/[0.06]">
          <div className="py-4 md:pr-6 space-y-1">
            <div className="text-[11px] text-[#8a8f98]">CAD 几何装配体</div>
            <div className="text-[13px] font-medium text-[#f7f8f8] truncate">
              {selectedModule.geometryAsset.format} · {selectedModule.geometryAsset.fileSize}
            </div>
            <div className="text-[12px] font-mono text-[#5e636e] truncate">
              {selectedModule.geometryAsset.uri}
            </div>
          </div>

          <div className="py-4 md:px-6 space-y-1">
            <div className="text-[11px] text-[#8a8f98]">有限元与流体网格</div>
            <div className="text-[13px] font-medium text-[#f7f8f8]">
              {selectedModule.meshAsset.elementCount}
            </div>
            <div className="text-[12px] text-[#8a8f98] truncate">
              {selectedModule.meshAsset.qualityMetrics}
            </div>
          </div>

          <div className="py-4 md:pl-6 space-y-1">
            <div className="text-[11px] text-[#8a8f98]">磐石 BaaS 隔离域 &amp; 权限角色</div>
            <div className="text-[13px] font-medium text-[#f7f8f8] font-mono">
              {selectedModule.baasProject}
            </div>
            <div className="text-[12px] text-[#8a8f98]">{selectedModule.accessRole}</div>
          </div>
        </div>

        {/* Editable Boundary Conditions */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[14px] font-medium text-[#f7f8f8]">模组边界条件与解耦入参</h2>
            <span className="text-[12px] text-[#8a8f98]">
              修改参数将实时注入关联工作流：{linkedWorkflow?.name}
            </span>
          </div>

          <div className="divide-y divide-white/[0.06] border-y border-white/[0.06]">
            {Object.entries(selectedModule.boundaryConditions).map(([key, cond]) => (
              <div
                key={key}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-0.5">
                  <div className="text-[13px] font-medium text-[#f7f8f8]">{cond.label}</div>
                  <div className="text-[12px] text-[#8a8f98]">{cond.description}</div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <input
                    type="number"
                    step={cond.step || 1}
                    value={cond.value}
                    aria-label={cond.label}
                    onChange={e => {
                      const num = parseFloat(e.target.value);
                      if (!Number.isNaN(num)) {
                        updateModuleBoundary(selectedModule.id, key, num);
                      }
                    }}
                    className="w-28 bg-white/[0.03] border border-white/[0.08] rounded-[6px] px-2.5 py-1 text-right font-mono text-[13px] text-[#f7f8f8] focus:outline-none focus:border-[#5e6ad2]"
                  />
                  <span className="text-[12px] font-mono text-[#8a8f98] w-12">{cond.unit}</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Module Tasks */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[14px] font-medium text-[#f7f8f8]">关联模组任务 ({moduleTasks.length})</h2>
            <button
              type="button"
              onClick={() => setActiveTab('my-issues')}
              className="text-[12px] text-[#8a8f98] hover:text-[#f7f8f8] flex items-center gap-1 cursor-pointer transition-colors"
            >
              <span>查看全部任务</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          <div className="divide-y divide-white/[0.05] border-t border-white/[0.06]">
            {moduleTasks.length === 0 ? (
              <div className="text-[13px] text-[#8a8f98] py-4">当前模组暂无在途任务</div>
            ) : (
              moduleTasks.map(task => (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => {
                    setSelectedTaskId(task.id);
                    setActiveTab('my-issues');
                  }}
                  className="w-full px-2 -mx-2 py-3 rounded-[6px] hover:bg-white/[0.03] flex items-center justify-between gap-3 text-left cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono text-[12px] text-[#5e636e] w-16 shrink-0">
                      {task.code}
                    </span>
                    <span className="text-[13px] text-[#d0d6e0] truncate">{task.title}</span>
                  </div>
                  <span className="text-[12px] font-mono text-[#8a8f98] shrink-0">
                    {task.updatedLabel}
                  </span>
                </button>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
