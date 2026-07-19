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
exports.getRepaymentPlans = getRepaymentPlans;
exports.getRepaymentPlan = getRepaymentPlan;
exports.createRepaymentPlan = createRepaymentPlan;
exports.updateRepaymentPlan = updateRepaymentPlan;
exports.deleteRepaymentPlan = deleteRepaymentPlan;
const repaymentPlanService = __importStar(require("../services/repayment_plan.service"));
async function getRepaymentPlans(req, res) {
    try {
        const { employee_id } = req.query;
        if (employee_id) {
            const plans = await repaymentPlanService.getRepaymentPlansByEmployee(employee_id);
            return res.json(plans);
        }
        const plans = await repaymentPlanService.getAllRepaymentPlans();
        res.json(plans);
    }
    catch (error) {
        console.error("Error fetching repayment plans:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
}
async function getRepaymentPlan(req, res) {
    try {
        const id = req.params.id;
        const plan = await repaymentPlanService.getRepaymentPlanById(id);
        if (!plan) {
            return res.status(404).json({ error: "Repayment plan not found" });
        }
        res.json(plan);
    }
    catch (error) {
        console.error("Error fetching repayment plan:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
}
async function createRepaymentPlan(req, res) {
    try {
        const plan = await repaymentPlanService.createRepaymentPlan(req.body);
        res.status(201).json(plan);
    }
    catch (error) {
        console.error("Error creating repayment plan:", error);
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ error: "Repayment plan with this ID already exists" });
        }
        res.status(500).json({ error: "Internal Server Error" });
    }
}
async function updateRepaymentPlan(req, res) {
    try {
        const id = req.params.id;
        const plan = await repaymentPlanService.updateRepaymentPlan(id, req.body);
        res.json(plan);
    }
    catch (error) {
        console.error("Error updating repayment plan:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
}
async function deleteRepaymentPlan(req, res) {
    try {
        const id = req.params.id;
        await repaymentPlanService.deleteRepaymentPlan(id);
        res.json({ message: "Repayment plan deleted successfully" });
    }
    catch (error) {
        console.error("Error deleting repayment plan:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
}
