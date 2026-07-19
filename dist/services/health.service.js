"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getHealthStatus = getHealthStatus;
function getHealthStatus() {
    return {
        ok: true,
        service: "staff-ops-backend",
        timestamp: new Date().toISOString(),
    };
}
