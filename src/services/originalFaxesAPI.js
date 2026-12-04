/**
 * Original Faxes API Wrapper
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
const httpOriginalFaxesAPI = {
  async create(data) {
    const response = await fetch(`${API_BASE_URL}/original-faxes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return await response.json();
  },

  async getById(id) {
    const response = await fetch(`${API_BASE_URL}/original-faxes/${id}`);
    return await response.json();
  },

  async getAll(filters = {}) {
    const params = new URLSearchParams();
    if (filters.search) params.append('search', filters.search);
    if (filters.date_from) params.append('date_from', filters.date_from);
    if (filters.date_to) params.append('date_to', filters.date_to);

    const url = `${API_BASE_URL}/original-faxes${params.toString() ? '?' + params.toString() : ''}`;
    const response = await fetch(url);
    return await response.json();
  },

  async update(id, data) {
    const response = await fetch(`${API_BASE_URL}/original-faxes/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return await response.json();
  },

  async delete(id) {
    const response = await fetch(`${API_BASE_URL}/original-faxes/${id}`, {
      method: 'DELETE'
    });
    return await response.json();
  },

  async getByDateRange(dateFrom, dateTo) {
    const params = new URLSearchParams({ date_from: dateFrom, date_to: dateTo });
    const response = await fetch(`${API_BASE_URL}/original-faxes/date-range?${params.toString()}`);
    return await response.json();
  },

  async upload(formData) {
    const response = await fetch(`${API_BASE_URL}/original-faxes/upload`, {
      method: 'POST',
      body: formData
    });
    return await response.json();
  },

  async uploadMultiple(formData) {
    const response = await fetch(`${API_BASE_URL}/original-faxes/upload-multiple`, {
      method: 'POST',
      body: formData
    });
    return await response.json();
  },

  async getPageImages(originalFaxId, pageNumbers = []) {
    const params = pageNumbers.length > 0 ? `?pages=${pageNumbers.join(',')}` : '';
    const response = await fetch(`${API_BASE_URL}/original-faxes/${originalFaxId}/page-images${params}`);
    return await response.json();
  }
};

/**
 * Real Electron API (IPC)
 */
const electronOriginalFaxesAPI = {
  async create(data) {
    return await window.electron.ipcRenderer.invoke('originalFaxes:create', data);
  },

  async getById(id) {
    return await window.electron.ipcRenderer.invoke('originalFaxes:getById', id);
  },

  async getAll(filters = {}) {
    return await window.electron.ipcRenderer.invoke('originalFaxes:getAll', filters);
  },

  async update(id, data) {
    return await window.electron.ipcRenderer.invoke('originalFaxes:update', id, data);
  },

  async delete(id) {
    return await window.electron.ipcRenderer.invoke('originalFaxes:delete', id);
  },

  async getByDateRange(dateFrom, dateTo) {
    return await window.electron.ipcRenderer.invoke('originalFaxes:getByDateRange', dateFrom, dateTo);
  },

  async upload(filePath, options = {}) {
    return await window.electron.ipcRenderer.invoke('originalFaxes:upload', filePath, options);
  },

  async uploadWithDialog(options = {}) {
    return await window.electron.ipcRenderer.invoke('originalFaxes:uploadWithDialog', options);
  }
};

/**
 * Auto-selecting API
 * Uses Electron IPC if available, otherwise falls back to HTTP API
 */
const originalFaxesAPI = {
  _getAPI() {
    if (isElectron()) {
      console.log('[OriginalFaxesAPI] Using Electron IPC API');
      return electronOriginalFaxesAPI;
    } else {
      console.log('[OriginalFaxesAPI] Using HTTP API (Dev Server)');
      return httpOriginalFaxesAPI;
    }
  },

  async create(data) {
    console.log('[OriginalFaxesAPI] Creating original fax:', data);
    const result = await this._getAPI().create(data);
    console.log('[OriginalFaxesAPI] Create result:', result);
    return result;
  },

  async getById(id) {
    console.log('[OriginalFaxesAPI] Getting original fax by ID:', id);
    const result = await this._getAPI().getById(id);
    console.log('[OriginalFaxesAPI] GetById result:', result);
    return result;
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

  async getByDateRange(dateFrom, dateTo) {
    return await this._getAPI().getByDateRange(dateFrom, dateTo);
  },

  async upload(filePathOrFormData, options = {}) {
    if (isElectron()) {
      return await electronOriginalFaxesAPI.upload(filePathOrFormData, options);
    } else {
      return await httpOriginalFaxesAPI.upload(filePathOrFormData);
    }
  },

  async uploadMultiple(formData) {
    if (isElectron()) {
      // For Electron, we'd need a different approach (not implemented yet)
      throw new Error('uploadMultiple is not yet available in Electron mode');
    } else {
      return await httpOriginalFaxesAPI.uploadMultiple(formData);
    }
  },

  async uploadWithDialog(options = {}) {
    if (isElectron()) {
      return await electronOriginalFaxesAPI.uploadWithDialog(options);
    } else {
      throw new Error('uploadWithDialog is only available in Electron mode');
    }
  },

  async getPageImages(originalFaxId, pageNumbers = []) {
    return await this._getAPI().getPageImages(originalFaxId, pageNumbers);
  },

  // Utility: Check current mode
  isElectronMode() {
    return isElectron();
  },

  getCurrentMode() {
    return isElectron() ? 'electron' : 'http';
  }
};

export default originalFaxesAPI;
