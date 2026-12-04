/**
 * Reminders Controller
 * Business logic for reminders management
 * Dependencies: RemindersRepository, OriginalFaxesRepository, FilteredFaxesRepository, FilesRepository
 */

export default class RemindersController {
  constructor(remindersRepo, originalFaxesRepo, filteredFaxesRepo, filesRepo, app = null) {
    this.remindersRepo = remindersRepo;
    this.originalFaxesRepo = originalFaxesRepo;
    this.filteredFaxesRepo = filteredFaxesRepo;
    this.filesRepo = filesRepo;
    this.app = app;
  }

  /**
   * Create a new reminder
   */
  async create(data) {
    try {
      // Validation
      if (!data.title || data.title.trim() === '') {
        return { success: false, error: 'Title is required' };
      }

      if (!data.reminder_date) {
        return { success: false, error: 'Reminder date is required' };
      }

      // Validate date format (YYYY-MM-DD)
      const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
      if (!dateRegex.test(data.reminder_date)) {
        return { success: false, error: 'Reminder date must be in YYYY-MM-DD format' };
      }

      // Cannot link to both original and filtered fax
      if (data.original_fax_id && data.filtered_fax_id) {
        return { 
          success: false, 
          error: 'Reminder cannot be linked to both original fax and filtered fax' 
        };
      }

      // Check original fax exists
      if (data.original_fax_id) {
        if (!this.originalFaxesRepo.exists(data.original_fax_id)) {
          return { success: false, error: 'Original fax not found' };
        }
      }

      // Check filtered fax exists
      if (data.filtered_fax_id) {
        if (!this.filteredFaxesRepo.exists(data.filtered_fax_id)) {
          return { success: false, error: 'Filtered fax not found' };
        }
      }

      const reminder = this.remindersRepo.create(data);
      return { success: true, data: reminder };

    } catch (error) {
      console.error('Error creating reminder:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get reminder by ID
   */
  async getById(id) {
    try {
      const reminder = this.remindersRepo.getById(id);
      
      if (!reminder) {
        return { success: false, error: 'Reminder not found' };
      }

      return { success: true, data: reminder };

    } catch (error) {
      console.error('Error getting reminder:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get all reminders
   */
  async getAll(options = {}) {
    try {
      const reminders = this.remindersRepo.getAll(options);
      return { success: true, data: reminders };

    } catch (error) {
      console.error('Error getting reminders:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get reminders by original fax
   */
  async getByOriginalFax(originalFaxId) {
    try {
      if (!this.originalFaxesRepo.exists(originalFaxId)) {
        return { success: false, error: 'Original fax not found' };
      }

      const reminders = this.remindersRepo.getByOriginalFax(originalFaxId);
      return { success: true, data: reminders };

    } catch (error) {
      console.error('Error getting reminders by original fax:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get reminders by filtered fax
   */
  async getByFilteredFax(filteredFaxId) {
    try {
      if (!this.filteredFaxesRepo.exists(filteredFaxId)) {
        return { success: false, error: 'Filtered fax not found' };
      }

      const reminders = this.remindersRepo.getByFilteredFax(filteredFaxId);
      return { success: true, data: reminders };

    } catch (error) {
      console.error('Error getting reminders by filtered fax:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get standalone reminders
   */
  async getStandalone() {
    try {
      const reminders = this.remindersRepo.getStandalone();
      return { success: true, data: reminders };

    } catch (error) {
      console.error('Error getting standalone reminders:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Update reminder
   */
  async update(id, data) {
    try {
      if (!this.remindersRepo.exists(id)) {
        return { success: false, error: 'Reminder not found' };
      }

      // Validate title if provided
      if (data.title !== undefined && data.title.trim() === '') {
        return { success: false, error: 'Title cannot be empty' };
      }

      // Validate reminder_date if provided
      const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
      if (data.reminder_date && !dateRegex.test(data.reminder_date)) {
        return { success: false, error: 'Reminder date must be in YYYY-MM-DD format' };
      }

      // Cannot link to both
      const current = this.remindersRepo.getById(id);
      const hasOriginal = data.original_fax_id !== undefined ? data.original_fax_id : current.original_fax_id;
      const hasFiltered = data.filtered_fax_id !== undefined ? data.filtered_fax_id : current.filtered_fax_id;

      if (hasOriginal && hasFiltered) {
        return { 
          success: false, 
          error: 'Reminder cannot be linked to both original fax and filtered fax' 
        };
      }

      // Check original fax exists
      if (data.original_fax_id && !this.originalFaxesRepo.exists(data.original_fax_id)) {
        return { success: false, error: 'Original fax not found' };
      }

      // Check filtered fax exists
      if (data.filtered_fax_id && !this.filteredFaxesRepo.exists(data.filtered_fax_id)) {
        return { success: false, error: 'Filtered fax not found' };
      }

      const reminder = this.remindersRepo.update(id, data);
      return { success: true, data: reminder };

    } catch (error) {
      console.error('Error updating reminder:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Toggle reminder active status
   */
  async toggleActive(id) {
    try {
      if (!this.remindersRepo.exists(id)) {
        return { success: false, error: 'Reminder not found' };
      }

      const reminder = this.remindersRepo.toggleActive(id);
      return { success: true, data: reminder };

    } catch (error) {
      console.error('Error toggling reminder:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Delete reminder
   */
  async delete(id) {
    try {
      if (!this.remindersRepo.exists(id)) {
        return { success: false, error: 'Reminder not found' };
      }

      // Delete will cascade to reminder_attachments
      const deleted = this.remindersRepo.delete(id);
      
      if (!deleted) {
        return { success: false, error: 'Failed to delete reminder' };
      }

      return { success: true, data: { deleted: true } };

    } catch (error) {
      console.error('Error deleting reminder:', error);
      return { success: false, error: error.message };
    }
  }

  // ==================== Attachments ====================

  /**
   * Add attachment to reminder
   */
  async addAttachment(reminderId, fileId, sortOrder = null) {
    try {
      if (!this.remindersRepo.exists(reminderId)) {
        return { success: false, error: 'Reminder not found' };
      }

      if (!this.filesRepo.exists(fileId)) {
        return { success: false, error: 'File not found' };
      }

      // Check if already attached
      if (this.remindersRepo.isFileAttached(reminderId, fileId)) {
        return { success: false, error: 'File is already attached to this reminder' };
      }

      const attachment = this.remindersRepo.addAttachment(reminderId, fileId, sortOrder);
      return { success: true, data: attachment };

    } catch (error) {
      console.error('Error adding attachment:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get reminder attachments
   */
  async getAttachments(reminderId) {
    try {
      if (!this.remindersRepo.exists(reminderId)) {
        return { success: false, error: 'Reminder not found' };
      }

      const attachments = this.remindersRepo.getAttachments(reminderId);
      return { success: true, data: attachments };

    } catch (error) {
      console.error('Error getting attachments:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Remove attachment from reminder
   */
  async removeAttachment(attachmentId) {
    try {
      const deleted = this.remindersRepo.removeAttachment(attachmentId);
      
      if (!deleted) {
        return { success: false, error: 'Attachment not found' };
      }

      return { success: true, data: { deleted: true } };

    } catch (error) {
      console.error('Error removing attachment:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Reorder reminder attachments
   */
  async reorderAttachments(reminderId, updates) {
    try {
      if (!this.remindersRepo.exists(reminderId)) {
        return { success: false, error: 'Reminder not found' };
      }

      if (!Array.isArray(updates) || updates.length === 0) {
        return { success: false, error: 'Updates array is required' };
      }

      // Validate format
      for (const update of updates) {
        if (!update.id || update.sort_order === undefined) {
          return { success: false, error: 'Each update must have id and sort_order' };
        }
      }

      this.remindersRepo.reorderAttachments(reminderId, updates);
      return { success: true, data: { reordered: true } };

    } catch (error) {
      console.error('Error reordering attachments:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get reminders by date range
   */
  async getByDateRange(startDate, endDate) {
    try {
      const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
      
      if (!startDate || !dateRegex.test(startDate)) {
        return { success: false, error: 'Valid start date (YYYY-MM-DD) is required' };
      }

      if (!endDate || !dateRegex.test(endDate)) {
        return { success: false, error: 'Valid end date (YYYY-MM-DD) is required' };
      }

      if (startDate > endDate) {
        return { success: false, error: 'End date must be after start date' };
      }

      const reminders = this.remindersRepo.getByDateRange(startDate, endDate);
      return { success: true, data: reminders };

    } catch (error) {
      console.error('Error getting reminders by date range:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get active reminders for today
   */
  async getActiveToday() {
    try {
      const reminders = this.remindersRepo.getActiveToday();
      return { success: true, data: reminders };

    } catch (error) {
      console.error('Error getting active reminders:', error);
      return { success: false, error: error.message };
    }
  }
}
