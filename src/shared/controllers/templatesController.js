/**
 * Templates Controller
 * 
 * Business logic for templates management.
 * Handles template creation, validation, and lifecycle.
 */

export default class TemplatesController {
  constructor(templatesRepository, filesRepository, repliesRepository, app = null, filesController = null) {
    this.templatesRepo = templatesRepository;
    this.filesRepo = filesRepository;
    this.repliesRepo = repliesRepository;
    this.app = app;
    this.filesController = filesController; // For moving files to templates folder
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
   * @param {boolean} moveFile - Whether to move file to templates folder
   * @returns {Promise<Object>} Created template
   */
  async createTemplate(fileId, name, sortOrder = null, moveFile = true) {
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

      // 6. Move file to templates folder if requested and filesController is available
      if (moveFile && this.filesController) {
        try {
          const moveResult = await this.filesController.moveFileToTemplatesFolder(fileId);
          if (!moveResult.success) {
            console.warn('Could not move file to templates folder:', moveResult.error);
            // Don't fail template creation if move fails
          }
        } catch (error) {
          console.warn('Error moving file to templates folder:', error);
          // Don't fail template creation if move fails
        }
      }

      // 7. Get next sort order if not provided
      if (sortOrder === null || sortOrder === undefined) {
        sortOrder = this.templatesRepo.getNextSortOrder();
      }

      // 8. Create template record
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

  /**
   * Clone a template file to copies folder
   * Creates a copy in storage/copies/[year]/[month]/[day]/
   * @param {number} templateId - Template ID
   * @returns {Promise<Object>} Cloned file information
   */
  async cloneTemplate(templateId) {
    try {
      // 1. Check if template exists
      const template = this.templatesRepo.getById(templateId);
      if (!template) {
        return {
          success: false,
          error: 'Template not found'
        };
      }

      // 2. Get the template's file
      const file = this.filesRepo.getById(template.file_id);
      if (!file) {
        return {
          success: false,
          error: 'Template file not found'
        };
      }

      // 3. Check if filesController is available
      if (!this.filesController) {
        return {
          success: false,
          error: 'Files controller not available'
        };
      }

      // 4. Clone the file (this will create a copy in storage/copies/[year]/[month]/[day]/)
      const cloneResult = await this.filesController.cloneFile(template.file_id, {
        name: template.name,
        folder_id: null // Template clones go to copies folder without folder assignment
      });

      if (!cloneResult.success) {
        return {
          success: false,
          error: cloneResult.error
        };
      }

      // 5. Return success with cloned file info
      return {
        success: true,
        data: {
          template: {
            id: template.id,
            name: template.name
          },
          clonedFile: cloneResult.data
        }
      };
    } catch (error) {
      console.error('Error cloning template:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }
}
