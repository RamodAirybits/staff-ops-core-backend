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
    origin: env.isProduction
      ? (origin, cb) => {
          if (!origin || allowedOrigins.includes(origin)) cb(null, true);
          else cb(new Error("Not allowed by CORS"));
        }
      : true,
    credentials: true,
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
