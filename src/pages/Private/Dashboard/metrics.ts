import type { MonitorAnalytics } from '@/api/contracts';

type Counts = Pick<MonitorAnalytics, 'totalChecks' | 'successfulChecks'>;
export function uptime(counts: Counts) {
  return counts.totalChecks
    ? (100 * counts.successfulChecks) / counts.totalChecks
    : null;
}
export function aggregate(series: MonitorAnalytics[]) {
  let totalChecks = 0,
    successfulChecks = 0,
    latencySum = 0,
    latencyWeight = 0;
  const buckets: (Counts & { start: string })[] = [];
  for (const item of series) {
    totalChecks += item.totalChecks;
    successfulChecks += item.successfulChecks;
    if (item.averageLatencyMs != null) {
      latencySum += item.averageLatencyMs * item.successfulChecks;
      latencyWeight += item.successfulChecks;
    }
    item.buckets.forEach((bucket, index) => {
      const point = (buckets[index] ??= {
        start: bucket.start,
        totalChecks: 0,
        successfulChecks: 0,
      });
      point.totalChecks += bucket.totalChecks;
      point.successfulChecks += bucket.successfulChecks;
    });
  }
  return {
    uptime: uptime({ totalChecks, successfulChecks }),
    latency: latencyWeight ? latencySum / latencyWeight : null,
    points: buckets.map((b) => ({ start: b.start, value: uptime(b) })),
  };
}
