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
exports.getOTRecords = getOTRecords;
exports.getOTRecord = getOTRecord;
exports.createOTRecord = createOTRecord;
exports.updateOTRecord = updateOTRecord;
exports.deleteOTRecord = deleteOTRecord;
const otRecordService = __importStar(require("../services/ot_record.service"));
async function getOTRecords(req, res) {
    try {
        const { employee_id } = req.query;
        if (employee_id) {
            const records = await otRecordService.getOTRecordsByEmployee(employee_id);
            return res.json(records);
        }
        const records = await otRecordService.getAllOTRecords();
        res.json(records);
    }
    catch (error) {
        console.error("Error fetching OT records:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
}
async function getOTRecord(req, res) {
    try {
        const { id } = req.params;
        const record = await otRecordService.getOTRecordById(Number(id));
        if (!record) {
            return res.status(404).json({ error: "OT record not found" });
        }
        res.json(record);
    }
    catch (error) {
        console.error("Error fetching OT record:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
}
async function createOTRecord(req, res) {
    try {
        const record = await otRecordService.createOTRecord(req.body);
        res.status(201).json(record);
    }
    catch (error) {
        console.error("Error creating OT record:", error);
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ error: "OT record for this employee and month already exists" });
        }
        res.status(500).json({ error: "Internal Server Error" });
    }
}
async function updateOTRecord(req, res) {
    try {
        const { id } = req.params;
        const record = await otRecordService.updateOTRecord(Number(id), req.body);
        res.json(record);
    }
    catch (error) {
        console.error("Error updating OT record:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
}
async function deleteOTRecord(req, res) {
    try {
        const { id } = req.params;
        await otRecordService.deleteOTRecord(Number(id));
        res.json({ message: "OT record deleted successfully" });
    }
    catch (error) {
        console.error("Error deleting OT record:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
}
