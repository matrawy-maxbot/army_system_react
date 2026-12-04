/**
 * Archive API Service
 * 
 * Unified API for archive categories and folders management.
 * Automatically switches between:
 * - Electron IPC (production)
 * - HTTP REST API (development)
 */

const BASE_URL = 'http://localhost:3001/api';

class ArchiveAPI {
  constructor() {
    this.mode = null;
  }

  /**
   * Detect and set API mode
   */
  detectMode() {
    if (this.mode) return this.mode;

    // Check if running in Electron with IPC
    if (window.api?.archive) {
      this.mode = 'ipc';
      console.log('🔌 Using IPC API (Archive - Electron)');
    } else {
      this.mode = 'http';
      console.log('🌐 Using HTTP API (Archive - Dev Server)');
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

  // ============================================
  // CATEGORIES
  // ============================================

  async createCategory(data) {
    const mode = this.detectMode();

    if (mode === 'ipc') {
      return await window.api.archive.createCategory(data);
    } else {
      return await this.httpRequest('/archive/categories', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    }
  }

  async getCategoryById(id) {
    const mode = this.detectMode();

    if (mode === 'ipc') {
      return await window.api.archive.getCategoryById(id);
    } else {
      return await this.httpRequest(`/archive/categories/${id}`);
    }
  }

  async getAllCategories(options = {}) {
    const mode = this.detectMode();

    if (mode === 'ipc') {
      return await window.api.archive.getAllCategories(options);
    } else {
      const params = new URLSearchParams(options);
      return await this.httpRequest(`/archive/categories?${params}`);
    }
  }

  async getCategoryWithStats(id) {
    const mode = this.detectMode();

    if (mode === 'ipc') {
      return await window.api.archive.getCategoryWithStats(id);
    } else {
      return await this.httpRequest(`/archive/categories/${id}/stats`);
    }
  }

  async getAllCategoriesWithStats(options = {}) {
    const mode = this.detectMode();

    if (mode === 'ipc') {
      return await window.api.archive.getAllCategoriesWithStats(options);
    } else {
      const params = new URLSearchParams(options);
      return await this.httpRequest(`/archive/categories/stats?${params}`);
    }
  }

  async updateCategory(id, data) {
    const mode = this.detectMode();

    if (mode === 'ipc') {
      return await window.api.archive.updateCategory(id, data);
    } else {
      return await this.httpRequest(`/archive/categories/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      });
    }
  }

  async deleteCategory(id) {
    const mode = this.detectMode();

    if (mode === 'ipc') {
      return await window.api.archive.deleteCategory(id);
    } else {
      return await this.httpRequest(`/archive/categories/${id}`, {
        method: 'DELETE',
      });
    }
  }

  async bulkUpdateCategorySortOrder(items) {
    const mode = this.detectMode();

    if (mode === 'ipc') {
      return await window.api.archive.bulkUpdateCategorySortOrder(items);
    } else {
      return await this.httpRequest('/archive/categories/sort-order', {
        method: 'PUT',
        body: JSON.stringify({ items }),
      });
    }
  }

  // ============================================
  // FOLDERS
  // ============================================

  async createFolder(data) {
    const mode = this.detectMode();

    if (mode === 'ipc') {
      return await window.api.archive.createFolder(data);
    } else {
      return await this.httpRequest('/archive/folders', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    }
  }

  async getFolderById(id) {
    const mode = this.detectMode();

    if (mode === 'ipc') {
      return await window.api.archive.getFolderById(id);
    } else {
      return await this.httpRequest(`/archive/folders/${id}`);
    }
  }

  async getAllFolders(options = {}) {
    const mode = this.detectMode();

    if (mode === 'ipc') {
      return await window.api.archive.getAllFolders(options);
    } else {
      const params = new URLSearchParams(options);
      return await this.httpRequest(`/archive/folders?${params}`);
    }
  }

  async getFoldersByCategory(categoryId, options = {}) {
    const mode = this.detectMode();

    if (mode === 'ipc') {
      return await window.api.archive.getFoldersByCategory(categoryId, options);
    } else {
      const params = new URLSearchParams(options);
      return await this.httpRequest(`/archive/folders/by-category/${categoryId}?${params}`);
    }
  }

  async getFolderWithStats(id) {
    const mode = this.detectMode();

    if (mode === 'ipc') {
      return await window.api.archive.getFolderWithStats(id);
    } else {
      return await this.httpRequest(`/archive/folders/${id}/stats`);
    }
  }

  async getAllFoldersWithStats(options = {}) {
    const mode = this.detectMode();

    if (mode === 'ipc') {
      return await window.api.archive.getAllFoldersWithStats(options);
    } else {
      const params = new URLSearchParams(options);
      return await this.httpRequest(`/archive/folders/stats?${params}`);
    }
  }

  async updateFolder(id, data) {
    const mode = this.detectMode();

    if (mode === 'ipc') {
      return await window.api.archive.updateFolder(id, data);
    } else {
      return await this.httpRequest(`/archive/folders/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      });
    }
  }

  async deleteFolder(id) {
    const mode = this.detectMode();

    if (mode === 'ipc') {
      return await window.api.archive.deleteFolder(id);
    } else {
      return await this.httpRequest(`/archive/folders/${id}`, {
        method: 'DELETE',
      });
    }
  }

  async bulkUpdateFolderSortOrder(items) {
    const mode = this.detectMode();

    if (mode === 'ipc') {
      return await window.api.archive.bulkUpdateFolderSortOrder(items);
    } else {
      return await this.httpRequest('/archive/folders/sort-order', {
        method: 'PUT',
        body: JSON.stringify({ items }),
      });
    }
  }

  // ============================================
  // GENERAL
  // ============================================

  async getCategoryTree(options = {}) {
    const mode = this.detectMode();

    if (mode === 'ipc') {
      return await window.api.archive.getCategoryTree(options);
    } else {
      const params = new URLSearchParams(options);
      return await this.httpRequest(`/archive/tree?${params}`);
    }
  }

  async getArchiveStatistics() {
    const mode = this.detectMode();

    if (mode === 'ipc') {
      return await window.api.archive.getArchiveStatistics();
    } else {
      return await this.httpRequest('/archive/statistics');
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
const archiveAPI = new ArchiveAPI();
export default archiveAPI;
