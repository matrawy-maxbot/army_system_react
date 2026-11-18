/**
 * Lists Controller
 * 
 * Business logic for lists management.
 * Handles list creation, validation, and item management.
 */

export default class ListsController {
  constructor(listsRepository, filesRepository, app = null) {
    this.listsRepo = listsRepository;
    this.filesRepo = filesRepository;
    this.app = app;
  }

  /**
   * Valid item types
   */
  _validItemTypes = ['file', 'original_fax', 'filtered_fax', 'reply'];

  /**
   * Validate item type
   * @param {string} itemType - Item type
   * @returns {boolean} True if valid
   */
  _validateItemType(itemType) {
    return this._validItemTypes.includes(itemType);
  }

  // ============================================================
  // LISTS OPERATIONS
  // ============================================================

  /**
   * Create a new list
   * @param {string} name - List name (must be unique)
   * @param {boolean} isDefault - Is this the default list
   * @param {boolean} isSystem - Is this a system list (cannot be deleted)
   * @param {number} sortOrder - Optional sort order
   * @returns {Promise<Object>} Created list
   */
  async createList(name, isDefault = false, isSystem = false, sortOrder = null) {
    try {
      // 1. Validate required parameters
      if (!name) {
        return {
          success: false,
          error: 'name is required'
        };
      }

      // 2. Check if list name is unique
      if (this.listsRepo.nameExists(name)) {
        return {
          success: false,
          error: 'List name must be unique'
        };
      }

      // 3. Get next sort order if not provided
      if (sortOrder === null || sortOrder === undefined) {
        sortOrder = this.listsRepo.getNextSortOrder();
      }

      // 4. Create list record
      const list = this.listsRepo.create(name, isDefault, isSystem, sortOrder);

      return {
        success: true,
        data: list
      };

    } catch (error) {
      console.error('Error creating list:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get all lists
   * @returns {Promise<Object>} All lists
   */
  async getAllLists() {
    try {
      const lists = this.listsRepo.getAll();
      return {
        success: true,
        data: lists
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get list by ID
   * @param {number} id - List ID
   * @returns {Promise<Object>} List details
   */
  async getListById(id) {
    try {
      const list = this.listsRepo.getById(id);
      if (!list) {
        return {
          success: false,
          error: 'List not found'
        };
      }

      return {
        success: true,
        data: list
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get list with all its items
   * @param {number} id - List ID
   * @returns {Promise<Object>} List with items
   */
  async getListWithItems(id) {
    try {
      const list = this.listsRepo.getListWithItems(id);
      if (!list) {
        return {
          success: false,
          error: 'List not found'
        };
      }

      return {
        success: true,
        data: list
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Update list
   * @param {number} id - List ID
   * @param {Object} data - Data to update (name, is_default, sort_order)
   * @returns {Promise<Object>} Update result
   */
  async updateList(id, data) {
    try {
      // 1. Check if list exists
      const list = this.listsRepo.getById(id);
      if (!list) {
        return {
          success: false,
          error: 'List not found'
        };
      }

      // 2. If name is being updated, check uniqueness
      if (data.name && data.name !== list.name) {
        if (this.listsRepo.nameExists(data.name, id)) {
          return {
            success: false,
            error: 'List name must be unique'
          };
        }
      }

      // 3. Update list
      const updated = this.listsRepo.update(id, data);
      if (!updated) {
        return {
          success: false,
          error: 'No changes made'
        };
      }

      // 4. Return updated list
      const updatedList = this.listsRepo.getById(id);
      return {
        success: true,
        data: updatedList
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Delete list
   * @param {number} id - List ID
   * @returns {Promise<Object>} Delete result
   */
  async deleteList(id) {
    try {
      // 1. Check if list exists
      const list = this.listsRepo.getById(id);
      if (!list) {
        return {
          success: false,
          error: 'List not found'
        };
      }

      // 2. Check if list is a system list (cannot delete)
      if (list.is_system === 1) {
        return {
          success: false,
          error: 'Cannot delete system list',
          details: {
            listId: list.id,
            listName: list.name
          }
        };
      }

      // 3. Delete list record (CASCADE will delete all list_items)
      this.listsRepo.delete(id);

      return {
        success: true,
        message: 'List deleted successfully'
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Update sort order for multiple lists
   * @param {Array<{id: number, order: number}>} listOrders - Array of list orders
   * @returns {Promise<Object>} Update result
   */
  async updateSortOrder(listOrders) {
    try {
      // 1. Validate input
      if (!Array.isArray(listOrders) || listOrders.length === 0) {
        return {
          success: false,
          error: 'listOrders must be a non-empty array'
        };
      }

      // 2. Verify all lists exist
      for (const item of listOrders) {
        if (!item.id || item.order === undefined) {
          return {
            success: false,
            error: 'Each item must have id and order properties'
          };
        }

        const list = this.listsRepo.getById(item.id);
        if (!list) {
          return {
            success: false,
            error: `List ${item.id} not found`
          };
        }
      }

      // 3. Update sort order
      this.listsRepo.updateSortOrder(listOrders);

      return {
        success: true,
        message: 'Sort order updated successfully'
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  // ============================================================
  // LIST ITEMS OPERATIONS
  // ============================================================

  /**
   * Get all items in a list
   * @param {number} listId - List ID
   * @returns {Promise<Object>} List items
   */
  async getListItems(listId) {
    try {
      // 1. Check if list exists
      const list = this.listsRepo.getById(listId);
      if (!list) {
        return {
          success: false,
          error: 'List not found'
        };
      }

      // 2. Get items
      const items = this.listsRepo.getListItems(listId);

      return {
        success: true,
        data: items
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Add an item to a list
   * @param {number} listId - List ID
   * @param {string} itemType - Item type (file, original_fax, filtered_fax, reply)
   * @param {number} fileId - File ID
   * @returns {Promise<Object>} Added item
   */
  async addItemToList(listId, itemType, fileId) {
    try {
      // 1. Validate required parameters
      if (!listId || !itemType || !fileId) {
        return {
          success: false,
          error: 'listId, itemType, and fileId are required'
        };
      }

      // 2. Validate item type
      if (!this._validateItemType(itemType)) {
        return {
          success: false,
          error: `Invalid item type. Must be one of: ${this._validItemTypes.join(', ')}`
        };
      }

      // 3. Check if list exists
      const list = this.listsRepo.getById(listId);
      if (!list) {
        return {
          success: false,
          error: 'List not found'
        };
      }

      // 4. Check if file exists
      const file = this.filesRepo.getById(fileId);
      if (!file) {
        return {
          success: false,
          error: 'File not found'
        };
      }

      // 5. Check if item already exists in list (UNIQUE constraint)
      if (this.listsRepo.isItemInList(listId, itemType, fileId)) {
        return {
          success: false,
          error: 'This item is already in the list'
        };
      }

      // 6. Add item to list
      const item = this.listsRepo.addItem(listId, itemType, fileId);

      return {
        success: true,
        data: item
      };

    } catch (error) {
      console.error('Error adding item to list:', error);
      
      // Handle UNIQUE constraint violation
      if (error.message.includes('UNIQUE constraint')) {
        return {
          success: false,
          error: 'This item is already in the list'
        };
      }

      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Remove an item from a list
   * @param {number} listId - List ID
   * @param {string} itemType - Item type
   * @param {number} fileId - File ID
   * @returns {Promise<Object>} Remove result
   */
  async removeItemFromList(listId, itemType, fileId) {
    try {
      // 1. Validate required parameters
      if (!listId || !itemType || !fileId) {
        return {
          success: false,
          error: 'listId, itemType, and fileId are required'
        };
      }

      // 2. Check if list exists
      const list = this.listsRepo.getById(listId);
      if (!list) {
        return {
          success: false,
          error: 'List not found'
        };
      }

      // 3. Check if item exists in list
      if (!this.listsRepo.isItemInList(listId, itemType, fileId)) {
        return {
          success: false,
          error: 'Item not found in list'
        };
      }

      // 4. Remove item
      this.listsRepo.removeItem(listId, itemType, fileId);

      return {
        success: true,
        message: 'Item removed from list successfully'
      };

    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Check if an item exists in a list
   * @param {number} listId - List ID
   * @param {string} itemType - Item type
   * @param {number} fileId - File ID
   * @returns {Promise<Object>} Check result
   */
  async isItemInList(listId, itemType, fileId) {
    try {
      // 1. Validate required parameters
      if (!listId || !itemType || !fileId) {
        return {
          success: false,
          error: 'listId, itemType, and fileId are required'
        };
      }

      // 2. Check if list exists
      const list = this.listsRepo.getById(listId);
      if (!list) {
        return {
          success: false,
          error: 'List not found'
        };
      }

      // 3. Check if item exists
      const exists = this.listsRepo.isItemInList(listId, itemType, fileId);

      return {
        success: true,
        data: {
          exists: exists,
          listId: listId,
          itemType: itemType,
          fileId: fileId
        }
      };

    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Clear all items from a list
   * @param {number} listId - List ID
   * @returns {Promise<Object>} Clear result
   */
  async clearList(listId) {
    try {
      // 1. Check if list exists
      const list = this.listsRepo.getById(listId);
      if (!list) {
        return {
          success: false,
          error: 'List not found'
        };
      }

      // 2. Clear all items
      const removedCount = this.listsRepo.clearList(listId);

      return {
        success: true,
        message: `Removed ${removedCount} item(s) from list`,
        data: {
          removedCount: removedCount
        }
      };

    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get all lists that contain a specific item
   * @param {string} itemType - Item type
   * @param {number} fileId - File ID
   * @returns {Promise<Object>} Lists containing this item
   */
  async getItemLists(itemType, fileId) {
    try {
      // 1. Validate required parameters
      if (!itemType || !fileId) {
        return {
          success: false,
          error: 'itemType and fileId are required'
        };
      }

      // 2. Validate item type
      if (!this._validateItemType(itemType)) {
        return {
          success: false,
          error: `Invalid item type. Must be one of: ${this._validItemTypes.join(', ')}`
        };
      }

      // 3. Check if file exists
      const file = this.filesRepo.getById(fileId);
      if (!file) {
        return {
          success: false,
          error: 'File not found'
        };
      }

      // 4. Get lists containing this item
      const lists = this.listsRepo.getItemLists(itemType, fileId);

      return {
        success: true,
        data: {
          itemType: itemType,
          fileId: fileId,
          lists: lists,
          count: lists.length
        }
      };

    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }
}
