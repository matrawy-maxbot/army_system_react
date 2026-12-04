/**
 * Tasks IPC Handlers
 * Electron IPC handlers for tasks management
 */

import { ipcMain } from 'electron';

export function registerTasksHandlers(tasksController) {
  // Create task
  ipcMain.handle('tasks:create', async (event, data) => {
    return await tasksController.createTask(data);
  });

  // Get task by ID
  ipcMain.handle('tasks:getById', async (event, id) => {
    return await tasksController.getTaskById(id);
  });

  // Get all tasks
  ipcMain.handle('tasks:getAll', async (event, options) => {
    return await tasksController.getAllTasks(options);
  });

  // Get completed tasks
  ipcMain.handle('tasks:getCompleted', async (event) => {
    return await tasksController.getCompletedTasks();
  });

  // Get pending tasks
  ipcMain.handle('tasks:getPending', async (event) => {
    return await tasksController.getPendingTasks();
  });

  // Update task
  ipcMain.handle('tasks:update', async (event, id, data) => {
    return await tasksController.updateTask(id, data);
  });

  // Toggle task completion
  ipcMain.handle('tasks:toggleCompletion', async (event, id) => {
    return await tasksController.toggleTaskCompletion(id);
  });

  // Delete task
  ipcMain.handle('tasks:delete', async (event, id) => {
    return await tasksController.deleteTask(id);
  });

  // Update sort order
  ipcMain.handle('tasks:updateSortOrder', async (event, id, sortOrder) => {
    return await tasksController.updateTaskSortOrder(id, sortOrder);
  });

  // Bulk update sort orders
  ipcMain.handle('tasks:bulkUpdateSortOrder', async (event, items) => {
    return await tasksController.bulkUpdateSortOrder(items);
  });

  // Get statistics
  ipcMain.handle('tasks:getStatistics', async (event) => {
    return await tasksController.getTasksStatistics();
  });
}
