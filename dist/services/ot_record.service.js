"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getAllOTRecords = getAllOTRecords;
exports.getOTRecordById = getOTRecordById;
exports.getOTRecordsByEmployee = getOTRecordsByEmployee;
exports.createOTRecord = createOTRecord;
exports.updateOTRecord = updateOTRecord;
exports.deleteOTRecord = deleteOTRecord;
const database_1 = require("../config/database");
async function getAllOTRecords() {
    const [rows] = await database_1.dbPool.query("SELECT * FROM ot_records ORDER BY month_key DESC");
    return rows;
}
async function getOTRecordById(id) {
    const [rows] = await database_1.dbPool.query("SELECT * FROM ot_records WHERE id = ?", [id]);
    const records = rows;
    return records.length > 0 ? records[0] : null;
}
async function getOTRecordsByEmployee(employee_id) {
    const [rows] = await database_1.dbPool.query("SELECT * FROM ot_records WHERE employee_id = ? ORDER BY month_key DESC", [employee_id]);
    return rows;
}
async function createOTRecord(record) {
    const { employee_id, month_key, amount } = record;
    const [result] = await database_1.dbPool.query("INSERT INTO ot_records (employee_id, month_key, amount) VALUES (?, ?, ?)", [employee_id, month_key, amount || 0]);
    return { id: result.insertId, ...record };
}
async function updateOTRecord(id, record) {
    const { amount } = record;
    await database_1.dbPool.query("UPDATE ot_records SET amount = ? WHERE id = ?", [amount, id]);
    return { id, ...record };
}
async function deleteOTRecord(id) {
    await database_1.dbPool.query("DELETE FROM ot_records WHERE id = ?", [id]);
    return { id };
}
