/**
 * Reminders IPC Handlers
 * Electron IPC communication for reminders
 */

import { ipcMain } from 'electron';

export function registerRemindersHandlers(controller) {
  // Create reminder
  ipcMain.handle('reminders:create', async (event, data) => {
    return await controller.create(data);
  });

  // Get reminder by ID
  ipcMain.handle('reminders:getById', async (event, id) => {
    return await controller.getById(id);
  });

  // Get all reminders
  ipcMain.handle('reminders:getAll', async (event, options) => {
    return await controller.getAll(options);
  });

  // Get by original fax
  ipcMain.handle('reminders:getByOriginalFax', async (event, originalFaxId) => {
    return await controller.getByOriginalFax(originalFaxId);
  });

  // Get by filtered fax
  ipcMain.handle('reminders:getByFilteredFax', async (event, filteredFaxId) => {
    return await controller.getByFilteredFax(filteredFaxId);
  });

  // Get standalone reminders
  ipcMain.handle('reminders:getStandalone', async (event) => {
    return await controller.getStandalone();
  });

  // Update reminder
  ipcMain.handle('reminders:update', async (event, id, data) => {
    return await controller.update(id, data);
  });

  // Toggle active status
  ipcMain.handle('reminders:toggleActive', async (event, id) => {
    return await controller.toggleActive(id);
  });

  // Delete reminder
  ipcMain.handle('reminders:delete', async (event, id) => {
    return await controller.delete(id);
  });

  // Add attachment
  ipcMain.handle('reminders:addAttachment', async (event, reminderId, fileId, sortOrder) => {
    return await controller.addAttachment(reminderId, fileId, sortOrder);
  });

  // Get attachments
  ipcMain.handle('reminders:getAttachments', async (event, reminderId) => {
    return await controller.getAttachments(reminderId);
  });

  // Remove attachment
  ipcMain.handle('reminders:removeAttachment', async (event, attachmentId) => {
    return await controller.removeAttachment(attachmentId);
  });

  // Reorder attachments
  ipcMain.handle('reminders:reorderAttachments', async (event, reminderId, updates) => {
    return await controller.reorderAttachments(reminderId, updates);
  });

  // Get by date range
  ipcMain.handle('reminders:getByDateRange', async (event, startDate, endDate) => {
    return await controller.getByDateRange(startDate, endDate);
  });

  // Get active today
  ipcMain.handle('reminders:getActiveToday', async (event) => {
    return await controller.getActiveToday();
  });

  console.log('✓ Reminders IPC handlers registered (15 handlers)');
}
