"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireRole = exports.authenticateJWT = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const env_1 = require("../config/env");
const authenticateJWT = (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (authHeader) {
        const token = authHeader.split(" ")[1];
        jsonwebtoken_1.default.verify(token, env_1.env.jwtSecret, (err, user) => {
            if (err) {
                return res.status(403).json({ error: "Forbidden - Invalid token" });
            }
            req.user = user;
            next();
        });
    }
    else {
        res.status(401).json({ error: "Unauthorized - No token provided" });
    }
};
exports.authenticateJWT = authenticateJWT;
const requireRole = (roles) => (req, res, next) => {
    if (!req.user) {
        res.status(401).json({ error: "Unauthorized" });
        return;
    }
    if (!roles.includes(req.user.role)) {
        res.status(403).json({ error: "Forbidden" });
        return;
    }
    next();
};
exports.requireRole = requireRole;
