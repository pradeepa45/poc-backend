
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

  const requestedPoints = Number(req.query.points ?? 50000);
  const requestedMaxPoints = Number(req.query.maxPoints ?? 1000);

  const allowedMetrics = ["cpu", "memory", "disk", "network"];

  if (
    typeof metric !== "string" ||
    !allowedMetrics.includes(metric)
  ) {
    return res.status(400).json({
      message: "Invalid metric",
    });
  }

  if (
    typeof hostId !== "string" ||
    !getHosts().some((host) => host.id === hostId)
  ) {
    return res.status(400).json({
      message: "Invalid hostId",
    });
  }

  if (
    !Number.isInteger(requestedPoints) ||
    requestedPoints < 1 ||
    requestedPoints > 50000
  ) {
    return res.status(400).json({
      message: "Points must be between 1 and 50000",
    });
  }

  if (
    !Number.isInteger(requestedMaxPoints) ||
    requestedMaxPoints < 1 ||
    requestedMaxPoints > 2000
  ) {
    return res.status(400).json({
      message: "maxPoints must be between 1 and 2000",
    });
  }

  const startedAt = Date.now();

  const data = generateHistoricalMetrics(
    metric as "cpu" | "memory" | "disk" | "network",
    requestedPoints,
    requestedMaxPoints
  );

  const processingTimeMs = Date.now() - startedAt;

  return res.json({
    hostId,
    metric,
    requestedPoints,
    returnedPoints: data.length,
    aggregation: "min-max-average",
    processingTimeMs,
    data,
  });
});


export default router;
