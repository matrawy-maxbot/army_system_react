/**
 * Templates IPC Handlers
 * 
 * IPC handlers for templates operations in Electron.
 */

import { ipcMain } from 'electron';

export function registerTemplatesHandlers(templatesController) {
  /**
   * Create new template
   */
  ipcMain.handle('templates:create', async (event, fileId, name, sortOrder = null) => {
    return await templatesController.createTemplate(fileId, name, sortOrder);
  });

  /**
   * Get all templates
   */
  ipcMain.handle('templates:getAll', async () => {
    return await templatesController.getAllTemplates();
  });

  /**
   * Get template by ID
   */
  ipcMain.handle('templates:getById', async (event, id) => {
    return await templatesController.getTemplateById(id);
  });

  /**
   * Update template
   */
  ipcMain.handle('templates:update', async (event, id, data) => {
    return await templatesController.updateTemplate(id, data);
  });

  /**
   * Delete template
   */
  ipcMain.handle('templates:delete', async (event, id) => {
    return await templatesController.deleteTemplate(id);
  });

  /**
   * Update sort order
   */
  ipcMain.handle('templates:updateSortOrder', async (event, templateOrders) => {
    return await templatesController.updateSortOrder(templateOrders);
  });

  /**
   * Get replies using template
   */
  ipcMain.handle('templates:getRepliesUsingTemplate', async (event, templateId) => {
    return await templatesController.getRepliesUsingTemplate(templateId);
  });

  /**
   * Clone template
   */
  ipcMain.handle('templates:clone', async (event, templateId) => {
    return await templatesController.cloneTemplate(templateId);
  });

  console.log('✅ Templates IPC handlers registered');
}
