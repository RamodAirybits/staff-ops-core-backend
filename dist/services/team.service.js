"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getAllTeams = getAllTeams;
exports.getTeamById = getTeamById;
exports.createTeam = createTeam;
exports.updateTeam = updateTeam;
exports.deleteTeam = deleteTeam;
exports.addTeamMember = addTeamMember;
exports.removeTeamMember = removeTeamMember;
const database_1 = require("../config/database");
async function getAllTeams() {
    const [rows] = await database_1.dbPool.query("SELECT * FROM teams ORDER BY id DESC");
    return rows;
}
async function getTeamById(id) {
    const [teamRows] = await database_1.dbPool.query("SELECT * FROM teams WHERE id = ?", [id]);
    const teams = teamRows;
    if (teams.length === 0)
        return null;
    const team = teams[0];
    const [memberRows] = await database_1.dbPool.query("SELECT e.* FROM employees e JOIN team_members tm ON e.id = tm.employee_id WHERE tm.team_id = ?", [id]);
    team.members = memberRows;
    return team;
}
async function createTeam(team) {
    const { name, description } = team;
    const [result] = await database_1.dbPool.query("INSERT INTO teams (name, description) VALUES (?, ?)", [name, description]);
    return { id: result.insertId, ...team };
}
async function updateTeam(id, team) {
    const { name, description } = team;
    await database_1.dbPool.query("UPDATE teams SET name = ?, description = ? WHERE id = ?", [name, description, id]);
    return { id, ...team };
}
async function deleteTeam(id) {
    await database_1.dbPool.query("DELETE FROM teams WHERE id = ?", [id]);
    return { id };
}
async function addTeamMember(teamId, employeeId) {
    await database_1.dbPool.query("INSERT IGNORE INTO team_members (team_id, employee_id) VALUES (?, ?)", [teamId, employeeId]);
    return { teamId, employeeId };
}
async function removeTeamMember(teamId, employeeId) {
    await database_1.dbPool.query("DELETE FROM team_members WHERE team_id = ? AND employee_id = ?", [teamId, employeeId]);
    return { teamId, employeeId };
}
