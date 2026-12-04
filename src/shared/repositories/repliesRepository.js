/**
 * Replies Repository
 * 
 * Data access layer for replies and reply_attachments tables.
 * Handles all database operations for replies.
 */

export default class RepliesRepository {
  constructor(db) {
    this.db = db;
  }

  /**
   * Create a new reply
   * @param {number} filteredFaxId - ID of the filtered fax
   * @param {number} fileId - ID of the reply PDF file
   * @param {string} name - Name of the reply
   * @param {number} templateId - Optional template ID
   * @param {string} status - Status: draft | in_progress | completed
   * @param {string} note - Optional note
   * @returns {Object} Created reply
   */
  create(filteredFaxId, fileId, name, templateId = null, status = 'draft', note = null) {
    const insert = this.db.prepare(`
      INSERT INTO replies (filtered_fax_id, file_id, template_id, name, status, note)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    const info = insert.run(filteredFaxId, fileId, templateId, name, status, note);
    const replyId = info.lastInsertRowid;

    return this.getById(replyId);
  }

  /**
   * Get all replies with their file info
   * @returns {Array} All replies
   */
  getAll() {
    const query = this.db.prepare(`
      SELECT 
        r.*,
        f.name as file_name,
        f.stored_path,
        f.size_bytes,
        f.is_pinned,
        f.pin_order,
        ff.name as filtered_fax_name,
        ff.original_fax_id,
        (SELECT COUNT(*) FROM reply_attachments WHERE reply_id = r.id) as attachment_count
      FROM replies r
      JOIN files f ON r.file_id = f.id
      JOIN filtered_faxes ff ON r.filtered_fax_id = ff.id
      ORDER BY r.created_at DESC
    `);

    return query.all();
  }

  /**
   * Get reply by ID
   * @param {number} id - Reply ID
   * @returns {Object|null} Reply with file info
   */
  getById(id) {
    const query = this.db.prepare(`
      SELECT 
        r.*,
        f.name as file_name,
        f.stored_path,
        f.size_bytes,
        f.is_pinned,
        f.pin_order,
        ff.name as filtered_fax_name,
        ff.original_fax_id,
        (SELECT COUNT(*) FROM reply_attachments WHERE reply_id = r.id) as attachment_count
      FROM replies r
      JOIN files f ON r.file_id = f.id
      JOIN filtered_faxes ff ON r.filtered_fax_id = ff.id
      WHERE r.id = ?
    `);

    return query.get(id);
  }

  /**
   * Get reply by filtered fax ID
   * @param {number} filteredFaxId - Filtered fax ID
   * @returns {Object|null} Reply for this filtered fax
   */
  getByFilteredFaxId(filteredFaxId) {
    const query = this.db.prepare(`
      SELECT 
        r.*,
        f.name as file_name,
        f.stored_path,
        f.size_bytes,
        f.is_pinned,
        f.pin_order,
        ff.name as filtered_fax_name,
        ff.original_fax_id,
        (SELECT COUNT(*) FROM reply_attachments WHERE reply_id = r.id) as attachment_count
      FROM replies r
      JOIN files f ON r.file_id = f.id
      JOIN filtered_faxes ff ON r.filtered_fax_id = ff.id
      WHERE r.filtered_fax_id = ?
    `);

    return query.get(filteredFaxId);
  }

  /**
   * Update reply metadata
   * @param {number} id - Reply ID
   * @param {Object} data - Data to update
   * @returns {boolean} Success
   */
  update(id, data) {
    const updates = [];
    const values = [];

    if (data.name !== undefined) {
      updates.push('name = ?');
      values.push(data.name);
    }

    if (data.status !== undefined) {
      updates.push('status = ?');
      values.push(data.status);
    }

    if (data.note !== undefined) {
      updates.push('note = ?');
      values.push(data.note);
    }

    if (data.template_id !== undefined) {
      updates.push('template_id = ?');
      values.push(data.template_id);
    }

    if (updates.length === 0) {
      return false;
    }

    updates.push("updated_at = datetime('now')");
    values.push(id);

    const query = this.db.prepare(`
      UPDATE replies 
      SET ${updates.join(', ')}
      WHERE id = ?
    `);

    const info = query.run(...values);
    return info.changes > 0;
  }

  /**
   * Delete reply (attachments cascade automatically)
   * @param {number} id - Reply ID
   * @returns {boolean} Success
   */
  delete(id) {
    const query = this.db.prepare('DELETE FROM replies WHERE id = ?');
    const info = query.run(id);
    return info.changes > 0;
  }

  /**
   * Add attachment to reply
   * @param {number} replyId - Reply ID
   * @param {number} fileId - File ID
   * @param {number} sortOrder - Sort order
   * @returns {Object} Created attachment
   */
  addAttachment(replyId, fileId, sortOrder) {
    const insert = this.db.prepare(`
      INSERT INTO reply_attachments (reply_id, file_id, sort_order)
      VALUES (?, ?, ?)
    `);

    const info = insert.run(replyId, fileId, sortOrder);
    return this.getAttachmentById(info.lastInsertRowid);
  }

  /**
   * Remove attachment from reply
   * @param {number} attachmentId - Attachment ID
   * @returns {boolean} Success
   */
  removeAttachment(attachmentId) {
    const query = this.db.prepare('DELETE FROM reply_attachments WHERE id = ?');
    const info = query.run(attachmentId);
    return info.changes > 0;
  }

  /**
   * Get all attachments for a reply
   * @param {number} replyId - Reply ID
   * @returns {Array} Attachments with file info
   */
  getAttachments(replyId) {
    const query = this.db.prepare(`
      SELECT 
        ra.*,
        f.name,
        f.stored_path,
        f.extension,
        f.mime_type,
        f.size_bytes,
        f.is_pinned,
        f.pin_order
      FROM reply_attachments ra
      JOIN files f ON ra.file_id = f.id
      WHERE ra.reply_id = ?
      ORDER BY ra.sort_order ASC
    `);

    return query.all(replyId);
  }

  /**
   * Get attachment by ID
   * @param {number} attachmentId - Attachment ID
   * @returns {Object|null} Attachment details
   */
  getAttachmentById(attachmentId) {
    const query = this.db.prepare(`
      SELECT 
        ra.*,
        f.name,
        f.stored_path,
        f.extension,
        f.mime_type,
        f.size_bytes
      FROM reply_attachments ra
      JOIN files f ON ra.file_id = f.id
      WHERE ra.id = ?
    `);

    return query.get(attachmentId);
  }

  /**
   * Update attachment order
   * @param {Array<{id: number, order: number}>} attachmentOrders
   * @returns {boolean} Success
   */
  updateAttachmentOrder(attachmentOrders) {
    const update = this.db.prepare(`
      UPDATE reply_attachments 
      SET sort_order = ?
      WHERE id = ?
    `);

    const transaction = this.db.transaction((orders) => {
      for (const item of orders) {
        update.run(item.order, item.id);
      }
    });

    transaction(attachmentOrders);
    return true;
  }

  /**
   * Check if attachment exists and belongs to reply
   * @param {number} replyId - Reply ID
   * @param {number} attachmentId - Attachment ID
   * @returns {boolean} True if attachment belongs to reply
   */
  checkAttachmentOwnership(replyId, attachmentId) {
    const query = this.db.prepare(`
      SELECT id FROM reply_attachments 
      WHERE id = ? AND reply_id = ?
    `);

    return !!query.get(attachmentId, replyId);
  }

  /**
   * Get next available sort order for attachments
   * @param {number} replyId - Reply ID
   * @returns {number} Next sort order
   */
  getNextAttachmentSortOrder(replyId) {
    const query = this.db.prepare(`
      SELECT COALESCE(MAX(sort_order), 0) + 1 as next_order
      FROM reply_attachments
      WHERE reply_id = ?
    `);

    const result = query.get(replyId);
    return result.next_order;
  }

  /**
   * Check if file is already attached to reply
   * @param {number} replyId - Reply ID
   * @param {number} fileId - File ID
   * @returns {Object|null} Attachment if exists
   */
  checkFileAttached(replyId, fileId) {
    const query = this.db.prepare(`
      SELECT * FROM reply_attachments
      WHERE reply_id = ? AND file_id = ?
    `);

    return query.get(replyId, fileId);
  }

  /**
   * Get statistics for a reply
   * @param {number} replyId - Reply ID
   * @returns {Object} Statistics
   */
  getStatistics(replyId) {
    const reply = this.getById(replyId);
    if (!reply) return null;

    const attachments = this.getAttachments(replyId);
    
    // Get template info if template_id exists
    let templateInfo = null;
    if (reply.template_id) {
      const template = this.db.prepare(`
        SELECT t.id, t.name, f.extension, f.mime_type
        FROM templates t
        JOIN files f ON t.file_id = f.id
        WHERE t.id = ?
      `).get(reply.template_id);
      
      if (template) {
        templateInfo = {
          id: template.id,
          name: template.name,
          extension: template.extension,
          mime_type: template.mime_type
        };
      }
    }

    return {
      id: reply.id,
      name: reply.name,
      status: reply.status,
      note: reply.note,
      template_id: reply.template_id,
      template: templateInfo,
      templateName: templateInfo?.name || null,
      filtered_fax_id: reply.filtered_fax_id,
      filtered_fax_name: reply.filtered_fax_name,
      original_fax_id: reply.original_fax_id,
      attachment_count: reply.attachment_count,
      attachments: attachments.map(a => ({
        id: a.id,
        file_id: a.file_id,
        name: a.name,
        extension: a.extension,
        size_bytes: a.size_bytes,
        sort_order: a.sort_order
      })),
      file: {
        id: reply.file_id,
        name: reply.file_name,
        stored_path: reply.stored_path,
        size_bytes: reply.size_bytes,
        is_pinned: reply.is_pinned === 1,
        pin_order: reply.pin_order
      },
      created_at: reply.created_at,
      updated_at: reply.updated_at
    };
  }
}
