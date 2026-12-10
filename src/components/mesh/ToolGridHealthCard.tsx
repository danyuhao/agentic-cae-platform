import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { ToolHealthMetric, ToolHealthStatus } from '../../types';
import {
  Activity,
  Zap,
  Flame,
  Boxes,
  RefreshCw,
  Radio,
  Server,
  ShieldCheck,
  Cpu,
  BarChart2,
  ChevronDown,
  ChevronUp,
  Layers,
  CheckCircle2,
  AlertTriangle,
  ArrowRight
} from 'lucide-react';

export const ToolGridHealthCard: React.FC = () => {
  const { toolHealthMetrics, pingTool, pingAllTools, isPingingAll } = useApp();

  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [selectedToolDetail, setSelectedToolDetail] = useState<ToolHealthMetric | null>(null);
  const [pingingToolId, setPingingToolId] = useState<string | null>(null);
  const [autoProbe, setAutoProbe] = useState<boolean>(true);
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [isCollapsed, setIsCollapsed] = useState<boolean>(false);

  // Auto-probe interval
  useEffect(() => {
    if (!autoProbe) return;
    const interval = setInterval(() => {
      const activeTools = toolHealthMetrics.filter(t => t.status !== 'standby');
      if (activeTools.length > 0) {
        const randTool = activeTools[Math.floor(Math.random() * activeTools.length)];
        pingTool(randTool.toolId);
      }
    }, 4500);

    return () => clearInterval(interval);
  }, [autoProbe, toolHealthMetrics, pingTool]);

  // Aggregate metrics
  const totalCount = toolHealthMetrics.length;
  const healthyCount = toolHealthMetrics.filter(t => t.status === 'healthy').length;
  const degradedCount = toolHealthMetrics.filter(t => t.status === 'degraded').length;
  const criticalCount = toolHealthMetrics.filter(t => t.status === 'critical').length;
  const standbyCount = toolHealthMetrics.filter(t => t.status === 'standby').length;

  const activeLatencies = toolHealthMetrics.filter(t => t.status !== 'standby').map(t => t.latencyMs);
  const avgLatency = activeLatencies.length > 0
    ? (activeLatencies.reduce((a, b) => a + b, 0) / activeLatencies.length).toFixed(1)
    : '0';

  // Filter tools
  const filteredTools = toolHealthMetrics.filter(tool => {
    if (filterStatus === 'all') return true;
    if (filterStatus === 'healthy') return tool.status === 'healthy';
    if (filterStatus === 'issue') return tool.status === 'degraded' || tool.status === 'critical';
    if (filterStatus === 'standby') return tool.status === 'standby';
    return true;
  });

  const handlePingSingle = async (toolId: string) => {
    setPingingToolId(toolId);
    await pingTool(toolId);
    setTimeout(() => setPingingToolId(null), 400);
  };

  const getDomainIcon = (domain: string) => {
    switch (domain) {
      case 'em':
        return Zap;
      case 'fluid':
        return Flame;
      case 'structural':
        return Boxes;
      case 'thermal':
        return Flame;
      default:
        return Layers;
    }
  };

  const getStatusBadge = (status: ToolHealthStatus, latency: number) => {
    switch (status) {
      case 'healthy':
        return {
          label: '正常响应',
          badgeText: `${latency} ms`,
          tagColor: 'bg-[#27a66b]/10 text-[#27a66b] border-[#27a66b]/25',
          dotColor: 'bg-[#27a66b]',
          latencyColor: 'text-[#27a66b]'
        };
      case 'degraded':
        return {
          label: '轻度排队',
          badgeText: `${latency} ms`,
          tagColor: 'bg-[#e59325]/10 text-[#e59325] border-[#e59325]/25',
          dotColor: 'bg-[#e59325]',
          latencyColor: 'text-[#e59325]'
        };
      case 'critical':
        return {
          label: '高延迟告警',
          badgeText: `${latency} ms`,
          tagColor: 'bg-[#eb5757]/10 text-[#eb5757] border-[#eb5757]/25',
          dotColor: 'bg-[#eb5757]',
          latencyColor: 'text-[#eb5757]'
        };
      case 'standby':
        return {
          label: '缩容节能',
          badgeText: 'Standby',
          tagColor: 'bg-white/[0.04] text-white/40 border-white/[0.08]',
          dotColor: 'bg-white/30',
          latencyColor: 'text-white/40'
        };
    }
  };

  return (
    <section className="shrink-0 space-y-4">
      {/* Top Bar Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="flex items-center gap-2.5 cursor-pointer select-none"
        >
          <Radio className="w-4 h-4 text-[#8b95e8]" />
          <h3 className="font-medium text-[15px] text-[#e5e5ee] tracking-tight">
            工具网格连通性与 OTel 延迟监控
          </h3>
          <span className="text-[12px] font-mono text-[#27a66b]">
            · OTel Probe Active
          </span>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <button
            type="button"
            onClick={() => setAutoProbe(!autoProbe)}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] text-[12px] font-mono transition-colors cursor-pointer ${
              autoProbe
                ? 'bg-[#27a66b]/10 text-[#27a66b]'
                : 'bg-white/[0.03] text-[#9a9aa2] hover:text-[#e5e5ee]'
            }`}
            title="每 5 秒自动对工具网格节点进行心跳探测"
          >
            <span className={`w-1.5 h-1.5 rounded-full ${autoProbe ? 'bg-[#27a66b]' : 'bg-white/30'}`} />
            <span>自动轮询: {autoProbe ? 'ON' : 'OFF'}</span>
          </button>

          <button
            type="button"
            onClick={pingAllTools}
            disabled={isPingingAll}
            className="linear-btn-secondary flex items-center gap-1.5 px-3 py-1 rounded-[6px] text-[12px] font-medium disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isPingingAll ? 'animate-spin' : 'text-[#9a9aa2]'}`} />
            <span>{isPingingAll ? '全网探测中...' : '全网测速'}</span>
          </button>

          {!isCollapsed && (
            <div className="flex items-center bg-[#13131c] border border-white/[0.06] rounded-[6px] p-0.5 text-[12px]">
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                className={`px-2 py-0.5 rounded-[5px] cursor-pointer transition-colors ${
                  viewMode === 'cards' ? 'bg-white/[0.09] text-[#e5e5ee] font-medium' : 'text-[#9a9aa2] hover:text-[#e5e5ee]'
                }`}
              >
                网格
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`px-2 py-0.5 rounded-[5px] cursor-pointer transition-colors ${
                  viewMode === 'table' ? 'bg-white/[0.09] text-[#e5e5ee] font-medium' : 'text-[#9a9aa2] hover:text-[#e5e5ee]'
                }`}
              >
                列表
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="flex items-center gap-1 px-2 py-1 rounded-[6px] text-[#9a9aa2] hover:text-[#e5e5ee] hover:bg-white/[0.035] text-[12px] transition-colors cursor-pointer"
            title={isCollapsed ? '展开网格监控看板' : '收起监控看板'}
          >
            <span>{isCollapsed ? '展开' : '收起'}</span>
            {isCollapsed ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {!isCollapsed && (
        <div className="space-y-4">
          {/* Hairline KPI Summary Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 border-y border-white/[0.06] divide-y sm:divide-y-0 sm:divide-x divide-white/[0.06]">
            <div className="py-3 px-4 first:pl-0">
              <span className="text-[11px] text-[#9a9aa2] font-mono block">节点总数</span>
              <span className="text-[15px] font-medium text-[#e5e5ee] font-mono mt-0.5 block">{totalCount} 个</span>
            </div>

            <div className="py-3 px-4">
              <span className="text-[11px] text-[#9a9aa2] font-mono block">网格均值 (RTT)</span>
              <span className="text-[15px] font-medium text-[#27a66b] font-mono mt-0.5 block">{avgLatency} ms</span>
            </div>

            <button
              type="button"
              onClick={() => setFilterStatus(filterStatus === 'healthy' ? 'all' : 'healthy')}
              className={`py-3 px-4 text-left cursor-pointer transition-colors ${
                filterStatus === 'healthy' ? 'bg-white/[0.04]' : 'hover:bg-white/[0.035]'
              }`}
            >
              <span className="text-[11px] text-[#9a9aa2] font-mono block">健康 (&lt;50ms)</span>
              <span className="text-[15px] font-medium text-[#27a66b] font-mono mt-0.5 block">{healthyCount} 个</span>
            </button>

            <button
              type="button"
              onClick={() => setFilterStatus(filterStatus === 'issue' ? 'all' : 'issue')}
              className={`py-3 px-4 text-left cursor-pointer transition-colors ${
                filterStatus === 'issue' ? 'bg-white/[0.04]' : 'hover:bg-white/[0.035]'
              }`}
            >
              <span className="text-[11px] text-[#9a9aa2] font-mono block">轻度排队</span>
              <span className="text-[15px] font-medium text-[#e59325] font-mono mt-0.5 block">{degradedCount} 个</span>
            </button>

            <button
              type="button"
              onClick={() => setFilterStatus(filterStatus === 'issue' ? 'all' : 'issue')}
              className={`py-3 px-4 text-left cursor-pointer transition-colors ${
                filterStatus === 'issue' ? 'bg-white/[0.04]' : 'hover:bg-white/[0.035]'
              }`}
            >
              <span className="text-[11px] text-[#9a9aa2] font-mono block">高延迟告警</span>
              <span className="text-[15px] font-medium text-[#eb5757] font-mono mt-0.5 block">{criticalCount} 个</span>
            </button>

            <button
              type="button"
              onClick={() => setFilterStatus(filterStatus === 'standby' ? 'all' : 'standby')}
              className={`py-3 px-4 text-left cursor-pointer transition-colors ${
                filterStatus === 'standby' ? 'bg-white/[0.04]' : 'hover:bg-white/[0.035]'
              }`}
            >
              <span className="text-[11px] text-[#9a9aa2] font-mono block">闲时缩容到零</span>
              <span className="text-[15px] font-medium text-[#9a9aa2] font-mono mt-0.5 block">{standbyCount} 个</span>
            </button>
          </div>

          {/* Filter Bar */}
          <div className="flex items-center justify-between gap-2 text-[12px]">
            <div className="flex items-center gap-1.5 font-mono">
              <button
                type="button"
                onClick={() => setFilterStatus('all')}
                className={`px-2 py-0.5 rounded-[5px] cursor-pointer transition-colors ${
                  filterStatus === 'all'
                    ? 'bg-white/[0.075] text-[#e5e5ee] font-medium'
                    : 'text-[#9a9aa2] hover:text-[#e5e5ee]'
                }`}
              >
                全部 ({totalCount})
              </button>
              <button
                type="button"
                onClick={() => setFilterStatus('healthy')}
                className={`px-2 py-0.5 rounded-[5px] cursor-pointer transition-colors ${
                  filterStatus === 'healthy'
                    ? 'bg-[#27a66b]/15 text-[#27a66b] font-medium'
                    : 'text-[#9a9aa2] hover:text-[#e5e5ee]'
                }`}
              >
                健康 ({healthyCount})
              </button>
              <button
                type="button"
                onClick={() => setFilterStatus('issue')}
                className={`px-2 py-0.5 rounded-[5px] cursor-pointer transition-colors ${
                  filterStatus === 'issue'
                    ? 'bg-[#e59325]/15 text-[#e59325] font-medium'
                    : 'text-[#9a9aa2] hover:text-[#e5e5ee]'
                }`}
              >
                需关注 ({degradedCount + criticalCount})
              </button>
              <button
                type="button"
                onClick={() => setFilterStatus('standby')}
                className={`px-2 py-0.5 rounded-[5px] cursor-pointer transition-colors ${
                  filterStatus === 'standby'
                    ? 'bg-white/[0.075] text-[#e5e5ee] font-medium'
                    : 'text-[#9a9aa2] hover:text-[#e5e5ee]'
                }`}
              >
                闲时 ({standbyCount})
              </button>
            </div>

            <span className="text-[11px] text-[#5e636e] font-mono hidden sm:inline">
              正常 &lt;50ms · 排队 50~150ms · 告警 &gt;150ms
            </span>
          </div>

          {/* View Mode 1: Hairline Cards Grid */}
          {viewMode === 'cards' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
              {filteredTools.map(tool => {
                const Icon = getDomainIcon(tool.domain);
                const statusInfo = getStatusBadge(tool.status, tool.latencyMs);
                const isPinging = pingingToolId === tool.toolId;

                return (
                  <div
                    key={tool.toolId}
                    className="p-3.5 rounded-[8px] border border-white/[0.06] bg-white/[0.015] hover:bg-white/[0.035] space-y-3 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Icon className="w-3.5 h-3.5 text-[#8b95e8] shrink-0" />
                        <div className="min-w-0">
                          <div className="font-medium text-[12px] text-[#e5e5ee] truncate" title={tool.name}>
                            {tool.name}
                          </div>
                          <span className="text-[11px] font-mono text-[#5e636e]">
                            {tool.version.startsWith('v') ? tool.version : `v${tool.version}`} · {tool.domain.toUpperCase()}
                          </span>
                        </div>
                      </div>

                      <span className={`text-[11px] font-mono font-medium flex items-center gap-1 shrink-0 ${statusInfo.latencyColor}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${statusInfo.dotColor}`} />
                        <span>{statusInfo.badgeText}</span>
                      </span>
                    </div>

                    {/* Sparkline */}
                    <div className="space-y-1 font-mono">
                      <div className="flex items-center justify-between text-[11px] text-[#5e636e]">
                        <span>P99 {tool.p99LatencyMs}ms</span>
                        <span>{tool.uptimePercent}%</span>
                      </div>
                      <div className="flex items-end gap-1 h-4">
                        {tool.latencyHistory.map((val, idx) => {
                          const maxVal = Math.max(...tool.latencyHistory, 100);
                          const heightPct = Math.max(20, Math.min(100, (val / maxVal) * 100));
                          const barBg =
                            val === 0
                              ? 'bg-white/10'
                              : val < 50
                              ? 'bg-[#27a66b]'
                              : val < 150
                              ? 'bg-[#e59325]'
                              : 'bg-[#eb5757]';

                          return (
                            <div
                              key={idx}
                              style={{ height: `${heightPct}%` }}
                              className={`flex-1 rounded-[1px] ${barBg} opacity-80`}
                              title={`采样 #${idx + 1}: ${val}ms`}
                            />
                          );
                        })}
                      </div>
                    </div>

                    <div className="text-[11px] font-mono text-[#9a9aa2] truncate" title={tool.hostName}>
                      {tool.protocol} · {tool.hostName}
                    </div>

                    <div className="pt-2 border-t border-white/[0.05] flex items-center justify-between gap-2 font-mono">
                      <button
                        type="button"
                        onClick={() => setSelectedToolDetail(tool)}
                        className="text-[11px] text-[#9a9aa2] hover:text-[#e5e5ee] cursor-pointer transition-colors"
                      >
                        链路拆解
                      </button>

                      <button
                        type="button"
                        onClick={() => handlePingSingle(tool.toolId)}
                        disabled={isPinging}
                        className="text-[11px] text-[#8b95e8] hover:text-[#e5e5ee] flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <RefreshCw className={`w-2.5 h-2.5 ${isPinging ? 'animate-spin' : ''}`} />
                        <span>{isPinging ? '测速中' : '测速'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* View Mode 2: Compact Table */}
          {viewMode === 'table' && (
            <div className="overflow-x-auto border-y border-white/[0.06]">
              <table className="w-full text-left text-[12px] text-[#e5e5ee]">
                <thead className="border-b border-white/[0.06] text-[11px] font-mono text-[#9a9aa2]">
                  <tr>
                    <th className="py-2.5 px-3 font-medium">状态</th>
                    <th className="py-2.5 px-3 font-medium">解算器工具</th>
                    <th className="py-2.5 px-3 font-medium">延迟 (RTT)</th>
                    <th className="py-2.5 px-3 font-medium">P99 峰值</th>
                    <th className="py-2.5 px-3 font-medium">通信协议</th>
                    <th className="py-2.5 px-3 font-medium">承载主机</th>
                    <th className="py-2.5 px-3 font-medium">可用率</th>
                    <th className="py-2.5 px-3 text-right font-medium">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05] font-mono text-[12px]">
                  {filteredTools.map(tool => {
                    const statusInfo = getStatusBadge(tool.status, tool.latencyMs);
                    const isPinging = pingingToolId === tool.toolId;

                    return (
                      <tr key={tool.toolId} className="hover:bg-white/[0.035] transition-colors">
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <span className={`flex items-center gap-1.5 ${statusInfo.latencyColor}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${statusInfo.dotColor}`} />
                            <span>{statusInfo.label}</span>
                          </span>
                        </td>
                        <td className="py-2.5 px-3 font-medium text-[#e5e5ee] whitespace-nowrap font-sans">
                          {tool.name}{' '}
                          <span className="text-[11px] font-mono text-[#5e636e]">
                            {tool.version.startsWith('v') ? tool.version : `v${tool.version}`}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 font-medium whitespace-nowrap">
                          <span className={statusInfo.latencyColor}>
                            {tool.status === 'standby' ? '0' : tool.latencyMs} ms
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-[#9a9aa2] whitespace-nowrap">
                          {tool.p99LatencyMs} ms
                        </td>
                        <td className="py-2.5 px-3 text-[#9a9aa2] whitespace-nowrap">
                          {tool.protocol}
                        </td>
                        <td className="py-2.5 px-3 text-[#9a9aa2] whitespace-nowrap">
                          {tool.hostName}
                        </td>
                        <td className="py-2.5 px-3 text-[#e5e5ee] whitespace-nowrap">
                          {tool.uptimePercent}%
                        </td>
                        <td className="py-2.5 px-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => handlePingSingle(tool.toolId)}
                            disabled={isPinging}
                            className="text-[11px] text-[#8b95e8] hover:text-[#e5e5ee] cursor-pointer"
                          >
                            {isPinging ? '探测中...' : '测速'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
      {selectedToolDetail && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#13131c] border border-white/[0.12] rounded-xl w-full max-w-lg p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-white/[0.04] border border-white/[0.08] text-[#5e6ad2]">
                  <BarChart2 className="w-4 h-4 text-[#5e6ad2]" />
                </div>
                <div>
                  <h4 className="font-semibold text-xs text-white">
                    {selectedToolDetail.name} · Sidecar 链路耗时拆解
                  </h4>
                  <p className="text-[11px] text-white/40 font-mono">
                    {selectedToolDetail.endpoint}
                  </p>
                </div>
              </div>

              <button
                onClick={() => setSelectedToolDetail(null)}
                className="text-white/40 hover:text-white p-1 rounded-lg cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Latency Waterfall Breakdown */}
            <div className="space-y-3 text-xs">
              <div className="text-[11px] text-white/50">
                端到端 RTT 延迟耗时拆解 (Sidecar Reverse-Proxy Breakdown):
              </div>

              <div className="space-y-2 p-3 rounded-lg bg-[#13131c] border border-white/[0.06] font-mono">
                {/* 1. PEP Auth Check */}
                <div>
                  <div className="flex items-center justify-between text-[11px] text-white/70 mb-1">
                    <span className="flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#5e6ad2]" />
                      <span>1. Sidecar PEP 零信任鉴权拦截 (mTLS + Token Cache)</span>
                    </span>
                    <span className="text-[#8b95e8]">
                      {Math.max(1, Math.round(selectedToolDetail.latencyMs * 0.12))} ms (12%)
                    </span>
                  </div>
                  <div className="w-full h-1 bg-white/[0.06] rounded-full overflow-hidden">
                    <div className="h-full bg-[#5e6ad2] rounded-full" style={{ width: '12%' }} />
                  </div>
                </div>

                {/* 2. Network Transport */}
                <div>
                  <div className="flex items-center justify-between text-[11px] text-white/70 mb-1">
                    <span className="flex items-center gap-1.5">
                      <Activity className="w-3.5 h-3.5 text-white/60" />
                      <span>2. 网络层传输与 TCP/gRPC 握手 (VPC Peering)</span>
                    </span>
                    <span className="text-white/70">
                      {Math.max(2, Math.round(selectedToolDetail.latencyMs * 0.38))} ms (38%)
                    </span>
                  </div>
                  <div className="w-full h-1 bg-white/[0.06] rounded-full overflow-hidden">
                    <div className="h-full bg-white/40 rounded-full" style={{ width: '38%' }} />
                  </div>
                </div>

                {/* 3. Shim Processing */}
                <div>
                  <div className="flex items-center justify-between text-[11px] text-white/70 mb-1">
                    <span className="flex items-center gap-1.5">
                      <Cpu className="w-3.5 h-3.5 text-[#27a66b]" />
                      <span>3. 工具微服务垫片 (Shim Daemon /status 反射处理)</span>
                    </span>
                    <span className="text-[#27a66b]">
                      {Math.max(3, Math.round(selectedToolDetail.latencyMs * 0.5))} ms (50%)
                    </span>
                  </div>
                  <div className="w-full h-1 bg-white/[0.06] rounded-full overflow-hidden">
                    <div className="h-full bg-[#27a66b] rounded-full" style={{ width: '50%' }} />
                  </div>
                </div>
              </div>

              {/* Status details */}
              <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
                <div className="p-2.5 rounded bg-[#13131c] border border-white/[0.06]">
                  <span className="text-white/40 block text-[11px]">健康探测路由:</span>
                  <span className="text-white/80">{selectedToolDetail.endpoint}/healthz</span>
                </div>
                <div className="p-2.5 rounded bg-[#13131c] border border-white/[0.06]">
                  <span className="text-white/40 block text-[11px]">活跃并发租期:</span>
                  <span className="text-[#27a66b]">{selectedToolDetail.activeInstances} 进程组在租</span>
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-white/[0.08] flex justify-end">
              <button
                onClick={() => setSelectedToolDetail(null)}
                className="linear-btn-secondary px-4 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
