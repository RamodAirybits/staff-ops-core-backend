import { Request, Response } from "express";
import { dbPool } from "../config/database";

export const allocateLeaves = async (req: Request, res: Response): Promise<void> => {
  const { employeeId, year, totalLeaves } = req.body;
  if (!employeeId || !year || totalLeaves === undefined) {
    res.status(400).json({ error: "employeeId, year and totalLeaves are required" });
    return;
  }
  try {
    const [existing]: any = await dbPool.query(
      "SELECT id FROM leave_allocations WHERE employee_id = ? AND year = ?",
      [employeeId, year]
    );

    const totalShortLeaves = Number(totalLeaves) * 10;

    if (existing.length > 0) {
      await dbPool.query(
        `UPDATE leave_allocations 
         SET total_short_leaves = ?
         WHERE employee_id = ? AND year = ?`,
        [totalShortLeaves, employeeId, year]
      );
    } else {
      await dbPool.query(
        `INSERT INTO leave_allocations (employee_id, year, total_short_leaves)
         VALUES (?, ?, ?)`,
        [employeeId, year, totalShortLeaves]
      );
    }

    res.json({ message: "Leave allocation saved successfully." });
  } catch (error) {
    console.error("Allocate Leaves error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const applyLeave = async (req: Request, res: Response): Promise<void> => {
  const { employeeId, type, startDate, endDate, reason } = req.body;

  try {
    const start = new Date(startDate);
    const end = new Date(endDate);
    let rawDays = Math.floor((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    const year = start.getFullYear();

    let costInShortLeaves = 0;
    let fallbackNoPayDays = 0;

    if (type === 'Full Day') {
      costInShortLeaves = rawDays * 10;
      fallbackNoPayDays = rawDays;
    } else if (type === 'Half Day') {
      costInShortLeaves = 5;
      fallbackNoPayDays = 0.5;
    } else if (type === 'Short Leave') {
      costInShortLeaves = 1;
      fallbackNoPayDays = 0.1;
    } else if (type === 'No Pay') {
      costInShortLeaves = 0;
      fallbackNoPayDays = rawDays;
    }

    const [allocations]: any = await dbPool.query(
      "SELECT * FROM leave_allocations WHERE employee_id = ? AND year = ?",
      [employeeId, year]
    );

    let finalNoPayDays = fallbackNoPayDays;
    
    if (allocations.length > 0 && type !== 'No Pay') {
      const alloc = allocations[0];
      const availableShortLeaves = Number(alloc.total_short_leaves || 0);
      
      if (availableShortLeaves >= costInShortLeaves) {
        // Fully covered by balance
        finalNoPayDays = 0;
        await dbPool.query(`UPDATE leave_allocations SET total_short_leaves = total_short_leaves - ? WHERE id = ?`, [costInShortLeaves, alloc.id]);
      } else if (availableShortLeaves > 0) {
        // Partially covered
        const shortfall = costInShortLeaves - availableShortLeaves;
        finalNoPayDays = shortfall / 10; // Convert shortfall back to days for payroll
        await dbPool.query(`UPDATE leave_allocations SET total_short_leaves = 0 WHERE id = ?`, [alloc.id]);
      } else {
        // No balance left
        finalNoPayDays = costInShortLeaves / 10;
      }
    } else if (type !== 'No Pay') {
      // No allocation exists, everything is no pay
      finalNoPayDays = costInShortLeaves / 10;
    }

    await dbPool.query(
      `INSERT INTO leave_requests (employee_id, type, start_date, end_date, reason, status, no_pay_days)
       VALUES (?, ?, ?, ?, ?, 'approved', ?)`,
      [employeeId, type, startDate, endDate, reason, finalNoPayDays]
    );

    res.json({ message: "Leave applied successfully.", noPayDays: finalNoPayDays });
  } catch (error) {
    console.error("Apply Leave error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};


export const getLeaveMonthSummary = async (req: Request, res: Response): Promise<void> => {
  const { month } = req.params; // Format: YYYY-MM
  try {
    const [rows] = await dbPool.query(`
      SELECT employee_id, SUM(no_pay_days) as total_no_pay_days
      FROM leave_requests
      WHERE DATE_FORMAT(start_date, '%Y-%m') = ? OR DATE_FORMAT(end_date, '%Y-%m') = ?
      GROUP BY employee_id
    `, [month, month]);
    res.json(rows);
  } catch (error) {
    console.error("Leave Month Summary error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

// GET /leaves/nopay?month=YYYY-MM — list all manual no-pay records for a month
export const getManualNoPay = async (req: Request, res: Response): Promise<void> => {
  const { month } = req.query as { month?: string };
  try {
    let query = `
      SELECT lr.*, e.name as employee_name
      FROM leave_requests lr
      LEFT JOIN employees e ON e.id = lr.employee_id
      WHERE lr.no_pay_days > 0
    `;
    const params: any[] = [];
    if (month) {
      query += ` AND (DATE_FORMAT(lr.start_date, '%Y-%m') = ? OR DATE_FORMAT(lr.end_date, '%Y-%m') = ?)`;
      params.push(month, month);
    }
    query += ` ORDER BY lr.start_date DESC`;
    const [rows] = await dbPool.query(query, params);
    res.json(rows);
  } catch (error) {
    console.error("Get Manual NoPay error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

// POST /leaves/nopay — manually add no-pay days for an employee
export const addManualNoPay = async (req: Request, res: Response): Promise<void> => {
  const { employeeId, startDate, endDate, reason } = req.body;
  if (!employeeId || !startDate || !endDate) {
    res.status(400).json({ error: "employeeId, startDate and endDate are required" });
    return;
  }
  try {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const days = Math.floor((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    await dbPool.query(
      `INSERT INTO leave_requests (employee_id, type, start_date, end_date, reason, status, no_pay_days)
       VALUES (?, 'No Pay', ?, ?, ?, 'approved', ?)`,
      [employeeId, startDate, endDate, reason || 'Manual no-pay entry', days]
    );
    res.json({ message: "No-pay record added successfully.", noPayDays: days });
  } catch (error) {
    console.error("Add Manual NoPay error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

// DELETE /leaves/nopay/:id — remove a manual no-pay record
export const removeManualNoPay = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  try {
    const [result]: any = await dbPool.query(
      `DELETE FROM leave_requests WHERE id = ? AND type = 'No Pay'`,
      [id]
    );
    if (result.affectedRows === 0) {
      res.status(404).json({ error: "No-pay record not found" });
      return;
    }
    res.json({ message: "No-pay record removed successfully." });
  } catch (error) {
    console.error("Remove Manual NoPay error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const getAllLeaves = async (req: Request, res: Response): Promise<void> => {
  try {
    const [rows] = await dbPool.query(`
      SELECT lr.id, lr.employee_id, e.name as employee, lr.type, 
             DATE_FORMAT(lr.start_date, '%Y-%m-%d') as \`from\`, 
             DATE_FORMAT(lr.end_date, '%Y-%m-%d') as \`to\`, 
             lr.status, lr.no_pay_days as noPayDays, lr.reason
      FROM leave_requests lr
      LEFT JOIN employees e ON e.id = lr.employee_id
      WHERE lr.type != 'No Pay'
      ORDER BY lr.created_at DESC
    `);
    res.json(rows);
  } catch (error) {
    console.error("Get All Leaves error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

// GET /leaves/allocations?year=YYYY — list all leave allocations for a given year
export const getAllocations = async (req: Request, res: Response): Promise<void> => {
  const year = req.query.year || new Date().getFullYear();
  try {

    const [rows]: any = await dbPool.query(`
      SELECT la.id, la.employee_id, e.name as employee_name, e.department,
             la.year, la.total_short_leaves
      FROM leave_allocations la
      LEFT JOIN employees e ON e.id = la.employee_id
      WHERE la.year = ?
      ORDER BY e.name ASC
    `, [year]);
    require('fs').writeFileSync('debug-allocations-success.txt', JSON.stringify(rows));
    res.json(rows);
  } catch (error: any) {
    console.error("Get Allocations error:", error);
    require('fs').writeFileSync('debug-allocations-error.txt', error.stack || error.message || String(error));
    res.status(500).json({ error: "Internal server error", details: error.message });
  }
};

// PUT /leaves/:id — update a leave request
export const updateLeave = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  const { type, startDate, endDate, reason } = req.body;

  try {
    const [existing]: any = await dbPool.query(
      `SELECT * FROM leave_requests WHERE id = ? AND type != 'No Pay'`, [id]
    );
    if (existing.length === 0) {
      res.status(404).json({ error: "Leave request not found" });
      return;
    }
    const oldLeave = existing[0];
    
    // Restore old allocation before recalculating
    const oldStart = new Date(oldLeave.start_date);
    const oldYear = oldStart.getFullYear();
    let oldRawDays = Math.floor((new Date(oldLeave.end_date).getTime() - oldStart.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    
    let oldCost = 0;
    if (oldLeave.type === 'Full Day') oldCost = oldRawDays * 10;
    if (oldLeave.type === 'Half Day') oldCost = 5;
    if (oldLeave.type === 'Short Leave') oldCost = 1;

    const oldNoPayDays = Number(oldLeave.no_pay_days || 0);
    const actualCostDeducted = oldCost - (oldNoPayDays * 10);

    if (actualCostDeducted > 0) {
      await dbPool.query(
        `UPDATE leave_allocations SET total_short_leaves = total_short_leaves + ? WHERE employee_id = ? AND year = ?`,
        [actualCostDeducted, oldLeave.employee_id, oldYear]
      );
    }

    // Now calculate new deduction
    const newStart = new Date(startDate);
    const newYear = newStart.getFullYear();
    let newRawDays = Math.floor((new Date(endDate).getTime() - newStart.getTime()) / (1000 * 60 * 60 * 24)) + 1;

    let newCost = 0;
    let fallbackNoPayDays = 0;
    if (type === 'Full Day') { newCost = newRawDays * 10; fallbackNoPayDays = newRawDays; }
    if (type === 'Half Day') { newCost = 5; fallbackNoPayDays = 0.5; }
    if (type === 'Short Leave') { newCost = 1; fallbackNoPayDays = 0.1; }
    
    let finalNoPayDays = fallbackNoPayDays;

    const [allocations]: any = await dbPool.query(
      "SELECT * FROM leave_allocations WHERE employee_id = ? AND year = ?",
      [oldLeave.employee_id, newYear]
    );

    if (allocations.length > 0) {
      const alloc = allocations[0];
      const available = Number(alloc.total_short_leaves || 0);
      
      if (available >= newCost) {
        finalNoPayDays = 0;
        await dbPool.query(`UPDATE leave_allocations SET total_short_leaves = total_short_leaves - ? WHERE id = ?`, [newCost, alloc.id]);
      } else if (available > 0) {
        finalNoPayDays = (newCost - available) / 10;
        await dbPool.query(`UPDATE leave_allocations SET total_short_leaves = 0 WHERE id = ?`, [alloc.id]);
      } else {
        finalNoPayDays = newCost / 10;
      }
    } else {
      finalNoPayDays = newCost / 10;
    }

    await dbPool.query(
      `UPDATE leave_requests SET type = ?, start_date = ?, end_date = ?, reason = ?, no_pay_days = ? WHERE id = ?`,
      [type, startDate, endDate, reason, finalNoPayDays, id]
    );

    res.json({ message: "Leave updated successfully.", noPayDays: finalNoPayDays });
  } catch (error) {
    console.error("Update Leave error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

// DELETE /leaves/:id — delete a leave request and restore allocation
export const deleteLeave = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  try {
    const [existing]: any = await dbPool.query(
      `SELECT * FROM leave_requests WHERE id = ? AND type != 'No Pay'`, [id]
    );
    if (existing.length === 0) {
      res.status(404).json({ error: "Leave request not found" });
      return;
    }
    const leave = existing[0];

    const oldStart = new Date(leave.start_date);
    const oldYear = oldStart.getFullYear();
    let oldRawDays = Math.floor((new Date(leave.end_date).getTime() - oldStart.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    
    let oldCost = 0;
    if (leave.type === 'Full Day') oldCost = oldRawDays * 10;
    if (leave.type === 'Half Day') oldCost = 5;
    if (leave.type === 'Short Leave') oldCost = 1;

    const oldNoPayDays = Number(leave.no_pay_days || 0);
    const actualCostDeducted = oldCost - (oldNoPayDays * 10);

    if (actualCostDeducted > 0) {
      await dbPool.query(
        `UPDATE leave_allocations SET total_short_leaves = total_short_leaves + ? WHERE employee_id = ? AND year = ?`,
        [actualCostDeducted, leave.employee_id, oldYear]
      );
    } 
    
    await dbPool.query(`DELETE FROM leave_requests WHERE id = ?`, [id]);
    res.json({ message: "Leave deleted and allocation restored." });
  } catch (error) {
    console.error("Delete Leave error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const updateAllocation = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  const { totalLeaves } = req.body;
  if (totalLeaves === undefined) {
    res.status(400).json({ error: "totalLeaves is required" });
    return;
  }
  try {
    const totalShortLeaves = Number(totalLeaves) * 10;
    await dbPool.query(
      `UPDATE leave_allocations SET total_short_leaves = ? WHERE id = ?`,
      [totalShortLeaves, id]
    );
    res.json({ message: "Allocation updated successfully" });
  } catch (error) {
    console.error("Update Allocation error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const deleteAllocation = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  try {
    await dbPool.query(`DELETE FROM leave_allocations WHERE id = ?`, [id]);
    res.json({ message: "Allocation deleted successfully" });
  } catch (error) {
    console.error("Delete Allocation error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};
