/**
 * Files IPC Handlers (Electron Production Mode)
 * 
 * Uses the same Controller and Repository as Express routes
 * Provides IPC communication between Renderer and Main process
 */

import electron from 'electron';
const { ipcMain, app, dialog } = electron;

import database from '../database/connection/database.js';
import FilesRepository from '../../shared/repositories/filesRepository.js';
import FilesController from '../../shared/controllers/filesController.js';
import ArchiveRepository from '../../shared/repositories/archiveRepository.js';

let filesRepository = null;
let archiveRepository = null;
let filesController = null;

/**
 * Initialize repository and controller
 */
function initializeFilesService() {
  if (!filesRepository) {
    const db = database.connection;
    filesRepository = new FilesRepository(db);
    archiveRepository = new ArchiveRepository(db);
    filesController = new FilesController(
      filesRepository,
      app.getPath.bind(app), // Pass Electron's app.getPath
      archiveRepository // Pass archive repo for folder/category names
    );
  }

  return filesController;
}

/**
 * Register all files-related IPC handlers
 */
export function registerFilesHandlers() {
  /**
   * Upload a new file
   */
  ipcMain.handle('files:upload', async (event, filePath, options = {}) => {
    const controller = initializeFilesService();
    return await controller.uploadFile(filePath, options);
  });

  /**
   * Upload file with dialog
   */
  ipcMain.handle('files:uploadWithDialog', async (event, options = {}) => {
    const controller = initializeFilesService();

    // Show open dialog
    const result = await dialog.showOpenDialog({
      title: 'اختر ملف',
      properties: ['openFile'],
      filters: options.filters || [
        { name: 'جميع الملفات', extensions: ['*'] },
        { name: 'PDF', extensions: ['pdf'] },
        { name: 'مستندات Word', extensions: ['doc', 'docx'] },
        { name: 'صور', extensions: ['jpg', 'jpeg', 'png', 'gif'] }
      ]
    });

    if (result.canceled || result.filePaths.length === 0) {
      return { success: false, canceled: true };
    }

    const filePath = result.filePaths[0];
    return await controller.uploadFile(filePath, options);
  });

  /**
   * Clone a file
   */
  ipcMain.handle('files:clone', async (event, sourceFileId, options = {}) => {
    const controller = initializeFilesService();
    return await controller.cloneFile(sourceFileId, options);
  });

  /**
   * Get file by ID
   */
  ipcMain.handle('files:get', async (event, id) => {
    const controller = initializeFilesService();
    return await controller.getFile(id);
  });

  /**
   * Get all files with filters
   */
  ipcMain.handle('files:getAll', async (event, filters = {}) => {
    const controller = initializeFilesService();
    return await controller.getFiles(filters);
  });

  /**
   * Update file
   */
  ipcMain.handle('files:update', async (event, id, updates) => {
    const controller = initializeFilesService();
    return await controller.updateFile(id, updates);
  });

  /**
   * Delete file
   */
  ipcMain.handle('files:delete', async (event, id) => {
    const controller = initializeFilesService();
    return await controller.deleteFile(id);
  });

  /**
   * Move file to folder
   */
  ipcMain.handle('files:moveToFolder', async (event, fileId, folderId) => {
    const controller = initializeFilesService();
    return await controller.moveToFolder(fileId, folderId);
  });

  /**
   * Toggle pin status
   */
  ipcMain.handle('files:togglePin', async (event, fileId) => {
    const controller = initializeFilesService();
    return await controller.togglePin(fileId);
  });

  /**
   * Open file with default application
   */
  ipcMain.handle('files:open', async (event, id) => {
    const controller = initializeFilesService();
    return await controller.openFile(id);
  });

  /**
   * Export file to destination
   */
  ipcMain.handle('files:export', async (event, id, destinationPath) => {
    const controller = initializeFilesService();

    // If no destination provided, show save dialog
    if (!destinationPath) {
      const fileResult = await controller.getFile(id);
      if (!fileResult.success) {
        return fileResult;
      }

      const file = fileResult.data;

      const result = await dialog.showSaveDialog({
        title: 'حفظ الملف',
        defaultPath: `${file.name}${file.extension}`,
        filters: [
          { name: 'جميع الملفات', extensions: ['*'] }
        ]
      });

      if (result.canceled) {
        return { success: false, canceled: true };
      }

      destinationPath = result.filePath;
    }

    return await controller.exportFile(id, destinationPath);
  });

  /**
   * Show file in folder
   */
  ipcMain.handle('files:showInFolder', async (event, id) => {
    const controller = initializeFilesService();
    return await controller.showInFolder(id);
  });

  /**
   * Get pinned files
   */
  ipcMain.handle('files:getPinned', async () => {
    const controller = initializeFilesService();
    return await controller.getPinnedFiles();
  });

  /**
   * Get file clones
   */
  ipcMain.handle('files:getClones', async (event, sourceFileId) => {
    const controller = initializeFilesService();
    return await controller.getClones(sourceFileId);
  });

  /**
   * Get file statistics
   */
  ipcMain.handle('files:getStats', async () => {
    const controller = initializeFilesService();
    return await controller.getStats();
  });

  /**
   * Get all cloned files
   */
  ipcMain.handle('files:getClonedFiles', async () => {
    const controller = initializeFilesService();
    return await controller.getClonedFiles();
  });

  /**
   * Check file dependencies
   */
  ipcMain.handle('files:checkDependencies', async (event, id) => {
    const controller = initializeFilesService();
    return await controller.checkDependencies(id);
  });

  console.log('✅ Files IPC handlers registered');
}

/**
 * Unregister all files IPC handlers
 */
export function unregisterFilesHandlers() {
  ipcMain.removeHandler('files:upload');
  ipcMain.removeHandler('files:uploadWithDialog');
  ipcMain.removeHandler('files:clone');
  ipcMain.removeHandler('files:get');
  ipcMain.removeHandler('files:getAll');
  ipcMain.removeHandler('files:update');
  ipcMain.removeHandler('files:delete');
  ipcMain.removeHandler('files:moveToFolder');
  ipcMain.removeHandler('files:togglePin');
  ipcMain.removeHandler('files:open');
  ipcMain.removeHandler('files:export');
  ipcMain.removeHandler('files:showInFolder');
  ipcMain.removeHandler('files:getPinned');
  ipcMain.removeHandler('files:getClones');
  ipcMain.removeHandler('files:getStats');
  ipcMain.removeHandler('files:checkDependencies');

  console.log('✅ Files IPC handlers unregistered');
}
