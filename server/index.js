import "dotenv/config";
import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import { connectDatabase } from "./db.js";
import { ensureDatabaseSeeded } from "./seed.js";
import authRoutes from "./routes/authRoutes.js";
import publicRoutes from "./routes/publicRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import portalRoutes from "./routes/portalRoutes.js";

const app = express();
const PORT = process.env.PORT || 5000;

// Allow frontend origins (local Vite + Render/Vercel production URLs)
const allowedOrigins = (process.env.FRONTEND_URL || "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      // Allow localhost ports during local development
      if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
        return callback(null, true);
      }
      return callback(null, true); // fallback allow so multi-domain previews work smoothly
    },
    credentials: true,
  })
);

app.use(express.json({ limit: "25mb" }));
app.use(express.urlencoded({ extended: true, limit: "25mb" }));

// Health check
app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    version: "2026-12-11-fee-edit-fix-v3",
    database: mongoose.connection.readyState === 1 ? "connected" : "connecting",
    dbName: mongoose.connection.name || "shreeji_institute",
    timestamp: new Date().toISOString(),
  });
});

// Mount API route modules
app.use("/api/auth", authRoutes);
app.use("/api", publicRoutes);
app.use("/api", adminRoutes);
app.use("/api", portalRoutes);

// Global error handler
app.use((err, _req, res, _next) => {
  console.error("Server Error:", err);
  res.status(err.status || 500).json({ error: err.message || "Internal server error." });
});

async function startServer() {
  try {
    const conn = await connectDatabase(process.env.MONGODB_URI);
    console.log(`Connected to MongoDB: ${conn.name} (${conn.host})`);
    await ensureDatabaseSeeded();
    app.listen(PORT, () => {
      console.log(`Shreeji Institute API server running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error("Failed to start server:", err.message);
    process.exit(1);
  }
}

startServer();
