import { ToolHealthStatus, ToolHealthMetric } from '../types';

/**
 * Classifies tool health status based on round-trip latency in ms
 * Thresholds:
 * - Standby: <= 0 or marked standby -> 'standby'
 * - Healthy: < 50ms -> 'healthy'
 * - Degraded: 50ms <= latency < 150ms -> 'degraded'
 * - Critical: >= 150ms -> 'critical'
 */
export function classifyHealthStatus(latencyMs: number, isStandby: boolean = false): ToolHealthStatus {
  if (isStandby) return 'standby';
  if (latencyMs <= 0) return 'standby';
  if (latencyMs < 50) return 'healthy';
  if (latencyMs < 150) return 'degraded';
  return 'critical';
}

export function calculateAverageLatency(metrics: ToolHealthMetric[]): number {
  const active = metrics.filter(m => m.status !== 'standby' && m.latencyMs > 0);
  if (active.length === 0) return 0;
  const sum = active.reduce((acc, m) => acc + m.latencyMs, 0);
  return Math.round((sum / active.length) * 10) / 10;
}

export function getHealthColorIndicators(status: ToolHealthStatus) {
  switch (status) {
    case 'healthy':
      return {
        badgeClass: 'bg-emerald-950/90 text-emerald-300 border-emerald-700/80',
        dotClass: 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]',
        textClass: 'text-emerald-400',
        label: '健康 / 极速响应'
      };
    case 'degraded':
      return {
        badgeClass: 'bg-amber-950/90 text-amber-300 border-amber-700/80',
        dotClass: 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.8)]',
        textClass: 'text-amber-400',
        label: '轻度劣化 / 排队中'
      };
    case 'critical':
      return {
        badgeClass: 'bg-rose-950/90 text-rose-300 border-rose-700/80',
        dotClass: 'bg-rose-400 shadow-[0_0_8px_rgba(244,63,94,0.8)] animate-pulse',
        textClass: 'text-rose-400',
        label: '严重告警 / 跨区高延迟'
      };
    case 'standby':
      return {
        badgeClass: 'bg-indigo-950/90 text-indigo-300 border-indigo-700/80',
        dotClass: 'bg-indigo-400/80',
        textClass: 'text-indigo-400',
        label: '闲时节能 / 缩容到零'
      };
  }
}
