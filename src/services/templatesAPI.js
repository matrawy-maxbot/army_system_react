/**
 * Templates API Wrapper
 * 
 * Automatically switches between:
 * - HTTP API (when running in browser dev mode)
 * - Electron IPC (when running as Electron app)
 */

const API_BASE_URL = 'http://localhost:3001/api';

/**
 * Check if running in Electron environment
 */
function isElectron() {
  return !!(window.electron?.ipcRenderer);
}

/**
 * Helper function to safely parse JSON response
 */
async function parseResponse(response) {
  const text = await response.text();
  if (!text || text.trim() === '') {
    return { success: false, error: 'Empty response from server' };
  }
  try {
    return JSON.parse(text);
  } catch (error) {
    console.error('Failed to parse JSON:', text);
    return { success: false, error: 'Invalid JSON response from server' };
  }
}

/**
 * HTTP API for Browser Dev Mode
 */
const httpTemplatesAPI = {
  async create(fileId, name, sortOrder = null) {
    try {
      const response = await fetch(`${API_BASE_URL}/templates`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ file_id: fileId, name, sort_order: sortOrder })
      });
      return await parseResponse(response);
    } catch (error) {
      console.error('HTTP Error (create):', error);
      return { success: false, error: error.message };
    }
  },

  async getById(id) {
    try {
      const response = await fetch(`${API_BASE_URL}/templates/${id}`);
      return await parseResponse(response);
    } catch (error) {
      console.error('HTTP Error (getById):', error);
      return { success: false, error: error.message };
    }
  },

  async getAll() {
    try {
      const response = await fetch(`${API_BASE_URL}/templates`);
      return await parseResponse(response);
    } catch (error) {
      console.error('HTTP Error (getAll):', error);
      return { success: false, error: error.message };
    }
  },

  async update(id, data) {
    try {
      const response = await fetch(`${API_BASE_URL}/templates/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      return await parseResponse(response);
    } catch (error) {
      console.error('HTTP Error (update):', error);
      return { success: false, error: error.message };
    }
  },

  async delete(id) {
    try {
      const response = await fetch(`${API_BASE_URL}/templates/${id}`, {
        method: 'DELETE'
      });
      return await parseResponse(response);
    } catch (error) {
      console.error('HTTP Error (delete):', error);
      return { success: false, error: error.message };
    }
  },

  async updateSortOrder(templateOrders) {
    try {
      const response = await fetch(`${API_BASE_URL}/templates/sort-order`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ template_orders: templateOrders })
      });
      return await parseResponse(response);
    } catch (error) {
      console.error('HTTP Error (updateSortOrder):', error);
      return { success: false, error: error.message };
    }
  },

  async getRepliesUsingTemplate(templateId) {
    try {
      const response = await fetch(`${API_BASE_URL}/templates/${templateId}/replies`);
      return await parseResponse(response);
    } catch (error) {
      console.error('HTTP Error (getRepliesUsingTemplate):', error);
      return { success: false, error: error.message };
    }
  },

  async clone(templateId) {
    try {
      const response = await fetch(`${API_BASE_URL}/templates/${templateId}/clone`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      return await parseResponse(response);
    } catch (error) {
      console.error('HTTP Error (clone):', error);
      return { success: false, error: error.message };
    }
  }
};

/**
 * Real Electron API (IPC)
 */
const electronTemplatesAPI = {
  async create(fileId, name, sortOrder = null) {
    return await window.electron.ipcRenderer.invoke('templates:create', fileId, name, sortOrder);
  },

  async getById(id) {
    return await window.electron.ipcRenderer.invoke('templates:getById', id);
  },

  async getAll() {
    return await window.electron.ipcRenderer.invoke('templates:getAll');
  },

  async update(id, data) {
    return await window.electron.ipcRenderer.invoke('templates:update', id, data);
  },

  async delete(id) {
    return await window.electron.ipcRenderer.invoke('templates:delete', id);
  },

  async updateSortOrder(templateOrders) {
    return await window.electron.ipcRenderer.invoke('templates:updateSortOrder', templateOrders);
  },

  async getRepliesUsingTemplate(templateId) {
    return await window.electron.ipcRenderer.invoke('templates:getRepliesUsingTemplate', templateId);
  },

  async clone(templateId) {
    return await window.electron.ipcRenderer.invoke('templates:clone', templateId);
  }
};

/**
 * Auto-selecting API
 * Uses Electron IPC if available, otherwise falls back to HTTP API
 */
const templatesAPI = {
  _getAPI() {
    if (isElectron()) {
      console.log('🔌 Using Electron IPC API (Templates)');
      return electronTemplatesAPI;
    } else {
      console.log('🌐 Using HTTP API (Templates - Dev Server)');
      return httpTemplatesAPI;
    }
  },

  async create(fileId, name, sortOrder = null) {
    return await this._getAPI().create(fileId, name, sortOrder);
  },

  async getById(id) {
    return await this._getAPI().getById(id);
  },

  async getAll() {
    return await this._getAPI().getAll();
  },

  async update(id, data) {
    return await this._getAPI().update(id, data);
  },

  async delete(id) {
    return await this._getAPI().delete(id);
  },

  async updateSortOrder(templateOrders) {
    return await this._getAPI().updateSortOrder(templateOrders);
  },

  async getRepliesUsingTemplate(templateId) {
    return await this._getAPI().getRepliesUsingTemplate(templateId);
  },

  async clone(templateId) {
    return await this._getAPI().clone(templateId);
  },

  // Utility: Check current mode
  isElectronMode() {
    return isElectron();
  },

  getCurrentMode() {
    return isElectron() ? 'electron' : 'http';
  }
};

export default templatesAPI;
