/**
 * Lists Repository
 * 
 * Data access layer for lists and list_items tables.
 * Handles all database operations for lists management.
 */

export default class ListsRepository {
  constructor(db) {
    this.db = db;
  }

  // ============================================================
  // LISTS OPERATIONS
  // ============================================================

  /**
   * Create a new list
   * @param {string} name - List name (must be unique)
   * @param {boolean} isDefault - Is this the default list
   * @param {boolean} isSystem - Is this a system list (cannot be deleted)
   * @param {number} sortOrder - Sort order for UI display
   * @returns {Object} Created list
   */
  create(name, isDefault = false, isSystem = false, sortOrder) {
    const insert = this.db.prepare(`
      INSERT INTO lists (name, is_default, is_system, sort_order)
      VALUES (?, ?, ?, ?)
    `);

    const info = insert.run(name, isDefault ? 1 : 0, isSystem ? 1 : 0, sortOrder);
    const listId = info.lastInsertRowid;

    return this.getById(listId);
  }

  /**
   * Get all lists
   * @returns {Array} All lists with item counts
   */
  getAll() {
    const query = this.db.prepare(`
      SELECT 
        l.*,
        COUNT(li.id) as items_count
      FROM lists l
      LEFT JOIN list_items li ON l.id = li.list_id
      GROUP BY l.id
      ORDER BY l.sort_order ASC, l.created_at DESC
    `);

    return query.all();
  }

  /**
   * Get list by ID
   * @param {number} id - List ID
   * @returns {Object|null} List with item count
   */
  getById(id) {
    const query = this.db.prepare(`
      SELECT 
        l.*,
        COUNT(li.id) as items_count
      FROM lists l
      LEFT JOIN list_items li ON l.id = li.list_id
      WHERE l.id = ?
      GROUP BY l.id
    `);

    return query.get(id);
  }

  /**
   * Check if list name exists
   * @param {string} name - List name
   * @param {number} excludeId - Optional list ID to exclude (for updates)
   * @returns {boolean} True if name exists
   */
  nameExists(name, excludeId = null) {
    let query;
    let result;

    if (excludeId) {
      query = this.db.prepare(`
        SELECT id FROM lists 
        WHERE name = ? AND id != ?
      `);
      result = query.get(name, excludeId);
    } else {
      query = this.db.prepare(`
        SELECT id FROM lists 
        WHERE name = ?
      `);
      result = query.get(name);
    }

    return !!result;
  }

  /**
   * Update list
   * @param {number} id - List ID
   * @param {Object} data - Data to update (name, is_default, sort_order)
   * @returns {boolean} Success
   */
  update(id, data) {
    const updates = [];
    const values = [];

    if (data.name !== undefined) {
      updates.push('name = ?');
      values.push(data.name);
    }

    if (data.is_default !== undefined) {
      updates.push('is_default = ?');
      values.push(data.is_default ? 1 : 0);
    }

    if (data.sort_order !== undefined) {
      updates.push('sort_order = ?');
      values.push(data.sort_order);
    }

    if (updates.length === 0) {
      return false;
    }

    updates.push("updated_at = datetime('now')");
    values.push(id);

    const query = this.db.prepare(`
      UPDATE lists 
      SET ${updates.join(', ')}
      WHERE id = ?
    `);

    const info = query.run(...values);
    return info.changes > 0;
  }

  /**
   * Delete list
   * @param {number} id - List ID
   * @returns {boolean} Success
   */
  delete(id) {
    const query = this.db.prepare('DELETE FROM lists WHERE id = ?');
    const info = query.run(id);
    return info.changes > 0;
  }

  /**
   * Update sort order for multiple lists
   * @param {Array<{id: number, order: number}>} listOrders - Array of list orders
   * @returns {boolean} Success
   */
  updateSortOrder(listOrders) {
    const update = this.db.prepare(`
      UPDATE lists 
      SET sort_order = ?, updated_at = datetime('now')
      WHERE id = ?
    `);

    const transaction = this.db.transaction((orders) => {
      for (const item of orders) {
        update.run(item.order, item.id);
      }
    });

    transaction(listOrders);
    return true;
  }

  /**
   * Get next available sort order
   * @returns {number} Next sort order
   */
  getNextSortOrder() {
    const query = this.db.prepare(`
      SELECT COALESCE(MAX(sort_order), 0) + 1 as next_order
      FROM lists
    `);

    const result = query.get();
    return result.next_order;
  }

  /**
   * Get list with all its items
   * @param {number} listId - List ID
   * @returns {Object|null} List with items array
   */
  getListWithItems(listId) {
    const list = this.getById(listId);
    if (!list) {
      return null;
    }

    const items = this.getListItems(listId);
    
    return {
      ...list,
      items: items
    };
  }

  // ============================================================
  // LIST ITEMS OPERATIONS
  // ============================================================

  /**
   * Get all items in a list
   * @param {number} listId - List ID
   * @returns {Array} List items with file details
   */
  getListItems(listId) {
    const query = this.db.prepare(`
      SELECT 
        li.id,
        li.list_id,
        li.item_type,
        li.file_id,
        li.added_at as created_at,
        CASE 
          WHEN li.item_type = 'file' THEN f.name
          WHEN li.item_type = 'folder' THEN (SELECT name FROM archive_folders WHERE id = li.file_id)
          WHEN li.item_type = 'original_fax' THEN (SELECT f2.name FROM files f2 WHERE f2.id = (SELECT file_id FROM original_faxes WHERE id = li.file_id))
          WHEN li.item_type = 'filtered_fax' THEN (SELECT f2.name FROM files f2 WHERE f2.id = (SELECT file_id FROM filtered_faxes WHERE id = li.file_id))
          WHEN li.item_type = 'reply' THEN (SELECT f2.name FROM files f2 WHERE f2.id = (SELECT file_id FROM replies WHERE id = li.file_id))
        END as file_name,
        CASE 
          WHEN li.item_type = 'file' THEN f.stored_path
          WHEN li.item_type = 'folder' THEN NULL
          WHEN li.item_type = 'original_fax' THEN (SELECT f2.stored_path FROM files f2 WHERE f2.id = (SELECT file_id FROM original_faxes WHERE id = li.file_id))
          WHEN li.item_type = 'filtered_fax' THEN (SELECT f2.stored_path FROM files f2 WHERE f2.id = (SELECT file_id FROM filtered_faxes WHERE id = li.file_id))
          WHEN li.item_type = 'reply' THEN (SELECT f2.stored_path FROM files f2 WHERE f2.id = (SELECT file_id FROM replies WHERE id = li.file_id))
        END as stored_path,
        CASE 
          WHEN li.item_type = 'file' THEN f.extension
          WHEN li.item_type = 'folder' THEN NULL
          WHEN li.item_type = 'original_fax' THEN (SELECT f2.extension FROM files f2 WHERE f2.id = (SELECT file_id FROM original_faxes WHERE id = li.file_id))
          WHEN li.item_type = 'filtered_fax' THEN (SELECT f2.extension FROM files f2 WHERE f2.id = (SELECT file_id FROM filtered_faxes WHERE id = li.file_id))
          WHEN li.item_type = 'reply' THEN (SELECT f2.extension FROM files f2 WHERE f2.id = (SELECT file_id FROM replies WHERE id = li.file_id))
        END as extension,
        CASE 
          WHEN li.item_type = 'file' THEN f.mime_type
          WHEN li.item_type = 'folder' THEN 'folder'
          WHEN li.item_type = 'original_fax' THEN (SELECT f2.mime_type FROM files f2 WHERE f2.id = (SELECT file_id FROM original_faxes WHERE id = li.file_id))
          WHEN li.item_type = 'filtered_fax' THEN (SELECT f2.mime_type FROM files f2 WHERE f2.id = (SELECT file_id FROM filtered_faxes WHERE id = li.file_id))
          WHEN li.item_type = 'reply' THEN (SELECT f2.mime_type FROM files f2 WHERE f2.id = (SELECT file_id FROM replies WHERE id = li.file_id))
        END as mime_type,
        CASE 
          WHEN li.item_type = 'file' THEN f.size_bytes
          WHEN li.item_type = 'folder' THEN (SELECT COUNT(*) FROM files WHERE folder_id = li.file_id)
          WHEN li.item_type = 'original_fax' THEN (SELECT f2.size_bytes FROM files f2 WHERE f2.id = (SELECT file_id FROM original_faxes WHERE id = li.file_id))
          WHEN li.item_type = 'filtered_fax' THEN (SELECT f2.size_bytes FROM files f2 WHERE f2.id = (SELECT file_id FROM filtered_faxes WHERE id = li.file_id))
          WHEN li.item_type = 'reply' THEN (SELECT f2.size_bytes FROM files f2 WHERE f2.id = (SELECT file_id FROM replies WHERE id = li.file_id))
        END as size_bytes,
        CASE 
          WHEN li.item_type = 'file' THEN f.is_pinned
          WHEN li.item_type = 'folder' THEN (SELECT is_pinned FROM archive_folders WHERE id = li.file_id)
          WHEN li.item_type = 'original_fax' THEN (SELECT f2.is_pinned FROM files f2 WHERE f2.id = (SELECT file_id FROM original_faxes WHERE id = li.file_id))
          WHEN li.item_type = 'filtered_fax' THEN (SELECT f2.is_pinned FROM files f2 WHERE f2.id = (SELECT file_id FROM filtered_faxes WHERE id = li.file_id))
          WHEN li.item_type = 'reply' THEN (SELECT f2.is_pinned FROM files f2 WHERE f2.id = (SELECT file_id FROM replies WHERE id = li.file_id))
        END as is_pinned,
        CASE 
          WHEN li.item_type = 'file' THEN f.created_at
          WHEN li.item_type = 'folder' THEN (SELECT created_at FROM archive_folders WHERE id = li.file_id)
          WHEN li.item_type = 'original_fax' THEN (SELECT f2.created_at FROM files f2 WHERE f2.id = (SELECT file_id FROM original_faxes WHERE id = li.file_id))
          WHEN li.item_type = 'filtered_fax' THEN (SELECT f2.created_at FROM files f2 WHERE f2.id = (SELECT file_id FROM filtered_faxes WHERE id = li.file_id))
          WHEN li.item_type = 'reply' THEN (SELECT f2.created_at FROM files f2 WHERE f2.id = (SELECT file_id FROM replies WHERE id = li.file_id))
        END as file_created_at
      FROM list_items li
      LEFT JOIN files f ON li.item_type = 'file' AND li.file_id = f.id
      WHERE li.list_id = ?
      ORDER BY li.added_at DESC
    `);

    return query.all(listId);
  }

  /**
   * Add an item to a list
   * @param {number} listId - List ID
   * @param {string} itemType - Item type (file, original_fax, filtered_fax, reply)
   * @param {number} fileId - File ID
   * @returns {Object} Created list item
   */
  addItem(listId, itemType, fileId) {
    const insert = this.db.prepare(`
      INSERT INTO list_items (list_id, item_type, file_id)
      VALUES (?, ?, ?)
    `);

    const info = insert.run(listId, itemType, fileId);
    const itemId = info.lastInsertRowid;

    return this.getItemById(itemId);
  }

  /**
   * Get list item by ID
   * @param {number} id - List item ID
   * @returns {Object|null} List item with file details
   */
  getItemById(id) {
    const query = this.db.prepare(`
      SELECT 
        li.id,
        li.list_id,
        li.item_type,
        li.file_id,
        li.added_at as created_at,
        CASE 
          WHEN li.item_type = 'file' THEN f.name
          WHEN li.item_type = 'folder' THEN (SELECT name FROM archive_folders WHERE id = li.file_id)
          WHEN li.item_type = 'original_fax' THEN (SELECT f2.name FROM files f2 WHERE f2.id = (SELECT file_id FROM original_faxes WHERE id = li.file_id))
          WHEN li.item_type = 'filtered_fax' THEN (SELECT f2.name FROM files f2 WHERE f2.id = (SELECT file_id FROM filtered_faxes WHERE id = li.file_id))
          WHEN li.item_type = 'reply' THEN (SELECT f2.name FROM files f2 WHERE f2.id = (SELECT file_id FROM replies WHERE id = li.file_id))
        END as file_name,
        CASE 
          WHEN li.item_type = 'file' THEN f.stored_path
          WHEN li.item_type = 'folder' THEN NULL
          WHEN li.item_type = 'original_fax' THEN (SELECT f2.stored_path FROM files f2 WHERE f2.id = (SELECT file_id FROM original_faxes WHERE id = li.file_id))
          WHEN li.item_type = 'filtered_fax' THEN (SELECT f2.stored_path FROM files f2 WHERE f2.id = (SELECT file_id FROM filtered_faxes WHERE id = li.file_id))
          WHEN li.item_type = 'reply' THEN (SELECT f2.stored_path FROM files f2 WHERE f2.id = (SELECT file_id FROM replies WHERE id = li.file_id))
        END as stored_path,
        CASE 
          WHEN li.item_type = 'file' THEN f.extension
          WHEN li.item_type = 'folder' THEN NULL
          WHEN li.item_type = 'original_fax' THEN (SELECT f2.extension FROM files f2 WHERE f2.id = (SELECT file_id FROM original_faxes WHERE id = li.file_id))
          WHEN li.item_type = 'filtered_fax' THEN (SELECT f2.extension FROM files f2 WHERE f2.id = (SELECT file_id FROM filtered_faxes WHERE id = li.file_id))
          WHEN li.item_type = 'reply' THEN (SELECT f2.extension FROM files f2 WHERE f2.id = (SELECT file_id FROM replies WHERE id = li.file_id))
        END as extension,
        CASE 
          WHEN li.item_type = 'file' THEN f.mime_type
          WHEN li.item_type = 'folder' THEN 'folder'
          WHEN li.item_type = 'original_fax' THEN (SELECT f2.mime_type FROM files f2 WHERE f2.id = (SELECT file_id FROM original_faxes WHERE id = li.file_id))
          WHEN li.item_type = 'filtered_fax' THEN (SELECT f2.mime_type FROM files f2 WHERE f2.id = (SELECT file_id FROM filtered_faxes WHERE id = li.file_id))
          WHEN li.item_type = 'reply' THEN (SELECT f2.mime_type FROM files f2 WHERE f2.id = (SELECT file_id FROM replies WHERE id = li.file_id))
        END as mime_type,
        CASE 
          WHEN li.item_type = 'file' THEN f.size_bytes
          WHEN li.item_type = 'folder' THEN (SELECT COUNT(*) FROM files WHERE folder_id = li.file_id)
          WHEN li.item_type = 'original_fax' THEN (SELECT f2.size_bytes FROM files f2 WHERE f2.id = (SELECT file_id FROM original_faxes WHERE id = li.file_id))
          WHEN li.item_type = 'filtered_fax' THEN (SELECT f2.size_bytes FROM files f2 WHERE f2.id = (SELECT file_id FROM filtered_faxes WHERE id = li.file_id))
          WHEN li.item_type = 'reply' THEN (SELECT f2.size_bytes FROM files f2 WHERE f2.id = (SELECT file_id FROM replies WHERE id = li.file_id))
        END as size_bytes,
        CASE 
          WHEN li.item_type = 'file' THEN f.is_pinned
          WHEN li.item_type = 'folder' THEN (SELECT is_pinned FROM archive_folders WHERE id = li.file_id)
          WHEN li.item_type = 'original_fax' THEN (SELECT f2.is_pinned FROM files f2 WHERE f2.id = (SELECT file_id FROM original_faxes WHERE id = li.file_id))
          WHEN li.item_type = 'filtered_fax' THEN (SELECT f2.is_pinned FROM files f2 WHERE f2.id = (SELECT file_id FROM filtered_faxes WHERE id = li.file_id))
          WHEN li.item_type = 'reply' THEN (SELECT f2.is_pinned FROM files f2 WHERE f2.id = (SELECT file_id FROM replies WHERE id = li.file_id))
        END as is_pinned,
        CASE 
          WHEN li.item_type = 'file' THEN f.created_at
          WHEN li.item_type = 'folder' THEN (SELECT created_at FROM archive_folders WHERE id = li.file_id)
          WHEN li.item_type = 'original_fax' THEN (SELECT f2.created_at FROM files f2 WHERE f2.id = (SELECT file_id FROM original_faxes WHERE id = li.file_id))
          WHEN li.item_type = 'filtered_fax' THEN (SELECT f2.created_at FROM files f2 WHERE f2.id = (SELECT file_id FROM filtered_faxes WHERE id = li.file_id))
          WHEN li.item_type = 'reply' THEN (SELECT f2.created_at FROM files f2 WHERE f2.id = (SELECT file_id FROM replies WHERE id = li.file_id))
        END as file_created_at
      FROM list_items li
      LEFT JOIN files f ON li.item_type = 'file' AND li.file_id = f.id
      WHERE li.id = ?
    `);

    return query.get(id);
  }

  /**
   * Remove an item from a list
   * @param {number} listId - List ID
   * @param {string} itemType - Item type
   * @param {number} fileId - File ID
   * @returns {boolean} Success
   */
  removeItem(listId, itemType, fileId) {
    const query = this.db.prepare(`
      DELETE FROM list_items 
      WHERE list_id = ? AND item_type = ? AND file_id = ?
    `);

    const info = query.run(listId, itemType, fileId);
    return info.changes > 0;
  }

  /**
   * Check if an item exists in a list
   * @param {number} listId - List ID
   * @param {string} itemType - Item type
   * @param {number} fileId - File ID
   * @returns {boolean} True if item exists in list
   */
  isItemInList(listId, itemType, fileId) {
    const query = this.db.prepare(`
      SELECT id FROM list_items 
      WHERE list_id = ? AND item_type = ? AND file_id = ?
    `);

    const result = query.get(listId, itemType, fileId);
    return !!result;
  }

  /**
   * Clear all items from a list
   * @param {number} listId - List ID
   * @returns {number} Number of items removed
   */
  clearList(listId) {
    const query = this.db.prepare('DELETE FROM list_items WHERE list_id = ?');
    const info = query.run(listId);
    return info.changes;
  }

  /**
   * Get all lists that contain a specific item
   * @param {string} itemType - Item type
   * @param {number} fileId - File ID
   * @returns {Array} Lists containing this item
   */
  getItemLists(itemType, fileId) {
    const query = this.db.prepare(`
      SELECT 
        l.*,
        li.added_at
      FROM lists l
      JOIN list_items li ON l.id = li.list_id
      WHERE li.item_type = ? AND li.file_id = ?
      ORDER BY l.sort_order ASC
    `);

    return query.all(itemType, fileId);
  }

  /**
   * Count items in a list
   * @param {number} listId - List ID
   * @returns {number} Number of items
   */
  countItems(listId) {
    const query = this.db.prepare(`
      SELECT COUNT(*) as count FROM list_items 
      WHERE list_id = ?
    `);

    const result = query.get(listId);
    return result.count;
  }
}
