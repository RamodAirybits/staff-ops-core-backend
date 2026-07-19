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
exports.getDeductions = getDeductions;
exports.getDeduction = getDeduction;
exports.createDeduction = createDeduction;
exports.updateDeduction = updateDeduction;
exports.deleteDeduction = deleteDeduction;
const deductionService = __importStar(require("../services/deduction.service"));
async function getDeductions(req, res) {
    try {
        const { employee_id } = req.query;
        if (employee_id) {
            const deductions = await deductionService.getDeductionsByEmployee(employee_id);
            return res.json(deductions);
        }
        const deductions = await deductionService.getAllDeductions();
        res.json(deductions);
    }
    catch (error) {
        console.error("Error fetching deductions:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
}
async function getDeduction(req, res) {
    try {
        const { id } = req.params;
        const deduction = await deductionService.getDeductionById(Number(id));
        if (!deduction) {
            return res.status(404).json({ error: "Deduction not found" });
        }
        res.json(deduction);
    }
    catch (error) {
        console.error("Error fetching deduction:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
}
async function createDeduction(req, res) {
    try {
        const deduction = await deductionService.createDeduction(req.body);
        res.status(201).json(deduction);
    }
    catch (error) {
        console.error("Error creating deduction:", error);
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ error: "Deduction for this employee and month already exists" });
        }
        res.status(500).json({ error: "Internal Server Error" });
    }
}
async function updateDeduction(req, res) {
    try {
        const { id } = req.params;
        const deduction = await deductionService.updateDeduction(Number(id), req.body);
        res.json(deduction);
    }
    catch (error) {
        console.error("Error updating deduction:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
}
async function deleteDeduction(req, res) {
    try {
        const { id } = req.params;
        await deductionService.deleteDeduction(Number(id));
        res.json({ message: "Deduction deleted successfully" });
    }
    catch (error) {
        console.error("Error deleting deduction:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
}
