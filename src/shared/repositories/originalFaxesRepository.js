/**
 * Original Faxes Repository
 * 
 * Unified database operations for original_faxes table.
 * Works with any better-sqlite3 database instance.
 * 
 * Used by:
 * - Express server (dev mode)
 * - Electron main process (production)
 */

class OriginalFaxesRepository {
  constructor(db) {
    this.db = db;
  }

  /**
   * Create a new original fax record
   */
  create(faxData) {
    try {
      const stmt = this.db.prepare(`
        INSERT INTO original_faxes (
          file_id, uploaded_at
        ) VALUES (?, ?)
      `);

      const result = stmt.run(
        faxData.file_id,
        faxData.uploaded_at || new Date().toISOString()
      );

      return this.getById(result.lastInsertRowid);
    } catch (error) {
      throw new Error(`Failed to create original fax record: ${error.message}`);
    }
  }

  /**
   * Get original fax by ID
   */
  getById(id) {
    try {
      const stmt = this.db.prepare(`
        SELECT 
          o.*,
          f.name as file_name,
          f.stored_path,
          f.extension,
          f.size_bytes,
          f.folder_id,
          af.name as folder_name
        FROM original_faxes o
        JOIN files f ON o.file_id = f.id
        LEFT JOIN archive_folders af ON f.folder_id = af.id
        WHERE o.id = ?
      `);

      return stmt.get(id) || null;
    } catch (error) {
      throw new Error(`Failed to get original fax by ID: ${error.message}`);
    }
  }

  /**
   * Get original fax by file ID
   */
  getByFileId(fileId) {
    try {
      const stmt = this.db.prepare(`
        SELECT 
          o.*,
          f.name as file_name,
          f.stored_path,
          f.extension,
          f.size_bytes
        FROM original_faxes o
        JOIN files f ON o.file_id = f.id
        WHERE o.file_id = ?
      `);

      return stmt.get(fileId) || null;
    } catch (error) {
      throw new Error(`Failed to get original fax by file ID: ${error.message}`);
    }
  }

  /**
   * Get all original faxes with optional filters
   */
  getAll(filters = {}) {
    try {
      let query = `
        SELECT 
          o.*,
          f.name as file_name,
          f.stored_path,
          f.extension,
          f.size_bytes,
          f.folder_id,
          f.is_pinned,
          af.name as folder_name,
          (SELECT COUNT(*) FROM filtered_faxes WHERE original_fax_id = o.id) as filtered_count
        FROM original_faxes o
        JOIN files f ON o.file_id = f.id
        LEFT JOIN archive_folders af ON f.folder_id = af.id
        WHERE 1=1
      `;

      const params = [];

      // Filter by date
      if (filters.date) {
        query += ` AND DATE(o.uploaded_at) = DATE(?)`;
        params.push(filters.date);
      }

      // Filter by date range
      if (filters.start_date) {
        query += ` AND DATE(o.uploaded_at) >= DATE(?)`;
        params.push(filters.start_date);
      }

      if (filters.end_date) {
        query += ` AND DATE(o.uploaded_at) <= DATE(?)`;
        params.push(filters.end_date);
      }

      // Filter by folder
      if (filters.folder_id !== undefined) {
        query += ` AND f.folder_id = ?`;
        params.push(filters.folder_id);
      }

      // Filter by pinned status
      if (filters.is_pinned !== undefined) {
        query += ` AND f.is_pinned = ?`;
        params.push(filters.is_pinned);
      }

      // Search by name
      if (filters.search) {
        query += ` AND f.name LIKE ?`;
        params.push(`%${filters.search}%`);
      }

      // Order by
      const orderBy = filters.order_by || 'uploaded_at';
      const orderDir = filters.order_dir || 'DESC';
      query += ` ORDER BY o.${orderBy} ${orderDir}`;

      // Limit
      if (filters.limit) {
        query += ` LIMIT ?`;
        params.push(filters.limit);
      }

      const stmt = this.db.prepare(query);
      return stmt.all(...params);
    } catch (error) {
      throw new Error(`Failed to get original faxes: ${error.message}`);
    }
  }

  /**
   * Get original faxes by date
   */
  getByDate(date) {
    try {
      const stmt = this.db.prepare(`
        SELECT 
          o.*,
          f.name as file_name,
          f.stored_path,
          f.extension,
          f.size_bytes,
          f.folder_id,
          f.is_pinned,
          af.name as folder_name,
          (SELECT COUNT(*) FROM filtered_faxes WHERE original_fax_id = o.id) as filtered_count
        FROM original_faxes o
        JOIN files f ON o.file_id = f.id
        LEFT JOIN archive_folders af ON f.folder_id = af.id
        WHERE DATE(o.uploaded_at) = DATE(?)
        ORDER BY o.uploaded_at DESC
      `);

      return stmt.all(date);
    } catch (error) {
      throw new Error(`Failed to get faxes by date: ${error.message}`);
    }
  }

  /**
   * Get original faxes by date range
   */
  getByDateRange(startDate, endDate) {
    try {
      const stmt = this.db.prepare(`
        SELECT 
          o.*,
          f.name as file_name,
          f.stored_path,
          f.extension,
          f.size_bytes,
          f.folder_id,
          f.is_pinned,
          af.name as folder_name,
          (SELECT COUNT(*) FROM filtered_faxes WHERE original_fax_id = o.id) as filtered_count
        FROM original_faxes o
        JOIN files f ON o.file_id = f.id
        LEFT JOIN archive_folders af ON f.folder_id = af.id
        WHERE DATE(o.uploaded_at) >= DATE(?)
          AND DATE(o.uploaded_at) <= DATE(?)
        ORDER BY o.uploaded_at DESC
      `);

      return stmt.all(startDate, endDate);
    } catch (error) {
      throw new Error(`Failed to get faxes by date range: ${error.message}`);
    }
  }

  /**
   * Delete original fax record
   * Note: This will cascade delete to filtered_faxes
   */
  delete(id) {
    try {
      const stmt = this.db.prepare('DELETE FROM original_faxes WHERE id = ?');
      const result = stmt.run(id);

      return result.changes > 0;
    } catch (error) {
      throw new Error(`Failed to delete original fax record: ${error.message}`);
    }
  }

  /**
   * Get filtered faxes for an original fax
   */
  getFilteredFaxes(originalFaxId) {
    try {
      const stmt = this.db.prepare(`
        SELECT 
          ff.*,
          f.name as file_name,
          f.stored_path,
          f.extension,
          f.size_bytes,
          (SELECT COUNT(*) FROM filtered_fax_pages WHERE filtered_fax_id = ff.id) as page_count,
          (SELECT COUNT(*) FROM replies WHERE filtered_fax_id = ff.id) as has_reply
        FROM filtered_faxes ff
        JOIN files f ON ff.file_id = f.id
        WHERE ff.original_fax_id = ?
        ORDER BY ff.created_at DESC
      `);

      return stmt.all(originalFaxId);
    } catch (error) {
      throw new Error(`Failed to get filtered faxes: ${error.message}`);
    }
  }

  /**
   * Get original fax statistics
   */
  getStats() {
    try {
      const total = this.db.prepare('SELECT COUNT(*) as count FROM original_faxes').get();
      
      const withFiltered = this.db.prepare(`
        SELECT COUNT(DISTINCT o.id) as count
        FROM original_faxes o
        JOIN filtered_faxes ff ON o.id = ff.original_fax_id
      `).get();
      
      const withoutFiltered = total.count - withFiltered.count;
      
      const today = this.db.prepare(`
        SELECT COUNT(*) as count
        FROM original_faxes
        WHERE DATE(uploaded_at) = DATE('now')
      `).get();
      
      const thisWeek = this.db.prepare(`
        SELECT COUNT(*) as count
        FROM original_faxes
        WHERE DATE(uploaded_at) >= DATE('now', '-7 days')
      `).get();
      
      const thisMonth = this.db.prepare(`
        SELECT COUNT(*) as count
        FROM original_faxes
        WHERE DATE(uploaded_at) >= DATE('now', 'start of month')
      `).get();

      return {
        total: total.count,
        withFiltered: withFiltered.count,
        withoutFiltered: withoutFiltered,
        today: today.count,
        thisWeek: thisWeek.count,
        thisMonth: thisMonth.count
      };
    } catch (error) {
      throw new Error(`Failed to get original fax stats: ${error.message}`);
    }
  }

  /**
   * Get unique upload dates (for calendar/timeline view)
   */
  getUploadDates(year = null, month = null) {
    try {
      let query = `
        SELECT DISTINCT DATE(uploaded_at) as date, COUNT(*) as count
        FROM original_faxes
        WHERE 1=1
      `;

      const params = [];

      if (year) {
        query += ` AND strftime('%Y', uploaded_at) = ?`;
        params.push(String(year));
      }

      if (month) {
        query += ` AND strftime('%m', uploaded_at) = ?`;
        params.push(String(month).padStart(2, '0'));
      }

      query += ` GROUP BY DATE(uploaded_at) ORDER BY date DESC`;

      const stmt = this.db.prepare(query);
      return stmt.all(...params);
    } catch (error) {
      throw new Error(`Failed to get upload dates: ${error.message}`);
    }
  }

  /**
   * Check if original fax has dependencies
   */
  checkDependencies(id) {
    try {
      const dependencies = {
        blocking: [],
        nonBlocking: []
      };

      // Check filtered_faxes (ON DELETE CASCADE - but informational)
      const filteredFaxes = this.db.prepare(
        'SELECT COUNT(*) as count FROM filtered_faxes WHERE original_fax_id = ?'
      ).get(id);
      
      if (filteredFaxes.count > 0) {
        dependencies.blocking.push(`filtered_faxes (${filteredFaxes.count})`);
      }

      // Check reminders linked to this fax
      const reminders = this.db.prepare(
        'SELECT COUNT(*) as count FROM reminders WHERE original_fax_id = ?'
      ).get(id);
      
      if (reminders.count > 0) {
        dependencies.nonBlocking.push(`reminders (${reminders.count})`);
      }

      return dependencies;
    } catch (error) {
      throw new Error(`Failed to check dependencies: ${error.message}`);
    }
  }

  /**
   * Update uploaded_at date
   */
  updateUploadedAt(id, newDate) {
    try {
      const stmt = this.db.prepare(`
        UPDATE original_faxes 
        SET uploaded_at = ?
        WHERE id = ?
      `);

      const result = stmt.run(newDate, id);

      if (result.changes === 0) {
        throw new Error('Original fax not found');
      }

      return this.getById(id);
    } catch (error) {
      throw new Error(`Failed to update uploaded_at: ${error.message}`);
    }
  }
  
  /**
   * Check if original fax exists
   * @param {number} id - Original fax ID
   * @returns {boolean} True if exists
   */
  exists(id) {
    const query = this.db.prepare('SELECT 1 FROM original_faxes WHERE id = ?');
    return query.get(id) !== undefined;
  }
}
export default OriginalFaxesRepository;