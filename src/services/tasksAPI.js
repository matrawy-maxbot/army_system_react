/**
 * Tasks API Wrapper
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
const httpTasksAPI = {
  async create(data) {
    try {
      const response = await fetch(`${API_BASE_URL}/tasks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      return await parseResponse(response);
    } catch (error) {
      console.error('HTTP Error (create):', error);
      return { success: false, error: error.message };
    }
  },

  async getById(id) {
    try {
      const response = await fetch(`${API_BASE_URL}/tasks/${id}`);
      return await parseResponse(response);
    } catch (error) {
      console.error('HTTP Error (getById):', error);
      return { success: false, error: error.message };
    }
  },

  async getAll(options = {}) {
    try {
      const params = new URLSearchParams();
      if (options.is_completed !== undefined) {
        params.append('is_completed', options.is_completed);
      }
      if (options.orderBy) {
        params.append('orderBy', options.orderBy);
      }
      if (options.orderDir) {
        params.append('orderDir', options.orderDir);
      }

      const url = `${API_BASE_URL}/tasks${params.toString() ? '?' + params.toString() : ''}`;
      const response = await fetch(url);
      return await parseResponse(response);
    } catch (error) {
      console.error('HTTP Error (getAll):', error);
      return { success: false, error: error.message };
    }
  },

  async update(id, data) {
    try {
      const response = await fetch(`${API_BASE_URL}/tasks/${id}`, {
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

  async toggleCompletion(id) {
    try {
      const response = await fetch(`${API_BASE_URL}/tasks/${id}/toggle`, {
        method: 'PATCH'
      });
      return await parseResponse(response);
    } catch (error) {
      console.error('HTTP Error (toggleCompletion):', error);
      return { success: false, error: error.message };
    }
  },

  async delete(id) {
    try {
      const response = await fetch(`${API_BASE_URL}/tasks/${id}`, {
        method: 'DELETE'
      });
      return await parseResponse(response);
    } catch (error) {
      console.error('HTTP Error (delete):', error);
      return { success: false, error: error.message };
    }
  },

  async reorder(updates) {
    try {
      const response = await fetch(`${API_BASE_URL}/tasks/reorder`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      });
      return await parseResponse(response);
    } catch (error) {
      console.error('HTTP Error (reorder):', error);
      return { success: false, error: error.message };
    }
  },

  async getStatistics() {
    try {
      const response = await fetch(`${API_BASE_URL}/tasks/statistics`);
      return await parseResponse(response);
    } catch (error) {
      console.error('HTTP Error (getStatistics):', error);
      return { success: false, error: error.message };
    }
  }
};

/**
 * Real Electron API (IPC)
 */
const electronTasksAPI = {
  async create(data) {
    return await window.electron.ipcRenderer.invoke('tasks:create', data);
  },

  async getById(id) {
    return await window.electron.ipcRenderer.invoke('tasks:getById', id);
  },

  async getAll(options = {}) {
    return await window.electron.ipcRenderer.invoke('tasks:getAll', options);
  },

  async update(id, data) {
    return await window.electron.ipcRenderer.invoke('tasks:update', id, data);
  },

  async toggleCompletion(id) {
    return await window.electron.ipcRenderer.invoke('tasks:toggleCompletion', id);
  },

  async delete(id) {
    return await window.electron.ipcRenderer.invoke('tasks:delete', id);
  },

  async reorder(updates) {
    return await window.electron.ipcRenderer.invoke('tasks:reorder', updates);
  },

  async getStatistics() {
    return await window.electron.ipcRenderer.invoke('tasks:getStatistics');
  }
};

/**
 * Auto-selecting API
 * Uses Electron IPC if available, otherwise falls back to HTTP API
 */
const tasksAPI = {
  _getAPI() {
    if (isElectron()) {
      console.log('🔌 Using Electron IPC API (Tasks)');
      return electronTasksAPI;
    } else {
      console.log('🌐 Using HTTP API (Tasks - Dev Server)');
      return httpTasksAPI;
    }
  },

  async create(data) {
    return await this._getAPI().create(data);
  },

  async getById(id) {
    return await this._getAPI().getById(id);
  },

  async getAll(options = {}) {
    return await this._getAPI().getAll(options);
  },

  async update(id, data) {
    return await this._getAPI().update(id, data);
  },

  async toggleCompletion(id) {
    return await this._getAPI().toggleCompletion(id);
  },

  async delete(id) {
    return await this._getAPI().delete(id);
  },

  async reorder(updates) {
    return await this._getAPI().reorder(updates);
  },

  async getStatistics() {
    return await this._getAPI().getStatistics();
  },

  // Utility: Check current mode
  isElectronMode() {
    return isElectron();
  },

  getCurrentMode() {
    return isElectron() ? 'electron' : 'http';
  }
};

export default tasksAPI;
