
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

export function generateHistoricalMetrics(
  metric: MetricType,
  points: number,
  maxPoints: number
): AggregatedMetricPoint[] {
  const now = Date.now();

  // Generate the raw historical dataset
  const rawData: HistoricalMetricPoint[] = Array.from(
    { length: points },
    (_, index) => {
      const timestamp = new Date(
        now - (points - index) * 1000
      ).toISOString();

      const baseline =
        metric === "network" ? 100 : 55;

      const variation = Math.sin(index / 30) * 15;
      const noise = Math.random() * 10;

      // Introduce occasional spikes
      const spike =
        index % 997 === 0
          ? metric === "network" ? 100 : 35
          : 0;

      const value = Math.max(
        0,
        Number((baseline + variation + noise + spike).toFixed(2))
      );

      return { timestamp, value };
    }
  );

  // Aggregate raw points into buckets
  const bucketSize = Math.ceil(points / maxPoints);
  const aggregated: AggregatedMetricPoint[] = [];

  for (let i = 0; i < rawData.length; i += bucketSize) {
    const bucket = rawData.slice(i, i + bucketSize);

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

