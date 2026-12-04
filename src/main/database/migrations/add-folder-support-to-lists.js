/**
 * Migration: Add folder support to lists
 * 
 * Changes:
 * 1. Drop the FOREIGN KEY constraint on list_items.file_id
 * 2. Add 'folder' as a valid item_type
 * 3. Rename file_id to item_id for clarity (optional, keeping file_id for compatibility)
 */

export function migrateSupportFolders(db) {
  console.log('🔄 Migrating list_items table to support folders...');

  // Start transaction
  db.exec('BEGIN TRANSACTION');

  try {
    // 1. Create new table with updated schema
    db.exec(`
      CREATE TABLE IF NOT EXISTS list_items_new (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        list_id INTEGER NOT NULL,
        item_type TEXT NOT NULL DEFAULT 'file' CHECK (item_type IN ('file', 'folder', 'original_fax', 'filtered_fax', 'reply')),
        file_id INTEGER NOT NULL,
        added_at TEXT NOT NULL DEFAULT (datetime('now')),
        
        FOREIGN KEY (list_id) REFERENCES lists(id) ON DELETE CASCADE,
        
        UNIQUE(list_id, item_type, file_id)
      )
    `);

    // 2. Copy existing data
    db.exec(`
      INSERT INTO list_items_new (id, list_id, item_type, file_id, added_at)
      SELECT id, list_id, item_type, file_id, added_at
      FROM list_items
    `);

    // 3. Drop old table
    db.exec('DROP TABLE list_items');

    // 4. Rename new table
    db.exec('ALTER TABLE list_items_new RENAME TO list_items');

    // 5. Recreate indexes
    db.exec(`
      CREATE INDEX IF NOT EXISTS idx_list_items_list_id 
      ON list_items(list_id)
    `);

    db.exec(`
      CREATE INDEX IF NOT EXISTS idx_list_items_file_id 
      ON list_items(file_id)
    `);

    // Commit transaction
    db.exec('COMMIT');

    console.log('✅ Migration completed successfully');
    return { success: true };

  } catch (error) {
    // Rollback on error
    db.exec('ROLLBACK');
    console.error('❌ Migration failed:', error);
    return { success: false, error: error.message };
  }
}
