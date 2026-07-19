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
exports.getEmployeeRequests = getEmployeeRequests;
exports.getEmployeeRequest = getEmployeeRequest;
exports.createEmployeeRequest = createEmployeeRequest;
exports.updateEmployeeRequest = updateEmployeeRequest;
exports.deleteEmployeeRequest = deleteEmployeeRequest;
const employeeRequestService = __importStar(require("../services/employee_request.service"));
async function getEmployeeRequests(req, res) {
    try {
        const { employee_id } = req.query;
        if (employee_id) {
            const requests = await employeeRequestService.getEmployeeRequestsByEmployee(employee_id);
            return res.json(requests);
        }
        const requests = await employeeRequestService.getAllEmployeeRequests();
        res.json(requests);
    }
    catch (error) {
        console.error("Error fetching employee requests:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
}
async function getEmployeeRequest(req, res) {
    try {
        const id = req.params.id;
        const request = await employeeRequestService.getEmployeeRequestById(id);
        if (!request) {
            return res.status(404).json({ error: "Employee request not found" });
        }
        res.json(request);
    }
    catch (error) {
        console.error("Error fetching employee request:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
}
async function createEmployeeRequest(req, res) {
    try {
        const request = await employeeRequestService.createEmployeeRequest(req.body);
        res.status(201).json(request);
    }
    catch (error) {
        console.error("Error creating employee request:", error);
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ error: "Employee request with this ID already exists" });
        }
        res.status(500).json({ error: "Internal Server Error" });
    }
}
async function updateEmployeeRequest(req, res) {
    try {
        const id = req.params.id;
        const request = await employeeRequestService.updateEmployeeRequest(id, req.body);
        res.json(request);
    }
    catch (error) {
        console.error("Error updating employee request:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
}
async function deleteEmployeeRequest(req, res) {
    try {
        const id = req.params.id;
        await employeeRequestService.deleteEmployeeRequest(id);
        res.json({ message: "Employee request deleted successfully" });
    }
    catch (error) {
        console.error("Error deleting employee request:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
}
