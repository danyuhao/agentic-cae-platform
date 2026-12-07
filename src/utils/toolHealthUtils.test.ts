import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyHealthStatus, calculateAverageLatency, getHealthColorIndicators } from './toolHealthUtils';

test('classifyHealthStatus correctly categorizes latencies into color-coded health indicators', () => {
  // Healthy (< 50ms)
  assert.equal(classifyHealthStatus(4), 'healthy');
  assert.equal(classifyHealthStatus(18), 'healthy');
  assert.equal(classifyHealthStatus(49), 'healthy');

  // Degraded (50ms - 149ms)
  assert.equal(classifyHealthStatus(50), 'degraded');
  assert.equal(classifyHealthStatus(82), 'degraded');
  assert.equal(classifyHealthStatus(149), 'degraded');

  // Critical (>= 150ms)
  assert.equal(classifyHealthStatus(150), 'critical');
  assert.equal(classifyHealthStatus(184), 'critical');
  assert.equal(classifyHealthStatus(999), 'critical');

  // Standby (<= 0ms or explicit standby flag)
  assert.equal(classifyHealthStatus(0), 'standby');
  assert.equal(classifyHealthStatus(20, true), 'standby');
});

test('calculateAverageLatency computes accurate mean latency excluding standby instances', () => {
  const sampleMetrics = [
    { toolId: 'tool-1', latencyMs: 10, status: 'healthy' } as any,
    { toolId: 'tool-2', latencyMs: 30, status: 'healthy' } as any,
    { toolId: 'tool-3', latencyMs: 80, status: 'degraded' } as any,
    { toolId: 'tool-4', latencyMs: 0, status: 'standby' } as any
  ];

  // (10 + 30 + 80) / 3 = 40.0
  const avg = calculateAverageLatency(sampleMetrics);
  assert.equal(avg, 40);
});

test('getHealthColorIndicators returns corresponding color badges and dots', () => {
  const healthy = getHealthColorIndicators('healthy');
  assert.match(healthy.badgeClass, /emerald/);
  assert.match(healthy.dotClass, /emerald/);

  const degraded = getHealthColorIndicators('degraded');
  assert.match(degraded.badgeClass, /amber/);
  assert.match(degraded.dotClass, /amber/);

  const critical = getHealthColorIndicators('critical');
  assert.match(critical.badgeClass, /rose/);
  assert.match(critical.dotClass, /rose/);

  const standby = getHealthColorIndicators('standby');
  assert.match(standby.badgeClass, /indigo/);
  assert.match(standby.dotClass, /indigo/);
});
