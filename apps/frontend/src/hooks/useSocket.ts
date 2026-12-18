import { useState, useEffect } from "react";

const WS_URL = import.meta.env.VITE_WS_URL?.replace(/\/$/, "");

export const useSocket = () => {
  const [socket, setSocket] = useState<WebSocket | null>(null);

  useEffect(() => {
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
    ws.onopen = () => {
      console.log("Chess WebSocket connected");
      setSocket(ws);
    };
    ws.onerror = (event) => console.error("WebSocket error:", event);
    ws.onclose = (event) => {
      console.log("WebSocket disconnected:", event.code, event.reason);
      setSocket(null);
    };
    return () => ws.close();
  }, []);

  return socket;
};
