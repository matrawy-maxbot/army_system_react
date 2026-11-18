/**
 * Original Faxes IPC Handlers (Electron Production Mode)
 * 
 * Uses the same Controller and Repository as Express routes
 * Provides IPC communication between Renderer and Main process
 */

import electron from 'electron';
const { ipcMain, app, dialog } = electron;

import database from '../database/connection/database.js';
import OriginalFaxesRepository from '../../shared/repositories/originalFaxesRepository.js';
import FilesRepository from '../../shared/repositories/filesRepository.js';
import OriginalFaxesController from '../../shared/controllers/originalFaxesController.js';

let originalFaxesRepository = null;
let filesRepository = null;
let originalFaxesController = null;

/**
 * Initialize repository and controller
 */
function initializeOriginalFaxesService() {
  if (!originalFaxesRepository) {
    const db = database.connection;
    originalFaxesRepository = new OriginalFaxesRepository(db);
    filesRepository = new FilesRepository(db);
    originalFaxesController = new OriginalFaxesController(
      originalFaxesRepository,
      filesRepository,
      app.getPath.bind(app)
    );
  }

  return originalFaxesController;
}

/**
 * Register all original faxes IPC handlers
 */
export function registerOriginalFaxesHandlers() {
  /**
   * Upload a new original fax
   */
  ipcMain.handle('original_faxes:upload', async (event, pdfPath, options = {}) => {
    const controller = initializeOriginalFaxesService();
    return await controller.uploadFax(pdfPath, options);
  });

  /**
   * Upload fax with dialog
   */
  ipcMain.handle('original_faxes:uploadWithDialog', async (event, options = {}) => {
    const controller = initializeOriginalFaxesService();

    // Show open dialog
    const result = await dialog.showOpenDialog({
      title: 'اختر ملف PDF للفاكس',
      properties: ['openFile'],
      filters: [
        { name: 'PDF Files', extensions: ['pdf'] }
      ]
    });

    if (result.canceled || result.filePaths.length === 0) {
      return { success: false, canceled: true };
    }

    const pdfPath = result.filePaths[0];
    return await controller.uploadFax(pdfPath, options);
  });

  /**
   * Get original fax by ID
   */
  ipcMain.handle('original_faxes:get', async (event, id) => {
    const controller = initializeOriginalFaxesService();
    return await controller.getFax(id);
  });

  /**
   * Get all original faxes with filters
   */
  ipcMain.handle('original_faxes:getAll', async (event, filters = {}) => {
    const controller = initializeOriginalFaxesService();
    return await controller.getFaxes(filters);
  });

  /**
   * Get faxes by date
   */
  ipcMain.handle('original_faxes:getByDate', async (event, date) => {
    const controller = initializeOriginalFaxesService();
    return await controller.getFaxesByDate(date);
  });

  /**
   * Get faxes by date range
   */
  ipcMain.handle('original_faxes:getByDateRange', async (event, startDate, endDate) => {
    const controller = initializeOriginalFaxesService();
    return await controller.getFaxesByDateRange(startDate, endDate);
  });

  /**
   * Delete original fax
   */
  ipcMain.handle('original_faxes:delete', async (event, id) => {
    const controller = initializeOriginalFaxesService();
    return await controller.deleteFax(id);
  });

  /**
   * Get filtered faxes for an original fax
   */
  ipcMain.handle('original_faxes:getFilteredFaxes', async (event, originalFaxId) => {
    const controller = initializeOriginalFaxesService();
    return await controller.getFilteredFaxes(originalFaxId);
  });

  /**
   * Open fax with default PDF viewer
   */
  ipcMain.handle('original_faxes:open', async (event, id) => {
    const controller = initializeOriginalFaxesService();
    return await controller.openFax(id);
  });

  /**
   * Export fax to destination
   */
  ipcMain.handle('original_faxes:export', async (event, id, destinationPath) => {
    const controller = initializeOriginalFaxesService();

    // If no destination provided, show save dialog
    if (!destinationPath) {
      const faxResult = await controller.getFax(id);
      if (!faxResult.success) {
        return faxResult;
      }

      const fax = faxResult.data;

      const result = await dialog.showSaveDialog({
        title: 'حفظ الفاكس',
        defaultPath: `${fax.file_name}.pdf`,
        filters: [
          { name: 'PDF Files', extensions: ['pdf'] }
        ]
      });

      if (result.canceled) {
        return { success: false, canceled: true };
      }

      destinationPath = result.filePath;
    }

    return await controller.exportFax(id, destinationPath);
  });

  /**
   * Show fax in folder
   */
  ipcMain.handle('original_faxes:showInFolder', async (event, id) => {
    const controller = initializeOriginalFaxesService();
    return await controller.showInFolder(id);
  });

  /**
   * Move fax to folder
   */
  ipcMain.handle('original_faxes:moveToFolder', async (event, faxId, folderId) => {
    const controller = initializeOriginalFaxesService();
    return await controller.moveToFolder(faxId, folderId);
  });

  /**
   * Toggle pin status
   */
  ipcMain.handle('original_faxes:togglePin', async (event, faxId) => {
    const controller = initializeOriginalFaxesService();
    return await controller.togglePin(faxId);
  });

  /**
   * Update uploaded_at date
   */
  ipcMain.handle('original_faxes:updateUploadedAt', async (event, id, newDate) => {
    const controller = initializeOriginalFaxesService();
    return await controller.updateUploadedAt(id, newDate);
  });

  /**
   * Get statistics
   */
  ipcMain.handle('original_faxes:getStats', async () => {
    const controller = initializeOriginalFaxesService();
    return await controller.getStats();
  });

  /**
   * Get upload dates (for calendar)
   */
  ipcMain.handle('original_faxes:getUploadDates', async (event, year, month) => {
    const controller = initializeOriginalFaxesService();
    return await controller.getUploadDates(year, month);
  });

  /**
   * Check dependencies before delete
   */
  ipcMain.handle('original_faxes:checkDependencies', async (event, id) => {
    const controller = initializeOriginalFaxesService();
    return await controller.checkDependencies(id);
  });

  /**
   * Get PDF page count
   */
  ipcMain.handle('original_faxes:getPageCount', async (event, id) => {
    const controller = initializeOriginalFaxesService();
    return await controller.getPageCount(id);
  });

  console.log('✅ Original Faxes IPC handlers registered');
}

/**
 * Unregister all original faxes IPC handlers
 */
export function unregisterOriginalFaxesHandlers() {
  ipcMain.removeHandler('original_faxes:upload');
  ipcMain.removeHandler('original_faxes:uploadWithDialog');
  ipcMain.removeHandler('original_faxes:get');
  ipcMain.removeHandler('original_faxes:getAll');
  ipcMain.removeHandler('original_faxes:getByDate');
  ipcMain.removeHandler('original_faxes:getByDateRange');
  ipcMain.removeHandler('original_faxes:delete');
  ipcMain.removeHandler('original_faxes:getFilteredFaxes');
  ipcMain.removeHandler('original_faxes:open');
  ipcMain.removeHandler('original_faxes:export');
  ipcMain.removeHandler('original_faxes:showInFolder');
  ipcMain.removeHandler('original_faxes:moveToFolder');
  ipcMain.removeHandler('original_faxes:togglePin');
  ipcMain.removeHandler('original_faxes:updateUploadedAt');
  ipcMain.removeHandler('original_faxes:getStats');
  ipcMain.removeHandler('original_faxes:getUploadDates');
  ipcMain.removeHandler('original_faxes:checkDependencies');
  ipcMain.removeHandler('original_faxes:getPageCount');

  console.log('✅ Original Faxes IPC handlers unregistered');
}
