/**
 * Files Repository
 * 
 * Unified database operations for files table.
 * Works with any better-sqlite3 database instance.
 * 
 * Used by:
 * - Express server (dev mode)
 * - Electron main process (production)
 */

class FilesRepository {
  constructor(db) {
    this.db = db;
  }

  /**
   * Create a new file record
   */
  create(fileData) {
    try {
      const stmt = this.db.prepare(`
        INSERT INTO files (
          name, stored_path, original_path, extension,
          mime_type, size_bytes, folder_id, source_file_id,
          is_pinned, pin_order
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      const result = stmt.run(
        fileData.name,
        fileData.stored_path,
        fileData.original_path || null,
        fileData.extension,
        fileData.mime_type || null,
        fileData.size_bytes || 0,
        fileData.folder_id || null,
        fileData.source_file_id || null,
        fileData.is_pinned || 0,
        fileData.pin_order || null
      );

      return this.getById(result.lastInsertRowid);
    } catch (error) {
      throw new Error(`Failed to create file record: ${error.message}`);
    }
  }

  /**
   * Get file by ID
   */
  getById(id) {
    try {
      const stmt = this.db.prepare(`
        SELECT 
          f.*,
          af.name as folder_name,
          sf.name as source_file_name
        FROM files f
        LEFT JOIN archive_folders af ON f.folder_id = af.id
        LEFT JOIN files sf ON f.source_file_id = sf.id
        WHERE f.id = ?
      `);

      return stmt.get(id) || null;
    } catch (error) {
      throw new Error(`Failed to get file by ID: ${error.message}`);
    }
  }

  /**
   * Get all files with optional filters
   */
  getAll(filters = {}) {
    try {
      let query = `
        SELECT 
          f.*,
          af.name as folder_name,
          sf.name as source_file_name
        FROM files f
        LEFT JOIN archive_folders af ON f.folder_id = af.id
        LEFT JOIN files sf ON f.source_file_id = sf.id
        WHERE 1=1
      `;

      const params = [];

      // Filter by folder
      if (filters.folder_id !== undefined) {
        query += ` AND f.folder_id = ?`;
        params.push(filters.folder_id);
      }

      // Filter by extension
      if (filters.extension) {
        query += ` AND f.extension = ?`;
        params.push(filters.extension);
      }

      // Filter by pinned status
      if (filters.is_pinned !== undefined) {
        query += ` AND f.is_pinned = ?`;
        params.push(filters.is_pinned);
      }

      // Filter by source file (only clones)
      if (filters.is_clone) {
        query += ` AND f.source_file_id IS NOT NULL`;
      }

      // Search by name
      if (filters.search) {
        query += ` AND f.name LIKE ?`;
        params.push(`%${filters.search}%`);
      }

      // Order by
      const orderBy = filters.order_by || 'created_at';
      const orderDir = filters.order_dir || 'DESC';
      query += ` ORDER BY f.${orderBy} ${orderDir}`;

      // Limit
      if (filters.limit) {
        query += ` LIMIT ?`;
        params.push(filters.limit);
      }

      const stmt = this.db.prepare(query);
      return stmt.all(...params);
    } catch (error) {
      throw new Error(`Failed to get files: ${error.message}`);
    }
  }

  /**
   * Update file record
   */
  update(id, updates) {
    try {
      const allowedFields = [
        'name', 'folder_id', 'is_pinned', 'pin_order'
      ];

      const fields = [];
      const values = [];

      for (const [key, value] of Object.entries(updates)) {
        if (allowedFields.includes(key)) {
          fields.push(`${key} = ?`);
          values.push(value);
        }
      }

      if (fields.length === 0) {
        throw new Error('No valid fields to update');
      }

      fields.push("updated_at = datetime('now')");
      values.push(id);

      const stmt = this.db.prepare(`
        UPDATE files 
        SET ${fields.join(', ')}
        WHERE id = ?
      `);

      const result = stmt.run(...values);

      if (result.changes === 0) {
        throw new Error('File not found');
      }

      return this.getById(id);
    } catch (error) {
      throw new Error(`Failed to update file: ${error.message}`);
    }
  }

  /**
   * Delete file record
   * Note: May fail if file is referenced by other tables with RESTRICT constraint
   */
  delete(id) {
    try {
      console.log('[FilesRepository] Deleting file:', id);
      
      // Check what's referencing this file
      const originalFax = this.db.prepare('SELECT id FROM original_faxes WHERE file_id = ?').get(id);
      const filteredFax = this.db.prepare('SELECT id FROM filtered_faxes WHERE file_id = ?').get(id);
      const reply = this.db.prepare('SELECT id FROM replies WHERE file_id = ?').get(id);
      const template = this.db.prepare('SELECT id FROM templates WHERE file_id = ?').get(id);
      
      console.log('[FilesRepository] References:', { originalFax, filteredFax, reply, template });
      
      if (originalFax) {
        console.error('[FilesRepository] File is still referenced by original_fax:', originalFax.id);
        throw new Error('File is still referenced by original fax. Delete the fax first.');
      }
      
      if (filteredFax) {
        console.error('[FilesRepository] File is still referenced by filtered_fax:', filteredFax.id);
        throw new Error('File is still referenced by filtered fax. Delete the fax first.');
      }
      
      if (reply) {
        console.error('[FilesRepository] File is still referenced by reply:', reply.id);
        throw new Error('File is still referenced by reply. Delete the reply first.');
      }
      
      if (template) {
        console.error('[FilesRepository] File is still referenced by template:', template.id);
        throw new Error('File is still referenced by template. Delete the template first.');
      }
      
      console.log('[FilesRepository] No references found, proceeding with deletion...');
      
      const stmt = this.db.prepare('DELETE FROM files WHERE id = ?');
      const result = stmt.run(id);

      console.log('[FilesRepository] Delete result:', { changes: result.changes });
      
      return result.changes > 0;
    } catch (error) {
      console.error('[FilesRepository] Delete error:', error);
      throw new Error(`Failed to delete file record: ${error.message}`);
    }
  }

  /**
   * Check file dependencies (what's using this file)
   */
  checkDependencies(id) {
    try {
      const dependencies = {
        blocking: [],
        nonBlocking: []
      };

      // Check original_faxes (ON DELETE RESTRICT)
      const originalFax = this.db.prepare(
        'SELECT id FROM original_faxes WHERE file_id = ?'
      ).get(id);
      if (originalFax) dependencies.blocking.push('original_faxes');

      // Check filtered_faxes (ON DELETE RESTRICT)
      const filteredFax = this.db.prepare(
        'SELECT id FROM filtered_faxes WHERE file_id = ?'
      ).get(id);
      if (filteredFax) dependencies.blocking.push('filtered_faxes');

      // Check templates (ON DELETE RESTRICT)
      const template = this.db.prepare(
        'SELECT id FROM templates WHERE file_id = ?'
      ).get(id);
      if (template) dependencies.blocking.push('templates');

      // Check replies (ON DELETE RESTRICT)
      const reply = this.db.prepare(
        'SELECT id FROM replies WHERE file_id = ?'
      ).get(id);
      if (reply) dependencies.blocking.push('replies');

      // Check reply_attachments (ON DELETE RESTRICT)
      const replyAttachment = this.db.prepare(
        'SELECT id FROM reply_attachments WHERE file_id = ?'
      ).get(id);
      if (replyAttachment) dependencies.blocking.push('reply_attachments');

      // Check reminder_attachments (ON DELETE RESTRICT)
      const reminderAttachment = this.db.prepare(
        'SELECT id FROM reminder_attachments WHERE file_id = ?'
      ).get(id);
      if (reminderAttachment) dependencies.blocking.push('reminder_attachments');

      // Check list_items (ON DELETE CASCADE - non-blocking)
      const listItems = this.db.prepare(
        'SELECT COUNT(*) as count FROM list_items WHERE file_id = ?'
      ).get(id);
      if (listItems.count > 0) {
        dependencies.nonBlocking.push(`list_items (${listItems.count})`);
      }

      // Check clones (files that reference this as source)
      const clones = this.db.prepare(
        'SELECT COUNT(*) as count FROM files WHERE source_file_id = ?'
      ).get(id);
      if (clones.count > 0) {
        dependencies.nonBlocking.push(`clones (${clones.count})`);
      }

      return dependencies;
    } catch (error) {
      throw new Error(`Failed to check dependencies: ${error.message}`);
    }
  }

  /**
   * Get files by folder
   */
  getByFolder(folderId) {
    try {
      const stmt = this.db.prepare(`
        SELECT f.*
        FROM files f
        WHERE f.folder_id = ?
        ORDER BY f.created_at DESC
      `);

      return stmt.all(folderId);
    } catch (error) {
      throw new Error(`Failed to get files by folder: ${error.message}`);
    }
  }

  /**
   * Get pinned files
   */
  getPinned() {
    try {
      const stmt = this.db.prepare(`
        SELECT f.*
        FROM files f
        WHERE f.is_pinned = 1
        ORDER BY f.pin_order ASC, f.created_at DESC
      `);

      return stmt.all();
    } catch (error) {
      throw new Error(`Failed to get pinned files: ${error.message}`);
    }
  }

  /**
   * Get clones of a file
   */
  getClones(sourceFileId) {
    try {
      const stmt = this.db.prepare(`
        SELECT f.*
        FROM files f
        WHERE f.source_file_id = ?
        ORDER BY f.created_at DESC
      `);

      return stmt.all(sourceFileId);
    } catch (error) {
      throw new Error(`Failed to get file clones: ${error.message}`);
    }
  }

  /**
   * Move file to folder
   */
  moveToFolder(fileId, folderId) {
    try {
      const stmt = this.db.prepare(`
        UPDATE files 
        SET folder_id = ?, updated_at = datetime('now')
        WHERE id = ?
      `);

      const result = stmt.run(folderId, fileId);

      if (result.changes === 0) {
        throw new Error('File not found');
      }

      return this.getById(fileId);
    } catch (error) {
      throw new Error(`Failed to move file to folder: ${error.message}`);
    }
  }

  /**
   * Toggle pin status
   */
  togglePin(fileId) {
    try {
      const file = this.getById(fileId);
      if (!file) {
        throw new Error('File not found');
      }

      const newPinStatus = file.is_pinned ? 0 : 1;
      const pinOrder = newPinStatus ? Date.now() : null;

      const stmt = this.db.prepare(`
        UPDATE files 
        SET is_pinned = ?, pin_order = ?, updated_at = datetime('now')
        WHERE id = ?
      `);

      stmt.run(newPinStatus, pinOrder, fileId);

      return this.getById(fileId);
    } catch (error) {
      throw new Error(`Failed to toggle pin: ${error.message}`);
    }
  }

  /**
   * Get file statistics
   */
  getStats() {
    try {
      const total = this.db.prepare('SELECT COUNT(*) as count FROM files').get();
      const pinned = this.db.prepare('SELECT COUNT(*) as count FROM files WHERE is_pinned = 1').get();
      const inFolders = this.db.prepare('SELECT COUNT(*) as count FROM files WHERE folder_id IS NOT NULL').get();
      const clones = this.db.prepare('SELECT COUNT(*) as count FROM files WHERE source_file_id IS NOT NULL').get();
      const totalSize = this.db.prepare('SELECT SUM(size_bytes) as total FROM files').get();

      return {
        total: total.count,
        pinned: pinned.count,
        inFolders: inFolders.count,
        clones: clones.count,
        totalSize: totalSize.total || 0
      };
    } catch (error) {
      throw new Error(`Failed to get file stats: ${error.message}`);
    }
  }
}

export default FilesRepository;
