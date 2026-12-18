import express from "express";
import cors from "cors";
import { authRouter } from "./routes/auth.js";
import { connectDb } from "./config/connectDb.js";

const app = express();
const PORT = Number(process.env.PORT ?? 3000);

app.use(cors({
  origin: process.env.FRONTEND_ORIGIN
    ? process.env.FRONTEND_ORIGIN.split(",").map((origin) => origin.trim())
    : true,
  methods: ["GET", "POST", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
}));
app.use(express.json());

app.get("/", (_req, res) => res.status(200).json({ status: "ok", service: "chess-api" }));
app.get("/health", (_req, res) => res.status(200).json({ status: "ok" }));
app.use("/auth", authRouter);

async function main() {
  await connectDb();
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Chess API listening on port ${PORT}`);
  });
}

main().catch((err) => {
  console.error("Failed to start:", err);
  process.exit(1);
});
