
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
