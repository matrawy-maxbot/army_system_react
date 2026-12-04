/**
 * Files Controller
 * 
 * Unified business logic for files management.
 * Works with any FilesRepository instance.
 * 
 * Used by:
 * - Express routes (dev mode)
 * - Electron IPC handlers (production)
 */

import path from 'node:path';
import fs from 'node:fs';
import electron from 'electron';
const { shell } = electron;

import FileSystemUtils from '../../main/utils/fileSystem.js';

class FilesController {
  constructor(repository, appGetPath = null, archiveRepository = null) {
    this.repository = repository;
    this.appGetPath = appGetPath; // Electron app.getPath or null for dev mode
    this.archiveRepository = archiveRepository; // For getting category/folder names
  }

  /**
   * Get base storage path
   */
  getStoragePath() {
    if (this.appGetPath) {
      // Electron: use userData
      return path.join(this.appGetPath('userData'), 'storage');
    } else {
      // Dev: use local directory
      return path.join(process.cwd(), 'storage');
    }
  }

  /**
   * Determine file type and generate appropriate path
   * @param {Object} file - File to store
   * @param {Object} options - Upload options (folder_id, categoryName, folderName, isTemplate, isClone)
   */
  async determineStoragePath(filePath, options = {}) {
    const basePath = this.getStoragePath();
    
    // Template files go to storage/templates/
    if (options.isTemplate) {
      return FileSystemUtils.generateTemplatePath(basePath, filePath);
    }
    
    // Clone files go to storage/copies/[year]/[month]/[day]/
    if (options.isClone) {
      return FileSystemUtils.generateCopyPath(basePath, filePath);
    }
    
    // Archive files go to storage/archive/[category]/[folder]/
    if (options.folder_id && options.categoryName && options.folderName) {
      return FileSystemUtils.generateArchivePath(
        basePath,
        options.categoryName,
        options.folderName,
        filePath
      );
    }
    
    // Legacy path for files without folder (backward compatibility)
    return FileSystemUtils.generateStoredPath(basePath, filePath, new Date());
  }

  /**
   * Upload a new file
   */
  async uploadFile(filePath, options = {}) {
    try {
      // Validate source file
      const validation = await FileSystemUtils.validateFile(filePath);
      if (!validation.valid) {
        return { success: false, error: validation.error };
      }

      // Get file info
      const fileInfo = await FileSystemUtils.getFileInfo(filePath);

      // Get category and folder names if folder_id is provided
      let categoryName = null;
      let folderName = null;
      
      if (options.folder_id && this.archiveRepository) {
        try {
          const folder = this.archiveRepository.getFolderById(options.folder_id);
          if (folder) {
            folderName = folder.name;
            const category = this.archiveRepository.getCategoryById(folder.category_id);
            if (category) {
              categoryName = category.name;
            }
          }
        } catch (error) {
          console.warn('Could not get folder/category names:', error);
        }
      }

      // Generate stored path based on file type
      const storedPath = await this.determineStoragePath(filePath, {
        folder_id: options.folder_id,
        categoryName,
        folderName,
        isTemplate: options.isTemplate || false,
        isClone: false
      });

      // Ensure directory exists
      await FileSystemUtils.ensureDirectory(storedPath.directory);

      // Copy file to storage
      await FileSystemUtils.copyFile(filePath, storedPath.fullPath);

      // Create database record
      const fileData = {
        name: options.name || fileInfo.info.name,
        stored_path: storedPath.fullPath,
        original_path: filePath,
        extension: fileInfo.info.extension,
        mime_type: fileInfo.info.mimeType,
        size_bytes: validation.stats.size,
        folder_id: options.folder_id || null,
        source_file_id: null,
        is_pinned: 0,
        pin_order: null
      };

      const file = this.repository.create(fileData);

      return {
        success: true,
        data: file
      };
    } catch (error) {
      console.error('Failed to upload file:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get cloned files (files in copies folder)
   */
  async getClonedFiles() {
    try {
      const files = this.repository.getAll();
      
      console.log('📂 Total files:', files.length);
      console.log('🔍 Checking for cloned files (paths containing "copies")...');
      
      // Filter files whose stored_path contains 'copies'
      const clonedFiles = files.filter(file => {
        const hasPath = file.stored_path && file.stored_path.includes('copies');
        if (hasPath) {
          console.log('✅ Found cloned file:', file.id, file.name, file.stored_path);
        }
        return hasPath;
      });
      
      console.log('📋 Total cloned files found:', clonedFiles.length);
      
      // Sort by created_at descending (newest first)
      clonedFiles.sort((a, b) => {
        const dateA = new Date(a.created_at);
        const dateB = new Date(b.created_at);
        return dateB - dateA;
      });

      return { success: true, data: clonedFiles };
    } catch (error) {
      console.error('Failed to get cloned files:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Clone an existing file
   */
  async cloneFile(sourceFileId, options = {}) {
    try {
      // Get source file
      const sourceFile = this.repository.getById(sourceFileId);
      if (!sourceFile) {
        return { success: false, error: 'Source file not found' };
      }

      // Validate source file exists on disk
      const validation = await FileSystemUtils.validateFile(sourceFile.stored_path);
      if (!validation.valid) {
        return {
          success: false,
          error: 'Source file not found on disk'
        };
      }

      // Get category and folder names if folder_id is provided
      let categoryName = null;
      let folderName = null;
      
      const targetFolderId = options.folder_id || sourceFile.folder_id;
      
      if (targetFolderId && this.archiveRepository) {
        try {
          const folder = this.archiveRepository.getFolderById(targetFolderId);
          if (folder) {
            folderName = folder.name;
            const category = this.archiveRepository.getCategoryById(folder.category_id);
            if (category) {
              categoryName = category.name;
            }
          }
        } catch (error) {
          console.warn('Could not get folder/category names:', error);
        }
      }

      // Generate new stored path for the clone
      const storedPath = await this.determineStoragePath(sourceFile.stored_path, {
        folder_id: targetFolderId,
        categoryName,
        folderName,
        isTemplate: false,
        isClone: true
      });

      // Ensure directory exists
      await FileSystemUtils.ensureDirectory(storedPath.directory);

      // Copy file
      await FileSystemUtils.copyFile(sourceFile.stored_path, storedPath.fullPath);

      // Create database record
      const newName = options.name || `${sourceFile.name} (نسخة)`;

      const fileData = {
        name: newName,
        stored_path: storedPath.fullPath,
        original_path: sourceFile.original_path,
        extension: sourceFile.extension,
        mime_type: sourceFile.mime_type,
        size_bytes: sourceFile.size_bytes,
        folder_id: targetFolderId,
        source_file_id: sourceFileId,
        is_pinned: 0,
        pin_order: null
      };

      const clonedFile = this.repository.create(fileData);

      return {
        success: true,
        data: clonedFile
      };
    } catch (error) {
      console.error('Failed to clone file:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get file by ID
   */
  async getFile(id) {
    try {
      const file = this.repository.getById(id);

      if (!file) {
        return { success: false, error: 'File not found' };
      }

      return { success: true, data: file };
    } catch (error) {
      console.error('Failed to get file:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get all files with filters
   */
  async getFiles(filters = {}) {
    try {
      const files = this.repository.getAll(filters);

      return { success: true, data: files };
    } catch (error) {
      console.error('Failed to get files:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Update file metadata
   */
  async updateFile(id, updates) {
    try {
      const file = this.repository.update(id, updates);

      return { success: true, data: file };
    } catch (error) {
      console.error('Failed to update file:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Delete file (with safety checks)
   */
  async deleteFile(id) {
    try {
      // Get file
      const file = this.repository.getById(id);
      if (!file) {
        return { success: false, error: 'File not found' };
      }

      // Check dependencies
      const dependencies = this.repository.checkDependencies(id);

      if (dependencies.blocking.length > 0) {
        return {
          success: false,
          error: `Cannot delete file: it is used by ${dependencies.blocking.join(', ')}`,
          dependencies
        };
      }

      // Delete from database first
      const deleted = this.repository.delete(id);

      if (!deleted) {
        return { success: false, error: 'Failed to delete file record' };
      }

      // Delete physical file
      try {
        await FileSystemUtils.deleteFile(file.stored_path);
      } catch (error) {
        console.warn('Failed to delete physical file:', error);
        // Don't fail the operation if physical deletion fails
      }

      return {
        success: true,
        message: 'File deleted successfully',
        dependencies: dependencies.nonBlocking
      };
    } catch (error) {
      console.error('Failed to delete file:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Move file to folder
   */
  async moveToFolder(fileId, folderId) {
    try {
      const file = this.repository.moveToFolder(fileId, folderId);

      return { success: true, data: file };
    } catch (error) {
      console.error('Failed to move file:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Toggle pin status
   */
  async togglePin(fileId) {
    try {
      const file = this.repository.togglePin(fileId);

      return { success: true, data: file };
    } catch (error) {
      console.error('Failed to toggle pin:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Open file with default application
   */
  async openFile(id) {
    try {
      const file = this.repository.getById(id);
      if (!file) {
        return { success: false, error: 'File not found' };
      }

      // Validate file exists
      const validation = await FileSystemUtils.validateFile(file.stored_path);
      if (!validation.valid) {
        return {
          success: false,
          error: 'File not found on disk'
        };
      }

      // Open with default application
      await shell.openPath(file.stored_path);

      return { success: true, message: 'File opened' };
    } catch (error) {
      console.error('Failed to open file:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Export file to a destination
   */
  async exportFile(id, destinationPath) {
    try {
      const file = this.repository.getById(id);
      if (!file) {
        return { success: false, error: 'File not found' };
      }

      // Validate source file exists
      const validation = await FileSystemUtils.validateFile(file.stored_path);
      if (!validation.valid) {
        return {
          success: false,
          error: 'File not found on disk'
        };
      }

      // Copy to destination
      await FileSystemUtils.copyFile(file.stored_path, destinationPath);

      return {
        success: true,
        destination: destinationPath,
        message: 'File exported successfully'
      };
    } catch (error) {
      console.error('Failed to export file:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Show file in folder
   */
  async showInFolder(id) {
    try {
      const file = this.repository.getById(id);
      if (!file) {
        return { success: false, error: 'File not found' };
      }

      // Validate file exists
      const validation = await FileSystemUtils.validateFile(file.stored_path);
      if (!validation.valid) {
        return {
          success: false,
          error: 'File not found on disk'
        };
      }

      // Show in folder
      shell.showItemInFolder(file.stored_path);

      return { success: true, message: 'Folder opened' };
    } catch (error) {
      console.error('Failed to show file in folder:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get pinned files
   */
  async getPinnedFiles() {
    try {
      const files = this.repository.getPinned();

      return { success: true, data: files };
    } catch (error) {
      console.error('Failed to get pinned files:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get file clones
   */
  async getClones(sourceFileId) {
    try {
      const clones = this.repository.getClones(sourceFileId);

      return { success: true, data: clones };
    } catch (error) {
      console.error('Failed to get clones:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get file statistics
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
   * Check file dependencies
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
   * Move file to templates folder (physical file on disk)
   */
  async moveFileToTemplatesFolder(fileId) {
    try {
      const file = this.repository.getById(fileId);
      if (!file) {
        return { success: false, error: 'File not found' };
      }

      // Check if file exists on disk
      const validation = await FileSystemUtils.validateFile(file.stored_path);
      if (!validation.valid) {
        return { success: false, error: 'File not found on disk' };
      }

      // Generate new path in templates folder
      const basePath = this.getStoragePath();
      const newPath = FileSystemUtils.generateTemplatePath(basePath, file.stored_path);

      // Ensure directory exists
      await FileSystemUtils.ensureDirectory(newPath.directory);

      // Move file (copy then delete original)
      await FileSystemUtils.copyFile(file.stored_path, newPath.fullPath);
      await FileSystemUtils.deleteFile(file.stored_path);

      // Update database with new path
      this.repository.update(fileId, { stored_path: newPath.fullPath });

      return {
        success: true,
        oldPath: file.stored_path,
        newPath: newPath.fullPath
      };
    } catch (error) {
      console.error('Failed to move file to templates folder:', error);
      return { success: false, error: error.message };
    }
  }
}

export default FilesController;
