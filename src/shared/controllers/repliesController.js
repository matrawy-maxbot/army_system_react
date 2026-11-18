/**
 * Replies Controller
 * 
 * Business logic for replies management.
 * Handles reply creation, validation, and attachment management.
 */

import * as fileSystem from '../../main/utils/fileSystem.js';

export default class RepliesController {
  constructor(repliesRepository, filteredFaxesRepository, filesRepository, app = null) {
    this.repliesRepo = repliesRepository;
    this.filteredFaxesRepo = filteredFaxesRepository;
    this.filesRepo = filesRepository;
    this.app = app;
  }

  /**
   * Validate status
   * @param {string} status - Status to validate
   * @returns {boolean} True if valid
   */
  _validateStatus(status) {
    return ['draft', 'in_progress', 'completed'].includes(status);
  }

  /**
   * Create a new reply
   * @param {number} filteredFaxId - Filtered fax ID
   * @param {number} fileId - Reply file ID
   * @param {string} name - Reply name
   * @param {number} templateId - Optional template ID
   * @param {string} status - Status (default: draft)
   * @param {string} note - Optional note
   * @returns {Promise<Object>} Created reply
   */
  async createReply(filteredFaxId, fileId, name, templateId = null, status = 'draft', note = null) {
    try {
      // 1. Validate required parameters
      if (!filteredFaxId || !fileId || !name) {
        return {
          success: false,
          error: 'filtered_fax_id, file_id, and name are required'
        };
      }

      // 2. Validate status
      if (!this._validateStatus(status)) {
        return {
          success: false,
          error: 'Invalid status. Must be: draft, in_progress, or completed'
        };
      }

      // 3. Check if filtered fax exists
      const filteredFax = this.filteredFaxesRepo.getById(filteredFaxId);
      if (!filteredFax) {
        return {
          success: false,
          error: 'Filtered fax not found'
        };
      }

      // 4. Check if filtered fax already has a reply (one-to-one relationship)
      const existingReply = this.repliesRepo.getByFilteredFaxId(filteredFaxId);
      if (existingReply) {
        return {
          success: false,
          error: 'Filtered fax already has a reply',
          existingReply: {
            id: existingReply.id,
            name: existingReply.name,
            status: existingReply.status
          }
        };
      }

      // 5. Check if file exists
      const file = this.filesRepo.getById(fileId);
      if (!file) {
        return {
          success: false,
          error: 'File not found'
        };
      }

      // 6. Validate file exists physically
      const fileValidation = await fileSystem.validateFile(file.stored_path);
      if (!fileValidation.valid) {
        return {
          success: false,
          error: `File error: ${fileValidation.error}`
        };
      }

      // 7. If template_id provided, check if template exists
      if (templateId) {
        const template = this.filesRepo.db.prepare(
          'SELECT id FROM templates WHERE id = ?'
        ).get(templateId);
        
        if (!template) {
          return {
            success: false,
            error: 'Template not found'
          };
        }
      }

      // 8. Create reply record
      const reply = this.repliesRepo.create(
        filteredFaxId,
        fileId,
        name,
        templateId,
        status,
        note
      );

      // 9. Get complete statistics
      const statistics = this.repliesRepo.getStatistics(reply.id);

      return {
        success: true,
        data: statistics
      };

    } catch (error) {
      console.error('Error creating reply:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get all replies
   * @returns {Promise<Object>} All replies
   */
  async getAllReplies() {
    try {
      const replies = this.repliesRepo.getAll();
      return {
        success: true,
        data: replies
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get reply by ID
   * @param {number} id - Reply ID
   * @returns {Promise<Object>} Reply details
   */
  async getReplyById(id) {
    try {
      const reply = this.repliesRepo.getById(id);
      if (!reply) {
        return {
          success: false,
          error: 'Reply not found'
        };
      }

      return {
        success: true,
        data: reply
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get reply by filtered fax ID
   * @param {number} filteredFaxId - Filtered fax ID
   * @returns {Promise<Object>} Reply details
   */
  async getReplyByFilteredFaxId(filteredFaxId) {
    try {
      const reply = this.repliesRepo.getByFilteredFaxId(filteredFaxId);
      if (!reply) {
        return {
          success: false,
          error: 'No reply found for this filtered fax'
        };
      }

      return {
        success: true,
        data: reply
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Update reply
   * @param {number} id - Reply ID
   * @param {Object} data - Data to update (name, status, note, template_id)
   * @returns {Promise<Object>} Update result
   */
  async updateReply(id, data) {
    try {
      const reply = this.repliesRepo.getById(id);
      if (!reply) {
        return {
          success: false,
          error: 'Reply not found'
        };
      }

      // Validate status if provided
      if (data.status && !this._validateStatus(data.status)) {
        return {
          success: false,
          error: 'Invalid status. Must be: draft, in_progress, or completed'
        };
      }

      // Validate template if provided
      if (data.template_id) {
        const template = this.filesRepo.db.prepare(
          'SELECT id FROM templates WHERE id = ?'
        ).get(data.template_id);
        
        if (!template) {
          return {
            success: false,
            error: 'Template not found'
          };
        }
      }

      const updated = this.repliesRepo.update(id, data);
      if (!updated) {
        return {
          success: false,
          error: 'No changes made'
        };
      }

      const updatedReply = this.repliesRepo.getById(id);
      return {
        success: true,
        data: updatedReply
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Delete reply
   * @param {number} id - Reply ID
   * @returns {Promise<Object>} Delete result
   */
  async deleteReply(id) {
    try {
      const reply = this.repliesRepo.getById(id);
      if (!reply) {
        return {
          success: false,
          error: 'Reply not found'
        };
      }

      // Delete physical file
      await fileSystem.deleteFile(reply.stored_path);

      // Delete file record
      this.filesRepo.delete(reply.file_id);

      // Delete reply record (attachments cascade automatically)
      this.repliesRepo.delete(id);

      return {
        success: true,
        message: 'Reply deleted successfully'
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Add attachment to reply
   * @param {number} replyId - Reply ID
   * @param {number} fileId - File ID
   * @returns {Promise<Object>} Added attachment
   */
  async addAttachment(replyId, fileId) {
    try {
      // 1. Check if reply exists
      const reply = this.repliesRepo.getById(replyId);
      if (!reply) {
        return {
          success: false,
          error: 'Reply not found'
        };
      }

      // 2. Check if file exists
      const file = this.filesRepo.getById(fileId);
      if (!file) {
        return {
          success: false,
          error: 'File not found'
        };
      }

      // 3. Check if file is already attached
      const existing = this.repliesRepo.checkFileAttached(replyId, fileId);
      if (existing) {
        return {
          success: false,
          error: 'File is already attached to this reply'
        };
      }

      // 4. Get next sort order
      const sortOrder = this.repliesRepo.getNextAttachmentSortOrder(replyId);

      // 5. Add attachment
      const attachment = this.repliesRepo.addAttachment(replyId, fileId, sortOrder);

      return {
        success: true,
        data: attachment
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Remove attachment from reply
   * @param {number} replyId - Reply ID
   * @param {number} attachmentId - Attachment ID
   * @returns {Promise<Object>} Remove result
   */
  async removeAttachment(replyId, attachmentId) {
    try {
      // 1. Check if reply exists
      const reply = this.repliesRepo.getById(replyId);
      if (!reply) {
        return {
          success: false,
          error: 'Reply not found'
        };
      }

      // 2. Check if attachment belongs to this reply
      const isOwner = this.repliesRepo.checkAttachmentOwnership(replyId, attachmentId);
      if (!isOwner) {
        return {
          success: false,
          error: 'Attachment not found or does not belong to this reply'
        };
      }

      // 3. Remove attachment
      const removed = this.repliesRepo.removeAttachment(attachmentId);
      if (!removed) {
        return {
          success: false,
          error: 'Failed to remove attachment'
        };
      }

      return {
        success: true,
        message: 'Attachment removed successfully'
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get attachments for a reply
   * @param {number} replyId - Reply ID
   * @returns {Promise<Object>} Attachments list
   */
  async getAttachments(replyId) {
    try {
      const reply = this.repliesRepo.getById(replyId);
      if (!reply) {
        return {
          success: false,
          error: 'Reply not found'
        };
      }

      const attachments = this.repliesRepo.getAttachments(replyId);
      return {
        success: true,
        data: attachments
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Update attachment order
   * @param {number} replyId - Reply ID
   * @param {Array<{id: number, order: number}>} attachmentOrders - New orders
   * @returns {Promise<Object>} Update result
   */
  async updateAttachmentOrder(replyId, attachmentOrders) {
    try {
      const reply = this.repliesRepo.getById(replyId);
      if (!reply) {
        return {
          success: false,
          error: 'Reply not found'
        };
      }

      if (!Array.isArray(attachmentOrders) || attachmentOrders.length === 0) {
        return {
          success: false,
          error: 'attachmentOrders must be a non-empty array'
        };
      }

      // Verify all attachments belong to this reply
      for (const item of attachmentOrders) {
        const isOwner = this.repliesRepo.checkAttachmentOwnership(replyId, item.id);
        if (!isOwner) {
          return {
            success: false,
            error: `Attachment ${item.id} does not belong to this reply`
          };
        }
      }

      this.repliesRepo.updateAttachmentOrder(attachmentOrders);

      return {
        success: true,
        message: 'Attachment order updated successfully'
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get statistics for a reply
   * @param {number} replyId - Reply ID
   * @returns {Promise<Object>} Statistics
   */
  async getStatistics(replyId) {
    try {
      const statistics = this.repliesRepo.getStatistics(replyId);
      if (!statistics) {
        return {
          success: false,
          error: 'Reply not found'
        };
      }

      return {
        success: true,
        data: statistics
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get file details for a reply
   * @param {number} replyId - Reply ID
   * @returns {Promise<Object>} File details
   */
  async getFile(replyId) {
    try {
      const reply = this.repliesRepo.getById(replyId);
      if (!reply) {
        return {
          success: false,
          error: 'Reply not found'
        };
      }

      const file = this.filesRepo.getById(reply.file_id);
      if (!file) {
        return {
          success: false,
          error: 'File not found'
        };
      }

      return {
        success: true,
        data: file
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }
}
