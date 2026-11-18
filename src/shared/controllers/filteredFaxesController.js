/**
 * Filtered Faxes Controller
 * 
 * Business logic for filtered faxes management.
 * Handles page extraction, ordering, and validation.
 */

import * as fileSystem from '../../main/utils/fileSystem.js';
import path from 'path';

export default class FilteredFaxesController {
  constructor(filteredFaxesRepository, originalFaxesRepository, filesRepository, app = null) {
    this.filteredFaxesRepo = filteredFaxesRepository;
    this.originalFaxesRepo = originalFaxesRepository;
    this.filesRepo = filesRepository;
    this.app = app;
  }

  /**
   * Create a new filtered fax by extracting pages from original fax
   * @param {number} originalFaxId - Original fax ID
   * @param {string} name - Name for the filtered fax
   * @param {Array<number>} pageNumbers - Page numbers to extract (1-based)
   * @param {string} note - Optional note
   * @returns {Promise<Object>} Created filtered fax with details
   */
  async createFilteredFax(originalFaxId, name, pageNumbers, note = null) {
    try {
      // 1. Validate original fax exists
      const originalFax = this.originalFaxesRepo.getById(originalFaxId);
      if (!originalFax) {
        return {
          success: false,
          error: 'Original fax not found'
        };
      }

      // 2. Get original fax file
      const originalFile = this.filesRepo.getById(originalFax.file_id);
      if (!originalFile) {
        return {
          success: false,
          error: 'Original fax file not found'
        };
      }

      // 3. Validate file exists physically
      const fileValidation = await fileSystem.validateFile(originalFile.stored_path);
      if (!fileValidation.valid) {
        return {
          success: false,
          error: `Original fax file error: ${fileValidation.error}`
        };
      }

      // 4. Get PDF page count
      const pageCountResult = await fileSystem.getPdfPageCount(originalFile.stored_path);
      if (!pageCountResult.success) {
        return {
          success: false,
          error: 'Failed to read PDF page count'
        };
      }

      const totalPages = pageCountResult.pageCount;

      // 5. Validate page numbers
      if (!pageNumbers || pageNumbers.length === 0) {
        return {
          success: false,
          error: 'At least one page must be selected'
        };
      }

      const invalidPages = pageNumbers.filter(num => num < 1 || num > totalPages);
      if (invalidPages.length > 0) {
        return {
          success: false,
          error: `Invalid page numbers: ${invalidPages.join(', ')}. PDF has ${totalPages} pages.`
        };
      }

      // 6. Check if any page is already used
      for (const pageNum of pageNumbers) {
        const used = this.filteredFaxesRepo.checkIfPageUsed(originalFaxId, pageNum);
        if (used) {
          return {
            success: false,
            error: `Page ${pageNum} is already used in "${used.filtered_fax_name}"`,
            usedInFilteredFax: {
              id: used.filtered_fax_id,
              name: used.filtered_fax_name
            }
          };
        }
      }

      // 7. Get storage path setting
      const storageSetting = this.filesRepo.db.prepare(
        'SELECT value FROM settings WHERE key = ?'
      ).get('storage_path');

      if (!storageSetting) {
        return {
          success: false,
          error: 'Storage path not configured'
        };
      }

      const storagePath = storageSetting.value;

      // 8. Generate new file path
      const filePathInfo = fileSystem.generateStoredPath(
        path.join(storagePath, 'files'),
        `${name}.pdf`
      );

      // Ensure directory exists
      await fileSystem.ensureDirectory(filePathInfo.directory);

      // 9. Extract pages to new PDF
      const extractResult = await fileSystem.extractPdfPages(
        originalFile.stored_path,
        pageNumbers,
        filePathInfo.fullPath
      );

      if (!extractResult.success) {
        return {
          success: false,
          error: `Failed to extract pages: ${extractResult.error || 'Unknown error'}`
        };
      }

      // 10. Get file size
      const fileStats = await fileSystem.validateFile(filePathInfo.fullPath);
      const fileSize = fileStats.stats.size;

      // 11. Create file record in database
      const fileRecord = this.filesRepo.create({
        name: `${name}.pdf`,
        stored_path: filePathInfo.fullPath,
        original_path: null,
        extension: '.pdf',
        mime_type: 'application/pdf',
        size_bytes: fileSize,
        folder_id: null,
        source_file_id: originalFile.id
      });

      // 12. Prepare pages data
      const pagesData = pageNumbers.map((pageNum, index) => ({
        sourcePageNumber: pageNum,
        pageOrder: index + 1,
        isPrimary: index === pageNumbers.length - 1 // Last page is primary by default
      }));

      // 13. Create filtered fax record with pages (transaction)
      const filteredFax = this.filteredFaxesRepo.createTransaction(
        originalFaxId,
        fileRecord.id,
        name,
        pagesData,
        note
      );

      // 14. Get complete statistics
      const statistics = this.filteredFaxesRepo.getStatistics(filteredFax.id);

      return {
        success: true,
        data: statistics
      };

    } catch (error) {
      console.error('Error creating filtered fax:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get all filtered faxes
   * @returns {Promise<Object>} All filtered faxes
   */
  async getAllFilteredFaxes() {
    try {
      const faxes = this.filteredFaxesRepo.getAll();
      return {
        success: true,
        data: faxes
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get filtered fax by ID
   * @param {number} id - Filtered fax ID
   * @returns {Promise<Object>} Filtered fax details
   */
  async getFilteredFaxById(id) {
    try {
      const fax = this.filteredFaxesRepo.getById(id);
      if (!fax) {
        return {
          success: false,
          error: 'Filtered fax not found'
        };
      }

      return {
        success: true,
        data: fax
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get all filtered faxes for an original fax
   * @param {number} originalFaxId - Original fax ID
   * @returns {Promise<Object>} Filtered faxes
   */
  async getByOriginalFaxId(originalFaxId) {
    try {
      const faxes = this.filteredFaxesRepo.getByOriginalFaxId(originalFaxId);
      return {
        success: true,
        data: faxes
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Update filtered fax metadata
   * @param {number} id - Filtered fax ID
   * @param {Object} data - Data to update (name, note)
   * @returns {Promise<Object>} Update result
   */
  async updateFilteredFax(id, data) {
    try {
      const fax = this.filteredFaxesRepo.getById(id);
      if (!fax) {
        return {
          success: false,
          error: 'Filtered fax not found'
        };
      }

      const updated = this.filteredFaxesRepo.update(id, data);
      if (!updated) {
        return {
          success: false,
          error: 'No changes made'
        };
      }

      const updatedFax = this.filteredFaxesRepo.getById(id);
      return {
        success: true,
        data: updatedFax
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Delete filtered fax (checks for reply first)
   * @param {number} id - Filtered fax ID
   * @returns {Promise<Object>} Delete result
   */
  async deleteFilteredFax(id) {
    try {
      const fax = this.filteredFaxesRepo.getById(id);
      if (!fax) {
        return {
          success: false,
          error: 'Filtered fax not found'
        };
      }

      // Check if has reply
      const reply = this.filteredFaxesRepo.checkHasReply(id);
      if (reply) {
        return {
          success: false,
          error: 'Cannot delete filtered fax that has a reply',
          hasReply: true,
          reply: {
            id: reply.id,
            name: reply.name,
            status: reply.status
          }
        };
      }

      // Delete physical file
      await fileSystem.deleteFile(fax.stored_path);

      // Delete file record
      this.filesRepo.delete(fax.file_id);

      // Delete filtered fax record (pages cascade automatically)
      this.filteredFaxesRepo.delete(id);

      return {
        success: true,
        message: 'Filtered fax deleted successfully'
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get pages for a filtered fax
   * @param {number} filteredFaxId - Filtered fax ID
   * @returns {Promise<Object>} Pages list
   */
  async getPages(filteredFaxId) {
    try {
      const fax = this.filteredFaxesRepo.getById(filteredFaxId);
      if (!fax) {
        return {
          success: false,
          error: 'Filtered fax not found'
        };
      }

      const pages = this.filteredFaxesRepo.getPages(filteredFaxId);
      return {
        success: true,
        data: pages
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get unused pages for an original fax
   * @param {number} originalFaxId - Original fax ID
   * @returns {Promise<Object>} Unused page numbers
   */
  async getUnusedPages(originalFaxId) {
    try {
      const originalFax = this.originalFaxesRepo.getById(originalFaxId);
      if (!originalFax) {
        return {
          success: false,
          error: 'Original fax not found'
        };
      }

      const file = this.filesRepo.getById(originalFax.file_id);
      if (!file) {
        return {
          success: false,
          error: 'Original fax file not found'
        };
      }

      // Get total page count
      const pageCountResult = await fileSystem.getPdfPageCount(file.stored_path);
      if (!pageCountResult.success) {
        return {
          success: false,
          error: 'Failed to read PDF'
        };
      }

      const totalPages = pageCountResult.pageCount;
      const usedPages = this.filteredFaxesRepo.getUsedPageNumbers(originalFaxId);

      // Calculate unused pages
      const unusedPages = [];
      for (let i = 1; i <= totalPages; i++) {
        if (!usedPages.includes(i)) {
          unusedPages.push(i);
        }
      }

      return {
        success: true,
        data: {
          total_pages: totalPages,
          used_pages: usedPages,
          unused_pages: unusedPages,
          unused_count: unusedPages.length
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
   * Set primary page for a filtered fax
   * @param {number} filteredFaxId - Filtered fax ID
   * @param {number} pageId - Page ID to set as primary
   * @returns {Promise<Object>} Result
   */
  async setPrimaryPage(filteredFaxId, pageId) {
    try {
      const fax = this.filteredFaxesRepo.getById(filteredFaxId);
      if (!fax) {
        return {
          success: false,
          error: 'Filtered fax not found'
        };
      }

      const page = this.filteredFaxesRepo.getPageById(pageId);
      if (!page) {
        return {
          success: false,
          error: 'Page not found'
        };
      }

      if (page.filtered_fax_id !== filteredFaxId) {
        return {
          success: false,
          error: 'Page does not belong to this filtered fax'
        };
      }

      const updated = this.filteredFaxesRepo.setPrimaryPage(filteredFaxId, pageId);
      if (!updated) {
        return {
          success: false,
          error: 'Failed to set primary page'
        };
      }

      return {
        success: true,
        message: 'Primary page set successfully'
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get statistics for a filtered fax
   * @param {number} filteredFaxId - Filtered fax ID
   * @returns {Promise<Object>} Statistics
   */
  async getStatistics(filteredFaxId) {
    try {
      const statistics = this.filteredFaxesRepo.getStatistics(filteredFaxId);
      if (!statistics) {
        return {
          success: false,
          error: 'Filtered fax not found'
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
   * Check dependencies (reply) before delete
   * @param {number} filteredFaxId - Filtered fax ID
   * @returns {Promise<Object>} Dependencies info
   */
  async checkDependencies(filteredFaxId) {
    try {
      const fax = this.filteredFaxesRepo.getById(filteredFaxId);
      if (!fax) {
        return {
          success: false,
          error: 'Filtered fax not found'
        };
      }

      const reply = this.filteredFaxesRepo.checkHasReply(filteredFaxId);

      return {
        success: true,
        data: {
          has_reply: !!reply,
          reply: reply || null,
          can_delete: !reply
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
   * Get file details for a filtered fax
   * @param {number} filteredFaxId - Filtered fax ID
   * @returns {Promise<Object>} File details
   */
  async getFile(filteredFaxId) {
    try {
      const fax = this.filteredFaxesRepo.getById(filteredFaxId);
      if (!fax) {
        return {
          success: false,
          error: 'Filtered fax not found'
        };
      }

      const file = this.filesRepo.getById(fax.file_id);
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

  /**
   * Proxy methods to FilesController for file operations
   */

  async readFile(filteredFaxId) {
    const fileResult = await this.getFile(filteredFaxId);
    if (!fileResult.success) return fileResult;
    
    return await fileSystem.validateFile(fileResult.data.stored_path);
  }

  async pinFile(filteredFaxId) {
    const fax = this.filteredFaxesRepo.getById(filteredFaxId);
    if (!fax) {
      return { success: false, error: 'Filtered fax not found' };
    }
    return { success: true, message: 'Use filesController.pinFile with file_id' };
  }

  async unpinFile(filteredFaxId) {
    const fax = this.filteredFaxesRepo.getById(filteredFaxId);
    if (!fax) {
      return { success: false, error: 'Filtered fax not found' };
    }
    return { success: true, message: 'Use filesController.unpinFile with file_id' };
  }
}
