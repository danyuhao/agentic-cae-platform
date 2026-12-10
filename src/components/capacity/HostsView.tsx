import React, { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { HostProfile } from '../../types';
import { AppWindow, ChevronDown, Cpu, HardDrive, Server, Terminal } from 'lucide-react';

// State -> (dot color, label) mapping, mirrors CapacityScheduler.tsx:286-291
const STATE_META: Record<HostProfile['state'], { dot: string; label: string }> = {
  ready: { dot: 'bg-[#27a66b]', label: 'Ready' },
  busy: { dot: 'bg-[#e59325]', label: 'Busy' },
  drifting: { dot: 'bg-[#8b95e8]', label: 'Drifting' },
  cold_starting: { dot: 'bg-[#8b95e8]', label: 'Cold Starting' },
  scaled_to_zero: { dot: 'bg-white/30', label: 'Scaled-to-Zero' }
};

// Group order for the Linear my-issues style list
const STATE_ORDER: HostProfile['state'][] = ['ready', 'busy', 'drifting', 'cold_starting', 'scaled_to_zero'];

const OS_META: Record<HostProfile['os'], { label: string; Icon: typeof AppWindow }> = {
  windows: { label: 'Windows', Icon: AppWindow },
  linux: { label: 'Linux', Icon: Terminal }
};

const pct = (used: number, total: number) => (total === 0 ? 0 : Math.min(100, (used / total) * 100));

const usageTone = (p: number) => (p >= 90 ? '#e5484d' : p >= 75 ? '#e59325' : '#27a66b');

// Compact inline meter for list rows: label + hairline track + mono percentage
// (track h-1 bg-white/[0.06], fill transition-all duration-[350ms], see UI spec §6.11)
const InlineMeter: React.FC<{ label: string; used: number; total: number; unit: string }> = ({
  label,
  used,
  total,
  unit
}) => {
  const p = pct(used, total);
  return (
    <div className="hidden lg:flex items-center gap-2 w-[132px] shrink-0" title={`${label} ${used}/${total}${unit} · 余量 ${total - used}${unit}`}>
      <span className="text-[11px] font-mono text-[#5e636e] w-7 shrink-0">{label}</span>
      <div className="flex-1 h-1 bg-white/[0.06] rounded-full overflow-hidden min-w-0">
        <div
          className="h-full rounded-full transition-all duration-[350ms]"
          style={{ width: `${p}%`, backgroundColor: usageTone(p) }}
        />
      </div>
      <span className="text-[11px] font-mono tabular-nums text-white/85 w-8 text-right shrink-0">{Math.round(p)}%</span>
    </div>
  );
};

// Full meter for the expanded detail panel (label + used/total + remaining + bar)
const DetailMeter: React.FC<{ label: string; used: number; total: number; unit: string }> = ({
  label,
  used,
  total,
  unit
}) => {
  const p = pct(used, total);
  return (
    <div className="min-w-0">
      <div className="flex items-center justify-between gap-2 mb-1">
        <span className="text-[11px] font-medium text-white/45">{label}</span>
        <span className="text-[11px] font-mono tabular-nums text-white/85 whitespace-nowrap">
          {used}/{total}{unit}
        </span>
      </div>
      <div className="h-1 bg-white/[0.06] rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-[350ms]"
          style={{ width: `${p}%`, backgroundColor: usageTone(p) }}
        />
      </div>
      <div className="mt-1 text-[11px] font-mono tabular-nums text-white/45 truncate">
        余量 <span className="text-white/75">{total - used}{unit}</span> · {Math.round(p)}%
      </div>
    </div>
  );
};

export const HostsView: React.FC = () => {
  const { hosts } = useApp();
  const [expandedHostId, setExpandedHostId] = useState<string | null>(null);

  const summary = useMemo(() => {
    const ready = hosts.filter(h => h.state === 'ready').length;
    const busy = hosts.filter(h => h.state === 'busy').length;
    const zero = hosts.filter(h => h.state === 'scaled_to_zero').length;
    return { ready, busy, zero };
  }, [hosts]);

  // Group hosts by state, Linear my-issues "group by status" style
  const groups = useMemo(
    () =>
      STATE_ORDER.map(state => ({
        state,
        meta: STATE_META[state],
        items: hosts.filter(h => h.state === state)
      })).filter(g => g.items.length > 0),
    [hosts]
  );

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      {/* Top Bar: h-11 breadcrumb-style, matches MyIssuesView.tsx:203 */}
      <div className="h-11 px-6 border-b border-white/[0.06] flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <Server className="w-4 h-4 text-[#9a9aa2]" strokeWidth={1.5} />
          <span className="text-[13px] text-[#e5e5ee]">主机视图 Hosts</span>
          <span className="text-[#5e636e]">›</span>
          <span className="font-mono text-[12px] text-[#9a9aa2] shrink-0">{hosts.length} 节点</span>
          <span className="hidden md:inline text-[12px] text-[#9a9aa2] truncate">
            OS · 已部署软件 · CPU/内存占用与余量
          </span>
        </div>

        <div className="flex items-center gap-3 text-[11px] font-mono tabular-nums text-white/45 shrink-0">
          <span className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#27a66b]" />
            Ready {summary.ready}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#e59325]" />
            Busy {summary.busy}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-white/30" />
            Zero {summary.zero}
          </span>
        </div>
      </div>

      {/* Grouped hairline list (Linear my-issues style) */}
      <div className="flex-1 overflow-y-auto min-h-0 px-8 py-4">
        {hosts.length === 0 ? (
          <div className="py-12 text-center text-[13px] text-[#5e636e]">暂无已注册宿主机</div>
        ) : (
          groups.map(group => (
            <section key={group.state} className="mb-6 last:mb-0">
              {/* Group header: matches Sidebar group title (UI spec §6.2) */}
              <div className="px-2 py-1 mb-1 flex items-center gap-2">
                <span className={`w-1.5 h-1.5 rounded-full ${group.meta.dot}`} />
                <span className="text-[12px] font-medium text-[#5e636e]">{group.meta.label}</span>
                <span className="text-[12px] font-mono tabular-nums text-[#5e636e]">{group.items.length}</span>
              </div>

              <div className="divide-y divide-white/[0.05] border-y border-white/[0.06]">
                {group.items.map(h => {
                  const { label: osLabel, Icon: OsIcon } = OS_META[h.os];
                  const isOpen = expandedHostId === h.id;
                  return (
                    <div key={h.id}>
                      {/* Row: single-line Linear issue row, px-2 -mx-2 bleed + hover reveal */}
                      <button
                        type="button"
                        onClick={() => setExpandedHostId(isOpen ? null : h.id)}
                        aria-expanded={isOpen}
                        className="w-full min-h-[46px] px-2 -mx-2 py-2.5 rounded-[6px] hover:bg-white/[0.035] transition-colors flex items-center justify-between gap-4 text-left cursor-pointer group"
                      >
                        {/* Left: mono ID + OS icon + name (mirrors MyIssuesView row structure) */}
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <span className="font-mono text-[12px] tabular-nums text-[#5e636e] w-[190px] shrink-0 truncate">
                            {h.id}
                          </span>
                          <OsIcon className="w-[15px] h-[15px] text-[#9a9aa2] shrink-0" strokeWidth={1.6} />
                          <span className="text-[15px] font-medium text-[#e5e5ee] group-hover:text-[#e5e5ee] truncate transition-colors">
                            {h.name}
                          </span>
                        </div>

                        {/* Right: CPU/MEM meters + license + state + expand chevron */}
                        <div className="flex items-center gap-4 shrink-0">
                          <InlineMeter label="CPU" used={h.resources.cpu.used} total={h.resources.cpu.total} unit="C" />
                          <InlineMeter label="MEM" used={h.resources.memGiB.used} total={h.resources.memGiB.total} unit="G" />
                          <span className="hidden md:inline text-[11px] font-mono tabular-nums text-[#9a9aa2] whitespace-nowrap">
                            Lic {h.licenseBinding.availableTokens}/{h.licenseBinding.totalTokens}
                          </span>
                          <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-mono text-white/60 whitespace-nowrap">
                            <span className={`w-1.5 h-1.5 rounded-full ${STATE_META[h.state].dot}`} />
                            <span>{STATE_META[h.state].label}</span>
                          </span>
                          <ChevronDown
                            className={`w-3.5 h-3.5 text-[#5e636e] group-hover:text-[#e5e5ee] transition-all duration-100 ${
                              isOpen ? '' : '-rotate-90'
                            }`}
                          />
                        </div>
                      </button>

                      {/* Expanded detail panel: flat hairline card, unboxed per UI spec P2 */}
                      {isOpen && (
                        <div className="px-2 py-3 border-t border-white/[0.05]">
                          <div className="rounded-[8px] border border-white/[0.06] bg-[#13131c] p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-4">
                            {/* Deployed software */}
                            <div className="min-w-0">
                              <div className="text-[11px] font-medium text-white/45 mb-1.5">已部署软件</div>
                              <div className="flex flex-wrap gap-1">
                                {h.installedTools.map(t => (
                                  <span
                                    key={`${h.id}-${t.tool}`}
                                    className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-white/[0.05] text-white/70 border border-white/[0.08] whitespace-nowrap"
                                  >
                                    {t.tool}@{t.version}
                                  </span>
                                ))}
                              </div>
                            </div>

                            <DetailMeter label="CPU" used={h.resources.cpu.used} total={h.resources.cpu.total} unit="C" />
                            <DetailMeter label="内存" used={h.resources.memGiB.used} total={h.resources.memGiB.total} unit="GiB" />

                            {/* Ops metadata */}
                            <div className="min-w-0 text-[11px] font-mono tabular-nums text-white/55 space-y-1">
                              <div>
                                <HardDrive className="w-3 h-3 inline-block mr-1.5 align-[-2px] text-white/40" />
                                DISK {h.resources.diskGiB.used}/{h.resources.diskGiB.total}GiB
                                {h.resources.gpu.total > 0 && (
                                  <span className="ml-3">
                                    GPU {h.resources.gpu.used}/{h.resources.gpu.total}
                                  </span>
                                )}
                              </div>
                              <div className="truncate">
                                <Cpu className="w-3 h-3 inline-block mr-1.5 align-[-2px] text-white/40" />
                                {h.hostAgentVersion} · {h.lastHeartbeat}
                              </div>
                              <div className="truncate text-white/45">
                                {h.policies.installCoexistence} · {h.policies.runtimeConcurrency} · {h.policies.isolation}
                                {h.currentRunningJobId ? ` · 运行 ${h.currentRunningJobId}` : ''}
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          ))
        )}
      </div>
    </div>
  );
};
