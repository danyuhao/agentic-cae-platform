import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { WorkspaceFunctionBackend } from '../../types';
import { ArrowRight, Code2, Cpu, GitBranch, Plus, X } from 'lucide-react';

const BACKEND_OPTIONS: Array<{
  value: WorkspaceFunctionBackend;
  hint: string;
}> = [
  { value: 'Python Worker', hint: 'Temporal Worker 进程池内联运行 (NumPy / SciPy)' },
  { value: 'WASM Edge', hint: '零冷启动毫秒级沙箱 (校验门限与标量归约)' },
  { value: 'FastAPI Sidecar', hint: '轻量 HTTP 微后端 (自定义数据库写回 / 后处理)' }
];

export const WorkspaceFunctionsView: React.FC = () => {
  const {
    currentWorkspace,
    workspaceFunctions,
    addWorkspaceFunction,
    updateWorkspaceFunctionRuntime,
    setActiveTab,
    setActiveNavId
  } = useApp();

  const [isCreating, setIsCreating] = useState(false);
  const [fnName, setFnName] = useState('');
  const [fnEntry, setFnEntry] = useState('');
  const [fnDesc, setFnDesc] = useState('');
  const [fnBackend, setFnBackend] = useState<WorkspaceFunctionBackend>('Python Worker');
  const [fnMem, setFnMem] = useState(256);
  const [fnTimeout, setFnTimeout] = useState(15);
  const [formError, setFormError] = useState<string | null>(null);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const res = addWorkspaceFunction({
      name: fnName,
      entrypoint: fnEntry,
      description: fnDesc,
      runtimeBackend: fnBackend,
      memoryMb: fnMem,
      timeoutSec: fnTimeout
    });
    if (!res.ok) {
      setFormError(res.error);
      return;
    }
    setFnName('');
    setFnEntry('');
    setFnDesc('');
    setIsCreating(false);
  };

  return (
    <div className="flex-1 min-h-0 overflow-y-auto bg-[#13131c]">
      <div className="max-w-[920px] mx-auto px-8 lg:px-14 py-10 lg:py-12 space-y-10">
        {/* Quiet Linear Header */}
        <div className="flex flex-wrap md:flex-nowrap items-start justify-between gap-6 border-b border-white/[0.06] pb-7">
          <div className="space-y-2 max-w-[520px] min-w-0">
            <div className="flex items-center gap-2 text-[12px] text-[#9a9aa2]">
              <Code2 className="w-3.5 h-3.5 text-[#7c87e6]" />
              <span>{currentWorkspace.name}</span>
              <span className="text-[#5e636e]">·</span>
              <span className="font-mono text-[#5e636e]">Workspace-Isolated Runtime</span>
            </div>
            <h1 className="text-[22px] font-medium text-[#e5e5ee] tracking-tight">
              函数与轻量级后端
            </h1>
            <p className="text-[15px] text-[#9a9aa2] leading-relaxed">
              当前工作区独享的轻量级计算函数与数据写回后端，数据读写与运行配额严格隔离在「{currentWorkspace.name}」边界内，可直接嵌入工作流编排节点。
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setActiveTab('workflows');
                setActiveNavId('workflows');
              }}
              className="linear-btn-ghost px-3 py-1.5 rounded-[6px] text-[12px] text-[#e5e5ee] flex items-center gap-1.5 cursor-pointer border border-white/[0.08]"
            >
              <GitBranch className="w-3.5 h-3.5" />
              <span>在工作流编排中使用</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setIsCreating(prev => !prev);
                setFormError(null);
              }}
              className="linear-btn-primary px-3.5 py-1.5 rounded-[6px] text-[12px] font-medium flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>新建函数</span>
            </button>
          </div>
        </div>

        {/* Inline Creation Composer */}
        {isCreating && (
          <form
            onSubmit={handleCreate}
            className="border-b border-white/[0.06] pb-8 space-y-5"
          >
            <div className="flex items-center justify-between">
              <span className="text-[15px] font-medium text-[#e5e5ee]">
                注册工作区定制函数 ({currentWorkspace.shortCode})
              </span>
              <button
                type="button"
                onClick={() => setIsCreating(false)}
                aria-label="取消新建函数"
                className="text-[#9a9aa2] hover:text-[#e5e5ee] p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="text-[12px] text-[#e57373] font-mono">{formError}</div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-[13px]">
              <div>
                <label htmlFor="ws-fn-name" className="block text-[12px] text-[#9a9aa2] mb-1.5">
                  函数符号名称
                </label>
                <input
                  id="ws-fn-name"
                  type="text"
                  value={fnName}
                  onChange={e => setFnName(e.target.value)}
                  placeholder="例如 ws.y.thermal_peak_guard"
                  className="w-full bg-[#191a23] border border-white/[0.08] rounded-[6px] px-3 py-2 text-[#e5e5ee] placeholder-[#5e636e] font-mono text-[12px] focus:outline-none focus:border-[#5e6ad2]"
                />
              </div>
              <div>
                <label htmlFor="ws-fn-entry" className="block text-[12px] text-[#9a9aa2] mb-1.5">
                  入口文件与函数 (Entrypoint)
                </label>
                <input
                  id="ws-fn-entry"
                  type="text"
                  value={fnEntry}
                  onChange={e => setFnEntry(e.target.value)}
                  placeholder="例如 hooks/peak_guard.py:check_limit"
                  className="w-full bg-[#191a23] border border-white/[0.08] rounded-[6px] px-3 py-2 text-[#e5e5ee] placeholder-[#5e636e] font-mono text-[12px] focus:outline-none focus:border-[#5e6ad2]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-[13px]">
              <div>
                <label htmlFor="ws-fn-backend" className="block text-[12px] text-[#9a9aa2] mb-1.5">
                  轻量后端运行时
                </label>
                <select
                  id="ws-fn-backend"
                  value={fnBackend}
                  onChange={e => setFnBackend(e.target.value as WorkspaceFunctionBackend)}
                  className="w-full bg-[#191a23] border border-white/[0.08] rounded-[6px] px-3 py-2 text-[#e5e5ee] text-[12px] focus:outline-none focus:border-[#5e6ad2]"
                >
                  {BACKEND_OPTIONS.map(opt => (
                    <option key={opt.value} value={opt.value} className="bg-[#191a23]">
                      {opt.value}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="ws-fn-mem" className="block text-[12px] text-[#9a9aa2] mb-1.5">
                  内存上限 (MB)
                </label>
                <input
                  id="ws-fn-mem"
                  type="number"
                  min={64}
                  step={64}
                  value={fnMem}
                  onChange={e => setFnMem(Number(e.target.value))}
                  className="w-full bg-[#191a23] border border-white/[0.08] rounded-[6px] px-3 py-2 text-[#e5e5ee] font-mono text-[12px] focus:outline-none focus:border-[#5e6ad2]"
                />
              </div>
              <div>
                <label htmlFor="ws-fn-timeout" className="block text-[12px] text-[#9a9aa2] mb-1.5">
                  超时阈值 (秒)
                </label>
                <input
                  id="ws-fn-timeout"
                  type="number"
                  min={1}
                  value={fnTimeout}
                  onChange={e => setFnTimeout(Number(e.target.value))}
                  className="w-full bg-[#191a23] border border-white/[0.08] rounded-[6px] px-3 py-2 text-[#e5e5ee] font-mono text-[12px] focus:outline-none focus:border-[#5e6ad2]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="ws-fn-desc" className="block text-[12px] text-[#9a9aa2] mb-1.5">
                用途说明 (可选)
              </label>
              <input
                id="ws-fn-desc"
                type="text"
                value={fnDesc}
                onChange={e => setFnDesc(e.target.value)}
                placeholder="描述该函数负责的字段映射、校验逻辑或空间数据库写回转换..."
                className="w-full bg-[#191a23] border border-white/[0.08] rounded-[6px] px-3 py-2 text-[#e5e5ee] placeholder-[#5e636e] text-[12px] focus:outline-none focus:border-[#5e6ad2]"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsCreating(false)}
                className="linear-btn-ghost px-3 py-1.5 rounded-[6px] text-[12px] cursor-pointer"
              >
                取消
              </button>
              <button
                type="submit"
                className="linear-btn-primary px-4 py-1.5 rounded-[6px] text-[12px] font-medium cursor-pointer"
              >
                注册并隔离至当前空间
              </button>
            </div>
          </form>
        )}

        {/* Quiet Flat List of Workspace-Scoped Functions */}
        <section className="space-y-4">
          <div className="flex items-center justify-between text-[12px] text-[#9a9aa2]">
            <span>已注册函数 ({workspaceFunctions.length})</span>
            <span className="font-mono text-[#5e636e]">
              绑定数据源：{currentWorkspace.dataSource.schemaNamespace}
            </span>
          </div>

          {workspaceFunctions.length === 0 ? (
            <div className="py-16 text-center border-y border-white/[0.06] space-y-2">
              <div className="text-[15px] text-[#e5e5ee]">当前工作区暂未注册定制函数</div>
              <div className="text-[12px] text-[#9a9aa2]">
                点击右上角「新建函数」为「{currentWorkspace.name}」添加隔离的无状态算子或轻量写回后端。
              </div>
            </div>
          ) : (
            <div className="divide-y divide-white/[0.06] border-y border-white/[0.06]">
              {workspaceFunctions.map(fn => (
                <div
                  key={fn.id}
                  className="py-5 flex flex-col md:flex-row md:items-center justify-between gap-5"
                >
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex items-center gap-3 flex-wrap">
                      <span className="font-mono text-[15px] font-medium text-[#e5e5ee]">
                        {fn.name}
                      </span>
                      <span className="text-[12px] font-mono text-[#5e636e]">
                        {fn.entrypoint}
                      </span>
                    </div>
                    <p className="text-[13px] text-[#9a9aa2] leading-relaxed">
                      {fn.description}
                    </p>
                    <div className="flex items-center gap-4 text-[12px] font-mono text-[#5e636e] tabular-nums pt-0.5">
                      <span>{fn.memoryMb} MB</span>
                      <span>·</span>
                      <span>Timeout {fn.timeoutSec}s</span>
                      <span>·</span>
                      <span>{fn.status === 'active' ? '运行就绪' : '草稿调试'}</span>
                      <span>·</span>
                      <span>{fn.updatedLabel}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="flex items-center gap-1.5 text-[12px]">
                      <Cpu className="w-3.5 h-3.5 text-[#5e636e]" />
                      <select
                        aria-label={`切换 ${fn.name} 运行后端`}
                        value={fn.runtimeBackend}
                        onChange={e =>
                          updateWorkspaceFunctionRuntime(
                            fn.id,
                            e.target.value as WorkspaceFunctionBackend
                          )
                        }
                        className="bg-transparent hover:bg-white/[0.035] border border-white/[0.08] rounded-[6px] px-2.5 py-1 text-[12px] text-[#e5e5ee] font-mono focus:outline-none focus:border-[#5e6ad2] cursor-pointer"
                      >
                        {BACKEND_OPTIONS.map(opt => (
                          <option key={opt.value} value={opt.value} className="bg-[#191a23]">
                            {opt.value}
                          </option>
                        ))}
                      </select>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('workflows');
                        setActiveNavId('workflows');
                      }}
                      className="text-[12px] text-[#9a9aa2] hover:text-[#e5e5ee] flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <span>编排调用</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Quiet Backend Architecture Footnote */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-2 text-[12px] text-[#9a9aa2]">
          {BACKEND_OPTIONS.map(opt => (
            <div key={opt.value} className="space-y-1">
              <div className="font-mono text-[#e5e5ee]">{opt.value}</div>
              <p className="leading-relaxed text-[#9a9aa2]">{opt.hint}</p>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
};
