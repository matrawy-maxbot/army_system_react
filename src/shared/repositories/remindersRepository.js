/**
 * Reminders Repository
 * Data access layer for reminders and their attachments
 * Dependencies: Original Faxes, Filtered Faxes, Files
 */

export default class RemindersRepository {
  constructor(db) {
    this.db = db;
  }

  /**
   * Create a new reminder
   */
  create(data) {
    const stmt = this.db.prepare(`
      INSERT INTO reminders 
      (original_fax_id, filtered_fax_id, title, description, reminder_date, is_active)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    const info = stmt.run(
      data.original_fax_id || null,
      data.filtered_fax_id || null,
      data.title,
      data.description || null,
      data.reminder_date,
      data.is_active !== undefined ? (data.is_active ? 1 : 0) : 1
    );

    return this.getById(info.lastInsertRowid);
  }

  /**
   * Get reminder by ID
   */
  getById(id) {
    const stmt = this.db.prepare(`
      SELECT 
        r.*,
        of.uploaded_at as original_fax_date,
        ff.name as filtered_fax_name
      FROM reminders r
      LEFT JOIN original_faxes of ON r.original_fax_id = of.id
      LEFT JOIN filtered_faxes ff ON r.filtered_fax_id = ff.id
      WHERE r.id = ?
    `);

    const reminder = stmt.get(id);
    if (reminder) {
      reminder.is_active = Boolean(reminder.is_active);
    }
    return reminder;
  }

  /**
   * Get all reminders
   */
  getAll(options = {}) {
    const { is_active, orderBy = 'reminder_date', orderDir = 'ASC' } = options;
    
    let query = `
      SELECT 
        r.*,
        of.uploaded_at as original_fax_date,
        ff.name as filtered_fax_name
      FROM reminders r
      LEFT JOIN original_faxes of ON r.original_fax_id = of.id
      LEFT JOIN filtered_faxes ff ON r.filtered_fax_id = ff.id
      WHERE 1=1
    `;
    const params = [];

    if (is_active !== undefined) {
      query += ' AND r.is_active = ?';
      params.push(is_active ? 1 : 0);
    }

    query += ` ORDER BY r.${orderBy} ${orderDir}`;

    const stmt = this.db.prepare(query);
    const reminders = stmt.all(...params);

    return reminders.map(r => ({
      ...r,
      is_active: Boolean(r.is_active)
    }));
  }

  /**
   * Get reminders by original fax
   */
  getByOriginalFax(originalFaxId) {
    const stmt = this.db.prepare(`
      SELECT 
        r.*,
        of.uploaded_at as original_fax_date
      FROM reminders r
      JOIN original_faxes of ON r.original_fax_id = of.id
      WHERE r.original_fax_id = ?
      ORDER BY r.reminder_date ASC
    `);

    const reminders = stmt.all(originalFaxId);
    return reminders.map(r => ({
      ...r,
      is_active: Boolean(r.is_active)
    }));
  }

  /**
   * Get reminders by filtered fax
   */
  getByFilteredFax(filteredFaxId) {
    const stmt = this.db.prepare(`
      SELECT 
        r.*,
        ff.name as filtered_fax_name
      FROM reminders r
      JOIN filtered_faxes ff ON r.filtered_fax_id = ff.id
      WHERE r.filtered_fax_id = ?
      ORDER BY r.reminder_date ASC
    `);

    const reminders = stmt.all(filteredFaxId);
    return reminders.map(r => ({
      ...r,
      is_active: Boolean(r.is_active)
    }));
  }

  /**
   * Get standalone reminders (not linked to any fax)
   */
  getStandalone() {
    const stmt = this.db.prepare(`
      SELECT r.*
      FROM reminders r
      WHERE r.original_fax_id IS NULL 
        AND r.filtered_fax_id IS NULL
      ORDER BY r.reminder_date ASC
    `);

    const reminders = stmt.all();
    return reminders.map(r => ({
      ...r,
      is_active: Boolean(r.is_active)
    }));
  }

  /**
   * Update reminder
   */
  update(id, data) {
    const fields = [];
    const values = [];

    const allowedFields = [
      'original_fax_id',
      'filtered_fax_id',
      'title',
      'description',
      'reminder_date',
      'is_active'
    ];

    allowedFields.forEach(field => {
      if (data[field] !== undefined) {
        fields.push(`${field} = ?`);
        if (field === 'is_active') {
          values.push(data[field] ? 1 : 0);
        } else {
          values.push(data[field]);
        }
      }
    });

    if (fields.length === 0) {
      return this.getById(id);
    }

    fields.push('updated_at = CURRENT_TIMESTAMP');
    values.push(id);

    const stmt = this.db.prepare(`
      UPDATE reminders 
      SET ${fields.join(', ')}
      WHERE id = ?
    `);

    stmt.run(...values);
    return this.getById(id);
  }

  /**
   * Toggle reminder active status
   */
  toggleActive(id) {
    const stmt = this.db.prepare(`
      UPDATE reminders 
      SET is_active = NOT is_active,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);

    stmt.run(id);
    return this.getById(id);
  }

  /**
   * Delete reminder
   */
  delete(id) {
    const stmt = this.db.prepare('DELETE FROM reminders WHERE id = ?');
    const info = stmt.run(id);
    return info.changes > 0;
  }

  /**
   * Check if reminder exists
   */
  exists(id) {
    const stmt = this.db.prepare('SELECT 1 FROM reminders WHERE id = ?');
    return stmt.get(id) !== undefined;
  }

  // ==================== Reminder Attachments ====================

  /**
   * Add attachment to reminder
   */
  addAttachment(reminderId, fileId, sortOrder = null) {
    const stmt = this.db.prepare(`
      INSERT INTO reminder_attachments (reminder_id, file_id, sort_order)
      VALUES (?, ?, COALESCE(?, (
        SELECT COALESCE(MAX(sort_order), 0) + 1 
        FROM reminder_attachments 
        WHERE reminder_id = ?
      )))
    `);

    const info = stmt.run(reminderId, fileId, sortOrder, reminderId);
    return this.getAttachmentById(info.lastInsertRowid);
  }

  /**
   * Get attachment by ID
   */
  getAttachmentById(id) {
    const stmt = this.db.prepare(`
      SELECT 
        ra.*,
        f.original_name,
        f.file_path,
        f.size,
        f.mime_type
      FROM reminder_attachments ra
      JOIN files f ON ra.file_id = f.id
      WHERE ra.id = ?
    `);

    return stmt.get(id);
  }

  /**
   * Get all attachments for a reminder
   */
  getAttachments(reminderId) {
    const stmt = this.db.prepare(`
      SELECT 
        ra.*,
        f.name as original_name,
        f.stored_path as file_path,
        f.size_bytes as size,
        f.mime_type
      FROM reminder_attachments ra
      JOIN files f ON ra.file_id = f.id
      WHERE ra.reminder_id = ?
      ORDER BY ra.sort_order ASC
    `);

    return stmt.all(reminderId);
  }

  /**
   * Remove attachment from reminder
   */
  removeAttachment(id) {
    const stmt = this.db.prepare('DELETE FROM reminder_attachments WHERE id = ?');
    const info = stmt.run(id);
    return info.changes > 0;
  }

  /**
   * Check if file is attached to reminder
   */
  isFileAttached(reminderId, fileId) {
    const stmt = this.db.prepare(`
      SELECT 1 FROM reminder_attachments 
      WHERE reminder_id = ? AND file_id = ?
    `);
    return stmt.get(reminderId, fileId) !== undefined;
  }

  /**
   * Reorder reminder attachments
   */
  reorderAttachments(reminderId, updates) {
    const updateStmt = this.db.prepare(`
      UPDATE reminder_attachments 
      SET sort_order = ?,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ? AND reminder_id = ?
    `);

    const transaction = this.db.transaction(() => {
      for (const { id, sort_order } of updates) {
        updateStmt.run(sort_order, id, reminderId);
      }
    });

    transaction();
    return true;
  }

  /**
   * Get reminders by date range
   */
  getByDateRange(startDate, endDate) {
    const stmt = this.db.prepare(`
      SELECT 
        r.*,
        of.uploaded_at as original_fax_date,
        ff.name as filtered_fax_name
      FROM reminders r
      LEFT JOIN original_faxes of ON r.original_fax_id = of.id
      LEFT JOIN filtered_faxes ff ON r.filtered_fax_id = ff.id
      WHERE r.reminder_date >= ? 
        AND r.reminder_date <= ?
      ORDER BY r.reminder_date ASC
    `);

    const reminders = stmt.all(startDate, endDate);
    return reminders.map(r => ({
      ...r,
      is_active: Boolean(r.is_active)
    }));
  }

  /**
   * Get active reminders for today
   */
  getActiveToday() {
    const today = new Date().toISOString().split('T')[0];
    
    const stmt = this.db.prepare(`
      SELECT 
        r.*,
        of.uploaded_at as original_fax_date,
        ff.name as filtered_fax_name
      FROM reminders r
      LEFT JOIN original_faxes of ON r.original_fax_id = of.id
      LEFT JOIN filtered_faxes ff ON r.filtered_fax_id = ff.id
      WHERE r.is_active = 1
        AND r.reminder_date >= ?
      ORDER BY r.reminder_date ASC
    `);

    const reminders = stmt.all(today);
    return reminders.map(r => ({
      ...r,
      is_active: Boolean(r.is_active)
    }));
  }
}
