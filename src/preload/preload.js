/**
 * Electron Preload Script
 * 
 * Exposes safe IPC API to renderer process
 */

const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('api', {
  // Settings API
  settings: {
    initialize: () => ipcRenderer.invoke('settings:initialize'),
    getAll: () => ipcRenderer.invoke('settings:getAll'),
    get: (key) => ipcRenderer.invoke('settings:get', key),
    update: (key, value) => ipcRenderer.invoke('settings:update', key, value),
    updateMultiple: (settings) => ipcRenderer.invoke('settings:updateMultiple', settings),
    getFormattedPath: (filename, dateString) => 
      ipcRenderer.invoke('settings:getFormattedPath', filename, dateString),
    ensureDirectory: (directory) => ipcRenderer.invoke('settings:ensureDirectory', directory),
    validatePath: (directoryPath) => ipcRenderer.invoke('settings:validatePath', directoryPath)
  },

  // Files API
  files: {
    upload: (filePath, options) => ipcRenderer.invoke('files:upload', filePath, options),
    uploadWithDialog: (options) => ipcRenderer.invoke('files:uploadWithDialog', options),
    clone: (sourceFileId, options) => ipcRenderer.invoke('files:clone', sourceFileId, options),
    get: (id) => ipcRenderer.invoke('files:get', id),
    getAll: (filters) => ipcRenderer.invoke('files:getAll', filters),
    update: (id, updates) => ipcRenderer.invoke('files:update', id, updates),
    delete: (id) => ipcRenderer.invoke('files:delete', id),
    moveToFolder: (fileId, folderId) => ipcRenderer.invoke('files:moveToFolder', fileId, folderId),
    togglePin: (fileId) => ipcRenderer.invoke('files:togglePin', fileId),
    open: (id) => ipcRenderer.invoke('files:open', id),
    export: (id, destinationPath) => ipcRenderer.invoke('files:export', id, destinationPath),
    showInFolder: (id) => ipcRenderer.invoke('files:showInFolder', id),
    getPinned: () => ipcRenderer.invoke('files:getPinned'),
    getClones: (sourceFileId) => ipcRenderer.invoke('files:getClones', sourceFileId),
    getStats: () => ipcRenderer.invoke('files:getStats'),
    checkDependencies: (id) => ipcRenderer.invoke('files:checkDependencies', id)
  },

  // Original Faxes API
  originalFaxes: {
    upload: (pdfPath, options) => ipcRenderer.invoke('original_faxes:upload', pdfPath, options),
    uploadWithDialog: (options) => ipcRenderer.invoke('original_faxes:uploadWithDialog', options),
    get: (id) => ipcRenderer.invoke('original_faxes:get', id),
    getAll: (filters) => ipcRenderer.invoke('original_faxes:getAll', filters),
    getByDate: (date) => ipcRenderer.invoke('original_faxes:getByDate', date),
    getByDateRange: (startDate, endDate) => ipcRenderer.invoke('original_faxes:getByDateRange', startDate, endDate),
    delete: (id) => ipcRenderer.invoke('original_faxes:delete', id),
    getFilteredFaxes: (originalFaxId) => ipcRenderer.invoke('original_faxes:getFilteredFaxes', originalFaxId),
    open: (id) => ipcRenderer.invoke('original_faxes:open', id),
    export: (id, destinationPath) => ipcRenderer.invoke('original_faxes:export', id, destinationPath),
    showInFolder: (id) => ipcRenderer.invoke('original_faxes:showInFolder', id),
    moveToFolder: (faxId, folderId) => ipcRenderer.invoke('original_faxes:moveToFolder', faxId, folderId),
    togglePin: (faxId) => ipcRenderer.invoke('original_faxes:togglePin', faxId),
    updateUploadedAt: (id, newDate) => ipcRenderer.invoke('original_faxes:updateUploadedAt', id, newDate),
    getStats: () => ipcRenderer.invoke('original_faxes:getStats'),
    getUploadDates: (year, month) => ipcRenderer.invoke('original_faxes:getUploadDates', year, month),
    checkDependencies: (id) => ipcRenderer.invoke('original_faxes:checkDependencies', id),
    getPageCount: (id) => ipcRenderer.invoke('original_faxes:getPageCount', id)
  },

  // Filtered Faxes API
  filteredFaxes: {
    create: (data) => ipcRenderer.invoke('filtered-faxes:create', data),
    getAll: () => ipcRenderer.invoke('filtered-faxes:get-all'),
    getById: (id) => ipcRenderer.invoke('filtered-faxes:get-by-id', id),
    getByOriginalFax: (originalFaxId) => ipcRenderer.invoke('filtered-faxes:get-by-original-fax', originalFaxId),
    update: (id, data) => ipcRenderer.invoke('filtered-faxes:update', id, data),
    delete: (id) => ipcRenderer.invoke('filtered-faxes:delete', id),
    getPages: (filteredFaxId) => ipcRenderer.invoke('filtered-faxes:get-pages', filteredFaxId),
    getUnusedPages: (originalFaxId) => ipcRenderer.invoke('filtered-faxes:get-unused-pages', originalFaxId),
    setPrimaryPage: (filteredFaxId, pageId) => ipcRenderer.invoke('filtered-faxes:set-primary-page', filteredFaxId, pageId),
    getStatistics: (filteredFaxId) => ipcRenderer.invoke('filtered-faxes:get-statistics', filteredFaxId),
    checkDependencies: (filteredFaxId) => ipcRenderer.invoke('filtered-faxes:check-dependencies', filteredFaxId),
    getFile: (filteredFaxId) => ipcRenderer.invoke('filtered-faxes:get-file', filteredFaxId),
    readFile: (filteredFaxId) => ipcRenderer.invoke('filtered-faxes:read-file', filteredFaxId),
    openFile: (filteredFaxId) => ipcRenderer.invoke('filtered-faxes:open-file', filteredFaxId)
  },

  // Replies API
  replies: {
    create: (data) => ipcRenderer.invoke('replies:create', data),
    getAll: () => ipcRenderer.invoke('replies:get-all'),
    getById: (id) => ipcRenderer.invoke('replies:get-by-id', id),
    getByFilteredFax: (filteredFaxId) => ipcRenderer.invoke('replies:get-by-filtered-fax', filteredFaxId),
    update: (id, data) => ipcRenderer.invoke('replies:update', id, data),
    delete: (id) => ipcRenderer.invoke('replies:delete', id),
    addAttachment: (replyId, fileId) => ipcRenderer.invoke('replies:add-attachment', replyId, fileId),
    removeAttachment: (replyId, attachmentId) => ipcRenderer.invoke('replies:remove-attachment', replyId, attachmentId),
    getAttachments: (replyId) => ipcRenderer.invoke('replies:get-attachments', replyId),
    updateAttachmentOrder: (replyId, attachmentOrders) => ipcRenderer.invoke('replies:update-attachment-order', replyId, attachmentOrders),
    getStatistics: (replyId) => ipcRenderer.invoke('replies:get-statistics', replyId),
    getFile: (replyId) => ipcRenderer.invoke('replies:get-file', replyId),
    readFile: (replyId) => ipcRenderer.invoke('replies:read-file', replyId),
    openFile: (replyId) => ipcRenderer.invoke('replies:open-file', replyId)
  },

  // Templates API
  templates: {
    create: (data) => ipcRenderer.invoke('templates:create', data),
    getAll: () => ipcRenderer.invoke('templates:get-all'),
    getById: (id) => ipcRenderer.invoke('templates:get-by-id', id),
    update: (id, data) => ipcRenderer.invoke('templates:update', id, data),
    delete: (id) => ipcRenderer.invoke('templates:delete', id),
    updateSortOrder: (templateOrders) => ipcRenderer.invoke('templates:update-sort-order', templateOrders),
    getReplies: (templateId) => ipcRenderer.invoke('templates:get-replies', templateId)
  },

  // Lists API
  lists: {
    create: (data) => ipcRenderer.invoke('lists:create', data),
    getAll: () => ipcRenderer.invoke('lists:get-all'),
    getById: (id) => ipcRenderer.invoke('lists:get-by-id', id),
    getWithItems: (id) => ipcRenderer.invoke('lists:get-with-items', id),
    update: (id, data) => ipcRenderer.invoke('lists:update', id, data),
    delete: (id) => ipcRenderer.invoke('lists:delete', id),
    updateSortOrder: (listOrders) => ipcRenderer.invoke('lists:update-sort-order', listOrders),
    getItems: (listId) => ipcRenderer.invoke('lists:get-items', listId),
    addItem: (data) => ipcRenderer.invoke('lists:add-item', data),
    removeItem: (data) => ipcRenderer.invoke('lists:remove-item', data),
    checkItem: (data) => ipcRenderer.invoke('lists:check-item', data),
    clear: (listId) => ipcRenderer.invoke('lists:clear', listId),
    getItemLists: (data) => ipcRenderer.invoke('lists:get-item-lists', data)
  },

  // Window API
  window: {
    minimize: () => ipcRenderer.send('window:minimize'),
    maximize: () => ipcRenderer.send('window:maximize'),
    close: () => ipcRenderer.send('window:close')
  }
});
