"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.env = void 0;
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const nodeEnv = process.env.NODE_ENV ?? "development";
const isProduction = nodeEnv === "production";
// JWT Secret — must be set via .env; only use fallback in development
const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret && isProduction) {
    throw new Error("JWT_SECRET environment variable is required in production mode");
}
exports.env = {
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
};
