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
exports.getSalaryApprovals = getSalaryApprovals;
exports.getSalaryApproval = getSalaryApproval;
exports.createSalaryApproval = createSalaryApproval;
exports.updateSalaryApproval = updateSalaryApproval;
exports.deleteSalaryApproval = deleteSalaryApproval;
const salaryApprovalService = __importStar(require("../services/salary_approval.service"));
async function getSalaryApprovals(req, res) {
    try {
        const { employee_id } = req.query;
        if (employee_id) {
            const approvals = await salaryApprovalService.getSalaryApprovalsByEmployee(employee_id);
            return res.json(approvals);
        }
        const approvals = await salaryApprovalService.getAllSalaryApprovals();
        res.json(approvals);
    }
    catch (error) {
        console.error("Error fetching salary approvals:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
}
async function getSalaryApproval(req, res) {
    try {
        const id = req.params.id;
        const approval = await salaryApprovalService.getSalaryApprovalById(id);
        if (!approval) {
            return res.status(404).json({ error: "Salary approval not found" });
        }
        res.json(approval);
    }
    catch (error) {
        console.error("Error fetching salary approval:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
}
async function createSalaryApproval(req, res) {
    try {
        const approval = await salaryApprovalService.createSalaryApproval(req.body);
        res.status(201).json(approval);
    }
    catch (error) {
        console.error("Error creating salary approval:", error);
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ error: "Salary approval with this ID already exists" });
        }
        res.status(500).json({ error: "Internal Server Error" });
    }
}
async function updateSalaryApproval(req, res) {
    try {
        const id = req.params.id;
        const approval = await salaryApprovalService.updateSalaryApproval(id, req.body);
        res.json(approval);
    }
    catch (error) {
        console.error("Error updating salary approval:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
}
async function deleteSalaryApproval(req, res) {
    try {
        const id = req.params.id;
        await salaryApprovalService.deleteSalaryApproval(id);
        res.json({ message: "Salary approval deleted successfully" });
    }
    catch (error) {
        console.error("Error deleting salary approval:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
}
