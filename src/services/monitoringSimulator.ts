
import type {
  Host,
  MetricPoint,
  MetricType,
} from "../types/monitoring";

const METRICS: MetricType[] = [
  "cpu",
  "memory",
  "disk",
  "network",
];

const HOST_COUNT = 100;

const hosts: Host[] = Array.from(
  { length: HOST_COUNT },
  (_, index) => ({
    id: `server-${String(index + 1).padStart(3, "0")}`,
    name: `Infrastructure-Server-${index + 1}`,
    operatingSystem: index % 2 === 0 ? "Linux" : "Windows",
    environment:
      index % 3 === 0
        ? "Production"
        : index % 3 === 1
          ? "Staging"
          : "Development",
  })
);

function generateValue(metric: MetricType): number {
  switch (metric) {
    case "cpu":
      return Number((20 + Math.random() * 70).toFixed(2));

    case "memory":
      return Number((30 + Math.random() * 60).toFixed(2));

    case "disk":
      return Number((40 + Math.random() * 50).toFixed(2));

    case "network":
      return Number((10 + Math.random() * 190).toFixed(2));
  }
}

function getUnit(metric: MetricType): string {
  return metric === "network" ? "Mbps" : "%";
}

export function generateMetricBatch(): MetricPoint[] {
  const timestamp = new Date().toISOString();

  return hosts.flatMap((host) =>
    METRICS.map((metric) => ({
      hostId: host.id,
      hostName: host.name,
      metric,
      value: generateValue(metric),
      unit: getUnit(metric),
      timestamp,
    }))
  );
}

export function getHosts(): Host[] {
  return hosts;
}

export function getLatestMetrics(): MetricPoint[] {
  return generateMetricBatch();
}

export interface HistoricalMetricPoint {
  timestamp: string;
  value: number;
}

export interface AggregatedMetricPoint {
  timestamp: string;
  min: number;
  max: number;
  avg: number;
}


function generateHistoricalValue(
  metric: MetricType,
  timestamp: number,
  hostId: string
): number {
  const minute = timestamp / 60000;
  const hour = timestamp / 3600000;
  const day = timestamp / 86400000;

  // Different patterns at different time scales
  const dailyPattern = Math.sin(day * 2 * Math.PI) * 10;
  const hourlyPattern = Math.sin(hour * 2 * Math.PI * 3) * 7;
  const shortPattern = Math.sin(minute * 2 * Math.PI / 8) * 5;

  // Deterministic variation: same timestamp gives same noise
  const noise =
    Math.sin(timestamp / 17000) * 2 +
    Math.cos(timestamp / 31000) * 2;

  // Occasional CPU or network spikes
  const spikeCycle = Math.floor(timestamp / 60000) % 37;
  const spike = spikeCycle === 0 ? 20 : 0;

  let hostHash = 2166136261;
  for (const character of `${hostId}:${metric}`) {
    hostHash = Math.imul(hostHash ^ character.charCodeAt(0), 16777619);
  }
  const hostOffset =
    (((hostHash >>> 0) / 0xffffffff) - 0.5) *
    (metric === "network" ? 40 : 16);

  let value: number;

  switch (metric) {
    case "cpu":
      value = 45 + dailyPattern + hourlyPattern +
        shortPattern + noise + spike + hostOffset;
      break;

    case "memory":
      value = 55 + dailyPattern * 0.3 +
        hourlyPattern * 0.4 + noise + hostOffset;
      break;

    case "disk":
      value = 65 + dailyPattern * 0.1 +
        shortPattern * 0.2 + noise * 0.2 + hostOffset;
      break;

    case "network":
      value = 100 + dailyPattern * 3 +
        hourlyPattern * 4 + shortPattern * 3 +
        noise * 3 + spike * 2 + hostOffset;
      break;
  }

  return Number(
    Math.max(0, Math.min(metric === "network" ? 500 : 100, value))
      .toFixed(2)
  );
}


export function generateRawHistoricalMetrics(
  metric: MetricType,
  points: number,
  from: number,
  to: number,
  hostId: string
): HistoricalMetricPoint[] {
  return Array.from({ length: points }, (_, index) => {
    const progress =
      points === 1 ? 0 : index / (points - 1);

    const timestamp =
      from + progress * (to - from);

    return {
      timestamp: new Date(timestamp).toISOString(),
      value: generateHistoricalValue(metric, timestamp, hostId),
    };
  });
}

export function generateHistoricalMetrics(
  metric: MetricType,
  points: number,
  maxPoints: number,
  from: number,
  to: number,
  hostId: string
): AggregatedMetricPoint[] {
  const rawData = generateRawHistoricalMetrics(
    metric,
    points,
    from,
    to,
    hostId
  );

const MIN_BUCKETS = 100;
const MAX_BUCKETS = 20000;

const bucketCount = Math.min(
  points,
  Math.max(MIN_BUCKETS, Math.min(maxPoints, MAX_BUCKETS))
);  const aggregated: AggregatedMetricPoint[] = [];

  for (let i = 0; i < bucketCount; i++) {
    const start = Math.floor((i * points) / bucketCount);
    const end = Math.floor(((i + 1) * points) / bucketCount);

    const bucket = rawData.slice(start, end);
    const values = bucket.map((point) => point.value);

    const min = Math.min(...values);
    const max = Math.max(...values);

    const avg =
      values.reduce((sum, value) => sum + value, 0) /
      values.length;

    aggregated.push({
      timestamp: bucket[bucket.length - 1].timestamp,
      min: Number(min.toFixed(2)),
      max: Number(max.toFixed(2)),
      avg: Number(avg.toFixed(2)),
    });
  }

  return aggregated;
}


