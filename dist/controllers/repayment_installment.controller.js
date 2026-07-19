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
exports.getRepaymentInstallments = getRepaymentInstallments;
exports.getRepaymentInstallment = getRepaymentInstallment;
exports.createRepaymentInstallment = createRepaymentInstallment;
exports.updateRepaymentInstallment = updateRepaymentInstallment;
exports.deleteRepaymentInstallment = deleteRepaymentInstallment;
const repaymentInstallmentService = __importStar(require("../services/repayment_installment.service"));
async function getRepaymentInstallments(req, res) {
    try {
        const { plan_id } = req.query;
        if (plan_id) {
            const installments = await repaymentInstallmentService.getRepaymentInstallmentsByPlan(plan_id);
            return res.json(installments);
        }
        const installments = await repaymentInstallmentService.getAllRepaymentInstallments();
        res.json(installments);
    }
    catch (error) {
        console.error("Error fetching repayment installments:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
}
async function getRepaymentInstallment(req, res) {
    try {
        const { id } = req.params;
        const installment = await repaymentInstallmentService.getRepaymentInstallmentById(Number(id));
        if (!installment) {
            return res.status(404).json({ error: "Repayment installment not found" });
        }
        res.json(installment);
    }
    catch (error) {
        console.error("Error fetching repayment installment:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
}
async function createRepaymentInstallment(req, res) {
    try {
        const installment = await repaymentInstallmentService.createRepaymentInstallment(req.body);
        res.status(201).json(installment);
    }
    catch (error) {
        console.error("Error creating repayment installment:", error);
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ error: "Repayment installment for this plan and month already exists" });
        }
        res.status(500).json({ error: "Internal Server Error" });
    }
}
async function updateRepaymentInstallment(req, res) {
    try {
        const { id } = req.params;
        const installment = await repaymentInstallmentService.updateRepaymentInstallment(Number(id), req.body);
        res.json(installment);
    }
    catch (error) {
        console.error("Error updating repayment installment:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
}
async function deleteRepaymentInstallment(req, res) {
    try {
        const { id } = req.params;
        await repaymentInstallmentService.deleteRepaymentInstallment(Number(id));
        res.json({ message: "Repayment installment deleted successfully" });
    }
    catch (error) {
        console.error("Error deleting repayment installment:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
}
