import express from "express";
import cors from "cors";
import compression from "compression";
import rateLimit from "express-rate-limit";
import path from "path";
import apiRouter from "./routes";
import { env } from "./config/env";
import { errorHandler } from "./middlewares/error-handler";
import { notFoundHandler } from "./middlewares/not-found";
import { tenantResolverMiddleware } from "./middlewares/tenant.middleware";

const app = express();

// ─── Gzip Compression ───
// Cast needed for Express 5 type compatibility
app.use(compression() as any);

// ─── Security Headers ───
app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("X-XSS-Protection", "1; mode=block");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  if (env.isProduction) {
    res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }
  next();
});

// ─── CORS ───
const allowedOrigins = env.corsOrigin.split(",").map(o => o.trim());
app.use(
  cors({
    origin: (origin, cb) => {
      // Allow requests with no origin (like mobile apps, curl, or same-origin)
      if (!origin) return cb(null, true);

      // Allow if explicit match or wildcard configured
      if (allowedOrigins.includes("*") || allowedOrigins.includes(origin)) {
        return cb(null, true);
      }

      // Allow any local network IP (192.168.x.x, 10.x.x.x, 172.16-31.x.x, localhost)
      const isLocalNetwork = /^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)(:\d+)?$/i.test(origin);
      if (isLocalNetwork) {
        return cb(null, true);
      }

      if (!env.isProduction) {
        return cb(null, true);
      }

      return cb(null, false);
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With", "x-tenant-id"],
  }),
);

// ─── Rate Limiting ───
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: env.isProduction ? 1000 : 5000,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Too many requests, please try again later." },
  }),
);

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ limit: "10mb", extended: true }));

// ─── Health Check (no auth) ───
app.get("/", (_req, res) => {
  res.json({
    project: "Staff Ops Backend",
    status: "running",
    env: env.nodeEnv,
  });
});

// ─── API Routes ───
app.use("/api", tenantResolverMiddleware, apiRouter);

// ─── Serve Frontend in Production ───
if (env.isProduction) {
  const frontendPath = path.resolve(__dirname, "../../frontend/dist");
  app.use(express.static(frontendPath, { maxAge: "7d" }));
  // For all non-API routes, serve the React SPA
  app.get(/^(?!\/api).*/, (_req, res) => {
    res.sendFile(path.join(frontendPath, "index.html"));
  });
}

// ─── 404 Handler (must be after all routes) ───
app.use(notFoundHandler);

// ─── Global Error Handler (must be last, 4 args) ───
app.use(errorHandler);

export default app;
