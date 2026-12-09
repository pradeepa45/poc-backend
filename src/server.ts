
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import monitoringRoutes from "./routes/monitoring.routes";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ status: "OK" });
});

app.use("/api/v1", monitoringRoutes);

app.listen(PORT, () => {
  console.log(`Monitoring API running on port ${PORT}`);
});
