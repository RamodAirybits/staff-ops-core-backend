import { Request, Response } from "express";
import { dbPool } from "../config/database";

export const getShifts = async (req: Request, res: Response): Promise<void> => {
  try {
    const [rows] = await dbPool.query("SELECT * FROM shifts");
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch shifts" });
  }
};

export const getShiftById = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  try {
    const [rows]: any = await dbPool.query("SELECT * FROM shifts WHERE id = ?", [id]);
    if (rows.length === 0) {
      res.status(404).json({ error: "Shift not found" });
      return;
    }
    res.json(rows[0]);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch shift" });
  }
};

export const createShift = async (req: Request, res: Response): Promise<void> => {
  const data = req.body;
  if (!data.name || !data.on_duty_time || !data.off_duty_time) {
    res.status(400).json({ error: "Missing required fields: name, on_duty_time, off_duty_time" });
    return;
  }
  
  try {
    // Convert empty strings to null
    for (const key in data) {
      if (data[key] === "") {
        data[key] = null;
      }
    }

    const fields = Object.keys(data);
    const backtickFields = fields.map(f => `\`${f}\``).join(', ');
    const placeholders = fields.map(() => '?').join(', ');
    const values = Object.values(data);

    const [result]: any = await dbPool.query(
      `INSERT INTO shifts (${backtickFields}) VALUES (${placeholders})`,
      values
    );
    res.status(201).json({ id: result.insertId, ...data });
  } catch (error: any) {
    console.error("Create Shift Error:", error);
    res.status(500).json({ error: error.message || "Failed to create shift" });
  }
};

export const updateShift = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  const data = { ...req.body };

  // Remove 'id' and 'created_at' from the payload — you cannot SET the primary key, and timestamps format may cause errors
  delete data.id;
  delete data.created_at;
  
  try {
    // Convert empty strings to null to avoid MySQL strict mode errors on TIME/INT columns
    for (const key in data) {
      if (data[key] === "") {
        data[key] = null;
      }
    }

    const fields = Object.keys(data);
    if (fields.length === 0) {
      res.status(400).json({ error: "No fields to update" });
      return;
    }

    const setClause = fields.map(field => `\`${field}\` = ?`).join(', ');
    const values = [...Object.values(data), id];

    await dbPool.query(
      `UPDATE shifts SET ${setClause} WHERE id = ?`,
      values
    );
    res.json({ id, ...data });
  } catch (error: any) {
    console.error("Update Shift Error:", error);
    try {
      require("fs").writeFileSync("error.log", String(error.stack || error.message || error));
    } catch(e) {}
    res.status(500).json({ error: String(error.message || error) });
  }
};

export const deleteShift = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  try {
    await dbPool.query("DELETE FROM shifts WHERE id = ?", [id]);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: "Failed to delete shift" });
  }
};

