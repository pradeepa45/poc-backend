
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { createServer } from "node:http";
import { Server } from "socket.io";
import { randomUUID } from "node:crypto";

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

const io = new Server(httpServer, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
});

// Sequence tracking
let sequenceNumber = 0;
const streamId = randomUUID(); // Unique identifier for this stream instance

// Retain the last 120 batches (approximately 2 minutes)
const MAX_HISTORY = 120;

interface MetricBatch {
  streamId: string;
  sequence: number;
  timestamp: string;
  total: number;
  data: ReturnType<typeof generateMetricBatch>;
}

const batchHistory: MetricBatch[] = [];

// Handle client connections
io.on("connection", (socket) => {
  console.log(`Client connected: ${socket.id}`);

  socket.emit("stream:status", {
    status: "connected",
    message: "Live monitoring stream started",
  });

  // Client requests missed batches after reconnecting
socket.on(
  "stream:resume",
  (payload: {
    lastSequence?: number;
    streamId?: string;
  } = {}) => {
    const clientStreamId = payload.streamId;
    const lastSequence = payload.lastSequence;

    if (
      typeof lastSequence !== "number" ||
      !Number.isSafeInteger(lastSequence) ||
      lastSequence < 0
    ) {
      return;
    }

    // Different stream means backend restarted.
    if (clientStreamId !== streamId) {
      console.log("New backend session detected. Sending resync-required event.");
      socket.emit("stream:resync-required", {
        oldestSequence: batchHistory[0]?.sequence,
        latestSequence: sequenceNumber,
        streamId,
        message: "Backend restarted. Starting a new stream.",
      });

      return;
    }
  })

  socket.on("disconnect", (reason) => {
    console.log(`Client disconnected: ${reason}`);
  });
});

// Generate and broadcast metrics every second
setInterval(() => {
  const metrics = generateMetricBatch();

  sequenceNumber++;

  const batch: MetricBatch = {
    streamId,
    sequence: sequenceNumber,
    timestamp: new Date().toISOString(),
    total: metrics.length,
    data: metrics,
  };

  // Store batch for recovery
  batchHistory.push(batch);

  // Remove oldest batches when buffer is full
  if (batchHistory.length > MAX_HISTORY) {
    batchHistory.shift();
  }

  // Broadcast to all connected clients
  io.emit("metrics:batch", batch);

  console.log(
    `Batch ${sequenceNumber} emitted: ${metrics.length} metrics`
  );
}, 1000);

httpServer.listen(PORT, '0.0.0.0', () => {
  console.log(`Monitoring API running on port ${PORT}`);
  console.log(`WebSocket server running on port ${PORT}`);
});
