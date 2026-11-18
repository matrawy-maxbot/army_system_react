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
  ipcMain.handle('templates:create', async (event, data) => {
    const { file_id, name, sort_order } = data;
    return await templatesController.createTemplate(file_id, name, sort_order);
  });

  /**
   * Get all templates
   */
  ipcMain.handle('templates:get-all', async () => {
    return await templatesController.getAllTemplates();
  });

  /**
   * Get template by ID
   */
  ipcMain.handle('templates:get-by-id', async (event, id) => {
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
  ipcMain.handle('templates:update-sort-order', async (event, templateOrders) => {
    return await templatesController.updateSortOrder(templateOrders);
  });

  /**
   * Get replies using template
   */
  ipcMain.handle('templates:get-replies', async (event, templateId) => {
    return await templatesController.getRepliesUsingTemplate(templateId);
  });

  console.log('✅ Templates IPC handlers registered');
}
