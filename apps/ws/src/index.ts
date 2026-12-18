import { WebSocketServer, WebSocket } from "ws";
import { GameManager } from "./GameManager.js";
import { connectDb } from "./config/ConnectDb.js";
import jwt from "jsonwebtoken";

const SECRET = process.env.JWT_SECRET;
if (!SECRET) throw new Error("JWT_SECRET is not configured");

function checkUser(token: string): string | null {
  try {
    const decoded = jwt.verify(token, SECRET);
    if (typeof decoded === "string" || typeof decoded.sub !== "string") return null;
    return decoded.sub;
  } catch {
    return null;
  }
}

async function connect() {
  await connectDb();

  const port = Number(process.env.PORT ?? 8080);
  const wss = new WebSocketServer({ port, host: "0.0.0.0" });
  const gameManager = new GameManager();

  // Detect dead connections and keep active WebSocket sessions healthy behind
  // Render's proxy. A missing pong means the peer is no longer reachable.
  const heartbeat = setInterval(() => {
    for (const client of wss.clients) {
      if (client.readyState !== WebSocket.OPEN) continue;
      if ((client as WebSocket & { isAlive?: boolean }).isAlive === false) {
        client.terminate();
        continue;
      }
      (client as WebSocket & { isAlive?: boolean }).isAlive = false;
      client.ping();
    }
  }, 25000);

  wss.on("close", () => clearInterval(heartbeat));
  wss.on("error", (error) => console.error("WebSocket server error:", error));

  wss.on("connection", (ws, request) => {
    const url = request.url;
    if (!url) {
      ws.close(1008, "Missing request URL");
      return;
    }

    const token = new URL(url, "http://localhost").searchParams.get("token") || "";
    const userId = checkUser(token);
    if (!userId) {
      console.warn("Rejected WebSocket connection: invalid or expired token");
      ws.close(1008, "Invalid authentication token");
      return;
    }

    const socket = ws as WebSocket & { isAlive?: boolean };
    socket.isAlive = true;
    ws.on("pong", () => {
      socket.isAlive = true;
    });
    ws.on("error", (error) => {
      console.error("WebSocket client error:", error);
    });
    ws.on("close", (code, reason) => {
      console.info("WebSocket client closed:", code, reason.toString());
      gameManager.removeUser(ws);
    });

    console.info("Authenticated WebSocket client connected");
    gameManager.addUser(ws, userId);
  });

  console.log(`Chess WebSocket server listening on port ${port}`);
}

connect().catch((err) => {
  console.error("Failed to start WebSocket server:", err);
  process.exit(1);
});
