import { Request, Response } from "express";
import { dbPool } from "../config/database";

export const getTemplates = async (req: Request, res: Response): Promise<void> => {
  try {
    const [rows] = await dbPool.query(`
      SELECT t.*, e.name as employee_name 
      FROM biometric_templates t 
      JOIN employees e ON t.employee_id = e.id
    `);
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch templates" });
  }
};

export const deleteTemplate = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  try {
    await dbPool.query("DELETE FROM biometric_templates WHERE id = ?", [id]);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: "Failed to delete template" });
  }
};
