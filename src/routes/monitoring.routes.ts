
import { Router } from "express";
import {
  getHosts,
  getLatestMetrics,
  generateHistoricalMetrics
} from "../services/monitoringSimulator";

const router = Router();

router.get("/hosts", (_req, res) => {
  res.json({
    total: getHosts().length,
    data: getHosts(),
  });
});

router.get("/metrics/latest", (_req, res) => {
  res.json({
    total: getLatestMetrics().length,
    data: getLatestMetrics(),
  });
});


router.get("/metrics/query", (req, res) => {
  const metric = req.query.metric;
  const hostId = req.query.hostId;

  const points = Number(req.query.points ?? 50000);
  const maxPoints = Number(req.query.maxPoints ?? 500);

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
    maxPoints > 2000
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
  console.log("requested historical metrics", {
    from: new Date(from).toISOString(),
    to: new Date(to).toISOString(),
    durationMinutes: (to - from) / 60000,
    points,
})

  const data = generateHistoricalMetrics(
    metric as "cpu" | "memory" | "disk" | "network",
    points,
    maxPoints,
    from,
    to
  );

  console.log("Generated historical metrics", {
    first: data[0]?.timestamp,
    last: data[data.length - 1]?.timestamp,
    returnedPoints: data.length,
  })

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


export default router;
