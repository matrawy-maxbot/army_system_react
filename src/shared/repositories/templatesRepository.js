/**
 * Templates Repository
 * 
 * Data access layer for templates table.
 * Handles all database operations for templates.
 */

export default class TemplatesRepository {
  constructor(db) {
    this.db = db;
  }

  /**
   * Create a new template
   * @param {number} fileId - ID of the template file (PDF or DOCX)
   * @param {string} name - Name of the template
   * @param {number} sortOrder - Sort order for UI display
   * @returns {Object} Created template
   */
  create(fileId, name, sortOrder) {
    const insert = this.db.prepare(`
      INSERT INTO templates (file_id, name, sort_order)
      VALUES (?, ?, ?)
    `);

    const info = insert.run(fileId, name, sortOrder);
    const templateId = info.lastInsertRowid;

    return this.getById(templateId);
  }

  /**
   * Get all templates with their file info
   * @returns {Array} All templates
   */
  getAll() {
    const query = this.db.prepare(`
      SELECT 
        t.*,
        f.name as file_name,
        f.stored_path,
        f.extension,
        f.mime_type,
        f.size_bytes,
        f.is_pinned,
        f.pin_order,
        f.created_at as file_created_at
      FROM templates t
      JOIN files f ON t.file_id = f.id
      ORDER BY t.sort_order ASC, t.created_at DESC
    `);

    return query.all();
  }

  /**
   * Get template by ID
   * @param {number} id - Template ID
   * @returns {Object|null} Template with file info
   */
  getById(id) {
    const query = this.db.prepare(`
      SELECT 
        t.*,
        f.name as file_name,
        f.stored_path,
        f.extension,
        f.mime_type,
        f.size_bytes,
        f.is_pinned,
        f.pin_order,
        f.created_at as file_created_at
      FROM templates t
      JOIN files f ON t.file_id = f.id
      WHERE t.id = ?
    `);

    return query.get(id);
  }

  /**
   * Get template by file ID
   * @param {number} fileId - File ID
   * @returns {Object|null} Template for this file
   */
  getByFileId(fileId) {
    const query = this.db.prepare(`
      SELECT 
        t.*,
        f.name as file_name,
        f.stored_path,
        f.extension,
        f.mime_type,
        f.size_bytes,
        f.is_pinned,
        f.pin_order,
        f.created_at as file_created_at
      FROM templates t
      JOIN files f ON t.file_id = f.id
      WHERE t.file_id = ?
    `);

    return query.get(fileId);
  }

  /**
   * Check if template name exists
   * @param {string} name - Template name
   * @param {number} excludeId - Optional template ID to exclude (for updates)
   * @returns {boolean} True if name exists
   */
  nameExists(name, excludeId = null) {
    let query;
    let result;

    if (excludeId) {
      query = this.db.prepare(`
        SELECT id FROM templates 
        WHERE name = ? AND id != ?
      `);
      result = query.get(name, excludeId);
    } else {
      query = this.db.prepare(`
        SELECT id FROM templates 
        WHERE name = ?
      `);
      result = query.get(name);
    }

    return !!result;
  }

  /**
   * Update template
   * @param {number} id - Template ID
   * @param {Object} data - Data to update (name, sort_order)
   * @returns {boolean} Success
   */
  update(id, data) {
    const updates = [];
    const values = [];

    if (data.name !== undefined) {
      updates.push('name = ?');
      values.push(data.name);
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
      UPDATE templates 
      SET ${updates.join(', ')}
      WHERE id = ?
    `);

    const info = query.run(...values);
    return info.changes > 0;
  }

  /**
   * Delete template
   * @param {number} id - Template ID
   * @returns {boolean} Success
   */
  delete(id) {
    const query = this.db.prepare('DELETE FROM templates WHERE id = ?');
    const info = query.run(id);
    return info.changes > 0;
  }

  /**
   * Update sort order for multiple templates
   * @param {Array<{id: number, order: number}>} templateOrders - Array of template orders
   * @returns {boolean} Success
   */
  updateSortOrder(templateOrders) {
    const update = this.db.prepare(`
      UPDATE templates 
      SET sort_order = ?, updated_at = datetime('now')
      WHERE id = ?
    `);

    const transaction = this.db.transaction((orders) => {
      for (const item of orders) {
        update.run(item.order, item.id);
      }
    });

    transaction(templateOrders);
    return true;
  }

  /**
   * Get next available sort order
   * @returns {number} Next sort order
   */
  getNextSortOrder() {
    const query = this.db.prepare(`
      SELECT COALESCE(MAX(sort_order), 0) + 1 as next_order
      FROM templates
    `);

    const result = query.get();
    return result.next_order;
  }

  /**
   * Check if template is used by any reply
   * @param {number} templateId - Template ID
   * @returns {Object|null} Reply using this template
   */
  isUsedByReplies(templateId) {
    const query = this.db.prepare(`
      SELECT id, name FROM replies 
      WHERE template_id = ?
      LIMIT 1
    `);

    return query.get(templateId);
  }

  /**
   * Get all replies using this template
   * @param {number} templateId - Template ID
   * @returns {Array} Replies using this template
   */
  getRepliesUsingTemplate(templateId) {
    const query = this.db.prepare(`
      SELECT id, name, status, created_at 
      FROM replies 
      WHERE template_id = ?
      ORDER BY created_at DESC
    `);

    return query.all(templateId);
  }
}
