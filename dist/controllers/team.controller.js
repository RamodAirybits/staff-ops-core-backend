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
exports.getTeams = getTeams;
exports.getTeam = getTeam;
exports.createTeam = createTeam;
exports.updateTeam = updateTeam;
exports.deleteTeam = deleteTeam;
exports.addMember = addMember;
exports.removeMember = removeMember;
const teamService = __importStar(require("../services/team.service"));
async function getTeams(req, res) {
    try {
        const teams = await teamService.getAllTeams();
        res.json(teams);
    }
    catch (error) {
        console.error("Error fetching teams:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
}
async function getTeam(req, res) {
    try {
        const id = parseInt(req.params.id);
        const team = await teamService.getTeamById(id);
        if (!team)
            return res.status(404).json({ error: "Team not found" });
        res.json(team);
    }
    catch (error) {
        console.error("Error fetching team:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
}
async function createTeam(req, res) {
    try {
        const team = await teamService.createTeam(req.body);
        res.status(201).json(team);
    }
    catch (error) {
        console.error("Error creating team:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
}
async function updateTeam(req, res) {
    try {
        const id = parseInt(req.params.id);
        const team = await teamService.updateTeam(id, req.body);
        res.json(team);
    }
    catch (error) {
        console.error("Error updating team:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
}
async function deleteTeam(req, res) {
    try {
        const id = parseInt(req.params.id);
        await teamService.deleteTeam(id);
        res.json({ message: "Team deleted successfully" });
    }
    catch (error) {
        console.error("Error deleting team:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
}
async function addMember(req, res) {
    try {
        const id = parseInt(req.params.id);
        const { employeeId } = req.body;
        await teamService.addTeamMember(id, employeeId);
        res.json({ message: "Member added successfully" });
    }
    catch (error) {
        console.error("Error adding member:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
}
async function removeMember(req, res) {
    try {
        const id = parseInt(req.params.id);
        const employeeId = req.params.employeeId;
        await teamService.removeTeamMember(id, employeeId);
        res.json({ message: "Member removed successfully" });
    }
    catch (error) {
        console.error("Error removing member:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
}
