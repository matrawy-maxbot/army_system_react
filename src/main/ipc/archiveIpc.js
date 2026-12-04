/**
 * Archive IPC Handlers
 * Electron IPC handlers for archive categories and folders
 */

import { ipcMain } from 'electron';

/**
 * Register all archive IPC handlers
 * @param {ArchiveController} controller 
 */
export function registerArchiveHandlers(controller) {
  // ============================================
  // CATEGORIES
  // ============================================

  // Create category
  ipcMain.handle('archive:createCategory', async (event, data) => {
    return await controller.createCategory(data);
  });

  // Get category by ID
  ipcMain.handle('archive:getCategoryById', async (event, id) => {
    return await controller.getCategoryById(id);
  });

  // Get all categories
  ipcMain.handle('archive:getAllCategories', async (event, options) => {
    return await controller.getAllCategories(options);
  });

  // Get category with stats
  ipcMain.handle('archive:getCategoryWithStats', async (event, id) => {
    return await controller.getCategoryWithStats(id);
  });

  // Get all categories with stats
  ipcMain.handle('archive:getAllCategoriesWithStats', async (event, options) => {
    return await controller.getAllCategoriesWithStats(options);
  });

  // Update category
  ipcMain.handle('archive:updateCategory', async (event, id, data) => {
    return await controller.updateCategory(id, data);
  });

  // Delete category
  ipcMain.handle('archive:deleteCategory', async (event, id) => {
    return await controller.deleteCategory(id);
  });

  // Bulk update category sort order
  ipcMain.handle('archive:bulkUpdateCategorySortOrder', async (event, items) => {
    return await controller.bulkUpdateCategorySortOrder(items);
  });

  // ============================================
  // FOLDERS
  // ============================================

  // Create folder
  ipcMain.handle('archive:createFolder', async (event, data) => {
    return await controller.createFolder(data);
  });

  // Get folder by ID
  ipcMain.handle('archive:getFolderById', async (event, id) => {
    return await controller.getFolderById(id);
  });

  // Get all folders
  ipcMain.handle('archive:getAllFolders', async (event, options) => {
    return await controller.getAllFolders(options);
  });

  // Get folders by category
  ipcMain.handle('archive:getFoldersByCategory', async (event, categoryId, options) => {
    return await controller.getFoldersByCategory(categoryId, options);
  });

  // Get folder with stats
  ipcMain.handle('archive:getFolderWithStats', async (event, id) => {
    return await controller.getFolderWithStats(id);
  });

  // Get all folders with stats
  ipcMain.handle('archive:getAllFoldersWithStats', async (event, options) => {
    return await controller.getAllFoldersWithStats(options);
  });

  // Update folder
  ipcMain.handle('archive:updateFolder', async (event, id, data) => {
    return await controller.updateFolder(id, data);
  });

  // Delete folder
  ipcMain.handle('archive:deleteFolder', async (event, id) => {
    return await controller.deleteFolder(id);
  });

  // Bulk update folder sort order
  ipcMain.handle('archive:bulkUpdateFolderSortOrder', async (event, items) => {
    return await controller.bulkUpdateFolderSortOrder(items);
  });

  // ============================================
  // GENERAL
  // ============================================

  // Get category tree
  ipcMain.handle('archive:getCategoryTree', async (event, options) => {
    return await controller.getCategoryTree(options);
  });

  // Get archive statistics
  ipcMain.handle('archive:getArchiveStatistics', async (event) => {
    return await controller.getArchiveStatistics();
  });

  console.log('✅ Archive IPC handlers registered (21 handlers)');
}
