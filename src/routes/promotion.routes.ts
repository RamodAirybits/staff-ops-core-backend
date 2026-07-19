import { Router } from "express";
import * as promotionService from "../services/promotion.service";

const router = Router();

// GET /api/promotions/eligibility/:employeeId
router.get("/eligibility/:employeeId", async (req, res) => {
  try {
    const { employeeId } = req.params;
    const { ruleType } = req.query; // 'Agile' or 'Public'
    const result = await promotionService.checkEligibility(employeeId, (ruleType as 'Agile' | 'Public') || 'Agile');
    res.json(result);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/promotions/salary-calc/:employeeId
router.get("/salary-calc/:employeeId", async (req, res) => {
  try {
    const { employeeId } = req.params;
    const { increasePercentage } = req.query;
    const percentage = increasePercentage ? Number(increasePercentage) : 15;
    const result = await promotionService.calculateNewSalary(employeeId, percentage);
    res.json(result);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/promotions/initiate
router.post("/initiate", async (req, res) => {
  try {
    const { employeeId, proposedGrade, proposedSalary, notes } = req.body;
    if (!employeeId || !proposedGrade || !proposedSalary) {
      return res.status(400).json({ error: "Missing required fields" });
    }
    const result = await promotionService.initiatePromotion(employeeId, proposedGrade, Number(proposedSalary), notes || '');
    res.json({ success: true, ...result });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/promotions/pipelines
router.get("/pipelines", async (req, res) => {
  try {
    const result = await promotionService.getPromotionPipelines();
    res.json(result);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
