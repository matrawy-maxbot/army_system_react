/**
 * Lists IPC Handlers
 * 
 * IPC handlers for lists operations in Electron.
 */

import { ipcMain } from 'electron';

export function registerListsHandlers(listsController) {
  /**
   * Create new list
   */
  ipcMain.handle('lists:create', async (event, data) => {
    const { name, is_default, is_system, sort_order } = data;
    return await listsController.createList(name, is_default, is_system, sort_order);
  });

  /**
   * Get all lists
   */
  ipcMain.handle('lists:get-all', async () => {
    return await listsController.getAllLists();
  });

  /**
   * Get list by ID
   */
  ipcMain.handle('lists:get-by-id', async (event, id) => {
    return await listsController.getListById(id);
  });

  /**
   * Get list with items
   */
  ipcMain.handle('lists:get-with-items', async (event, id) => {
    return await listsController.getListWithItems(id);
  });

  /**
   * Update list
   */
  ipcMain.handle('lists:update', async (event, id, data) => {
    return await listsController.updateList(id, data);
  });

  /**
   * Delete list
   */
  ipcMain.handle('lists:delete', async (event, id) => {
    return await listsController.deleteList(id);
  });

  /**
   * Update sort order
   */
  ipcMain.handle('lists:update-sort-order', async (event, listOrders) => {
    return await listsController.updateSortOrder(listOrders);
  });

  /**
   * Get list items
   */
  ipcMain.handle('lists:get-items', async (event, listId) => {
    return await listsController.getListItems(listId);
  });

  /**
   * Add item to list
   */
  ipcMain.handle('lists:add-item', async (event, data) => {
    const { list_id, item_type, file_id } = data;
    return await listsController.addItemToList(list_id, item_type, file_id);
  });

  /**
   * Remove item from list
   */
  ipcMain.handle('lists:remove-item', async (event, data) => {
    const { list_id, item_type, file_id } = data;
    return await listsController.removeItemFromList(list_id, item_type, file_id);
  });

  /**
   * Check if item is in list
   */
  ipcMain.handle('lists:check-item', async (event, data) => {
    const { list_id, item_type, file_id } = data;
    return await listsController.isItemInList(list_id, item_type, file_id);
  });

  /**
   * Clear all items from list
   */
  ipcMain.handle('lists:clear', async (event, listId) => {
    return await listsController.clearList(listId);
  });

  /**
   * Get all lists containing a specific item
   */
  ipcMain.handle('lists:get-item-lists', async (event, data) => {
    const { item_type, file_id } = data;
    return await listsController.getItemLists(item_type, file_id);
  });

  console.log('✅ Lists IPC handlers registered');
}
