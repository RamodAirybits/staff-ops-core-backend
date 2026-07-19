import { Request, Response } from "express";
import { dbPool } from "../config/database";

export const getHolidays = async (req: Request, res: Response): Promise<void> => {
  try {
    const [rows] = await dbPool.query("SELECT * FROM holidays ORDER BY date ASC");
    res.json(rows);
  } catch (error) {
    console.error("Get Holidays error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const createHoliday = async (req: Request, res: Response): Promise<void> => {
  const { date, name, type } = req.body;
  if (!date || !name) {
    res.status(400).json({ error: "Missing required fields: date, name" });
    return;
  }

  try {
    const [result]: any = await dbPool.query(
      "INSERT INTO holidays (date, name, type) VALUES (?, ?, ?)",
      [date, name, type || 'mercantile']
    );
    res.status(201).json({ id: result.insertId, date, name, type });
  } catch (error: any) {
    if (error.code === 'ER_DUP_ENTRY') {
      res.status(400).json({ error: "Holiday for this date already exists" });
      return;
    }
    console.error("Create Holiday error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const deleteHoliday = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  try {
    await dbPool.query("DELETE FROM holidays WHERE id = ?", [id]);
    res.json({ success: true, message: "Holiday deleted successfully" });
  } catch (error) {
    console.error("Delete Holiday error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};
