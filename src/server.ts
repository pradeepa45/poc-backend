
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { createServer } from "node:http";
import { Server } from "socket.io";

import monitoringRoutes from "./routes/monitoring.routes";
import { generateMetricBatch } from "./services/monitoringSimulator";

dotenv.config();

const app = express();
const httpServer = createServer(app);

const PORT = Number(process.env.PORT) || 5000;

app.use(cors());
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ status: "OK" });
});

app.use("/api/v1", monitoringRoutes);

// Initialize Socket.IO
const io = new Server(httpServer, {
  cors: {
    origin: "*", // Restrict this to the frontend origin later
    methods: ["GET", "POST"],
  },
});

let sequenceNumber = 0;

// Handle client connections
io.on("connection", (socket) => {
  console.log(`Client connected: ${socket.id}`);

  socket.emit("stream:status", {
    status: "connected",
    message: "Live monitoring stream started",
  });

  socket.on("disconnect", (reason) => {
    console.log(`Client disconnected: ${reason}`);
  });
});

// Generate and broadcast metrics every second
setInterval(() => {
  const metrics = generateMetricBatch();

  sequenceNumber++;

  io.emit("metrics:batch", {
    sequence: sequenceNumber,
    timestamp: new Date().toISOString(),
    total: metrics.length,
    data: metrics,
  });

  console.log(
    `Batch ${sequenceNumber} emitted: ${metrics.length} metrics`
  );
}, 1000);

httpServer.listen(PORT, () => {
  console.log(`Monitoring API running on port ${PORT}`);
  console.log(`WebSocket server running on port ${PORT}`);
});
