const http = require("node:http");
const { WebSocketServer, WebSocket } = require("ws");
const crypto = require("node:crypto");

const PORT = Number(process.env.PORT || 8080);
const ROOM_TTL_MS = 5 * 60 * 1000;
const rooms = new Map();
const attempts = new Map();

const server = http.createServer((req, res) => {
  const pathname = new URL(req.url, "http://localhost").pathname;
  if (pathname === "/health") {
    res.writeHead(200, { "content-type": "application/json", "access-control-allow-origin": "*" });
    return res.end(JSON.stringify({ ok: true, service: "airdrop-signaling" }));
  }
  res.writeHead(404);
  res.end("Not found");
});
const wss = new WebSocketServer({ server, maxPayload: 16 * 1024 });

function send(ws, type, data = {}) {
  if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type, ...data }));
}
function randomCode() {
  return String(crypto.randomInt(0, 1000000)).padStart(6, "0");
}
function rateLimit(ip) {
  const now = Date.now();
  const recent = (attempts.get(ip) || []).filter(t => now - t < 60_000);
  if (recent.length >= 20) return false;
  recent.push(now);
  attempts.set(ip, recent);
  return true;
}
function removeRoom(room) {
  if (!room) return;
  rooms.delete(room.code);
  for (const peer of [room.sender, room.receiver]) {
    if (peer && peer.readyState === WebSocket.OPEN) send(peer, "room_closed");
  }
}
setInterval(() => {
  const now = Date.now();
  for (const room of rooms.values()) if (room.expiresAt < now) removeRoom(room);
  for (const [ip, times] of attempts) {
    const recent = times.filter(t => now - t < 60_000);
    if (recent.length) attempts.set(ip, recent); else attempts.delete(ip);
  }
}, 15_000).unref();

wss.on("connection", (ws, req) => {
  const ip = req.headers["x-forwarded-for"]?.split(",")[0]?.trim() || req.socket.remoteAddress || "unknown";
  let room = null;
  let role = null;
  if (!rateLimit(ip)) {
    send(ws, "error", { message: "Too many attempts. Wait one minute and try again." });
    ws.close(1008, "Rate limited");
    return;
  }

  ws.on("message", raw => {
    let message;
    try { message = JSON.parse(raw.toString()); } catch { return send(ws, "error", { message: "Invalid message." }); }
    if (message.type === "create") {
      if (room) return send(ws, "error", { message: "This connection already has a room." });
      let code;
      do { code = randomCode(); } while (rooms.has(code));
      room = { code, sender: ws, receiver: null, expiresAt: Date.now() + ROOM_TTL_MS };
      role = "sender";
      rooms.set(code, room);
      send(ws, "created", { code, expiresIn: ROOM_TTL_MS });
      return;
    }
    if (message.type === "join") {
      const code = String(message.code || "");
      const found = rooms.get(code);
      if (!/^\\d{6}$/.test(code) || !found || found.receiver || found.expiresAt < Date.now()) {
        return send(ws, "error", { message: "Code is invalid, expired, or already used." });
      }
      room = found;
      role = "receiver";
      room.receiver = ws;
      send(ws, "joined");
      send(room.sender, "peer_joined");
      return;
    }
    if (message.type === "signal") {
      if (!room || !role || !room.receiver) return send(ws, "error", { message: "No paired device." });
      const target = role === "sender" ? room.receiver : room.sender;
      if (!["offer", "answer", "ice"].includes(message.signalType)) return;
      send(target, "signal", { signalType: message.signalType, data: message.data });
      return;
    }
    if (message.type === "close") removeRoom(room);
  });

  ws.on("close", () => {
    if (!room) return;
    if (room.sender === ws) removeRoom(room);
    else if (room.receiver === ws) {
      room.receiver = null;
      send(room.sender, "peer_left");
    }
  });
});

server.listen(PORT, "0.0.0.0", () => console.log("AirDrop signaling listening on " + PORT));
