"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.getFixedAllowances = getFixedAllowances;
exports.getFixedAllowance = getFixedAllowance;
exports.createFixedAllowance = createFixedAllowance;
exports.updateFixedAllowance = updateFixedAllowance;
exports.deleteFixedAllowance = deleteFixedAllowance;
const fixedAllowanceService = __importStar(require("../services/fixed_allowance.service"));
async function getFixedAllowances(_req, res) {
    try {
        const allowances = await fixedAllowanceService.getAllFixedAllowances();
        res.json(allowances);
    }
    catch (error) {
        console.error("Error fetching fixed allowances:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
}
async function getFixedAllowance(req, res) {
    try {
        const employee_id = req.params.employee_id;
        const allowance = await fixedAllowanceService.getFixedAllowanceById(employee_id);
        if (!allowance) {
            return res.status(404).json({ error: "Fixed allowance not found" });
        }
        res.json(allowance);
    }
    catch (error) {
        console.error("Error fetching fixed allowance:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
}
async function createFixedAllowance(req, res) {
    try {
        const allowance = await fixedAllowanceService.createFixedAllowance(req.body);
        res.status(201).json(allowance);
    }
    catch (error) {
        console.error("Error creating fixed allowance:", error);
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ error: "Fixed allowance for this employee already exists" });
        }
        res.status(500).json({ error: "Internal Server Error" });
    }
}
async function updateFixedAllowance(req, res) {
    try {
        const employee_id = req.params.employee_id;
        const allowance = await fixedAllowanceService.updateFixedAllowance(employee_id, req.body);
        res.json(allowance);
    }
    catch (error) {
        console.error("Error updating fixed allowance:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
}
async function deleteFixedAllowance(req, res) {
    try {
        const employee_id = req.params.employee_id;
        await fixedAllowanceService.deleteFixedAllowance(employee_id);
        res.json({ message: "Fixed allowance deleted successfully" });
    }
    catch (error) {
        console.error("Error deleting fixed allowance:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
}
