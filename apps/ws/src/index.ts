import { WebSocketServer } from "ws";
import { GameManager } from "./GameManager.js";
import { connectDb } from "./config/ConnectDb.js";
import jwt from "jsonwebtoken";

const SECRET = process.env.JWT_SECRET;
if (!SECRET) throw new Error("JWT_SECRET is not configured");

function checkUser(token: string): string | null {
  try {
    const decoded = jwt.verify(token, SECRET!);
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

  wss.on("connection", (ws, request) => {
    const url = request.url;
    if (!url) {
      ws.close(1008, "Missing request URL");
      return;
    }

    const token = new URL(url, "http://localhost").searchParams.get("token") || "";
    const userId = checkUser(token);
    if (!userId) {
      ws.close(1008, "Invalid authentication token");
      return;
    }

    console.log("WebSocket user connected");
    gameManager.addUser(ws, userId);
    ws.on("close", (code, reason) => {
      console.log("Socket closed:", code, reason.toString());
      gameManager.removeUser(ws);
    });
  });

  console.log(`Chess WebSocket server listening on port ${port}`);
}

connect().catch((err) => {
  console.error("Failed to start WebSocket server:", err);
  process.exit(1);
});
