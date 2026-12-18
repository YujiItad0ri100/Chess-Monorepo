import { useEffect, useState } from "react";

const WS_URL = import.meta.env.VITE_WS_URL?.replace(/\/$/, "");
const RETRY_BASE_MS = 1000;
const RETRY_MAX_MS = 15000;

/**
 * Maintains a resilient authenticated WebSocket connection.
 * Render free instances may wake slowly or connections may be interrupted;
 * retry with bounded exponential backoff instead of leaving the game stuck.
 */
export const useSocket = () => {
  const [socket, setSocket] = useState<WebSocket | null>(null);

  useEffect(() => {
    let disposed = false;
    let currentSocket: WebSocket | null = null;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    let retryAttempt = 0;

    const connect = () => {
      if (disposed) return;

      const token = localStorage.getItem("token");
      if (!token) {
        console.error("JWT token not found. Sign in before starting a game.");
        return;
      }
      if (!WS_URL) {
        console.error("VITE_WS_URL is missing. Configure the WebSocket service URL in Vercel and redeploy.");
        return;
      }

      const ws = new WebSocket(`${WS_URL}?token=${encodeURIComponent(token)}`);
      currentSocket = ws;

      ws.onopen = () => {
        if (disposed) {
          ws.close();
          return;
        }
        retryAttempt = 0;
        console.info("Chess WebSocket connected");
        setSocket(ws);
      };

      ws.onerror = (event) => {
        console.error("Chess WebSocket transport error:", event);
      };

      ws.onclose = (event) => {
        if (currentSocket === ws) {
          currentSocket = null;
          setSocket(null);
        }
        console.warn("Chess WebSocket disconnected:", event.code, event.reason || "(no close reason)");

        // Authentication/policy failures require a fresh login, not a retry loop.
        if (disposed || event.code === 1008 || event.code === 4001) return;

        const delay = Math.min(RETRY_BASE_MS * 2 ** retryAttempt, RETRY_MAX_MS);
        retryAttempt += 1;
        retryTimer = setTimeout(connect, delay);
      };
    };

    connect();

    return () => {
      disposed = true;
      if (retryTimer) clearTimeout(retryTimer);
      const ws = currentSocket;
      currentSocket = null;
      if (ws && ws.readyState < WebSocket.CLOSING) ws.close(1000, "Client cleanup");
    };
  }, []);

  return socket;
};
