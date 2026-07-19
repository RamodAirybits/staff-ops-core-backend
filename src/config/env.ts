import dotenv from "dotenv";

dotenv.config();

const nodeEnv = process.env.NODE_ENV ?? "development";
const isProduction = nodeEnv === "production";

// ─── JWT Secret ───────────────────────────────────────────────────────────────
const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret && isProduction) {
  throw new Error("JWT_SECRET environment variable is required in production mode");
}
if (jwtSecret === "staffops_jwt_secret_change_me_in_production_2026" && isProduction) {
  throw new Error("JWT_SECRET must be changed from the default value in production");
}

// ─── Gemini API Key ───────────────────────────────────────────────────────────
const geminiApiKey = process.env.GEMINI_API_KEY;

// ─── SuperAdmin credentials ───────────────────────────────────────────────────
const superadminUser = process.env.SUPERADMIN_USER;
const superadminPass = process.env.SUPERADMIN_PASS;

export const env = {
  nodeEnv,
  isProduction,
  port: Number(process.env.PORT ?? 3500),
  corsOrigin: process.env.CORS_ORIGIN ?? "http://localhost:5173",
  jwtSecret: jwtSecret ?? "dev_fallback_secret_do_not_use_in_prod",
  db: {
    host: process.env.DB_HOST ?? "localhost",
    port: Number(process.env.DB_PORT ?? 3306),
    user: process.env.DB_USER ?? "",
    password: process.env.DB_PASSWORD ?? "",
    name: process.env.DB_NAME ?? "",
    connectionLimit: Number(process.env.DB_CONNECTION_LIMIT ?? 10),
  },
  smtp: {
    host: process.env.SMTP_HOST,
    port: process.env.SMTP_PORT ? Number(process.env.SMTP_PORT) : undefined,
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
  geminiApiKey,
  superadmin: {
    user: superadminUser,
    pass: superadminPass,
  },
};
