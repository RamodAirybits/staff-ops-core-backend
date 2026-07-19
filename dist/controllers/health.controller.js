"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.healthController = healthController;
const health_service_1 = require("../services/health.service");
function healthController(_req, res) {
    res.json((0, health_service_1.getHealthStatus)());
}
