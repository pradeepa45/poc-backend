# poc-backend

poc-backend/
    src/
      services/
        monitoringSimulator.ts
      routes/
        monitoring.routes.ts
      types/
      server.ts
    package.json
    tsconfig.json

## Scenario 1 – Initial data loading

- React calls REST API.
- Backend returns 500 existing problems.
- React displays the initial snapshot.
- No WebSocket events are needed to populate the initial list.

## Scenario 2 – Large incoming batches

- Generate 500–1,000 events.
- Send events in batches.
- React buffers incoming events.
- Update state every 500 ms.
- Use unique IDs to prevent duplicate records.
- Use virtualization to render only visible rows.

## Scenario 3 – Existing problem updates
- Problem 1001 changes from Warning to High.
- Update its existing record.
- Don't append another row.
- Update severity counts.

## Scenario 4 – Problem resolution
- Problem 1001 becomes resolved.
- Update its status.
- Remove it from the active-problems view or move it to resolved history.
- Update dashboard counts.

## Scenario 5 – WebSocket disconnect

- Disconnect the socket deliberately.
- Continue generating backend events.
- React displays Disconnected.
- Events are retained by the backend.
- Reconnect the socket.
- Recover missed events.
- Verify no duplicates or stale records.

## Scenario 6 – Out-of-order and duplicate events
- Send the same event twice.
- Send an older version after a newer version.
- Ignore duplicate event IDs.
- Reject stale record versions.
- Preserve the latest state.

[X] Node.js simulator generating metrics for 50–100 hosts

[-] REST API for dashboard summary and latest metrics

[-] Historical metrics API with time range and aggregation

[ ] Paginated host inventory and alerts APIs

[X] Socket.IO streaming with configurable event volume

[x] React dashboard with CPU, memory, disk and network charts

[x] Buffering and batched chart updates

[x] Large-data demonstration with 50,000-point input

[ ] Connection drop, reconnection and missed-event recovery

[-] Demonstrate filtering, zooming and changing chart time ranges

## routes

http://localhost:5555/api/v1/metrics/latest - Latest metrics

http://localhost:5555/api/v1/hosts - Hosts list

## CPU metric data model

{
  "hostId": "server-001",
  "hostName": "Linux-App-01",
  "metric": "cpu",
  "value": 78.5,
  "unit": "%",
  "timestamp": "2026-12-09T17:00:00.000Z"
}