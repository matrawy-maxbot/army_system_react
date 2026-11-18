/**
 * Original Faxes Controller
 * 
 * Unified business logic for original faxes management.
 * Works with any OriginalFaxesRepository instance.
 * 
 * Used by:
 * - Express routes (dev mode)
 * - Electron IPC handlers (production)
 */

import FilesController from './filesController.js';
import FileSystemUtils from '../../main/utils/fileSystem.js';

class OriginalFaxesController {
  constructor(repository, filesRepository, appGetPath = null) {
    this.repository = repository;
    this.filesRepository = filesRepository;
    this.filesController = new FilesController(filesRepository, appGetPath);
  }

  /**
   * Upload a new original fax (PDF file)
   */
  async uploadFax(pdfPath, options = {}) {
    try {
      // Validate it's a PDF
      const fileInfo = await FileSystemUtils.getFileInfo(pdfPath);
      
      if (!fileInfo.success) {
        return { success: false, error: 'Invalid file' };
      }

      if (fileInfo.info.extension.toLowerCase() !== '.pdf') {
        return { success: false, error: 'File must be a PDF' };
      }

      // Get PDF page count
      const pageCount = await FileSystemUtils.getPdfPageCount(pdfPath);

      // Upload the file first
      const fileResult = await this.filesController.uploadFile(pdfPath, {
        name: options.name || fileInfo.info.name,
        folder_id: options.folder_id || null
      });

      if (!fileResult.success) {
        return fileResult;
      }

      const fileId = fileResult.data.id;

      // Create original fax record
      const faxData = {
        file_id: fileId,
        uploaded_at: options.uploaded_at || new Date().toISOString()
      };

      const fax = this.repository.create(faxData);

      return {
        success: true,
        data: {
          ...fax,
          page_count: pageCount
        }
      };
    } catch (error) {
      console.error('Failed to upload fax:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get original fax by ID
   */
  async getFax(id) {
    try {
      const fax = this.repository.getById(id);

      if (!fax) {
        return { success: false, error: 'Fax not found' };
      }

      // Get page count
      const pageCount = await FileSystemUtils.getPdfPageCount(fax.stored_path);

      return {
        success: true,
        data: {
          ...fax,
          page_count: pageCount
        }
      };
    } catch (error) {
      console.error('Failed to get fax:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get all original faxes with filters
   */
  async getFaxes(filters = {}) {
    try {
      const faxes = this.repository.getAll(filters);

      return { success: true, data: faxes };
    } catch (error) {
      console.error('Failed to get faxes:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get faxes by date
   */
  async getFaxesByDate(date) {
    try {
      const faxes = this.repository.getByDate(date);

      return { success: true, data: faxes };
    } catch (error) {
      console.error('Failed to get faxes by date:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get faxes by date range
   */
  async getFaxesByDateRange(startDate, endDate) {
    try {
      const faxes = this.repository.getByDateRange(startDate, endDate);

      return { success: true, data: faxes };
    } catch (error) {
      console.error('Failed to get faxes by date range:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Delete original fax (with safety checks)
   */
  async deleteFax(id) {
    try {
      // Get fax
      const fax = this.repository.getById(id);
      if (!fax) {
        return { success: false, error: 'Fax not found' };
      }

      // Check dependencies
      const dependencies = this.repository.checkDependencies(id);

      if (dependencies.blocking.length > 0) {
        return {
          success: false,
          error: `Cannot delete fax: it has ${dependencies.blocking.join(', ')}`,
          dependencies
        };
      }

      // Delete fax record (will cascade to filtered_faxes)
      const deleted = this.repository.delete(id);

      if (!deleted) {
        return { success: false, error: 'Failed to delete fax record' };
      }

      // Delete the physical file
      const fileDeleted = await this.filesController.deleteFile(fax.file_id);

      return {
        success: true,
        message: 'Fax deleted successfully',
        fileDeleted: fileDeleted.success
      };
    } catch (error) {
      console.error('Failed to delete fax:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get filtered faxes for an original fax
   */
  async getFilteredFaxes(originalFaxId) {
    try {
      const filteredFaxes = this.repository.getFilteredFaxes(originalFaxId);

      return { success: true, data: filteredFaxes };
    } catch (error) {
      console.error('Failed to get filtered faxes:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Open fax with default PDF viewer
   */
  async openFax(id) {
    try {
      const fax = this.repository.getById(id);
      if (!fax) {
        return { success: false, error: 'Fax not found' };
      }

      // Use files controller to open
      return await this.filesController.openFile(fax.file_id);
    } catch (error) {
      console.error('Failed to open fax:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Export fax to destination
   */
  async exportFax(id, destinationPath) {
    try {
      const fax = this.repository.getById(id);
      if (!fax) {
        return { success: false, error: 'Fax not found' };
      }

      // Use files controller to export
      return await this.filesController.exportFile(fax.file_id, destinationPath);
    } catch (error) {
      console.error('Failed to export fax:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Show fax in folder
   */
  async showInFolder(id) {
    try {
      const fax = this.repository.getById(id);
      if (!fax) {
        return { success: false, error: 'Fax not found' };
      }

      // Use files controller
      return await this.filesController.showInFolder(fax.file_id);
    } catch (error) {
      console.error('Failed to show in folder:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Move fax to folder
   */
  async moveToFolder(faxId, folderId) {
    try {
      const fax = this.repository.getById(faxId);
      if (!fax) {
        return { success: false, error: 'Fax not found' };
      }

      // Move the underlying file
      const result = await this.filesController.moveToFolder(fax.file_id, folderId);

      if (result.success) {
        // Return updated fax
        return await this.getFax(faxId);
      }

      return result;
    } catch (error) {
      console.error('Failed to move fax to folder:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Toggle pin status
   */
  async togglePin(faxId) {
    try {
      const fax = this.repository.getById(faxId);
      if (!fax) {
        return { success: false, error: 'Fax not found' };
      }

      // Toggle pin on underlying file
      const result = await this.filesController.togglePin(fax.file_id);

      if (result.success) {
        // Return updated fax
        return await this.getFax(faxId);
      }

      return result;
    } catch (error) {
      console.error('Failed to toggle pin:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Update uploaded_at date
   */
  async updateUploadedAt(id, newDate) {
    try {
      const fax = this.repository.updateUploadedAt(id, newDate);

      return { success: true, data: fax };
    } catch (error) {
      console.error('Failed to update uploaded_at:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get statistics
   */
  async getStats() {
    try {
      const stats = this.repository.getStats();

      return { success: true, data: stats };
    } catch (error) {
      console.error('Failed to get stats:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get upload dates (for calendar)
   */
  async getUploadDates(year = null, month = null) {
    try {
      const dates = this.repository.getUploadDates(year, month);

      return { success: true, data: dates };
    } catch (error) {
      console.error('Failed to get upload dates:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Check dependencies before delete
   */
  async checkDependencies(id) {
    try {
      const dependencies = this.repository.checkDependencies(id);

      return { success: true, data: dependencies };
    } catch (error) {
      console.error('Failed to check dependencies:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get PDF page count
   */
  async getPageCount(id) {
    try {
      const fax = this.repository.getById(id);
      if (!fax) {
        return { success: false, error: 'Fax not found' };
      }

      const pageCount = await FileSystemUtils.getPdfPageCount(fax.stored_path);

      return { success: true, data: { page_count: pageCount } };
    } catch (error) {
      console.error('Failed to get page count:', error);
      return { success: false, error: error.message };
    }
  }
}

export default OriginalFaxesController;
