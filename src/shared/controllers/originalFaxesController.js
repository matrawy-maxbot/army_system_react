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

import path from 'node:path';
import FilesController from './filesController.js';
import FileSystemUtils from '../../main/utils/fileSystem.js';

class OriginalFaxesController {
  constructor(repository, filesRepository, appGetPath = null) {
    this.repository = repository;
    this.filesRepository = filesRepository;
    this.filesController = new FilesController(filesRepository, appGetPath);
  }

  /**
   * Upload multiple files (PDFs + images) and merge them into one original fax
   */
  async uploadMultipleFiles(files, options = {}) {
    try {
      console.log('[OriginalFaxesController] Uploading multiple files:', { count: files.length, options });
      
      const tempDir = path.join(process.cwd(), 'storage', 'temp');
      await FileSystemUtils.ensureDirectory(tempDir);
      
      const pdfPaths = [];
      const tempFiles = [];
      
      // Process each file
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const fileInfo = await FileSystemUtils.getFileInfo(file.path);
        
        if (!fileInfo.success) {
          console.error('[OriginalFaxesController] Invalid file:', file.path);
          continue;
        }
        
        const ext = fileInfo.info.extension.toLowerCase();
        console.log('[OriginalFaxesController] Processing file:', { name: file.name, ext });
        
        if (ext === '.pdf') {
          // PDF file - add directly
          pdfPaths.push(file.path);
        } else if (['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp'].includes(ext)) {
          // Image file - convert to PDF first
          const tempPdfPath = path.join(tempDir, `image_${i}_${Date.now()}.pdf`);
          
          console.log('[OriginalFaxesController] Converting image to PDF:', file.name);
          const convertResult = await FileSystemUtils.convertImageToPdf(file.path, tempPdfPath);
          
          if (convertResult.success) {
            pdfPaths.push(convertResult.path);
            tempFiles.push(convertResult.path);
          } else {
            console.error('[OriginalFaxesController] Failed to convert image:', file.name, convertResult.error);
          }
        } else {
          console.warn('[OriginalFaxesController] Unsupported file type:', ext);
        }
      }
      
      if (pdfPaths.length === 0) {
        console.error('[OriginalFaxesController] No valid files to merge');
        return { success: false, error: 'No valid PDF or image files found' };
      }
      
      console.log('[OriginalFaxesController] Merging', pdfPaths.length, 'PDFs');
      
      // Merge all PDFs
      const mergedPdfPath = path.join(tempDir, `merged_${Date.now()}.pdf`);
      const mergeResult = await FileSystemUtils.mergePdfs(pdfPaths, mergedPdfPath);
      
      if (!mergeResult.success) {
        console.error('[OriginalFaxesController] Failed to merge PDFs:', mergeResult.error);
        
        // Clean up temp files
        for (const tempFile of tempFiles) {
          try {
            await FileSystemUtils.deleteFile(tempFile);
          } catch (e) {
            console.warn('[OriginalFaxesController] Failed to delete temp file:', tempFile);
          }
        }
        
        return { success: false, error: 'Failed to merge files: ' + mergeResult.error };
      }
      
      tempFiles.push(mergedPdfPath);
      
      console.log('[OriginalFaxesController] Merged PDF created:', mergedPdfPath);
      console.log('[OriginalFaxesController] Total pages:', mergeResult.pageCount);
      
      // Upload the merged PDF
      const uploadResult = await this.uploadFax(mergedPdfPath, {
        name: options.name || `فاكس_${new Date().toLocaleDateString('ar-EG')}`,
        uploaded_at: options.uploaded_at || new Date().toISOString(),
        folder_id: options.folder_id || null
      });
      
      // Clean up all temp files
      for (const tempFile of tempFiles) {
        try {
          await FileSystemUtils.deleteFile(tempFile);
          console.log('[OriginalFaxesController] Cleaned up temp file:', tempFile);
        } catch (e) {
          console.warn('[OriginalFaxesController] Failed to delete temp file:', tempFile);
        }
      }
      
      console.log('[OriginalFaxesController] Upload complete:', uploadResult);
      return uploadResult;
      
    } catch (error) {
      console.error('[OriginalFaxesController] Failed to upload multiple files:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Upload a new original fax (PDF file)
   */
  async uploadFax(pdfPath, options = {}) {
    try {
      console.log('[OriginalFaxesController] Uploading fax:', { pdfPath, options });
      
      // Validate it's a PDF
      const fileInfo = await FileSystemUtils.getFileInfo(pdfPath);
      console.log('[OriginalFaxesController] File info:', fileInfo);
      
      if (!fileInfo.success) {
        console.error('[OriginalFaxesController] Invalid file');
        return { success: false, error: 'Invalid file' };
      }

      if (fileInfo.info.extension.toLowerCase() !== '.pdf') {
        console.error('[OriginalFaxesController] File is not PDF:', fileInfo.info.extension);
        return { success: false, error: 'File must be a PDF' };
      }

      // Get PDF page count
      console.log('[OriginalFaxesController] Getting page count...');
      const pageCountResult = await FileSystemUtils.getPdfPageCount(pdfPath);
      console.log('[OriginalFaxesController] Page count result:', pageCountResult);
      
      const pageCount = pageCountResult.success ? pageCountResult.pageCount : 0;
      console.log('[OriginalFaxesController] Page count:', pageCount);

      // Upload the file first
      console.log('[OriginalFaxesController] Uploading file...');
      const fileResult = await this.filesController.uploadFile(pdfPath, {
        name: options.name || fileInfo.info.name,
        folder_id: options.folder_id || null
      });
      console.log('[OriginalFaxesController] File upload result:', fileResult);

      if (!fileResult.success) {
        console.error('[OriginalFaxesController] File upload failed:', fileResult.error);
        return fileResult;
      }

      const fileId = fileResult.data.id;
      console.log('[OriginalFaxesController] File ID:', fileId);

      // Create original fax record
      const faxData = {
        file_id: fileId,
        uploaded_at: options.uploaded_at || new Date().toISOString()
      };
      console.log('[OriginalFaxesController] Creating fax record:', faxData);

      const fax = this.repository.create(faxData);
      console.log('[OriginalFaxesController] Fax record created:', fax);

      // Generate thumbnails for all pages
      console.log('[OriginalFaxesController] Generating thumbnails...');
      const storedPath = fileResult.data.stored_path;
      const thumbnailsDir = storedPath.replace('.pdf', '_thumbnails');
      
      const thumbnailsResult = await FileSystemUtils.extractAndSavePdfThumbnails(
        storedPath,
        thumbnailsDir,
        { scale: 2 }
      );
      
      if (thumbnailsResult.success) {
        console.log('[OriginalFaxesController] Generated', thumbnailsResult.thumbnails.length, 'thumbnails');
      } else {
        console.warn('[OriginalFaxesController] Failed to generate thumbnails:', thumbnailsResult.error);
      }

      const result = {
        success: true,
        data: {
          ...fax,
          page_count: pageCount,
          thumbnails_dir: thumbnailsResult.success ? thumbnailsDir : null
        }
      };
      
      console.log('[OriginalFaxesController] Upload complete:', result);
      return result;
    } catch (error) {
      console.error('[OriginalFaxesController] Failed to upload fax:', error);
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
      console.log('[OriginalFaxesController] Getting fax by ID:', id);
      
      const fax = this.repository.getById(id);
      console.log('[OriginalFaxesController] Fax from DB:', fax);

      if (!fax) {
        console.error('[OriginalFaxesController] Fax not found');
        return { success: false, error: 'Fax not found' };
      }

      // Get page count
      console.log('[OriginalFaxesController] Getting page count for:', fax.stored_path);
      const pageCountResult = await FileSystemUtils.getPdfPageCount(fax.stored_path);
      console.log('[OriginalFaxesController] Page count result:', pageCountResult);
      
      const pageCount = pageCountResult.success ? pageCountResult.pageCount : 0;
      console.log('[OriginalFaxesController] Final page count:', pageCount);

      const result = {
        success: true,
        data: {
          ...fax,
          page_count: pageCount
        }
      };
      
      console.log('[OriginalFaxesController] Returning result:', result);
      return result;
    } catch (error) {
      console.error('[OriginalFaxesController] Failed to get fax:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get all original faxes with filters
   */
  async getFaxes(filters = {}) {
    try {
      const faxes = this.repository.getAll(filters);

      // Calculate page count for each fax
      const faxesWithPageCount = await Promise.all(
        faxes.map(async (fax) => {
          const pageCountResult = await FileSystemUtils.getPdfPageCount(fax.stored_path);
          return {
            ...fax,
            page_count: pageCountResult.success ? pageCountResult.pageCount : 0
          };
        })
      );

      return { success: true, data: faxesWithPageCount };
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
      console.log('[OriginalFaxesController] Deleting fax:', id);
      
      // Get fax
      const fax = this.repository.getById(id);
      if (!fax) {
        console.error('[OriginalFaxesController] Fax not found');
        return { success: false, error: 'Fax not found' };
      }

      console.log('[OriginalFaxesController] Fax found:', fax);
      const fileId = fax.file_id;

      // Check dependencies
      const dependencies = this.repository.checkDependencies(id);
      console.log('[OriginalFaxesController] Dependencies:', dependencies);

      if (dependencies.blocking.length > 0) {
        console.error('[OriginalFaxesController] Has blocking dependencies:', dependencies.blocking);
        return {
          success: false,
          error: `Cannot delete fax: it has ${dependencies.blocking.join(', ')}`,
          dependencies
        };
      }

      // Delete fax record first (will cascade to filtered_faxes due to ON DELETE CASCADE)
      console.log('[OriginalFaxesController] Deleting fax record...');
      const deleted = this.repository.delete(id);

      if (!deleted) {
        console.error('[OriginalFaxesController] Failed to delete fax record');
        return { success: false, error: 'Failed to delete fax record' };
      }

      console.log('[OriginalFaxesController] Fax record deleted, now deleting file...');

      // Now delete the physical file (after fax record is deleted, no more foreign key constraint)
      const fileDeleted = await this.filesController.deleteFile(fileId);
      console.log('[OriginalFaxesController] File delete result:', fileDeleted);

      return {
        success: true,
        message: 'Fax deleted successfully',
        fileDeleted: fileDeleted.success
      };
    } catch (error) {
      console.error('[OriginalFaxesController] Failed to delete fax:', error);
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

      const pageCountResult = await FileSystemUtils.getPdfPageCount(fax.stored_path);

      if (!pageCountResult.success) {
        return { success: false, error: pageCountResult.error };
      }

      return { success: true, data: { page_count: pageCountResult.pageCount } };
    } catch (error) {
      console.error('Failed to get page count:', error);
      return { success: false, error: error.message };
    }
  }
  /**
   * Get page images for an original fax (from pre-generated thumbnails)
   * @param {number} originalFaxId - Original fax ID
   * @param {number[]} pageNumbers - Page numbers to get (1-based), empty for all
   * @returns {Promise<Object>} Result with page images as base64
   */
  async getPageImages(originalFaxId, pageNumbers = []) {
    try {
      console.log('[OriginalFaxesController] Getting page images for fax:', originalFaxId);
      
      const fax = this.repository.getById(originalFaxId);
      if (!fax) {
        return { success: false, error: 'Original fax not found' };
      }
      
      // Check if thumbnails directory exists
      const thumbnailsDir = fax.stored_path.replace('.pdf', '_thumbnails');
      const fs = await import('fs/promises');
      
      try {
        await fs.access(thumbnailsDir);
        console.log('[OriginalFaxesController] Thumbnails directory exists:', thumbnailsDir);
      } catch (err) {
        // Thumbnails don't exist, generate them now
        console.log('[OriginalFaxesController] Thumbnails not found, generating...');
        const thumbnailsResult = await FileSystemUtils.extractAndSavePdfThumbnails(
          fax.stored_path,
          thumbnailsDir,
          { scale: 2 }
        );
        
        if (!thumbnailsResult.success) {
          // Fall back to on-the-fly generation
          return await FileSystemUtils.extractPdfPageImages(
            fax.stored_path,
            pageNumbers,
            { scale: 2 }
          );
        }
      }
      
      // Read thumbnails from disk
      const pageCountResult = await FileSystemUtils.getPdfPageCount(fax.stored_path);
      const totalPages = pageCountResult.success ? pageCountResult.pageCount : 0;
      
      const pagesToLoad = pageNumbers.length > 0 ? pageNumbers : Array.from({ length: totalPages }, (_, i) => i + 1);
      
      const images = [];
      for (const pageNum of pagesToLoad) {
        const thumbnailPath = path.join(thumbnailsDir, `page-${pageNum}.png`);
        
        try {
          const imageBuffer = await fs.readFile(thumbnailPath);
          const base64 = imageBuffer.toString('base64');
          images.push({
            page: pageNum,
            base64: `data:image/png;base64,${base64}`
          });
        } catch (err) {
          console.warn('[OriginalFaxesController] Failed to read thumbnail:', thumbnailPath);
        }
      }
      
      return {
        success: true,
        images
      };
    } catch (error) {
      console.error('[OriginalFaxesController] Failed to get page images:', error);
      return { success: false, error: error.message };
    }
  }
}

export default OriginalFaxesController;
