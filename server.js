const WebSocket = require("ws");

const wss = new WebSocket.Server({ port: 3000 });
console.log("Signaling server running on port 3000");

// room -> Set(sockets)
const rooms = new Map();

function joinRoom(ws, room) {
  ws._room = room;
  if (!rooms.has(room)) rooms.set(room, new Set());
  rooms.get(room).add(ws);
}

function leaveRoom(ws) {
  const room = ws._room;
  if (!room) return;
  const set = rooms.get(room);
  if (set) {
    set.delete(ws);
    if (set.size === 0) rooms.delete(room);
  }
  ws._room = null;
}

wss.on("connection", (ws) => {
  ws.on("message", (msg) => {
    let data;
    try {
      data = JSON.parse(msg.toString());
    } catch (e) {
      return;
    }

    if (data.type === "join" && data.room) {
      leaveRoom(ws);
      joinRoom(ws, data.room);
      return;
    }

    const room = data.room || ws._room;
    if (!room) return;

    // ابعث للآخرين داخل نفس الغرفة
    const set = rooms.get(room);
    if (!set) return;

    for (const other of set) {
      if (other !== ws && other.readyState === WebSocket.OPEN) {
        other.send(JSON.stringify({ ...data, room }));
      }
    }
  });

  ws.on("close", () => leaveRoom(ws));
});
