/**
 * Lists API
 * 
 * يدير القوائم (Lists) للفاكسات والمستندات
 * يدعم كل من Dev Mode (HTTP) و Production Mode (Electron IPC)
 */

import settingsAPI from './settingsAPI';

const listsAPI = {
    /**
     * جلب كل القوائم
     */
    async getAll() {
        try {
            const mode = settingsAPI.getCurrentMode();
            console.log('Lists API mode:', mode); // Debug
            
            if (mode === 'http') {
                const response = await fetch('http://localhost:3001/api/lists');
                if (!response.ok) {
                    throw new Error('Failed to fetch lists');
                }
                // Backend returns { success, data } already
                const result = await response.json();
                console.log('Lists API HTTP result:', result); // Debug
                return result;
            } else {
                // Electron IPC
                if (!window.electron || !window.electron.ipcRenderer) {
                    console.error('Electron IPC not available, falling back to HTTP');
                    // Fallback to HTTP
                    const response = await fetch('http://localhost:3001/api/lists');
                    if (!response.ok) {
                        throw new Error('Failed to fetch lists');
                    }
                    return await response.json();
                }
                const result = await window.electron.ipcRenderer.invoke('lists:get-all');
                console.log('Lists API IPC result:', result); // Debug
                return result;
            }
        } catch (error) {
            console.error('Error fetching lists:', error);
            return { success: false, error: error.message, data: [] };
        }
    },

    /**
     * جلب قائمة واحدة
     */
    async getById(listId) {
        try {
            const mode = settingsAPI.getCurrentMode();
            
            if (mode === 'http') {
                const response = await fetch(`http://localhost:3001/api/lists/${listId}`);
                if (!response.ok) {
                    throw new Error('Failed to fetch list');
                }
                return await response.json();
            } else {
                // Electron IPC
                const result = await window.electron.ipcRenderer.invoke('lists:getById', listId);
                return result;
            }
        } catch (error) {
            console.error('Error fetching list:', error);
            return { success: false, error: error.message };
        }
    },

    /**
     * إنشاء قائمة جديدة
     */
    async create(listData) {
        try {
            const mode = settingsAPI.getCurrentMode();
            
            if (mode === 'http') {
                const response = await fetch('http://localhost:3001/api/lists', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(listData)
                });
                if (!response.ok) {
                    throw new Error('Failed to create list');
                }
                return await response.json();
            } else {
                // Electron IPC
                const result = await window.electron.ipcRenderer.invoke('lists:create', listData);
                return result;
            }
        } catch (error) {
            console.error('Error creating list:', error);
            return { success: false, error: error.message };
        }
    },

    /**
     * تحديث قائمة
     */
    async update(listId, listData) {
        try {
            const mode = settingsAPI.getCurrentMode();
            
            if (mode === 'http') {
                const response = await fetch(`http://localhost:3001/api/lists/${listId}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(listData)
                });
                if (!response.ok) {
                    throw new Error('Failed to update list');
                }
                return await response.json();
            } else {
                // Electron IPC
                const result = await window.electron.ipcRenderer.invoke('lists:update', listId, listData);
                return result;
            }
        } catch (error) {
            console.error('Error updating list:', error);
            return { success: false, error: error.message };
        }
    },

    /**
     * حذف قائمة
     */
    async delete(listId) {
        try {
            const mode = settingsAPI.getCurrentMode();
            
            if (mode === 'http') {
                const response = await fetch(`http://localhost:3001/api/lists/${listId}`, {
                    method: 'DELETE'
                });
                if (!response.ok) {
                    throw new Error('Failed to delete list');
                }
                return await response.json();
            } else {
                // Electron IPC
                const result = await window.electron.ipcRenderer.invoke('lists:delete', listId);
                return result;
            }
        } catch (error) {
            console.error('Error deleting list:', error);
            return { success: false, error: error.message };
        }
    },

    /**
     * إضافة عنصر إلى قائمة
     */
    async addItem(listId, item) {
        try {
            const mode = settingsAPI.getCurrentMode();
            
            if (mode === 'http') {
                const response = await fetch(`http://localhost:3001/api/lists/${listId}/items`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(item)
                });
                if (!response.ok) {
                    throw new Error('Failed to add item to list');
                }
                return await response.json();
            } else {
                // Electron IPC
                if (!window.api || !window.api.lists) {
                    console.error('Lists API not available in IPC mode');
                    throw new Error('Lists API not available');
                }
                const result = await window.api.lists.addItem({ 
                    list_id: listId, 
                    item_type: item.item_type,
                    file_id: item.file_id
                });
                return result;
            }
        } catch (error) {
            console.error('Error adding item to list:', error);
            return { success: false, error: error.message };
        }
    },

    /**
     * حذف عنصر من قائمة
     */
    async removeItem(listId, data) {
        try {
            const mode = settingsAPI.getCurrentMode();
            
            if (mode === 'http') {
                const response = await fetch(`http://localhost:3001/api/lists/${listId}/items`, {
                    method: 'DELETE',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(data)
                });
                if (!response.ok) {
                    throw new Error('Failed to remove item from list');
                }
                return await response.json();
            } else {
                // Electron IPC
                if (!window.api || !window.api.lists) {
                    console.error('Lists API not available in IPC mode');
                    throw new Error('Lists API not available');
                }
                const result = await window.api.lists.removeItem({ 
                    list_id: listId, 
                    item_type: data.item_type,
                    file_id: data.file_id
                });
                return result;
            }
        } catch (error) {
            console.error('Error removing item from list:', error);
            return { success: false, error: error.message };
        }
    },

    /**
     * جلب القوائم التي تحتوي على عنصر معين
     */
    async getItemLists(data) {
        try {
            const mode = settingsAPI.getCurrentMode();
            
            if (mode === 'http') {
                const { item_type, file_id } = data;
                const params = new URLSearchParams({ item_type, file_id: file_id.toString() });
                const response = await fetch(`http://localhost:3001/api/lists/item-lists?${params.toString()}`);
                if (!response.ok) {
                    throw new Error('Failed to get item lists');
                }
                return await response.json();
            } else {
                // Electron IPC
                if (!window.api || !window.api.lists) {
                    console.error('Lists API not available in IPC mode');
                    throw new Error('Lists API not available');
                }
                const result = await window.api.lists.getItemLists(data);
                return result;
            }
        } catch (error) {
            console.error('Error getting item lists:', error);
            return { success: false, error: error.message };
        }
    },

    /**
     * تحديث ترتيب القوائم
     */
    async updateSortOrder(listOrders) {
        try {
            const mode = settingsAPI.getCurrentMode();
            
            if (mode === 'http') {
                const response = await fetch('http://localhost:3001/api/lists/sort-order', {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(listOrders)
                });
                if (!response.ok) {
                    throw new Error('Failed to update sort order');
                }
                return await response.json();
            } else {
                // Electron IPC
                const result = await window.electron.ipcRenderer.invoke('lists:update-sort-order', listOrders);
                return result;
            }
        } catch (error) {
            console.error('Error updating sort order:', error);
            return { success: false, error: error.message };
        }
    },

    /**
     * جلب عناصر قائمة معينة
     */
    async getItems(listId) {
        try {
            const mode = settingsAPI.getCurrentMode();
            
            if (mode === 'http') {
                const response = await fetch(`http://localhost:3001/api/lists/${listId}/items`);
                if (!response.ok) {
                    throw new Error('Failed to get list items');
                }
                return await response.json();
            } else {
                // Electron IPC
                const result = await window.electron.ipcRenderer.invoke('lists:get-items', listId);
                return result;
            }
        } catch (error) {
            console.error('Error getting list items:', error);
            return { success: false, error: error.message };
        }
    },

    /**
     * التحقق من وجود عنصر في أي قائمة
     * @param {string|number} itemId - معرف العنصر
     * @param {string} itemType - نوع العنصر (fax, document, reminder, etc)
     * @returns {Promise<{success: boolean, data?: boolean, error?: string}>}
     */
    async checkIfInAnyList(itemId, itemType) {
        try {
            const result = await this.getAll();
            if (!result.success) {
                return { success: false, error: result.error };
            }

            const isInList = result.data.some(list => 
                list.items?.some(item => 
                    item.type === itemType && String(item.itemId) === String(itemId)
                )
            );

            return { success: true, data: isInList };
        } catch (error) {
            console.error('Error checking if item is in list:', error);
            return { success: false, error: error.message };
        }
    }
};

export default listsAPI;
