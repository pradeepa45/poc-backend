
import { io } from "socket.io-client";

const socket = io(`http://localhost:${process.env.PORT || 5555}`);

socket.on("connect", () => {
  console.log("Connected to monitoring server!");
});

socket.on("stream:status", (data) => {
  console.log("Stream status:", data);
});

socket.on("metrics:batch", (batch) => {
  console.log(
    `Received batch ${batch.sequence}: ${batch.total} metrics`
  );

  console.log("Sample metric:", batch.data[0]);
});
socket.on("disconnect", (reason) => {
  console.log("Disconnected:", reason);
});
