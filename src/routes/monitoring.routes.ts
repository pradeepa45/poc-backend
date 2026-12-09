
import { Router } from "express";
import {
  getHosts,
  getLatestMetrics,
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

export default router;
