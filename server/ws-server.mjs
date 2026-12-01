/**
 * Gheychi realtime server — WebSocket endpoint for the Android app.
 *
 * Run:  npm run ws        (ws://localhost:8787)
 *
 * Protocol (JSON text frames):
 *   →  {"type":"subscribe","branchId":"b1"}
 *   →  {"type":"ping"}
 *   ←  {"type":"welcome","shop":"قیچی","time":...}
 *   ←  {"type":"booking.created"|"booking.updated"|"booking.canceled", payload}
 *   ←  {"type":"pong"}
 */
import { WebSocketServer } from "ws";

const PORT = process.env.WS_PORT ? Number(process.env.WS_PORT) : 8787;
const wss = new WebSocketServer({ port: PORT });

function broadcast(msg) {
  const data = JSON.stringify(msg);
  for (const client of wss.clients) {
    if (client.readyState === 1) client.send(data);
  }
}

wss.on("connection", (ws) => {
  ws.send(JSON.stringify({ type: "welcome", shop: "قیچی", time: Date.now() }));

  ws.on("message", (raw) => {
    let msg;
    try {
      msg = JSON.parse(String(raw));
    } catch {
      return ws.send(JSON.stringify({ type: "error", error: "invalid json" }));
    }

    if (msg.type === "ping") return ws.send(JSON.stringify({ type: "pong", time: Date.now() }));
    if (msg.type === "subscribe") {
      ws.branchId = msg.branchId ?? "b1";
      return ws.send(JSON.stringify({ type: "subscribed", branchId: ws.branchId }));
    }
  });

  ws.on("error", () => {});
});

/* Demo traffic: a booking event every 45s so the Android app shows live updates out of the box. */
const demo = [
  { type: "booking.created", code: "GH-2201", customerName: "مهمان جدید", serviceName: "فید (Fade)", startMin: 17 * 60 },
  { type: "booking.updated", code: "GH-2043", status: "IN_CHAIR", customerName: "علی قنبری" },
  { type: "booking.canceled", code: "GH-2045", customerName: "سجاد نوروزی" }
];
let demoIdx = 0;
setInterval(() => {
  broadcast({ ...demo[demoIdx % demo.length], time: Date.now() });
  demoIdx += 1;
}, 45_000);

console.log(`[gheychi-ws] WebSocket server on ws://localhost:${PORT}`);
