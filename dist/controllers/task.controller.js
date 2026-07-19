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
exports.getTasks = getTasks;
exports.getTask = getTask;
exports.createTask = createTask;
exports.updateTask = updateTask;
exports.deleteTask = deleteTask;
const taskService = __importStar(require("../services/task.service"));
const employeeService = __importStar(require("../services/employee.service"));
const projectService = __importStar(require("../services/project.service"));
const mailer_1 = require("../utils/mailer");
async function getTasks(req, res) {
    try {
        const tasks = await taskService.getAllTasks();
        res.json(tasks);
    }
    catch (error) {
        console.error("Error fetching tasks:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
}
async function getTask(req, res) {
    try {
        const id = req.params.id;
        const task = await taskService.getTaskById(id);
        if (!task)
            return res.status(404).json({ error: "Task not found" });
        res.json(task);
    }
    catch (error) {
        console.error("Error fetching task:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
}
async function createTask(req, res) {
    try {
        const task = await taskService.createTask(req.body);
        // Email integration
        if (task.assignee_id) {
            const employee = await employeeService.getEmployeeById(task.assignee_id);
            if (employee && employee.email) {
                let projectName = "No Project";
                if (task.project_id) {
                    const project = await projectService.getProjectById(task.project_id);
                    if (project)
                        projectName = project.name;
                }
                await (0, mailer_1.sendTaskAssignmentEmail)(employee.email, task.title || "", projectName);
            }
        }
        res.status(201).json(task);
    }
    catch (error) {
        console.error("Error creating task:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
}
async function updateTask(req, res) {
    try {
        const id = req.params.id;
        const oldTask = await taskService.getTaskById(id);
        const task = await taskService.updateTask(id, req.body);
        // Email integration if assignee changed
        if (req.body.assignee_id && (!oldTask || oldTask.assignee_id !== req.body.assignee_id)) {
            const employee = await employeeService.getEmployeeById(req.body.assignee_id);
            if (employee && employee.email) {
                let projectName = "No Project";
                if (req.body.project_id) {
                    const project = await projectService.getProjectById(req.body.project_id);
                    if (project)
                        projectName = project.name;
                }
                await (0, mailer_1.sendTaskAssignmentEmail)(employee.email, req.body.title || oldTask?.title || "", projectName);
            }
        }
        res.json(task);
    }
    catch (error) {
        console.error("Error updating task:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
}
async function deleteTask(req, res) {
    try {
        const id = req.params.id;
        await taskService.deleteTask(id);
        res.json({ message: "Task deleted successfully" });
    }
    catch (error) {
        console.error("Error deleting task:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
}
