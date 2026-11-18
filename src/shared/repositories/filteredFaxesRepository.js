/**
 * Filtered Faxes Repository
 * 
 * Data access layer for filtered_faxes and filtered_fax_pages tables.
 * Handles all database operations for filtered faxes.
 */

export default class FilteredFaxesRepository {
  constructor(db) {
    this.db = db;
  }

  /**
   * Create a new filtered fax with its pages
   * @param {number} originalFaxId - ID of the original fax
   * @param {number} fileId - ID of the generated PDF file
   * @param {string} name - Name of the filtered fax
   * @param {Array<{sourcePageNumber: number, pageOrder: number, isPrimary: boolean}>} pages - Pages data
   * @param {string} note - Optional note
   * @returns {Object} Created filtered fax with pages
   */
  create(originalFaxId, fileId, name, pages, note = null) {
    const insert = this.db.prepare(`
      INSERT INTO filtered_faxes (original_fax_id, file_id, name, note)
      VALUES (?, ?, ?, ?)
    `);

    const info = insert.run(originalFaxId, fileId, name, note);
    const filteredFaxId = info.lastInsertRowid;

    // Insert pages
    const insertPage = this.db.prepare(`
      INSERT INTO filtered_fax_pages (
        original_fax_id,
        filtered_fax_id,
        source_page_number,
        page_order,
        is_primary
      ) VALUES (?, ?, ?, ?, ?)
    `);

    for (const page of pages) {
      insertPage.run(
        originalFaxId,
        filteredFaxId,
        page.sourcePageNumber,
        page.pageOrder,
        page.isPrimary ? 1 : 0
      );
    }

    return this.getById(filteredFaxId);
  }

  /**
   * Create filtered fax and pages in a transaction
   * @param {number} originalFaxId
   * @param {number} fileId
   * @param {string} name
   * @param {Array} pages
   * @param {string} note
   * @returns {Object} Created filtered fax
   */
  createTransaction(originalFaxId, fileId, name, pages, note = null) {
    const transaction = this.db.transaction((origId, fId, nm, pgs, nt) => {
      return this.create(origId, fId, nm, pgs, nt);
    });

    return transaction(originalFaxId, fileId, name, pages, note);
  }

  /**
   * Get all filtered faxes with their file info
   * @returns {Array} All filtered faxes
   */
  getAll() {
    const query = this.db.prepare(`
      SELECT 
        ff.*,
        f.name as file_name,
        f.stored_path,
        f.size_bytes,
        f.is_pinned,
        f.pin_order,
        of.uploaded_at,
        (SELECT COUNT(*) FROM filtered_fax_pages WHERE filtered_fax_id = ff.id) as page_count,
        (SELECT COUNT(*) FROM replies WHERE filtered_fax_id = ff.id) as has_reply
      FROM filtered_faxes ff
      JOIN files f ON ff.file_id = f.id
      JOIN original_faxes of ON ff.original_fax_id = of.id
      ORDER BY of.uploaded_at DESC, ff.created_at DESC
    `);

    return query.all();
  }

  /**
   * Get filtered fax by ID
   * @param {number} id - Filtered fax ID
   * @returns {Object|null} Filtered fax with file info
   */
  getById(id) {
    const query = this.db.prepare(`
      SELECT 
        ff.*,
        f.name as file_name,
        f.stored_path,
        f.size_bytes,
        f.is_pinned,
        f.pin_order,
        of.uploaded_at,
        (SELECT COUNT(*) FROM filtered_fax_pages WHERE filtered_fax_id = ff.id) as page_count,
        (SELECT COUNT(*) FROM replies WHERE filtered_fax_id = ff.id) as has_reply
      FROM filtered_faxes ff
      JOIN files f ON ff.file_id = f.id
      JOIN original_faxes of ON ff.original_fax_id = of.id
      WHERE ff.id = ?
    `);

    return query.get(id);
  }

  /**
   * Get all filtered faxes for a specific original fax
   * @param {number} originalFaxId - Original fax ID
   * @returns {Array} Filtered faxes for this original fax
   */
  getByOriginalFaxId(originalFaxId) {
    const query = this.db.prepare(`
      SELECT 
        ff.*,
        f.name as file_name,
        f.stored_path,
        f.size_bytes,
        f.is_pinned,
        f.pin_order,
        (SELECT COUNT(*) FROM filtered_fax_pages WHERE filtered_fax_id = ff.id) as page_count,
        (SELECT COUNT(*) FROM replies WHERE filtered_fax_id = ff.id) as has_reply
      FROM filtered_faxes ff
      JOIN files f ON ff.file_id = f.id
      WHERE ff.original_fax_id = ?
      ORDER BY ff.created_at DESC
    `);

    return query.all(originalFaxId);
  }

  /**
   * Update filtered fax metadata (name, note)
   * @param {number} id - Filtered fax ID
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

    if (data.note !== undefined) {
      updates.push('note = ?');
      values.push(data.note);
    }

    if (updates.length === 0) {
      return false;
    }

    updates.push("updated_at = datetime('now')");
    values.push(id);

    const query = this.db.prepare(`
      UPDATE filtered_faxes 
      SET ${updates.join(', ')}
      WHERE id = ?
    `);

    const info = query.run(...values);
    return info.changes > 0;
  }

  /**
   * Delete filtered fax (pages cascade automatically)
   * @param {number} id - Filtered fax ID
   * @returns {boolean} Success
   */
  delete(id) {
    const query = this.db.prepare('DELETE FROM filtered_faxes WHERE id = ?');
    const info = query.run(id);
    return info.changes > 0;
  }

  /**
   * Get all pages for a filtered fax
   * @param {number} filteredFaxId - Filtered fax ID
   * @returns {Array} Pages ordered by page_order
   */
  getPages(filteredFaxId) {
    const query = this.db.prepare(`
      SELECT * FROM filtered_fax_pages
      WHERE filtered_fax_id = ?
      ORDER BY page_order ASC
    `);

    return query.all(filteredFaxId);
  }

  /**
   * Get specific page details
   * @param {number} pageId - Page ID
   * @returns {Object|null} Page details
   */
  getPageById(pageId) {
    const query = this.db.prepare(`
      SELECT * FROM filtered_fax_pages WHERE id = ?
    `);

    return query.get(pageId);
  }

  /**
   * Add pages to existing filtered fax
   * @param {number} filteredFaxId
   * @param {number} originalFaxId
   * @param {Array<{sourcePageNumber: number, pageOrder: number, isPrimary: boolean}>} pages
   * @returns {boolean} Success
   */
  addPages(filteredFaxId, originalFaxId, pages) {
    const insert = this.db.prepare(`
      INSERT INTO filtered_fax_pages (
        original_fax_id,
        filtered_fax_id,
        source_page_number,
        page_order,
        is_primary
      ) VALUES (?, ?, ?, ?, ?)
    `);

    const transaction = this.db.transaction((pages) => {
      for (const page of pages) {
        insert.run(
          originalFaxId,
          filteredFaxId,
          page.sourcePageNumber,
          page.pageOrder,
          page.isPrimary ? 1 : 0
        );
      }
    });

    transaction(pages);
    return true;
  }

  /**
   * Remove pages from filtered fax
   * @param {Array<number>} pageIds - Page IDs to remove
   * @returns {boolean} Success
   */
  removePages(pageIds) {
    if (pageIds.length === 0) return false;

    const placeholders = pageIds.map(() => '?').join(',');
    const query = this.db.prepare(`
      DELETE FROM filtered_fax_pages WHERE id IN (${placeholders})
    `);

    const info = query.run(...pageIds);
    return info.changes > 0;
  }

  /**
   * Update page order
   * @param {Array<{id: number, order: number}>} pageOrders
   * @returns {boolean} Success
   */
  reorderPages(pageOrders) {
    const update = this.db.prepare(`
      UPDATE filtered_fax_pages 
      SET page_order = ?
      WHERE id = ?
    `);

    const transaction = this.db.transaction((orders) => {
      for (const item of orders) {
        update.run(item.order, item.id);
      }
    });

    transaction(pageOrders);
    return true;
  }

  /**
   * Set primary page (removes primary from others)
   * @param {number} filteredFaxId - Filtered fax ID
   * @param {number} pageId - Page to set as primary
   * @returns {boolean} Success
   */
  setPrimaryPage(filteredFaxId, pageId) {
    const transaction = this.db.transaction(() => {
      // Remove primary from all pages
      const clearPrimary = this.db.prepare(`
        UPDATE filtered_fax_pages 
        SET is_primary = 0
        WHERE filtered_fax_id = ?
      `);
      clearPrimary.run(filteredFaxId);

      // Set new primary
      const setPrimary = this.db.prepare(`
        UPDATE filtered_fax_pages 
        SET is_primary = 1
        WHERE id = ? AND filtered_fax_id = ?
      `);
      const info = setPrimary.run(pageId, filteredFaxId);
      return info.changes > 0;
    });

    return transaction();
  }

  /**
   * Check if a page from original fax is already used
   * @param {number} originalFaxId - Original fax ID
   * @param {number} sourcePageNumber - Page number to check
   * @returns {Object|null} Filtered fax using this page (if any)
   */
  checkIfPageUsed(originalFaxId, sourcePageNumber) {
    const query = this.db.prepare(`
      SELECT 
        ffp.*,
        ff.name as filtered_fax_name
      FROM filtered_fax_pages ffp
      JOIN filtered_faxes ff ON ffp.filtered_fax_id = ff.id
      WHERE ffp.original_fax_id = ? AND ffp.source_page_number = ?
    `);

    return query.get(originalFaxId, sourcePageNumber);
  }

  /**
   * Get all used page numbers for an original fax
   * @param {number} originalFaxId - Original fax ID
   * @returns {Array<number>} Used page numbers
   */
  getUsedPageNumbers(originalFaxId) {
    const query = this.db.prepare(`
      SELECT DISTINCT source_page_number
      FROM filtered_fax_pages
      WHERE original_fax_id = ?
      ORDER BY source_page_number ASC
    `);

    const rows = query.all(originalFaxId);
    return rows.map(row => row.source_page_number);
  }

  /**
   * Check if filtered fax has a reply
   * @param {number} filteredFaxId - Filtered fax ID
   * @returns {Object|null} Reply info if exists
   */
  checkHasReply(filteredFaxId) {
    const query = this.db.prepare(`
      SELECT id, name, status FROM replies WHERE filtered_fax_id = ?
    `);

    return query.get(filteredFaxId);
  }

  /**
   * Get statistics for a filtered fax
   * @param {number} filteredFaxId - Filtered fax ID
   * @returns {Object} Statistics
   */
  getStatistics(filteredFaxId) {
    const fax = this.getById(filteredFaxId);
    if (!fax) return null;

    const pages = this.getPages(filteredFaxId);
    const reply = this.checkHasReply(filteredFaxId);

    return {
      id: fax.id,
      name: fax.name,
      note: fax.note,
      original_fax_id: fax.original_fax_id,
      uploaded_at: fax.uploaded_at,
      page_count: fax.page_count,
      pages: pages.map(p => ({
        id: p.id,
        source_page_number: p.source_page_number,
        page_order: p.page_order,
        is_primary: p.is_primary === 1
      })),
      has_reply: !!reply,
      reply: reply ? {
        id: reply.id,
        name: reply.name,
        status: reply.status
      } : null,
      file: {
        id: fax.file_id,
        name: fax.file_name,
        stored_path: fax.stored_path,
        size_bytes: fax.size_bytes,
        is_pinned: fax.is_pinned === 1,
        pin_order: fax.pin_order
      },
      created_at: fax.created_at,
      updated_at: fax.updated_at
    };
  }

  /**
   * Get primary page for a filtered fax
   * @param {number} filteredFaxId - Filtered fax ID
   * @returns {Object|null} Primary page
   */
  getPrimaryPage(filteredFaxId) {
    const query = this.db.prepare(`
      SELECT * FROM filtered_fax_pages
      WHERE filtered_fax_id = ? AND is_primary = 1
    `);

    return query.get(filteredFaxId);
  }
}
