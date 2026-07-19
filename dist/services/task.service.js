"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getAllTasks = getAllTasks;
exports.getTaskById = getTaskById;
exports.createTask = createTask;
exports.updateTask = updateTask;
exports.deleteTask = deleteTask;
const database_1 = require("../config/database");
async function getAllTasks() {
    const [rows] = await database_1.dbPool.query("SELECT * FROM tasks ORDER BY created_at DESC");
    return rows;
}
async function getTaskById(id) {
    const [rows] = await database_1.dbPool.query("SELECT * FROM tasks WHERE id = ?", [id]);
    const tasks = rows;
    return tasks.length > 0 ? tasks[0] : null;
}
async function createTask(task) {
    const { id, title, description, priority, type, status, epic, project_id, assignee_id, due_date } = task;
    await database_1.dbPool.query("INSERT INTO tasks (id, title, description, priority, type, status, epic, project_id, assignee_id, due_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", [id, title, description, priority || 'medium', type || 'task', status || 'todo', epic || null, project_id || null, assignee_id || null, due_date || null]);
    return { ...task };
}
async function updateTask(id, task) {
    const existingTask = await getTaskById(id);
    if (!existingTask)
        throw new Error("Task not found");
    const merged = { ...existingTask, ...task };
    await database_1.dbPool.query("UPDATE tasks SET title = ?, description = ?, priority = ?, type = ?, status = ?, epic = ?, project_id = ?, assignee_id = ?, due_date = ? WHERE id = ?", [merged.title, merged.description, merged.priority, merged.type, merged.status, merged.epic, merged.project_id, merged.assignee_id, merged.due_date, id]);
    return { id, ...merged };
}
async function deleteTask(id) {
    await database_1.dbPool.query("DELETE FROM tasks WHERE id = ?", [id]);
    return { id };
}
