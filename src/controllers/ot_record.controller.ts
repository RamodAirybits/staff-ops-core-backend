import { Request, Response } from "express";
import * as otRecordService from "../services/ot_record.service";

export async function getOTRecords(req: Request, res: Response) {
  try {
    const { employee_id } = req.query;
    if (employee_id) {
      const records = await otRecordService.getOTRecordsByEmployee(employee_id as string);
      return res.json(records);
    }
    const records = await otRecordService.getAllOTRecords();
    res.json(records);
  } catch (error) {
    console.error("Error fetching OT records:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}

export async function getOTRecord(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const record = await otRecordService.getOTRecordById(Number(id));
    if (!record) {
      return res.status(404).json({ error: "OT record not found" });
    }
    res.json(record);
  } catch (error) {
    console.error("Error fetching OT record:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}

export async function createOTRecord(req: Request, res: Response) {
  try {
    const record = await otRecordService.createOTRecord(req.body);
    res.status(201).json(record);
  } catch (error: any) {
    console.error("Error creating OT record:", error);
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ error: "OT record for this employee and month already exists" });
    }
    res.status(500).json({ error: "Internal Server Error" });
  }
}

export async function updateOTRecord(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const record = await otRecordService.updateOTRecord(Number(id), req.body);
    res.json(record);
  } catch (error) {
    console.error("Error updating OT record:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}

export async function deleteOTRecord(req: Request, res: Response) {
  try {
    const { id } = req.params;
    await otRecordService.deleteOTRecord(Number(id));
    res.json({ message: "OT record deleted successfully" });
  } catch (error) {
    console.error("Error deleting OT record:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}
