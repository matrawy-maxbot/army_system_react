# Lists Folder Support - Implementation Summary

## Problem
When trying to add a folder from the archive to a list, two errors occurred:
1. `SqliteError: no such column: f.original_name` in remindersRepository
2. `SqliteError: FOREIGN KEY constraint failed` when adding folder to list

## Root Causes

### Error 1: remindersRepository Column Names
The `getAttachments` query was using old column names:
- `f.original_name` → should be `f.name`
- `f.file_path` → should be `f.stored_path`
- `f.size` → should be `f.size_bytes`

### Error 2: Folder Support Missing
1. The `list_items` table's `item_type` CHECK constraint only allowed: `'file', 'original_fax', 'filtered_fax', 'reply'`
2. The table had a FOREIGN KEY constraint `FOREIGN KEY (file_id) REFERENCES files(id)`, which failed for folders since they're in `archive_folders` table, not `files`

## Solution Implemented

### 1. Database Migration
Created and ran `run-lists-migration.js` which:
- Removed the FOREIGN KEY constraint on `list_items.file_id`
- Added `'folder'` to the allowed `item_type` values
- Preserved all existing data
- Recreated indexes

**Migration steps:**
```sql
-- Created new table with updated schema
CREATE TABLE list_items_new (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  list_id INTEGER NOT NULL,
  item_type TEXT CHECK (item_type IN ('file', 'folder', 'original_fax', 'filtered_fax', 'reply')),
  file_id INTEGER NOT NULL,
  added_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (list_id) REFERENCES lists(id) ON DELETE CASCADE,
  UNIQUE(list_id, item_type, file_id)
);

-- Copied data, dropped old table, renamed new table
-- Recreated indexes
```

### 2. Backend Code Updates

#### ListsController.js
```javascript
// Updated valid item types
_validItemTypes = ['file', 'folder', 'original_fax', 'filtered_fax', 'reply'];
```

#### ListsRepository.js
Updated `getListItems()` and `getItemById()` queries to handle folders:
```sql
CASE 
  WHEN li.item_type = 'file' THEN f.name
  WHEN li.item_type = 'folder' THEN (SELECT name FROM archive_folders WHERE id = li.file_id)
  WHEN li.item_type = 'original_fax' THEN (SELECT f2.name FROM files f2 WHERE f2.id = (SELECT file_id FROM original_faxes WHERE id = li.file_id))
  -- etc...
END as file_name
```

For folders:
- `file_name` → folder name from `archive_folders`
- `stored_path` → NULL (folders don't have paths)
- `mime_type` → 'folder'
- `size_bytes` → file count in folder
- `is_pinned` → from `archive_folders.is_pinned`

#### RemindersRepository.js
Fixed column name aliases in `getAttachments()`:
```javascript
f.name as original_name,
f.stored_path as file_path,
f.size_bytes as size,
f.mime_type
```

### 3. Frontend Updates

#### AddToListsModal.jsx
Added folder support in `getItemDetails()`:
```javascript
// إذا كان مجلد
else if (itemType === 'folder') {
  itemType = 'folder';
  fileId = item.id || item.file_id;
}
```

Added folder icon in the modal:
```jsx
if (type === 'folder') {
  return (
    <>
      <path d="M3 6.5A1.5 1.5 0 0 1 4.5 5H10l2 2h7.5A1.5 1.5 0 0 1 21 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5z"/>
    </>
  );
}
```

## Files Modified

1. **Database Migration**
   - `src/main/database/migrations/add-folder-support-to-lists.js` (new)
   - `run-lists-migration.js` (new, executed)

2. **Backend**
   - `src/shared/controllers/listsController.js`
   - `src/shared/repositories/listsRepository.js`
   - `src/shared/repositories/remindersRepository.js`

3. **Frontend**
   - `src/components/common/AddToListsModal.jsx`

## Testing

After restarting the server, test:
1. ✅ Open AddToListsModal for a folder from archive
2. ✅ Modal displays folder icon
3. ✅ Can add folder to lists without FOREIGN KEY error
4. ✅ Can view folders in list items
5. ✅ Reminders attachments load without column name errors

## Database Schema Changes

### Before:
```sql
item_type TEXT CHECK (item_type IN ('file', 'original_fax', 'filtered_fax', 'reply'))
FOREIGN KEY (file_id) REFERENCES files(id) ON DELETE CASCADE
```

### After:
```sql
item_type TEXT CHECK (item_type IN ('file', 'folder', 'original_fax', 'filtered_fax', 'reply'))
-- FOREIGN KEY removed to allow folder IDs
```

## Important Notes

- The `file_id` column name is kept for compatibility, but it now stores different types of IDs:
  - For `item_type = 'file'`: ID from `files` table
  - For `item_type = 'folder'`: ID from `archive_folders` table
  - For `item_type = 'original_fax'`: ID from `original_faxes` table
  - For `item_type = 'filtered_fax'`: ID from `filtered_faxes` table
  - For `item_type = 'reply'`: ID from `replies` table

- Removing the FOREIGN KEY means we lose automatic referential integrity for files, but this is necessary to support multiple item types that reference different tables.

- The queries now use CASE statements to look up the correct table based on `item_type`.
