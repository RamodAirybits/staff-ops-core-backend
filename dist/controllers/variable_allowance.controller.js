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
exports.getVariableAllowances = getVariableAllowances;
exports.getVariableAllowance = getVariableAllowance;
exports.createVariableAllowance = createVariableAllowance;
exports.updateVariableAllowance = updateVariableAllowance;
exports.deleteVariableAllowance = deleteVariableAllowance;
const variableAllowanceService = __importStar(require("../services/variable_allowance.service"));
async function getVariableAllowances(req, res) {
    try {
        const { employee_id } = req.query;
        if (employee_id) {
            const allowances = await variableAllowanceService.getVariableAllowancesByEmployee(employee_id);
            return res.json(allowances);
        }
        const allowances = await variableAllowanceService.getAllVariableAllowances();
        res.json(allowances);
    }
    catch (error) {
        console.error("Error fetching variable allowances:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
}
async function getVariableAllowance(req, res) {
    try {
        const { id } = req.params;
        const allowance = await variableAllowanceService.getVariableAllowanceById(Number(id));
        if (!allowance) {
            return res.status(404).json({ error: "Variable allowance not found" });
        }
        res.json(allowance);
    }
    catch (error) {
        console.error("Error fetching variable allowance:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
}
async function createVariableAllowance(req, res) {
    try {
        const allowance = await variableAllowanceService.createVariableAllowance(req.body);
        res.status(201).json(allowance);
    }
    catch (error) {
        console.error("Error creating variable allowance:", error);
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ error: "Variable allowance for this employee and month already exists" });
        }
        res.status(500).json({ error: "Internal Server Error" });
    }
}
async function updateVariableAllowance(req, res) {
    try {
        const { id } = req.params;
        const allowance = await variableAllowanceService.updateVariableAllowance(Number(id), req.body);
        res.json(allowance);
    }
    catch (error) {
        console.error("Error updating variable allowance:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
}
async function deleteVariableAllowance(req, res) {
    try {
        const { id } = req.params;
        await variableAllowanceService.deleteVariableAllowance(Number(id));
        res.json({ message: "Variable allowance deleted successfully" });
    }
    catch (error) {
        console.error("Error deleting variable allowance:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
}
