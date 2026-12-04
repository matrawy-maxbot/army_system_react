/**
 * Replies API Wrapper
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
const httpRepliesAPI = {
  async create(data) {
    const response = await fetch(`${API_BASE_URL}/replies`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return await response.json();
  },

  async getById(id) {
    const response = await fetch(`${API_BASE_URL}/replies/${id}`);
    return await response.json();
  },

  async getAll() {
    const response = await fetch(`${API_BASE_URL}/replies`);
    return await response.json();
  },

  async update(id, data) {
    const response = await fetch(`${API_BASE_URL}/replies/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return await response.json();
  },

  async delete(id) {
    const response = await fetch(`${API_BASE_URL}/replies/${id}`, {
      method: 'DELETE'
    });
    return await response.json();
  },

  async getByFilteredFaxId(filteredFaxId) {
    const response = await fetch(`${API_BASE_URL}/replies/by-filtered-fax/${filteredFaxId}`);
    return await response.json();
  },

  async addAttachment(replyId, fileId) {
    const response = await fetch(`${API_BASE_URL}/replies/${replyId}/attachments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ file_id: fileId })
    });
    return await response.json();
  },

  async removeAttachment(replyId, attachmentId) {
    const response = await fetch(`${API_BASE_URL}/replies/${replyId}/attachments/${attachmentId}`, {
      method: 'DELETE'
    });
    return await response.json();
  },

  async getAttachments(replyId) {
    const response = await fetch(`${API_BASE_URL}/replies/${replyId}/attachments`);
    return await response.json();
  },

  async updateAttachmentOrder(replyId, orderData) {
    const response = await fetch(`${API_BASE_URL}/replies/${replyId}/attachments/reorder`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(orderData)
    });
    return await response.json();
  },

  async getStatistics(replyId) {
    const response = await fetch(`${API_BASE_URL}/replies/${replyId}/statistics`);
    return await response.json();
  },

  async getFile(replyId) {
    const response = await fetch(`${API_BASE_URL}/replies/${replyId}/file`);
    return await response.json();
  },

  async readFile(replyId) {
    const response = await fetch(`${API_BASE_URL}/replies/${replyId}/file-read`);
    return await response.blob();
  }
};

/**
 * Real Electron API (IPC)
 */
const electronRepliesAPI = {
  async create(data) {
    return await window.electron.ipcRenderer.invoke('replies:create', data);
  },

  async getById(id) {
    return await window.electron.ipcRenderer.invoke('replies:getById', id);
  },

  async getAll() {
    return await window.electron.ipcRenderer.invoke('replies:getAll');
  },

  async update(id, data) {
    return await window.electron.ipcRenderer.invoke('replies:update', id, data);
  },

  async delete(id) {
    return await window.electron.ipcRenderer.invoke('replies:delete', id);
  },

  async getByFilteredFaxId(filteredFaxId) {
    return await window.electron.ipcRenderer.invoke('replies:getByFilteredFaxId', filteredFaxId);
  },

  async addAttachment(replyId, fileId) {
    return await window.electron.ipcRenderer.invoke('replies:addAttachment', replyId, fileId);
  },

  async removeAttachment(replyId, attachmentId) {
    return await window.electron.ipcRenderer.invoke('replies:removeAttachment', replyId, attachmentId);
  },

  async getAttachments(replyId) {
    return await window.electron.ipcRenderer.invoke('replies:getAttachments', replyId);
  },

  async updateAttachmentOrder(replyId, orderData) {
    return await window.electron.ipcRenderer.invoke('replies:updateAttachmentOrder', replyId, orderData);
  },

  async getStatistics(replyId) {
    return await window.electron.ipcRenderer.invoke('replies:getStatistics', replyId);
  },

  async getFile(replyId) {
    return await window.electron.ipcRenderer.invoke('replies:getFile', replyId);
  },

  async openFile(replyId) {
    return await window.electron.ipcRenderer.invoke('replies:openFile', replyId);
  }
};

/**
 * Auto-selecting API
 * Uses Electron IPC if available, otherwise falls back to HTTP API
 */
const repliesAPI = {
  _getAPI() {
    if (isElectron()) {
      console.log('🔌 Using Electron IPC API (Replies)');
      return electronRepliesAPI;
    } else {
      console.log('🌐 Using HTTP API (Replies - Dev Server)');
      return httpRepliesAPI;
    }
  },

  async create(data) {
    return await this._getAPI().create(data);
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

  async getByFilteredFaxId(filteredFaxId) {
    return await this._getAPI().getByFilteredFaxId(filteredFaxId);
  },

  async addAttachment(replyId, fileId) {
    return await this._getAPI().addAttachment(replyId, fileId);
  },

  async removeAttachment(replyId, attachmentId) {
    return await this._getAPI().removeAttachment(replyId, attachmentId);
  },

  async getAttachments(replyId) {
    return await this._getAPI().getAttachments(replyId);
  },

  async updateAttachmentOrder(replyId, orderData) {
    return await this._getAPI().updateAttachmentOrder(replyId, orderData);
  },

  async getStatistics(replyId) {
    return await this._getAPI().getStatistics(replyId);
  },

  async getFile(replyId) {
    return await this._getAPI().getFile(replyId);
  },

  async readFile(replyId) {
    if (isElectron()) {
      throw new Error('readFile is only available in HTTP mode. Use openFile in Electron mode.');
    } else {
      return await httpRepliesAPI.readFile(replyId);
    }
  },

  async openFile(replyId) {
    if (isElectron()) {
      return await electronRepliesAPI.openFile(replyId);
    } else {
      throw new Error('openFile is only available in Electron mode');
    }
  },

  // Utility: Check current mode
  isElectronMode() {
    return isElectron();
  },

  getCurrentMode() {
    return isElectron() ? 'electron' : 'http';
  }
};

export default repliesAPI;
