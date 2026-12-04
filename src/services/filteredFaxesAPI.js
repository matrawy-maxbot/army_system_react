/**
 * Filtered Faxes API Wrapper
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
 * HTTP API for Browser Dev Mode
 */
const httpFilteredFaxesAPI = {
  async create(data) {
    const response = await fetch(`${API_BASE_URL}/filtered-faxes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        original_fax_id: data.original_fax_id,
        name: data.name,
        page_numbers: data.page_numbers,
        note: data.note || ''
      })
    });
    return await response.json();
  },

  async getById(id) {
    const response = await fetch(`${API_BASE_URL}/filtered-faxes/${id}`);
    return await response.json();
  },

  async getAll(filters = {}) {
    const params = new URLSearchParams();
    if (filters.original_fax_id) params.append('original_fax_id', filters.original_fax_id);
    if (filters.search) params.append('search', filters.search);

    const url = `${API_BASE_URL}/filtered-faxes${params.toString() ? '?' + params.toString() : ''}`;
    const response = await fetch(url);
    return await response.json();
  },

  async update(id, data) {
    const response = await fetch(`${API_BASE_URL}/filtered-faxes/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return await response.json();
  },

  async delete(id) {
    const response = await fetch(`${API_BASE_URL}/filtered-faxes/${id}`, {
      method: 'DELETE'
    });
    return await response.json();
  },

  async getByOriginalFax(originalFaxId) {
    const response = await fetch(`${API_BASE_URL}/filtered-faxes/by-original/${originalFaxId}`);
    return await response.json();
  },

  async setPrimary(id) {
    const response = await fetch(`${API_BASE_URL}/filtered-faxes/${id}/set-primary`, {
      method: 'POST'
    });
    return await response.json();
  }
};

/**
 * Real Electron API (IPC)
 */
const electronFilteredFaxesAPI = {
  async create(data) {
    return await window.electron.ipcRenderer.invoke('filtered-faxes:create', {
      original_fax_id: data.original_fax_id,
      name: data.name,
      page_numbers: data.page_numbers,
      note: data.note || ''
    });
  },

  async getById(id) {
    return await window.electron.ipcRenderer.invoke('filtered-faxes:get-by-id', id);
  },

  async getAll(filters = {}) {
    return await window.electron.ipcRenderer.invoke('filtered-faxes:get-all', filters);
  },

  async update(id, data) {
    return await window.electron.ipcRenderer.invoke('filtered-faxes:update', id, data);
  },

  async delete(id) {
    return await window.electron.ipcRenderer.invoke('filtered-faxes:delete', id);
  },

  async getByOriginalFax(originalFaxId) {
    return await window.electron.ipcRenderer.invoke('filtered-faxes:get-by-original-fax', originalFaxId);
  },

  async setPrimary(id) {
    return await window.electron.ipcRenderer.invoke('filtered-faxes:set-primary-page', id);
  }
};

/**
 * Auto-selecting API
 * Uses Electron IPC if available, otherwise falls back to HTTP API
 */
const filteredFaxesAPI = {
  _getAPI() {
    if (isElectron()) {
      console.log('[FilteredFaxesAPI] Using Electron IPC API');
      return electronFilteredFaxesAPI;
    } else {
      console.log('[FilteredFaxesAPI] Using HTTP API (Dev Server)');
      return httpFilteredFaxesAPI;
    }
  },

  async create(data) {
    console.log('[FilteredFaxesAPI] Creating filtered fax:', data);
    const result = await this._getAPI().create(data);
    console.log('[FilteredFaxesAPI] Create result:', result);
    return result;
  },

  async getById(id) {
    return await this._getAPI().getById(id);
  },

  async getAll(filters = {}) {
    return await this._getAPI().getAll(filters);
  },

  async update(id, data) {
    return await this._getAPI().update(id, data);
  },

  async delete(id) {
    return await this._getAPI().delete(id);
  },

  async getByOriginalFax(originalFaxId) {
    return await this._getAPI().getByOriginalFax(originalFaxId);
  },

  async setPrimary(id) {
    return await this._getAPI().setPrimary(id);
  },

  // Utility: Check current mode
  isElectronMode() {
    return isElectron();
  },

  getCurrentMode() {
    return isElectron() ? 'electron' : 'http';
  }
};

export default filteredFaxesAPI;
