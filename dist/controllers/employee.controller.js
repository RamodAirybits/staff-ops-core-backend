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
exports.getEmployees = getEmployees;
exports.getEmployee = getEmployee;
exports.createEmployee = createEmployee;
exports.updateEmployee = updateEmployee;
exports.deleteEmployee = deleteEmployee;
const employeeService = __importStar(require("../services/employee.service"));
async function getEmployees(_req, res) {
    try {
        const employees = await employeeService.getAllEmployees();
        res.json(employees);
    }
    catch (error) {
        console.error("Error fetching employees:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
}
async function getEmployee(req, res) {
    try {
        const id = req.params.id;
        const employee = await employeeService.getEmployeeById(id);
        if (!employee) {
            return res.status(404).json({ error: "Employee not found" });
        }
        res.json(employee);
    }
    catch (error) {
        console.error("Error fetching employee:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
}
async function createEmployee(req, res) {
    try {
        const employee = await employeeService.createEmployee(req.body);
        res.status(201).json(employee);
    }
    catch (error) {
        console.error("Error creating employee:", error);
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ error: "Employee with this NIC already exists" });
        }
        res.status(500).json({ error: "Internal Server Error" });
    }
}
async function updateEmployee(req, res) {
    try {
        const id = req.params.id;
        const employee = await employeeService.updateEmployee(id, req.body);
        res.json(employee);
    }
    catch (error) {
        console.error("Error updating employee:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
}
async function deleteEmployee(req, res) {
    try {
        const id = req.params.id;
        await employeeService.deleteEmployee(id);
        res.json({ message: "Employee deleted successfully" });
    }
    catch (error) {
        console.error("Error deleting employee:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
}
