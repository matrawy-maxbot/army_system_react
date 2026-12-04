/**
 * Reminders API Wrapper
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
const httpRemindersAPI = {
  async create(data) {
    try {
      const response = await fetch(`${API_BASE_URL}/reminders`, {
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
      const response = await fetch(`${API_BASE_URL}/reminders/${id}`);
      return await parseResponse(response);
    } catch (error) {
      console.error('HTTP Error (getById):', error);
      return { success: false, error: error.message };
    }
  },

  async getAll(options = {}) {
    try {
      const params = new URLSearchParams();
      if (options.is_active !== undefined) {
        params.append('is_active', options.is_active);
      }
      if (options.orderBy) {
        params.append('orderBy', options.orderBy);
      }
      if (options.orderDir) {
        params.append('orderDir', options.orderDir);
      }

      const url = `${API_BASE_URL}/reminders${params.toString() ? '?' + params.toString() : ''}`;
      const response = await fetch(url);
      return await parseResponse(response);
    } catch (error) {
      console.error('HTTP Error (getAll):', error);
      return { success: false, error: error.message };
    }
  },

  async getByOriginalFax(originalFaxId) {
    try {
      const response = await fetch(`${API_BASE_URL}/reminders/original-fax/${originalFaxId}`);
      return await parseResponse(response);
    } catch (error) {
      console.error('HTTP Error (getByOriginalFax):', error);
      return { success: false, error: error.message };
    }
  },

  async getByFilteredFax(filteredFaxId) {
    try {
      const response = await fetch(`${API_BASE_URL}/reminders/filtered-fax/${filteredFaxId}`);
      return await parseResponse(response);
    } catch (error) {
      console.error('HTTP Error (getByFilteredFax):', error);
      return { success: false, error: error.message };
    }
  },

  async getStandalone() {
    try {
      const response = await fetch(`${API_BASE_URL}/reminders/standalone`);
      return await parseResponse(response);
    } catch (error) {
      console.error('HTTP Error (getStandalone):', error);
      return { success: false, error: error.message };
    }
  },

  async update(id, data) {
    try {
      const response = await fetch(`${API_BASE_URL}/reminders/${id}`, {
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

  async toggleActive(id) {
    try {
      const response = await fetch(`${API_BASE_URL}/reminders/${id}/toggle-active`, {
        method: 'PATCH'
      });
      return await parseResponse(response);
    } catch (error) {
      console.error('HTTP Error (toggleActive):', error);
      return { success: false, error: error.message };
    }
  },

  async delete(id) {
    try {
      const response = await fetch(`${API_BASE_URL}/reminders/${id}`, {
        method: 'DELETE'
      });
      return await parseResponse(response);
    } catch (error) {
      console.error('HTTP Error (delete):', error);
      return { success: false, error: error.message };
    }
  },

  async addAttachment(reminderId, fileId, sortOrder = 0) {
    try {
      const response = await fetch(`${API_BASE_URL}/reminders/${reminderId}/attachments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ file_id: fileId, sort_order: sortOrder })
      });
      return await parseResponse(response);
    } catch (error) {
      console.error('HTTP Error (addAttachment):', error);
      return { success: false, error: error.message };
    }
  },

  async getAttachments(reminderId) {
    try {
      const response = await fetch(`${API_BASE_URL}/reminders/${reminderId}/attachments`);
      return await parseResponse(response);
    } catch (error) {
      console.error('HTTP Error (getAttachments):', error);
      return { success: false, error: error.message };
    }
  },

  async removeAttachment(attachmentId) {
    try {
      const response = await fetch(`${API_BASE_URL}/reminders/attachments/${attachmentId}`, {
        method: 'DELETE'
      });
      return await parseResponse(response);
    } catch (error) {
      console.error('HTTP Error (removeAttachment):', error);
      return { success: false, error: error.message };
    }
  },

  async reorderAttachments(reminderId, updates) {
    try {
      const response = await fetch(`${API_BASE_URL}/reminders/${reminderId}/attachments/reorder`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      });
      return await parseResponse(response);
    } catch (error) {
      console.error('HTTP Error (reorderAttachments):', error);
      return { success: false, error: error.message };
    }
  },

  async getByDateRange(startDate, endDate) {
    try {
      const params = new URLSearchParams({ start_date: startDate, end_date: endDate });
      const response = await fetch(`${API_BASE_URL}/reminders/date-range?${params.toString()}`);
      return await parseResponse(response);
    } catch (error) {
      console.error('HTTP Error (getByDateRange):', error);
      return { success: false, error: error.message };
    }
  },

  async getActiveToday() {
    try {
      const response = await fetch(`${API_BASE_URL}/reminders/active-today`);
      return await parseResponse(response);
    } catch (error) {
      console.error('HTTP Error (getActiveToday):', error);
      return { success: false, error: error.message };
    }
  }
};

/**
 * Real Electron API (IPC)
 */
const electronRemindersAPI = {
  async create(data) {
    return await window.electron.ipcRenderer.invoke('reminders:create', data);
  },

  async getById(id) {
    return await window.electron.ipcRenderer.invoke('reminders:getById', id);
  },

  async getAll(options = {}) {
    return await window.electron.ipcRenderer.invoke('reminders:getAll', options);
  },

  async getByOriginalFax(originalFaxId) {
    return await window.electron.ipcRenderer.invoke('reminders:getByOriginalFax', originalFaxId);
  },

  async getByFilteredFax(filteredFaxId) {
    return await window.electron.ipcRenderer.invoke('reminders:getByFilteredFax', filteredFaxId);
  },

  async getStandalone() {
    return await window.electron.ipcRenderer.invoke('reminders:getStandalone');
  },

  async update(id, data) {
    return await window.electron.ipcRenderer.invoke('reminders:update', id, data);
  },

  async toggleActive(id) {
    return await window.electron.ipcRenderer.invoke('reminders:toggleActive', id);
  },

  async delete(id) {
    return await window.electron.ipcRenderer.invoke('reminders:delete', id);
  },

  async addAttachment(reminderId, fileId, sortOrder = 0) {
    return await window.electron.ipcRenderer.invoke('reminders:addAttachment', reminderId, fileId, sortOrder);
  },

  async getAttachments(reminderId) {
    return await window.electron.ipcRenderer.invoke('reminders:getAttachments', reminderId);
  },

  async removeAttachment(attachmentId) {
    return await window.electron.ipcRenderer.invoke('reminders:removeAttachment', attachmentId);
  },

  async reorderAttachments(reminderId, updates) {
    return await window.electron.ipcRenderer.invoke('reminders:reorderAttachments', reminderId, updates);
  },

  async getByDateRange(startDate, endDate) {
    return await window.electron.ipcRenderer.invoke('reminders:getByDateRange', startDate, endDate);
  },

  async getActiveToday() {
    return await window.electron.ipcRenderer.invoke('reminders:getActiveToday');
  }
};

/**
 * Auto-selecting API
 * Uses Electron IPC if available, otherwise falls back to HTTP API
 */
const remindersAPI = {
  _getAPI() {
    if (isElectron()) {
      console.log('🔌 Using Electron IPC API (Reminders)');
      return electronRemindersAPI;
    } else {
      console.log('🌐 Using HTTP API (Reminders - Dev Server)');
      return httpRemindersAPI;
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

  async getByOriginalFax(originalFaxId) {
    return await this._getAPI().getByOriginalFax(originalFaxId);
  },

  async getByFilteredFax(filteredFaxId) {
    return await this._getAPI().getByFilteredFax(filteredFaxId);
  },

  async getStandalone() {
    return await this._getAPI().getStandalone();
  },

  async update(id, data) {
    return await this._getAPI().update(id, data);
  },

  async toggleActive(id) {
    return await this._getAPI().toggleActive(id);
  },

  async delete(id) {
    return await this._getAPI().delete(id);
  },

  async addAttachment(reminderId, fileId, sortOrder = 0) {
    return await this._getAPI().addAttachment(reminderId, fileId, sortOrder);
  },

  async getAttachments(reminderId) {
    return await this._getAPI().getAttachments(reminderId);
  },

  async removeAttachment(attachmentId) {
    return await this._getAPI().removeAttachment(attachmentId);
  },

  async reorderAttachments(reminderId, updates) {
    return await this._getAPI().reorderAttachments(reminderId, updates);
  },

  async getByDateRange(startDate, endDate) {
    return await this._getAPI().getByDateRange(startDate, endDate);
  },

  async getActiveToday() {
    return await this._getAPI().getActiveToday();
  },

  // Utility: Check current mode
  isElectronMode() {
    return isElectron();
  },

  getCurrentMode() {
    return isElectron() ? 'electron' : 'http';
  }
};

export default remindersAPI;
