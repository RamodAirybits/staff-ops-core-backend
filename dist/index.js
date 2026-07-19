"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const app_1 = __importDefault(require("./app"));
const database_1 = require("./config/database");
const env_1 = require("./config/env");
async function bootstrap() {
    try {
        if (env_1.env.db.host && env_1.env.db.user && env_1.env.db.name) {
            await (0, database_1.checkDatabaseConnection)();
            // eslint-disable-next-line no-console
            console.log("MySQL connected successfully");
        }
        else {
            // eslint-disable-next-line no-console
            console.warn("MySQL credentials are not set yet. Update backend/.env before DB operations.");
        }
        app_1.default.listen(env_1.env.port, () => {
            // eslint-disable-next-line no-console
            console.log(`Server running at http://localhost:${env_1.env.port}`);
        });
    }
    catch (error) {
        // eslint-disable-next-line no-console
        console.error("Failed to start backend:", error);
        process.exit(1);
    }
}
bootstrap();
