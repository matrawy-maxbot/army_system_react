/**
 * Files API Service
 * 
 * Unified API for files management.
 * Automatically switches between:
 * - Electron IPC (production)
 * - HTTP REST API (development)
 */

const BASE_URL = 'http://localhost:3001/api';

class FilesAPI {
  constructor() {
    this.mode = null;
  }

  /**
   * Detect and set API mode
   */
  detectMode() {
    if (this.mode) return this.mode;

    // Check if running in Electron with IPC
    if (window.api?.files) {
      this.mode = 'ipc';
      console.log('🔌 Using IPC API (Files - Electron)');
    } else {
      this.mode = 'http';
      console.log('🌐 Using HTTP API (Files - Dev Server)');
    }

    return this.mode;
  }

  /**
   * Make HTTP request
   */
  async httpRequest(endpoint, options = {}) {
    try {
      const response = await fetch(`${BASE_URL}${endpoint}`, {
        headers: {
          'Content-Type': 'application/json',
          ...options.headers,
        },
        ...options,
      });

      return await response.json();
    } catch (error) {
      console.error('HTTP request failed:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Upload file - supports both FormData (HTTP) and file path (IPC)
   */
  async upload(fileOrFormData, options = {}) {
    const mode = this.detectMode();

    if (mode === 'ipc') {
      // In Electron, expect file path string
      return await window.api.files.upload(fileOrFormData, options);
    } else {
      // In HTTP mode, expect FormData
      if (fileOrFormData instanceof FormData) {
        try {
          // Add folder_id to FormData if provided
          if (options.folder_id) {
            fileOrFormData.append('folder_id', options.folder_id);
          }
          
          const response = await fetch(`${BASE_URL}/files/upload`, {
            method: 'POST',
            body: fileOrFormData,
            // Don't set Content-Type header - browser will set it with boundary
          });

          return await response.json();
        } catch (error) {
          console.error('HTTP file upload failed:', error);
          return { success: false, error: error.message };
        }
      } else {
        return { success: false, error: 'In HTTP mode, please provide FormData object' };
      }
    }
  }

  /**
   * Check if running in Electron mode
   */
  isElectronMode() {
    return this.detectMode() === 'ipc';
  }

  /**
   * Upload file with dialog
   */
  async uploadWithDialog(options = {}) {
    const mode = this.detectMode();

    if (mode === 'ipc') {
      return await window.api.files.uploadWithDialog(options);
    } else {
      // In HTTP dev mode, file upload dialog is not available
      // The UI should handle this by showing an alternative input
      return { 
        success: false, 
        error: 'File upload dialog requires Electron mode. Use npm start to test file uploads.',
        devMode: true 
      };
    }
  }

  /**
   * Clone file
   */
  async clone(sourceFileId, options = {}) {
    const mode = this.detectMode();

    if (mode === 'ipc') {
      return await window.api.files.clone(sourceFileId, options);
    } else {
      return await this.httpRequest(`/files/${sourceFileId}/clone`, {
        method: 'POST',
        body: JSON.stringify(options),
      });
    }
  }

  /**
   * Get file by ID
   */
  async get(id) {
    const mode = this.detectMode();

    if (mode === 'ipc') {
      return await window.api.files.get(id);
    } else {
      return await this.httpRequest(`/files/${id}`);
    }
  }

  /**
   * Get all files with filters
   */
  async getAll(filters = {}) {
    const mode = this.detectMode();

    if (mode === 'ipc') {
      return await window.api.files.getAll(filters);
    } else {
      const params = new URLSearchParams(filters);
      return await this.httpRequest(`/files?${params}`);
    }
  }

  /**
   * Update file
   */
  async update(id, updates) {
    const mode = this.detectMode();

    if (mode === 'ipc') {
      return await window.api.files.update(id, updates);
    } else {
      return await this.httpRequest(`/files/${id}`, {
        method: 'PUT',
        body: JSON.stringify(updates),
      });
    }
  }

  /**
   * Delete file
   */
  async delete(id) {
    const mode = this.detectMode();

    if (mode === 'ipc') {
      return await window.api.files.delete(id);
    } else {
      return await this.httpRequest(`/files/${id}`, {
        method: 'DELETE',
      });
    }
  }

  /**
   * Move file to folder
   */
  async moveToFolder(fileId, folderId) {
    const mode = this.detectMode();

    if (mode === 'ipc') {
      return await window.api.files.moveToFolder(fileId, folderId);
    } else {
      return await this.httpRequest(`/files/${fileId}/move`, {
        method: 'PUT',
        body: JSON.stringify({ folder_id: folderId }),
      });
    }
  }

  /**
   * Toggle pin status
   */
  async togglePin(fileId) {
    const mode = this.detectMode();

    if (mode === 'ipc') {
      return await window.api.files.togglePin(fileId);
    } else {
      return await this.httpRequest(`/files/${fileId}/toggle-pin`, {
        method: 'PUT',
      });
    }
  }

  /**
   * Open file
   */
  async open(id) {
    const mode = this.detectMode();

    if (mode === 'ipc') {
      return await window.api.files.open(id);
    } else {
      console.warn('File open not available in HTTP mode');
      return { success: false, error: 'File open not supported in dev mode' };
    }
  }

  /**
   * Export file
   */
  async export(id, destinationPath) {
    const mode = this.detectMode();

    if (mode === 'ipc') {
      return await window.api.files.export(id, destinationPath);
    } else {
      console.warn('File export not available in HTTP mode');
      return { success: false, error: 'File export not supported in dev mode' };
    }
  }

  /**
   * Show file in folder
   */
  async showInFolder(id) {
    const mode = this.detectMode();

    if (mode === 'ipc') {
      return await window.api.files.showInFolder(id);
    } else {
      console.warn('Show in folder not available in HTTP mode');
      return { success: false, error: 'Show in folder not supported in dev mode' };
    }
  }

  /**
   * Get pinned files
   */
  async getPinned() {
    const mode = this.detectMode();

    if (mode === 'ipc') {
      return await window.api.files.getPinned();
    } else {
      return await this.httpRequest('/files/pinned');
    }
  }

  /**
   * Get file clones
   */
  async getClones(sourceFileId) {
    const mode = this.detectMode();

    if (mode === 'ipc') {
      return await window.api.files.getClones(sourceFileId);
    } else {
      return await this.httpRequest(`/files/${sourceFileId}/clones`);
    }
  }

  /**
   * Get file statistics
   */
  async getStats() {
    const mode = this.detectMode();

    if (mode === 'ipc') {
      return await window.api.files.getStats();
    } else {
      return await this.httpRequest('/files/statistics');
    }
  }

  /**
   * Get all cloned files
   */
  async getClonedFiles() {
    const mode = this.detectMode();

    if (mode === 'ipc') {
      return await window.api.files.getClonedFiles();
    } else {
      return await this.httpRequest('/files/cloned/all');
    }
  }

  /**
   * Check file dependencies
   */
  async checkDependencies(id) {
    const mode = this.detectMode();

    if (mode === 'ipc') {
      return await window.api.files.checkDependencies(id);
    } else {
      return await this.httpRequest(`/files/${id}/dependencies`);
    }
  }

  /**
   * Get current mode
   */
  getCurrentMode() {
    return this.detectMode();
  }
}

// Export singleton instance
const filesAPI = new FilesAPI();
export default filesAPI;
