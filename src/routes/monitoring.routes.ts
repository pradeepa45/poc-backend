
import { Router } from "express";
import {
  getHosts,
  getLatestMetrics,
  generateHistoricalMetrics,
  generateRawHistoricalMetrics
} from "../services/monitoringSimulator";

const router = Router();


router.get("/hosts", (req, res) => {
  const allHosts = getHosts();

  // Read query parameters
  const page = Math.max(1, Number(req.query.page) || 1);

  const requestedLimit = Number(req.query.limit) || 10;
  const limit = Math.min(100, Math.max(1, requestedLimit));

  const search = String(req.query.search ?? "")
    .trim()
    .toLowerCase();

  const operatingSystem = String(
    req.query.operatingSystem ?? ""
  ).trim().toLowerCase();

  const environment = String(
    req.query.environment ?? ""
  ).trim().toLowerCase();

  // Apply filters
  const filteredHosts = allHosts.filter((host) => {
    const matchesSearch =
      !search ||
      host.name.toLowerCase().includes(search) ||
      host.id.toLowerCase().includes(search);

    const matchesOS =
      !operatingSystem ||
      host.operatingSystem.toLowerCase() === operatingSystem;

    const matchesEnvironment =
      !environment ||
      host.environment.toLowerCase() === environment;

    return (
      matchesSearch &&
      matchesOS &&
      matchesEnvironment
    );
  });

  // Apply pagination AFTER filtering
  const total = filteredHosts.length;
  const totalPages = Math.ceil(total / limit);
  const startIndex = (page - 1) * limit;

  const data = filteredHosts.slice(
    startIndex,
    startIndex + limit
  );

  res.json({
    total,
    page,
    limit,
    totalPages,
    data,
  });
});


router.get("/dashboard/summary", (_req, res) => {
  const hosts = getHosts();
  const metrics = getLatestMetrics();

  const getAverage = (metric: string) => {
    const values = metrics
      .filter((item) => item.metric === metric)
      .map((item) => item.value);

    if (values.length === 0) return 0;

    return Number(
      (values.reduce((sum, value) => sum + value, 0) /
        values.length).toFixed(2)
    );
  };

  const activeHostIds = new Set(
    metrics.map((item) => item.hostId)
  );

  res.json({
    totalHosts: hosts.length,
    activeHosts: activeHostIds.size,
    averageCpu: getAverage("cpu"),
    averageMemory: getAverage("memory"),
    averageDisk: getAverage("disk"),
    averageNetwork: getAverage("network"),
    timestamp: new Date().toISOString(),
  });
});

router.get("/metrics/latest", (_req, res) => {
  const metrics = getLatestMetrics();

  res.json({
    total: metrics.length,
    data: metrics,
  });
});


router.get("/metrics/query", (req, res) => {
  const metric = req.query.metric;
  const hostId = req.query.hostId;

  const points = Number(req.query.points ?? 50000);
  const maxPoints = Number(req.query.maxPoints ?? 10000);

  const from = Date.parse(String(req.query.from ?? ""));
  const to = Date.parse(String(req.query.to ?? ""));

  const allowedMetrics = ["cpu", "memory", "disk", "network"];

  if (
    typeof metric !== "string" ||
    !allowedMetrics.includes(metric)
  ) {
    return res.status(400).json({ message: "Invalid metric" });
  }

  if (
    typeof hostId !== "string" ||
    !getHosts().some((host) => host.id === hostId)
  ) {
    return res.status(400).json({ message: "Invalid hostId" });
  }

  if (!Number.isInteger(points) || points < 1 ) {
    return res.status(400).json({ message: "Invalid points value" });
  }

  if (
    !Number.isInteger(maxPoints) ||
    maxPoints < 1 ||
    maxPoints > 20000
  ) {
    return res.status(400).json({ message: "Invalid maxPoints value" });
  }

  if (!Number.isFinite(from) || !Number.isFinite(to) || from >= to) {
    return res.status(400).json({
      message: "Valid from and to timestamps are required",
    });
  }

  const MAX_RANGE = 7 * 24 * 60 * 60 * 1000;

  if (to - from > MAX_RANGE) {
    return res.status(400).json({
      message: "Maximum supported time range is 7 days",
    });
  }

  const startedAt = Date.now();
//   console.log("requested historical metrics", {
//     from: new Date(from).toISOString(),
//     to: new Date(to).toISOString(),
//     durationMinutes: (to - from) / 60000,
//     points,
// })

  const data = generateHistoricalMetrics(
    metric as "cpu" | "memory" | "disk" | "network",
    points,
    maxPoints,
    from,
    to,
    hostId
  );

  // console.log("Generated historical metrics", {
  //   first: data[0]?.timestamp,
  //   last: data[data.length - 1]?.timestamp,
  //   returnedPoints: data.length,
  // })

  return res.json({
    hostId,
    metric,
    from: new Date(from).toISOString(),
    to: new Date(to).toISOString(),
    requestedPoints: points,
    returnedPoints: data.length,
    aggregation: "min-max-average",
    processingTimeMs: Date.now() - startedAt,
    data,
  });
});

router.get("/metrics/benchmark", (req, res) => {
  const metric = String(req.query.metric ?? "cpu");
  const hostId = String(req.query.hostId ?? "server-001");

  const points = Number(req.query.points ?? 50000);

  const from = Date.parse(String(req.query.from ?? ""));
  const to = Date.parse(String(req.query.to ?? ""));

  const allowedMetrics = ["cpu", "memory", "disk", "network"];

  if (!allowedMetrics.includes(metric)) {
    return res.status(400).json({ message: "Invalid metric" });
  }

  if (!getHosts().some((host) => host.id === hostId)) {
    return res.status(400).json({ message: "Invalid hostId" });
  }

  if (!Number.isInteger(points) || points < 1 || points > 50000) {
    return res.status(400).json({ message: "Points must be between 1 and 50000" });
  }

  if (!Number.isFinite(from) || !Number.isFinite(to) || from >= to) {
    return res.status(400).json({ message: "Valid from and to timestamps are required" });
  }

  const startedAt = Date.now();

  const data = generateRawHistoricalMetrics(
    metric as "cpu" | "memory" | "disk" | "network",
    points,
    from,
    to,
    hostId
  );

  return res.json({
    hostId,
    metric,
    requestedPoints: points,
    returnedPoints: data.length,
    generationTimeMs: Date.now() - startedAt,
    data,
  });
});

export default router;
