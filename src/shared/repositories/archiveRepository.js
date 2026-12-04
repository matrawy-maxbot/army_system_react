/**
 * Archive Repository
 * Data access layer for archive categories and folders management
 * Independent module used by files
 */

export default class ArchiveRepository {
  constructor(db) {
    this.db = db;
  }

  // ============================================
  // CATEGORIES
  // ============================================

  /**
   * Create a new category
   */
  createCategory(data) {
    const stmt = this.db.prepare(`
      INSERT INTO archive_categories 
      (name, description, sort_order)
      VALUES (?, ?, COALESCE(?, (SELECT COALESCE(MAX(sort_order), 0) + 1 FROM archive_categories)))
    `);

    const info = stmt.run(
      data.name,
      data.description || null,
      data.sort_order || null
    );

    return this.getCategoryById(info.lastInsertRowid);
  }

  /**
   * Get category by ID
   */
  getCategoryById(id) {
    const stmt = this.db.prepare('SELECT * FROM archive_categories WHERE id = ?');
    return stmt.get(id);
  }

  /**
   * Get all categories
   */
  getAllCategories(orderBy = 'sort_order', orderDir = 'ASC') {
    const stmt = this.db.prepare(`
      SELECT * FROM archive_categories 
      ORDER BY ${orderBy} ${orderDir}
    `);
    return stmt.all();
  }

  /**
   * Update category
   */
  updateCategory(id, data) {
    const fields = [];
    const values = [];

    if (data.name !== undefined) {
      fields.push('name = ?');
      values.push(data.name);
    }
    if (data.description !== undefined) {
      fields.push('description = ?');
      values.push(data.description);
    }
    if (data.sort_order !== undefined) {
      fields.push('sort_order = ?');
      values.push(data.sort_order);
    }

    if (fields.length === 0) {
      return this.getCategoryById(id);
    }

    fields.push('updated_at = CURRENT_TIMESTAMP');
    values.push(id);

    const stmt = this.db.prepare(`
      UPDATE archive_categories 
      SET ${fields.join(', ')}
      WHERE id = ?
    `);

    stmt.run(...values);
    return this.getCategoryById(id);
  }

  /**
   * Delete category
   */
  deleteCategory(id) {
    const stmt = this.db.prepare('DELETE FROM archive_categories WHERE id = ?');
    const info = stmt.run(id);
    return info.changes > 0;
  }

  /**
   * Check if category has folders
   */
  categoryHasFolders(categoryId) {
    const stmt = this.db.prepare('SELECT COUNT(*) as count FROM archive_folders WHERE category_id = ?');
    const result = stmt.get(categoryId);
    return result.count > 0;
  }

  /**
   * Get category with folder count
   */
  getCategoryWithStats(id) {
    const stmt = this.db.prepare(`
      SELECT 
        c.*,
        (SELECT COUNT(*) FROM archive_folders WHERE category_id = c.id) as folders_count
      FROM archive_categories c
      WHERE c.id = ?
    `);
    return stmt.get(id);
  }

  /**
   * Get all categories with folder counts
   */
  getAllCategoriesWithStats(orderBy = 'sort_order', orderDir = 'ASC') {
    const stmt = this.db.prepare(`
      SELECT 
        c.*,
        (SELECT COUNT(*) FROM archive_folders WHERE category_id = c.id) as folders_count
      FROM archive_categories c
      ORDER BY ${orderBy} ${orderDir}
    `);
    return stmt.all();
  }

  /**
   * Bulk update category sort orders
   */
  bulkUpdateCategorySortOrder(items) {
    const updateStmt = this.db.prepare(`
      UPDATE archive_categories 
      SET sort_order = ?,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);

    const transaction = this.db.transaction((items) => {
      for (const item of items) {
        updateStmt.run(item.sort_order, item.id);
      }
    });

    transaction(items);
    return true;
  }

  // ============================================
  // FOLDERS
  // ============================================

  /**
   * Create a new folder
   */
  createFolder(data) {
    const stmt = this.db.prepare(`
      INSERT INTO archive_folders 
      (category_id, name, description, sort_order)
      VALUES (?, ?, ?, COALESCE(?, (SELECT COALESCE(MAX(sort_order), 0) + 1 FROM archive_folders WHERE category_id = ?)))
    `);

    const info = stmt.run(
      data.category_id,
      data.name,
      data.description || null,
      data.sort_order || null,
      data.category_id
    );

    return this.getFolderById(info.lastInsertRowid);
  }

  /**
   * Get folder by ID
   */
  getFolderById(id) {
    const stmt = this.db.prepare('SELECT * FROM archive_folders WHERE id = ?');
    return stmt.get(id);
  }

  /**
   * Get all folders (optionally by category)
   */
  getAllFolders(categoryId = null, orderBy = 'sort_order', orderDir = 'ASC') {
    let query = 'SELECT * FROM archive_folders';
    const params = [];

    if (categoryId !== null) {
      query += ' WHERE category_id = ?';
      params.push(categoryId);
    }

    query += ` ORDER BY ${orderBy} ${orderDir}`;

    const stmt = this.db.prepare(query);
    return stmt.all(...params);
  }

  /**
   * Get folders by category
   */
  getFoldersByCategory(categoryId, orderBy = 'sort_order', orderDir = 'ASC') {
    const stmt = this.db.prepare(`
      SELECT * FROM archive_folders 
      WHERE category_id = ?
      ORDER BY ${orderBy} ${orderDir}
    `);
    return stmt.all(categoryId);
  }

  /**
   * Update folder
   */
  updateFolder(id, data) {
    const fields = [];
    const values = [];

    if (data.category_id !== undefined) {
      fields.push('category_id = ?');
      values.push(data.category_id);
    }
    if (data.name !== undefined) {
      fields.push('name = ?');
      values.push(data.name);
    }
    if (data.description !== undefined) {
      fields.push('description = ?');
      values.push(data.description);
    }
    if (data.sort_order !== undefined) {
      fields.push('sort_order = ?');
      values.push(data.sort_order);
    }
    if (data.is_pinned !== undefined) {
      fields.push('is_pinned = ?');
      values.push(data.is_pinned);
    }

    if (fields.length === 0) {
      return this.getFolderById(id);
    }

    fields.push('updated_at = CURRENT_TIMESTAMP');
    values.push(id);

    const stmt = this.db.prepare(`
      UPDATE archive_folders 
      SET ${fields.join(', ')}
      WHERE id = ?
    `);

    stmt.run(...values);
    return this.getFolderById(id);
  }

  /**
   * Delete folder
   */
  deleteFolder(id) {
    const stmt = this.db.prepare('DELETE FROM archive_folders WHERE id = ?');
    const info = stmt.run(id);
    return info.changes > 0;
  }

  /**
   * Check if folder has files
   */
  folderHasFiles(folderId) {
    const stmt = this.db.prepare('SELECT COUNT(*) as count FROM files WHERE folder_id = ?');
    const result = stmt.get(folderId);
    return result.count > 0;
  }

  /**
   * Get folder with file count
   */
  getFolderWithStats(id) {
    const stmt = this.db.prepare(`
      SELECT 
        f.*,
        (SELECT COUNT(*) FROM files WHERE folder_id = f.id) as files_count
      FROM archive_folders f
      WHERE f.id = ?
    `);
    return stmt.get(id);
  }

  /**
   * Get all folders with file counts
   */
  getAllFoldersWithStats(categoryId = null, orderBy = 'sort_order', orderDir = 'ASC') {
    let query = `
      SELECT 
        f.*,
        (SELECT COUNT(*) FROM files WHERE folder_id = f.id) as files_count
      FROM archive_folders f
    `;
    const params = [];

    if (categoryId !== null) {
      query += ' WHERE f.category_id = ?';
      params.push(categoryId);
    }

    query += ` ORDER BY ${orderBy} ${orderDir}`;

    const stmt = this.db.prepare(query);
    return stmt.all(...params);
  }

  /**
   * Bulk update folder sort orders
   */
  bulkUpdateFolderSortOrder(items) {
    const updateStmt = this.db.prepare(`
      UPDATE archive_folders 
      SET sort_order = ?,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);

    const transaction = this.db.transaction((items) => {
      for (const item of items) {
        updateStmt.run(item.sort_order, item.id);
      }
    });

    transaction(items);
    return true;
  }

  /**
   * Get full category tree with folders
   */
  getCategoryTree(orderBy = 'sort_order', orderDir = 'ASC') {
    const categories = this.getAllCategories(orderBy, orderDir);
    
    return categories.map(category => {
      const folders = this.getFoldersByCategory(category.id, orderBy, orderDir);
      return {
        ...category,
        folders
      };
    });
  }

  /**
   * Get archive statistics
   */
  getArchiveStatistics() {
    const stmt = this.db.prepare(`
      SELECT 
        (SELECT COUNT(*) FROM archive_categories) as total_categories,
        (SELECT COUNT(*) FROM archive_folders) as total_folders,
        (SELECT COUNT(*) FROM files WHERE folder_id IS NOT NULL) as total_files_in_folders,
        (SELECT COUNT(*) FROM files WHERE folder_id IS NULL) as total_files_without_folder
      FROM (SELECT 1)
    `);
    return stmt.get();
  }
}
