"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.dbPool = void 0;
exports.checkDatabaseConnection = checkDatabaseConnection;
const promise_1 = __importDefault(require("mysql2/promise"));
const env_1 = require("./env");
exports.dbPool = promise_1.default.createPool({
    host: env_1.env.db.host,
    port: env_1.env.db.port,
    user: env_1.env.db.user,
    password: env_1.env.db.password,
    database: env_1.env.db.name,
    waitForConnections: true,
    connectionLimit: env_1.env.db.connectionLimit,
    queueLimit: 0,
});
async function checkDatabaseConnection() {
    const connection = await exports.dbPool.getConnection();
    try {
        await connection.ping();
        // Ensure new columns exist (safe/idempotent)
        try {
            await connection.query("ALTER TABLE users ADD COLUMN module_access TEXT NULL");
        }
        catch (e) {
            if (e?.code !== "ER_DUP_FIELDNAME")
                throw e;
        }
    }
    finally {
        connection.release();
    }
}
