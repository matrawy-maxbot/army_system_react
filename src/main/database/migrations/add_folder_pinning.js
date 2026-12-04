/**
 * Migration: Add pinning support to archive_folders
 * 
 * Adds is_pinned and pin_order columns to archive_folders table
 */

export function addFolderPinning(db) {
  console.log('Running migration: add_folder_pinning');

  try {
    // Check if columns already exist
    const tableInfo = db.prepare("PRAGMA table_info(archive_folders)").all();
    const hasPinnedColumn = tableInfo.some(col => col.name === 'is_pinned');
    const hasPinOrderColumn = tableInfo.some(col => col.name === 'pin_order');

    if (!hasPinnedColumn) {
      db.exec(`
        ALTER TABLE archive_folders 
        ADD COLUMN is_pinned INTEGER NOT NULL DEFAULT 0
      `);
      console.log('✅ Added is_pinned column to archive_folders');
    } else {
      console.log('ℹ️  is_pinned column already exists in archive_folders');
    }

    if (!hasPinOrderColumn) {
      db.exec(`
        ALTER TABLE archive_folders 
        ADD COLUMN pin_order INTEGER
      `);
      console.log('✅ Added pin_order column to archive_folders');
    } else {
      console.log('ℹ️  pin_order column already exists in archive_folders');
    }

    // Create index for is_pinned if it doesn't exist
    db.exec(`
      CREATE INDEX IF NOT EXISTS idx_archive_folders_is_pinned 
      ON archive_folders(is_pinned)
    `);
    console.log('✅ Created index on is_pinned column');

    console.log('✅ Migration completed: add_folder_pinning');
    return true;
  } catch (error) {
    console.error('❌ Migration failed: add_folder_pinning', error);
    throw error;
  }
}
