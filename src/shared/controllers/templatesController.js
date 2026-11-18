/**
 * Templates Controller
 * 
 * Business logic for templates management.
 * Handles template creation, validation, and lifecycle.
 */

export default class TemplatesController {
  constructor(templatesRepository, filesRepository, repliesRepository, app = null) {
    this.templatesRepo = templatesRepository;
    this.filesRepo = filesRepository;
    this.repliesRepo = repliesRepository;
    this.app = app;
  }

  /**
   * Validate file type for templates (PDF or DOCX only)
   * @param {string} extension - File extension
   * @returns {boolean} True if valid
   */
  _validateFileType(extension) {
    const validExtensions = ['.pdf', '.docx'];
    return validExtensions.includes(extension.toLowerCase());
  }

  /**
   * Create a new template
   * @param {number} fileId - File ID (must be PDF or DOCX)
   * @param {string} name - Template name (must be unique)
   * @param {number} sortOrder - Optional sort order
   * @returns {Promise<Object>} Created template
   */
  async createTemplate(fileId, name, sortOrder = null) {
    try {
      // 1. Validate required parameters
      if (!fileId || !name) {
        return {
          success: false,
          error: 'file_id and name are required'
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

      // 3. Validate file type (PDF or DOCX only)
      if (!this._validateFileType(file.extension)) {
        return {
          success: false,
          error: 'Template file must be PDF or DOCX'
        };
      }

      // 4. Check if file is already used as template (UNIQUE constraint on file_id)
      const existingTemplate = this.templatesRepo.getByFileId(fileId);
      if (existingTemplate) {
        return {
          success: false,
          error: 'This file is already used as a template',
          existingTemplate: {
            id: existingTemplate.id,
            name: existingTemplate.name
          }
        };
      }

      // 5. Check if template name is unique
      if (this.templatesRepo.nameExists(name)) {
        return {
          success: false,
          error: 'Template name must be unique'
        };
      }

      // 6. Get next sort order if not provided
      if (sortOrder === null || sortOrder === undefined) {
        sortOrder = this.templatesRepo.getNextSortOrder();
      }

      // 7. Create template record
      const template = this.templatesRepo.create(fileId, name, sortOrder);

      return {
        success: true,
        data: template
      };

    } catch (error) {
      console.error('Error creating template:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get all templates
   * @returns {Promise<Object>} All templates
   */
  async getAllTemplates() {
    try {
      const templates = this.templatesRepo.getAll();
      return {
        success: true,
        data: templates
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get template by ID
   * @param {number} id - Template ID
   * @returns {Promise<Object>} Template details
   */
  async getTemplateById(id) {
    try {
      const template = this.templatesRepo.getById(id);
      if (!template) {
        return {
          success: false,
          error: 'Template not found'
        };
      }

      return {
        success: true,
        data: template
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Update template
   * @param {number} id - Template ID
   * @param {Object} data - Data to update (name, sort_order)
   * @returns {Promise<Object>} Update result
   */
  async updateTemplate(id, data) {
    try {
      // 1. Check if template exists
      const template = this.templatesRepo.getById(id);
      if (!template) {
        return {
          success: false,
          error: 'Template not found'
        };
      }

      // 2. If name is being updated, check uniqueness
      if (data.name && data.name !== template.name) {
        if (this.templatesRepo.nameExists(data.name, id)) {
          return {
            success: false,
            error: 'Template name must be unique'
          };
        }
      }

      // 3. Update template
      const updated = this.templatesRepo.update(id, data);
      if (!updated) {
        return {
          success: false,
          error: 'No changes made'
        };
      }

      // 4. Return updated template
      const updatedTemplate = this.templatesRepo.getById(id);
      return {
        success: true,
        data: updatedTemplate
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Delete template
   * @param {number} id - Template ID
   * @returns {Promise<Object>} Delete result
   */
  async deleteTemplate(id) {
    try {
      // 1. Check if template exists
      const template = this.templatesRepo.getById(id);
      if (!template) {
        return {
          success: false,
          error: 'Template not found'
        };
      }

      // 2. Check if template is used by any reply (FK constraint)
      const usedByReply = this.templatesRepo.isUsedByReplies(id);
      if (usedByReply) {
        return {
          success: false,
          error: 'Cannot delete template: it is currently used by one or more replies',
          usedBy: {
            replyId: usedByReply.id,
            replyName: usedByReply.name
          }
        };
      }

      // 3. Delete template record (file remains in files table)
      this.templatesRepo.delete(id);

      return {
        success: true,
        message: 'Template deleted successfully'
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Update sort order for multiple templates
   * @param {Array<{id: number, order: number}>} templateOrders - Array of template orders
   * @returns {Promise<Object>} Update result
   */
  async updateSortOrder(templateOrders) {
    try {
      // 1. Validate input
      if (!Array.isArray(templateOrders) || templateOrders.length === 0) {
        return {
          success: false,
          error: 'templateOrders must be a non-empty array'
        };
      }

      // 2. Verify all templates exist
      for (const item of templateOrders) {
        if (!item.id || item.order === undefined) {
          return {
            success: false,
            error: 'Each item must have id and order properties'
          };
        }

        const template = this.templatesRepo.getById(item.id);
        if (!template) {
          return {
            success: false,
            error: `Template ${item.id} not found`
          };
        }
      }

      // 3. Update sort order
      this.templatesRepo.updateSortOrder(templateOrders);

      return {
        success: true,
        message: 'Sort order updated successfully'
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get all replies using this template
   * @param {number} templateId - Template ID
   * @returns {Promise<Object>} Replies using this template
   */
  async getRepliesUsingTemplate(templateId) {
    try {
      // 1. Check if template exists
      const template = this.templatesRepo.getById(templateId);
      if (!template) {
        return {
          success: false,
          error: 'Template not found'
        };
      }

      // 2. Get replies using this template
      const replies = this.templatesRepo.getRepliesUsingTemplate(templateId);

      return {
        success: true,
        data: {
          template: {
            id: template.id,
            name: template.name
          },
          replies: replies,
          count: replies.length
        }
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }
}
