# Original Faxes API Documentation

## Overview

نظام كامل لإدارة الفاكسات الأصلية (PDF files) في التطبيق.

**يعتمد على**: Files Management System ✅

---

## Architecture

```
Renderer Process (React)
    ↓ (IPC)
IPC Handlers (originalFaxesIpc.js)
    ↓
Controller (originalFaxesController.js)
    ↓
Repository (originalFaxesRepository.js) + Files Controller
    ↓
Database (original_faxes + files tables) + Physical PDF Files
```

---

## 🔌 API Usage (from Renderer)

### Upload Fax

```javascript
// Upload with dialog
const result = await window.api.originalFaxes.uploadWithDialog({
  name: 'فاكس وارد',
  uploaded_at: '2024-01-15T10:30:00Z',
  folder_id: 5
});

// Upload with path
const result = await window.api.originalFaxes.upload('/path/to/fax.pdf', {
  name: 'فاكس وارد',
  uploaded_at: new Date().toISOString()
});

if (result.success) {
  console.log('Fax uploaded:', result.data);
  console.log('Page count:', result.data.page_count);
}
```

### Get Fax

```javascript
const result = await window.api.originalFaxes.get(faxId);

if (result.success) {
  const fax = result.data;
  console.log(`Fax: ${fax.file_name}`);
  console.log(`Uploaded: ${fax.uploaded_at}`);
  console.log(`Pages: ${fax.page_count}`);
  console.log(`Filtered faxes: ${fax.filtered_count}`);
}
```

### Get All Faxes

```javascript
// Get all
const result = await window.api.originalFaxes.getAll();

// With filters
const result = await window.api.originalFaxes.getAll({
  date: '2024-01-15',           // Specific date
  start_date: '2024-01-01',     // Date range start
  end_date: '2024-01-31',       // Date range end
  folder_id: 5,                 // Specific folder
  is_pinned: 1,                 // Only pinned
  search: 'وزارة',              // Search by name
  order_by: 'uploaded_at',      // Order field
  order_dir: 'DESC',            // ASC or DESC
  limit: 50                     // Limit results
});

if (result.success) {
  console.log(`Found ${result.data.length} faxes`);
}
```

### Get Faxes by Date

```javascript
// Specific date
const result = await window.api.originalFaxes.getByDate('2024-01-15');

// Date range
const result = await window.api.originalFaxes.getByDateRange(
  '2024-01-01',
  '2024-01-31'
);

if (result.success) {
  console.log(`Found ${result.data.length} faxes`);
}
```

### Delete Fax

```javascript
// Check dependencies first
const depsResult = await window.api.originalFaxes.checkDependencies(faxId);

if (depsResult.data.blocking.length > 0) {
  console.log('Cannot delete - has filtered faxes:', depsResult.data.blocking);
} else {
  // Safe to delete
  const result = await window.api.originalFaxes.delete(faxId);
  
  if (result.success) {
    console.log('Fax deleted successfully');
  }
}
```

### Get Filtered Faxes

```javascript
// Get all filtered faxes created from this original fax
const result = await window.api.originalFaxes.getFilteredFaxes(originalFaxId);

if (result.success) {
  console.log(`Found ${result.data.length} filtered faxes`);
  
  result.data.forEach(ff => {
    console.log(`- ${ff.name} (${ff.page_count} pages)`);
  });
}
```

### Open Fax

```javascript
// Open with default PDF viewer
await window.api.originalFaxes.open(faxId);
```

### Export Fax

```javascript
// Export with dialog
const result = await window.api.originalFaxes.export(faxId);

// Export to specific path
const result = await window.api.originalFaxes.export(
  faxId,
  'C:\\Documents\\exported-fax.pdf'
);
```

### Show in Folder

```javascript
await window.api.originalFaxes.showInFolder(faxId);
```

### Move to Folder

```javascript
const result = await window.api.originalFaxes.moveToFolder(faxId, folderId);

if (result.success) {
  console.log('Fax moved to folder:', result.data.folder_name);
}
```

### Toggle Pin

```javascript
const result = await window.api.originalFaxes.togglePin(faxId);

if (result.success) {
  console.log(`Pin status: ${result.data.is_pinned ? 'Pinned' : 'Unpinned'}`);
}
```

### Update Uploaded Date

```javascript
const result = await window.api.originalFaxes.updateUploadedAt(
  faxId,
  '2024-01-20T14:30:00Z'
);

if (result.success) {
  console.log('Date updated:', result.data.uploaded_at);
}
```

### Get Statistics

```javascript
const result = await window.api.originalFaxes.getStats();

if (result.success) {
  const stats = result.data;
  console.log(`Total faxes: ${stats.total}`);
  console.log(`With filtered faxes: ${stats.withFiltered}`);
  console.log(`Without filtered faxes: ${stats.withoutFiltered}`);
  console.log(`Today: ${stats.today}`);
  console.log(`This week: ${stats.thisWeek}`);
  console.log(`This month: ${stats.thisMonth}`);
}
```

### Get Upload Dates (Calendar)

```javascript
// All dates
const result = await window.api.originalFaxes.getUploadDates();

// Specific year
const result = await window.api.originalFaxes.getUploadDates(2024);

// Specific year and month
const result = await window.api.originalFaxes.getUploadDates(2024, 1);

if (result.success) {
  result.data.forEach(item => {
    console.log(`${item.date}: ${item.count} fax(es)`);
  });
}
```

### Get Page Count

```javascript
const result = await window.api.originalFaxes.getPageCount(faxId);

if (result.success) {
  console.log(`Pages: ${result.data.page_count}`);
}
```

---

## 📦 Repository API

### OriginalFaxesRepository

```javascript
import OriginalFaxesRepository from './repositories/originalFaxesRepository.js';

const db = database.connection;
const repo = new OriginalFaxesRepository(db);
```

#### Methods

```javascript
// Create
repo.create({
  file_id: 123,
  uploaded_at: '2024-01-15T10:30:00Z'
});

// Read
repo.getById(id);
repo.getByFileId(fileId);
repo.getAll(filters);
repo.getByDate('2024-01-15');
repo.getByDateRange('2024-01-01', '2024-01-31');
repo.getFilteredFaxes(originalFaxId);

// Update
repo.updateUploadedAt(id, newDate);

// Delete
repo.delete(id);

// Utilities
repo.checkDependencies(id);
repo.getStats();
repo.getUploadDates(year, month);
```

---

## 🎮 Controller API

### OriginalFaxesController

```javascript
import OriginalFaxesController from './controllers/originalFaxesController.js';
import OriginalFaxesRepository from './repositories/originalFaxesRepository.js';
import FilesRepository from './repositories/filesRepository.js';

const originalFaxesRepo = new OriginalFaxesRepository(db);
const filesRepo = new FilesRepository(db);
const controller = new OriginalFaxesController(
  originalFaxesRepo,
  filesRepo,
  app.getPath.bind(app)
);
```

#### Methods

```javascript
// Upload
await controller.uploadFax('/path/to/fax.pdf', {
  name: 'فاكس وارد',
  uploaded_at: new Date().toISOString(),
  folder_id: 5
});

// CRUD
await controller.getFax(id);
await controller.getFaxes(filters);
await controller.getFaxesByDate(date);
await controller.getFaxesByDateRange(startDate, endDate);
await controller.deleteFax(id);

// Related data
await controller.getFilteredFaxes(originalFaxId);

// File operations
await controller.openFax(id);
await controller.exportFax(id, destinationPath);
await controller.showInFolder(id);

// Folder & Pin
await controller.moveToFolder(faxId, folderId);
await controller.togglePin(faxId);

// Update
await controller.updateUploadedAt(id, newDate);

// Stats & Utilities
await controller.getStats();
await controller.getUploadDates(year, month);
await controller.checkDependencies(id);
await controller.getPageCount(id);
```

---

## 🗄️ Database Schema

### original_faxes Table

```sql
CREATE TABLE original_faxes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  file_id INTEGER NOT NULL UNIQUE,
  uploaded_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  
  FOREIGN KEY (file_id) REFERENCES files(id) ON DELETE RESTRICT
);

CREATE INDEX idx_original_faxes_uploaded_at ON original_faxes(uploaded_at);
```

### Relationships

```
original_faxes (1) ←→ (1) files
original_faxes (1) → (N) filtered_faxes
original_faxes (1) → (N) reminders (optional)
```

### Dashboard Date Logic

**Original Fax يستخدم**: `uploaded_at`

جميع العناصر المرتبطة به (Filtered Faxes, Replies, Reminders) تظهر في نفس التاريخ.

---

## 🔒 Safety & Validation

### Upload Validation

```javascript
// 1. Must be PDF
if (extension !== '.pdf') {
  return { error: 'File must be a PDF' };
}

// 2. File must exist and be readable
const validation = await FileSystemUtils.validateFile(pdfPath);

// 3. Get page count automatically
const pageCount = await FileSystemUtils.getPdfPageCount(pdfPath);
```

### Delete Safety

```javascript
// Check dependencies before delete
const deps = repo.checkDependencies(faxId);

if (deps.blocking.length > 0) {
  // Has filtered faxes - cannot delete
  throw new Error('Cannot delete: has filtered faxes');
}

// Delete cascade:
// 1. Delete from original_faxes
// 2. Cascade to filtered_faxes (ON DELETE CASCADE)
// 3. Delete physical file
```

### ON DELETE Behavior

- **Filtered Faxes**: `ON DELETE CASCADE` - تُحذف تلقائيًا
- **Reminders**: `ON DELETE SET NULL` - تصبح مستقلة
- **File**: `ON DELETE RESTRICT` - لا يمكن حذف الملف إذا كان مرتبط

---

## 📊 Statistics

```javascript
const stats = await window.api.originalFaxes.getStats();

{
  total: 150,              // إجمالي الفاكسات
  withFiltered: 80,        // التي لها فاكسات مفلترة
  withoutFiltered: 70,     // بدون فاكسات مفلترة
  today: 5,                // اليوم
  thisWeek: 23,            // هذا الأسبوع
  thisMonth: 45            // هذا الشهر
}
```

---

## 📅 Calendar Integration

```javascript
// Get all dates with faxes for 2024
const dates = await window.api.originalFaxes.getUploadDates(2024);

// Result:
[
  { date: '2024-01-15', count: 3 },
  { date: '2024-01-14', count: 5 },
  { date: '2024-01-10', count: 2 },
  ...
]

// Use in calendar component:
dates.forEach(item => {
  markDateOnCalendar(item.date, item.count);
});
```

---

## 🔗 Integration with Filtered Faxes

```javascript
// Get original fax
const fax = await window.api.originalFaxes.get(faxId);

// Get all filtered versions
const filtered = await window.api.originalFaxes.getFilteredFaxes(faxId);

console.log(`Original: ${fax.data.file_name}`);
console.log(`Total pages: ${fax.data.page_count}`);
console.log(`Filtered versions: ${filtered.data.length}`);

filtered.data.forEach(ff => {
  console.log(`- ${ff.name} (${ff.page_count} pages, ${ff.has_reply ? 'has reply' : 'no reply'})`);
});
```

---

## ✅ Best Practices

### 1. Always Validate PDF Before Upload

```javascript
// ❌ Bad: No validation
await window.api.originalFaxes.upload(filePath);

// ✅ Good: Validate first
const fileInfo = await FileSystemUtils.getFileInfo(filePath);
if (fileInfo.info.extension !== '.pdf') {
  alert('يجب أن يكون الملف PDF');
  return;
}

await window.api.originalFaxes.upload(filePath);
```

### 2. Check Dependencies Before Delete

```javascript
// ❌ Bad: Delete without checking
await window.api.originalFaxes.delete(faxId);

// ✅ Good: Check first
const deps = await window.api.originalFaxes.checkDependencies(faxId);

if (deps.data.blocking.length > 0) {
  const message = `لا يمكن حذف الفاكس لأنه يحتوي على:\n${deps.data.blocking.join('\n')}`;
  alert(message);
  return;
}

await window.api.originalFaxes.delete(faxId);
```

### 3. Use Date Filters for Performance

```javascript
// ❌ Bad: Get all then filter
const all = await window.api.originalFaxes.getAll();
const today = all.data.filter(f => f.uploaded_at.startsWith('2024-01-15'));

// ✅ Good: Filter in database
const today = await window.api.originalFaxes.getByDate('2024-01-15');
```

### 4. Handle Upload Errors

```javascript
const result = await window.api.originalFaxes.uploadWithDialog();

if (result.canceled) {
  // User canceled
  return;
}

if (!result.success) {
  // Show specific error
  alert(`فشل رفع الفاكس: ${result.error}`);
  return;
}

// Success
console.log('تم رفع الفاكس بنجاح');
```

---

## 📝 Complete Example

```javascript
// Upload a fax
const uploadResult = await window.api.originalFaxes.uploadWithDialog({
  name: 'فاكس وارد - وزارة الدفاع'
});

if (!uploadResult.success) {
  console.error('Upload failed');
  return;
}

const faxId = uploadResult.data.id;
console.log(`Uploaded fax with ${uploadResult.data.page_count} pages`);

// Pin it
await window.api.originalFaxes.togglePin(faxId);

// Move to folder
await window.api.originalFaxes.moveToFolder(faxId, 5);

// Open it
await window.api.originalFaxes.open(faxId);

// Get all faxes from today
const todayFaxes = await window.api.originalFaxes.getByDate(
  new Date().toISOString().split('T')[0]
);

console.log(`Total faxes today: ${todayFaxes.data.length}`);

// Check if has filtered versions
const filtered = await window.api.originalFaxes.getFilteredFaxes(faxId);
console.log(`Filtered versions: ${filtered.data.length}`);

// Before delete, check dependencies
const deps = await window.api.originalFaxes.checkDependencies(faxId);

if (deps.data.blocking.length === 0) {
  // Safe to delete
  await window.api.originalFaxes.delete(faxId);
} else {
  console.log('Cannot delete - has dependencies');
}
```

---

## 🔗 Related Documentation

- [FILES_MANAGEMENT_API.md](./FILES_MANAGEMENT_API.md) - Files API (dependency)
- [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md) - original_faxes table
- [FILES_MANAGEMENT.md](./FILES_MANAGEMENT.md) - File management guide

---

## 📊 Summary

### ✅ Features

- ✅ Upload PDF faxes
- ✅ Automatic page count
- ✅ Date-based organization
- ✅ Filter by date/range
- ✅ Move to folders
- ✅ Pin/unpin
- ✅ Delete with safety
- ✅ Open with PDF viewer
- ✅ Export to location
- ✅ Statistics
- ✅ Calendar integration
- ✅ Filtered faxes tracking

### 📦 Components

- Repository (18 methods)
- Controller (17 methods)
- IPC Handlers (18 handlers)
- Preload API (18 methods)

### 🎯 Status

**Ready for use** ✅

All components tested and integrated with Files Management.
