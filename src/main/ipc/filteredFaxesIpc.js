/**
 * Filtered Faxes IPC Handlers
 * 
 * IPC handlers for filtered faxes operations in Electron.
 */

import { ipcMain } from 'electron';

export function registerFilteredFaxesHandlers(filteredFaxesController) {
  /**
   * Create new filtered fax
   */
  ipcMain.handle('filtered-faxes:create', async (event, data) => {
    const { original_fax_id, name, page_numbers, note } = data;
    return await filteredFaxesController.createFilteredFax(
      original_fax_id,
      name,
      page_numbers,
      note
    );
  });

  /**
   * Get all filtered faxes
   */
  ipcMain.handle('filtered-faxes:get-all', async () => {
    return await filteredFaxesController.getAllFilteredFaxes();
  });

  /**
   * Get filtered fax by ID
   */
  ipcMain.handle('filtered-faxes:get-by-id', async (event, id) => {
    return await filteredFaxesController.getFilteredFaxById(id);
  });

  /**
   * Get all filtered faxes for an original fax
   */
  ipcMain.handle('filtered-faxes:get-by-original-fax', async (event, originalFaxId) => {
    return await filteredFaxesController.getByOriginalFaxId(originalFaxId);
  });

  /**
   * Update filtered fax
   */
  ipcMain.handle('filtered-faxes:update', async (event, id, data) => {
    return await filteredFaxesController.updateFilteredFax(id, data);
  });

  /**
   * Delete filtered fax
   */
  ipcMain.handle('filtered-faxes:delete', async (event, id) => {
    return await filteredFaxesController.deleteFilteredFax(id);
  });

  /**
   * Get pages for a filtered fax
   */
  ipcMain.handle('filtered-faxes:get-pages', async (event, filteredFaxId) => {
    return await filteredFaxesController.getPages(filteredFaxId);
  });

  /**
   * Get unused pages for an original fax
   */
  ipcMain.handle('filtered-faxes:get-unused-pages', async (event, originalFaxId) => {
    return await filteredFaxesController.getUnusedPages(originalFaxId);
  });

  /**
   * Set primary page
   */
  ipcMain.handle('filtered-faxes:set-primary-page', async (event, filteredFaxId, pageId) => {
    return await filteredFaxesController.setPrimaryPage(filteredFaxId, pageId);
  });

  /**
   * Get statistics
   */
  ipcMain.handle('filtered-faxes:get-statistics', async (event, filteredFaxId) => {
    return await filteredFaxesController.getStatistics(filteredFaxId);
  });

  /**
   * Check dependencies
   */
  ipcMain.handle('filtered-faxes:check-dependencies', async (event, filteredFaxId) => {
    return await filteredFaxesController.checkDependencies(filteredFaxId);
  });

  /**
   * Get file details
   */
  ipcMain.handle('filtered-faxes:get-file', async (event, filteredFaxId) => {
    return await filteredFaxesController.getFile(filteredFaxId);
  });

  /**
   * Read file buffer
   */
  ipcMain.handle('filtered-faxes:read-file', async (event, filteredFaxId) => {
    return await filteredFaxesController.readFile(filteredFaxId);
  });

  /**
   * Open file in default application
   */
  ipcMain.handle('filtered-faxes:open-file', async (event, filteredFaxId) => {
    const { shell } = await import('electron');
    const fileResult = await filteredFaxesController.getFile(filteredFaxId);
    
    if (!fileResult.success) {
      return fileResult;
    }

    try {
      await shell.openPath(fileResult.data.stored_path);
      return {
        success: true,
        message: 'File opened successfully'
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  });

  console.log('✅ Filtered Faxes IPC handlers registered');
}
