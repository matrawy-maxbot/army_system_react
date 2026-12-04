/**
 * Replies IPC Handlers
 * 
 * IPC handlers for replies operations in Electron.
 */

import { ipcMain } from 'electron';

export function registerRepliesHandlers(repliesController) {
  /**
   * Create new reply
   */
  ipcMain.handle('replies:create', async (event, data) => {
    const { filtered_fax_id, file_id, name, template_id, status, note } = data;
    return await repliesController.createReply(
      filtered_fax_id,
      file_id || null,
      name,
      template_id,
      status,
      note
    );
  });

  /**
   * Get all replies
   */
  ipcMain.handle('replies:get-all', async () => {
    return await repliesController.getAllReplies();
  });

  /**
   * Get reply by ID
   */
  ipcMain.handle('replies:get-by-id', async (event, id) => {
    return await repliesController.getReplyById(id);
  });

  /**
   * Get reply by filtered fax ID
   */
  ipcMain.handle('replies:get-by-filtered-fax', async (event, filteredFaxId) => {
    return await repliesController.getReplyByFilteredFaxId(filteredFaxId);
  });

  /**
   * Update reply
   */
  ipcMain.handle('replies:update', async (event, id, data) => {
    return await repliesController.updateReply(id, data);
  });

  /**
   * Delete reply
   */
  ipcMain.handle('replies:delete', async (event, id) => {
    return await repliesController.deleteReply(id);
  });

  /**
   * Add attachment to reply
   */
  ipcMain.handle('replies:add-attachment', async (event, replyId, fileId) => {
    return await repliesController.addAttachment(replyId, fileId);
  });

  /**
   * Remove attachment from reply
   */
  ipcMain.handle('replies:remove-attachment', async (event, replyId, attachmentId) => {
    return await repliesController.removeAttachment(replyId, attachmentId);
  });

  /**
   * Get attachments for reply
   */
  ipcMain.handle('replies:get-attachments', async (event, replyId) => {
    return await repliesController.getAttachments(replyId);
  });

  /**
   * Update attachment order
   */
  ipcMain.handle('replies:update-attachment-order', async (event, replyId, attachmentOrders) => {
    return await repliesController.updateAttachmentOrder(replyId, attachmentOrders);
  });

  /**
   * Get statistics
   */
  ipcMain.handle('replies:get-statistics', async (event, replyId) => {
    return await repliesController.getStatistics(replyId);
  });

  /**
   * Get file details
   */
  ipcMain.handle('replies:get-file', async (event, replyId) => {
    return await repliesController.getFile(replyId);
  });

  /**
   * Read file buffer
   */
  ipcMain.handle('replies:read-file', async (event, replyId) => {
    const fileResult = await repliesController.getFile(replyId);
    
    if (!fileResult.success) {
      return fileResult;
    }

    try {
      const fs = await import('fs/promises');
      const buffer = await fs.readFile(fileResult.data.stored_path);
      return {
        success: true,
        data: {
          buffer: buffer,
          name: fileResult.data.name,
          mime_type: fileResult.data.mime_type
        }
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  });

  /**
   * Open file in default application
   */
  ipcMain.handle('replies:open-file', async (event, replyId) => {
    const { shell } = await import('electron');
    const fileResult = await repliesController.getFile(replyId);
    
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

  console.log('✅ Replies IPC handlers registered');
}
