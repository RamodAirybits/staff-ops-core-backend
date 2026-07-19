"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getAllProjects = getAllProjects;
exports.getProjectById = getProjectById;
exports.createProject = createProject;
exports.updateProject = updateProject;
exports.deleteProject = deleteProject;
const database_1 = require("../config/database");
async function getAllProjects() {
    const [rows] = await database_1.dbPool.query("SELECT * FROM projects ORDER BY id DESC");
    return rows;
}
async function getProjectById(id) {
    const [rows] = await database_1.dbPool.query("SELECT * FROM projects WHERE id = ?", [id]);
    const projects = rows;
    return projects.length > 0 ? projects[0] : null;
}
async function createProject(project) {
    const { name, description, status } = project;
    const [result] = await database_1.dbPool.query("INSERT INTO projects (name, description, status) VALUES (?, ?, ?)", [name, description, status || "active"]);
    return { id: result.insertId, ...project };
}
async function updateProject(id, project) {
    const { name, description, status } = project;
    await database_1.dbPool.query("UPDATE projects SET name = ?, description = ?, status = ? WHERE id = ?", [name, description, status, id]);
    return { id, ...project };
}
async function deleteProject(id) {
    await database_1.dbPool.query("DELETE FROM projects WHERE id = ?", [id]);
    return { id };
}
