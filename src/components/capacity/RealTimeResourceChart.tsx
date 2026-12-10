import React, { useState, useEffect } from 'react';
import { HostProfile } from '../../types';
import { Play, Pause } from 'lucide-react';

interface MetricPoint {
  timestamp: string;
  cpuPercent: number;
  memUsedGiB: number;
  gpuPercent: number;
  gpuVramGiB: number;
}

interface ProcessInfo {
  pid: number;
  name: string;
  threads: number;
  cpuPercent: number;
  memGiB: number;
  vramGiB: number;
  phase: 'Matrix Assembly' | 'CG Solver Iteration' | 'Conjugate Gradient' | 'Mesh Interpolation' | 'Idle';
}

interface RealTimeResourceChartProps {
  selectedHost: HostProfile;
}

export const RealTimeResourceChart: React.FC<RealTimeResourceChartProps> = ({ selectedHost }) => {
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [samplingInterval, setSamplingInterval] = useState<number>(1500);
  const [metricTab, setMetricTab] = useState<'trends' | 'processes'>('trends');

  const [history, setHistory] = useState<MetricPoint[]>(() => {
    const initial: MetricPoint[] = [];
    const now = Date.now();
    for (let i = 24; i >= 0; i--) {
      const t = new Date(now - i * 1500);
      initial.push({
        timestamp: t.toLocaleTimeString('zh-CN', { hour12: false, minute: '2-digit', second: '2-digit' }),
        cpuPercent: 35,
        memUsedGiB: 45,
        gpuPercent: 20,
        gpuVramGiB: 4.2
      });
    }
    return initial;
  });

  const [processes, setProcesses] = useState<ProcessInfo[]>([]);

  useEffect(() => {
    if (isPaused) return;

    const interval = setInterval(() => {
      setHistory(prev => {
        const now = new Date();
        const timeStr = now.toLocaleTimeString('zh-CN', {
          hour12: false,
          minute: '2-digit',
          second: '2-digit'
        });

        let targetCpu = 40;
        let targetMem = 48;
        let targetGpu = 25;
        let targetVram = 6;

        if (selectedHost.state === 'scaled_to_zero') {
          targetCpu = 0;
          targetMem = 0;
          targetGpu = 0;
          targetVram = 0;
        } else if (selectedHost.state === 'busy') {
          targetCpu = 92 + (Math.random() * 6 - 3);
          targetMem = selectedHost.resources.memGiB.total * 0.94 + (Math.random() * 4 - 2);
          targetGpu = 88 + (Math.random() * 10 - 5);
          targetVram = selectedHost.resources.gpu.total * 16 * 0.85 + Math.random();
        } else {
          const wave = Math.sin(Date.now() / 6000) * 18;
          targetCpu = Math.max(12, Math.min(95, 48 + wave + (Math.random() * 8 - 4)));
          targetMem = Math.max(
            20,
            Math.min(selectedHost.resources.memGiB.total * 0.85, 56 + wave * 0.4 + (Math.random() * 4 - 2))
          );
          targetGpu =
            selectedHost.resources.gpu.total > 0 ? Math.max(5, 35 + wave * 0.8 + (Math.random() * 6 - 3)) : 0;
          targetVram = selectedHost.resources.gpu.total > 0 ? Math.max(1, 8.4 + wave * 0.2) : 0;
        }

        const newPoint: MetricPoint = {
          timestamp: timeStr,
          cpuPercent: Math.round(targetCpu * 10) / 10,
          memUsedGiB: Math.round(targetMem * 10) / 10,
          gpuPercent: Math.round(targetGpu * 10) / 10,
          gpuVramGiB: Math.round(targetVram * 10) / 10
        };

        return [...prev.slice(1), newPoint];
      });

      if (selectedHost.state === 'scaled_to_zero') {
        setProcesses([]);
      } else {
        const isBusy = selectedHost.state === 'busy';
        setProcesses([
          {
            pid: 14820,
            name: selectedHost.installedTools.some(t => t.tool.includes('abaqus'))
              ? 'abaqus_standard.exe'
              : 'fluent_mpi_host',
            threads: isBusy ? 64 : 16,
            cpuPercent: isBusy ? 76.4 : 38.2,
            memGiB: isBusy ? 142.0 : 42.6,
            vramGiB: selectedHost.resources.gpu.total > 0 ? (isBusy ? 14.8 : 6.2) : 0,
            phase: isBusy ? 'CG Solver Iteration' : 'Matrix Assembly'
          },
          {
            pid: 14828,
            name: selectedHost.installedTools.some(t => t.tool.includes('maxwell'))
              ? 'ansys_maxwell_core'
              : 'openfoam_piso_solver',
            threads: 8,
            cpuPercent: isBusy ? 18.2 : 9.4,
            memGiB: isBusy ? 28.5 : 12.1,
            vramGiB: 0,
            phase: 'Conjugate Gradient'
          },
          {
            pid: 11024,
            name: 'cae_sidecar_pep_proxy',
            threads: 4,
            cpuPercent: 1.4,
            memGiB: 0.65,
            vramGiB: 0,
            phase: 'Idle'
          }
        ]);
      }
    }, samplingInterval);

    return () => clearInterval(interval);
  }, [isPaused, samplingInterval, selectedHost]);

  const currentMetric = history[history.length - 1] || {
    cpuPercent: 0,
    memUsedGiB: 0,
    gpuPercent: 0,
    gpuVramGiB: 0
  };

  const totalMem = selectedHost.resources.memGiB.total || 128;
  const memPercent = Math.min(100, Math.round((currentMetric.memUsedGiB / totalMem) * 100));

  const svgWidth = 520;
  const svgHeight = 148;
  const padding = { top: 14, right: 12, bottom: 22, left: 34 };
  const graphWidth = svgWidth - padding.left - padding.right;
  const graphHeight = svgHeight - padding.top - padding.bottom;

  const getCoordinates = (val: number, maxVal: number, index: number, totalPoints: number) => {
    const x = padding.left + (index / (totalPoints - 1)) * graphWidth;
    const normalizedY = Math.max(0, Math.min(1, val / maxVal));
    const y = padding.top + (1 - normalizedY) * graphHeight;
    return { x, y };
  };

  const makePath = (key: 'cpuPercent' | 'memUsedGiB' | 'gpuPercent', maxVal: number) => {
    if (history.length === 0) return '';
    return history
      .map((pt, idx) => {
        const { x, y } = getCoordinates(pt[key], maxVal, idx, history.length);
        return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');
  };

  const makeAreaPath = (key: 'cpuPercent' | 'memUsedGiB' | 'gpuPercent', maxVal: number) => {
    if (history.length === 0) return '';
    const line = history
      .map((pt, idx) => {
        const { x, y } = getCoordinates(pt[key], maxVal, idx, history.length);
        return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');

    const lastX = padding.left + graphWidth;
    const bottomY = padding.top + graphHeight;
    const firstX = padding.left;

    return `${line} L ${lastX} ${bottomY} L ${firstX} ${bottomY} Z`;
  };

  const cpuPath = makePath('cpuPercent', 100);
  const cpuArea = makeAreaPath('cpuPercent', 100);
  const memPath = makePath('memUsedGiB', totalMem);
  const gpuPath = makePath('gpuPercent', 100);

  const stateLabel =
    selectedHost.state === 'ready'
      ? 'Ready'
      : selectedHost.state === 'busy'
      ? 'Busy'
      : 'Scaled-to-Zero';

  return (
    <div className="px-6 py-4 border-b border-white/[0.06] flex flex-col space-y-4">
      {/* Header */}
      <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-[13px] font-medium text-[#e5e5ee]">
            <span className="whitespace-nowrap">实时算力遥测</span>
            <span className="text-white/25" aria-hidden="true">·</span>
            <span className="font-mono text-xs text-white/55 font-normal whitespace-nowrap">
              {selectedHost.id}
            </span>
            <span className="text-white/25" aria-hidden="true">·</span>
            <span className="text-xs text-white/45 font-normal whitespace-nowrap">
              {stateLabel}
            </span>
          </div>
        </div>

        {/* Quiet Segmented Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div className="flex p-0.5 bg-[#13131c] border border-white/[0.06] rounded-md text-[11px]">
            <button
              onClick={() => setMetricTab('trends')}
              className={`px-2.5 py-1 rounded transition-colors cursor-pointer whitespace-nowrap ${
                metricTab === 'trends'
                  ? 'bg-white/[0.1] text-white font-medium'
                  : 'text-white/45 hover:text-white/80'
              }`}
            >
              时序波形
            </button>
            <button
              onClick={() => setMetricTab('processes')}
              className={`px-2.5 py-1 rounded transition-colors cursor-pointer whitespace-nowrap ${
                metricTab === 'processes'
                  ? 'bg-white/[0.1] text-white font-medium'
                  : 'text-white/45 hover:text-white/80'
              }`}
            >
              进程负载
            </button>
          </div>

          <button
            onClick={() => setIsPaused(!isPaused)}
            title={isPaused ? '恢复数据采样' : '暂停数据流'}
            aria-label={isPaused ? '恢复数据采样' : '暂停数据流'}
            className="p-1.5 rounded-md bg-[#13131c] border border-white/[0.06] text-white/55 hover:text-white cursor-pointer transition-colors"
          >
            {isPaused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
          </button>

          <select
            aria-label="采样频率"
            value={samplingInterval}
            onChange={e => setSamplingInterval(Number(e.target.value))}
            className="bg-[#13131c] border border-white/[0.06] rounded-md px-2 py-1 text-[11px] text-white/75 font-mono tabular-nums focus:outline-none cursor-pointer"
          >
            <option value={1000} className="bg-[#191a23]">1.0s</option>
            <option value={1500} className="bg-[#191a23]">1.5s</option>
            <option value={3000} className="bg-[#191a23]">3.0s</option>
          </select>
        </div>
      </div>

      {/* Unboxed 4-Column Hairline Telemetry Strip (zero nested boxes) */}
      <div className="grid grid-cols-4 divide-x divide-white/[0.06] border-y border-white/[0.06] py-3">
        <div className="pr-3">
          <div className="flex items-center justify-between text-[11px] text-white/45">
            <span className="whitespace-nowrap">CPU</span>
            <span className="font-mono tabular-nums">{selectedHost.resources.cpu.total}C</span>
          </div>
          <div className="text-base font-medium font-mono tabular-nums text-[#e5e5ee] mt-1 whitespace-nowrap">
            {currentMetric.cpuPercent}%
          </div>
          <div className="w-full h-1 bg-white/[0.06] rounded-full mt-2 overflow-hidden">
            <div
              className={`h-full transition-all duration-[350ms] ${
                currentMetric.cpuPercent > 85 ? 'bg-[#e5484d]' : 'bg-[#5e6ad2]'
              }`}
              style={{ width: `${currentMetric.cpuPercent}%` }}
            />
          </div>
        </div>

        <div className="px-3">
          <div className="flex items-center justify-between text-[11px] text-white/45">
            <span className="whitespace-nowrap">RAM</span>
            <span className="font-mono tabular-nums">{totalMem}G</span>
          </div>
          <div className="text-base font-medium font-mono tabular-nums text-[#e5e5ee] mt-1 whitespace-nowrap">
            {currentMetric.memUsedGiB} <span className="text-[11px] text-white/40 font-normal">G</span>
          </div>
          <div className="w-full h-1 bg-white/[0.06] rounded-full mt-2 overflow-hidden">
            <div
              className={`h-full transition-all duration-[350ms] ${
                memPercent > 85 ? 'bg-[#e59325]' : 'bg-white/55'
              }`}
              style={{ width: `${memPercent}%` }}
            />
          </div>
        </div>

        <div className="px-3">
          <div className="flex items-center justify-between text-[11px] text-white/45">
            <span className="whitespace-nowrap">GPU</span>
            <span className="font-mono tabular-nums">
              {selectedHost.resources.gpu.total > 0 ? `${selectedHost.resources.gpu.total}x` : '—'}
            </span>
          </div>
          <div className="text-base font-medium font-mono tabular-nums text-[#e5e5ee] mt-1 whitespace-nowrap">
            {selectedHost.resources.gpu.total > 0 ? `${currentMetric.gpuPercent}%` : 'N/A'}
          </div>
          <div className="w-full h-1 bg-white/[0.06] rounded-full mt-2 overflow-hidden">
            <div
              className="h-full bg-[#27a66b]/80 transition-all duration-[350ms]"
              style={{ width: `${selectedHost.resources.gpu.total > 0 ? currentMetric.gpuPercent : 0}%` }}
            />
          </div>
        </div>

        <div className="pl-3">
          <div className="flex items-center justify-between text-[11px] text-white/45">
            <span className="whitespace-nowrap">VRAM</span>
            <span className="font-mono tabular-nums">
              {selectedHost.resources.gpu.total > 0 ? `${selectedHost.resources.gpu.total * 16}G` : '0G'}
            </span>
          </div>
          <div className="text-base font-medium font-mono tabular-nums text-[#e5e5ee] mt-1 whitespace-nowrap">
            {selectedHost.resources.gpu.total > 0 ? (
              <>
                {currentMetric.gpuVramGiB} <span className="text-[11px] text-white/40 font-normal">G</span>
              </>
            ) : (
              'N/A'
            )}
          </div>
          <div className="w-full h-1 bg-white/[0.06] rounded-full mt-2 overflow-hidden">
            <div
              className="h-full bg-white/45 transition-all duration-[350ms]"
              style={{
                width: `${
                  selectedHost.resources.gpu.total > 0
                    ? Math.min(100, (currentMetric.gpuVramGiB / (selectedHost.resources.gpu.total * 16)) * 100)
                    : 0
                }%`
              }}
            />
          </div>
        </div>
      </div>

      {/* Open Waveform or Process Table */}
      {metricTab === 'trends' ? (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-[11px] text-white/45">
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1.5 whitespace-nowrap">
                <span className="w-2 h-0.5 bg-[#5e6ad2] inline-block" />
                <span>CPU %</span>
              </span>
              <span className="flex items-center gap-1.5 whitespace-nowrap">
                <span className="w-2 h-0.5 bg-white/55 inline-block" />
                <span>RAM ({totalMem}G)</span>
              </span>
              {selectedHost.resources.gpu.total > 0 && (
                <span className="flex items-center gap-1.5 whitespace-nowrap">
                  <span className="w-2 h-0.5 bg-[#27a66b]/80 inline-block" />
                  <span>GPU %</span>
                </span>
              )}
            </div>
            <span className="font-mono text-[11px] text-white/35 whitespace-nowrap">近 36s 采样</span>
          </div>

          <div className="w-full overflow-hidden">
            <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="w-full h-32 overflow-visible select-none">
              <defs>
                <linearGradient id="linearCpuGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#5e6ad2" stopOpacity="0.18" />
                  <stop offset="100%" stopColor="#5e6ad2" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {[0, 25, 50, 75, 100].map(pct => {
                const y = padding.top + (1 - pct / 100) * graphHeight;
                return (
                  <g key={pct}>
                    <line
                      x1={padding.left}
                      y1={y}
                      x2={padding.left + graphWidth}
                      y2={y}
                      stroke="rgba(255,255,255,0.05)"
                      strokeDasharray="2 3"
                    />
                    <text
                      x={padding.left - 6}
                      y={y + 3}
                      fill="rgba(255,255,255,0.32)"
                      fontSize="9"
                      fontFamily="monospace"
                      textAnchor="end"
                    >
                      {pct}%
                    </text>
                  </g>
                );
              })}

              {history
                .filter((_, idx) => idx % 6 === 0 || idx === history.length - 1)
                .map((pt, idx) => {
                  const originalIndex = history.findIndex(p => p.timestamp === pt.timestamp);
                  const x = padding.left + (originalIndex / (history.length - 1)) * graphWidth;
                  return (
                    <text
                      key={idx}
                      x={x}
                      y={svgHeight - 4}
                      fill="rgba(255,255,255,0.32)"
                      fontSize="8"
                      fontFamily="monospace"
                      textAnchor="middle"
                    >
                      {pt.timestamp}
                    </text>
                  );
                })}

              <path
                d={memPath}
                fill="none"
                stroke="rgba(255,255,255,0.45)"
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              <path d={cpuArea} fill="url(#linearCpuGrad)" />
              <path
                d={cpuPath}
                fill="none"
                stroke="#5e6ad2"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {selectedHost.resources.gpu.total > 0 && (
                <path
                  d={gpuPath}
                  fill="none"
                  stroke="rgba(39, 166, 107, 0.7)"
                  strokeWidth="1.3"
                  strokeDasharray="4 2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {history.length > 0 && (
                <circle
                  cx={padding.left + graphWidth}
                  cy={padding.top + (1 - currentMetric.cpuPercent / 100) * graphHeight}
                  r="3"
                  fill="#5e6ad2"
                  stroke="#13131c"
                  strokeWidth="1.5"
                />
              )}
            </svg>
          </div>
        </div>
      ) : (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-white/45">
            <span>活动求解器子进程</span>
            <span className="font-mono tabular-nums text-white/55">{processes.length} PIDs</span>
          </div>

          <div className="border-y border-white/[0.06] font-mono text-[11px]">
            <div className="grid grid-cols-6 py-2 text-white/45 border-b border-white/[0.06]">
              <span>PID</span>
              <span className="col-span-2">进程 / 阶段</span>
              <span>线程</span>
              <span>CPU</span>
              <span className="text-right">RAM</span>
            </div>

            {processes.length > 0 ? (
              processes.map(proc => (
                <div
                  key={proc.pid}
                  className="grid grid-cols-6 py-2 border-b border-white/[0.04] last:border-b-0 hover:bg-white/[0.035] transition-colors items-center"
                >
                  <span className="text-white/45 tabular-nums">{proc.pid}</span>
                  <div className="col-span-2 min-w-0 pr-2">
                    <span className="text-white/90 block truncate">{proc.name}</span>
                    <span className="text-[11px] text-white/40 block truncate">{proc.phase}</span>
                  </div>
                  <span className="text-white/60 tabular-nums">{proc.threads}T</span>
                  <span className={`tabular-nums ${proc.cpuPercent > 50 ? 'text-[#e59325]' : 'text-white/80'}`}>
                    {proc.cpuPercent}%
                  </span>
                  <span className="text-white/75 tabular-nums text-right">{proc.memGiB} GiB</span>
                </div>
              ))
            ) : (
              <div className="p-4 text-center text-white/40 text-xs font-sans">
                主机已缩容到零，无活动求解器进程
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
