
export type MetricType = "cpu" | "memory" | "disk" | "network";

export interface MetricPoint {
  hostId: string;
  hostName: string;
  metric: MetricType;
  value: number;
  unit: string;
  timestamp: string;
}

export interface Host {
  id: string;
  name: string;
  operatingSystem: "Linux" | "Windows";
  environment: "Production" | "Staging" | "Development";
}
