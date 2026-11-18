# Files Management API Documentation

## Overview

نظام كامل لإدارة الملفات في التطبيق، يشمل:
- Repository Pattern لعمليات قاعدة البيانات
- Controller Logic لمنطق الأعمال
- File System Utilities لإدارة الملفات الفعلية
- IPC Handlers للاتصال مع Renderer Process

---

## Architecture

```
Renderer Process (React)
    ↓ (IPC)
IPC Handlers (filesIpc.js)
    ↓
Controller (filesController.js)
    ↓
Repository (filesRepository.js) + File System Utils
    ↓
Database + Physical Files
```

---

## 🔌 API Usage (from Renderer)

### Upload File

```javascript
// Upload file with path
const result = await window.api.files.upload('/path/to/file.pdf', {
  name: 'My Document',
  folder_id: 5
});

// Upload with dialog
const result = await window.api.files.uploadWithDialog({
  filters: [
    { name: 'PDF', extensions: ['pdf'] },
    { name: 'Word', extensions: ['doc', 'docx'] }
  ]
});

if (result.success) {
  console.log('File uploaded:', result.data);
}
```

### Clone File

```javascript
const result = await window.api.files.clone(sourceFileId, {
  name: 'Custom Name',
  folder_id: 10
});

if (result.success) {
  console.log('File cloned:', result.data);
}
```

### Get File

```javascript
const result = await window.api.files.get(fileId);

if (result.success) {
  const file = result.data;
  console.log(`File: ${file.name}${file.extension}`);
  console.log(`Size: ${file.size_bytes} bytes`);
  console.log(`Folder: ${file.folder_name || 'None'}`);
}
```

### Get All Files

```javascript
// Get all files
const result = await window.api.files.getAll();

// With filters
const result = await window.api.files.getAll({
  folder_id: 5,              // Specific folder
  extension: '.pdf',         // Specific extension
  is_pinned: 1,              // Only pinned
  is_clone: true,            // Only clones
  search: 'فاكس',            // Search by name
  order_by: 'created_at',    // Order by field
  order_dir: 'DESC',         // ASC or DESC
  limit: 50                  // Limit results
});

if (result.success) {
  console.log(`Found ${result.data.length} files`);
}
```

### Update File

```javascript
const result = await window.api.files.update(fileId, {
  name: 'New Name',
  folder_id: 20,
  is_pinned: 1
});
```

### Delete File

```javascript
const result = await window.api.files.delete(fileId);

if (result.success) {
  console.log('File deleted');
} else {
  // Check if blocked by dependencies
  if (result.dependencies) {
    console.log('Blocked by:', result.dependencies.blocking);
  }
}
```

### Move to Folder

```javascript
const result = await window.api.files.moveToFolder(fileId, folderId);
```

### Toggle Pin

```javascript
const result = await window.api.files.togglePin(fileId);

if (result.success) {
  console.log(`Pin status: ${result.data.is_pinned}`);
}
```

### Open File

```javascript
// Open with default application
await window.api.files.open(fileId);
```

### Export File

```javascript
// Export with dialog
const result = await window.api.files.export(fileId);

// Export to specific path
const result = await window.api.files.export(fileId, 'C:\\Documents\\export.pdf');
```

### Show in Folder

```javascript
await window.api.files.showInFolder(fileId);
```

### Get Pinned Files

```javascript
const result = await window.api.files.getPinned();
```

### Get File Clones

```javascript
const result = await window.api.files.getClones(sourceFileId);

if (result.success) {
  console.log(`Found ${result.data.length} clones`);
}
```

### Get Statistics

```javascript
const result = await window.api.files.getStats();

if (result.success) {
  console.log(`Total files: ${result.data.total}`);
  console.log(`Pinned: ${result.data.pinned}`);
  console.log(`In folders: ${result.data.inFolders}`);
  console.log(`Clones: ${result.data.clones}`);
  console.log(`Total size: ${result.data.totalSize} bytes`);
}
```

### Check Dependencies

```javascript
const result = await window.api.files.checkDependencies(fileId);

if (result.success) {
  const { blocking, nonBlocking } = result.data;
  
  if (blocking.length > 0) {
    console.log('Cannot delete - used by:', blocking);
  }
  
  if (nonBlocking.length > 0) {
    console.log('Will also affect:', nonBlocking);
  }
}
```

---

## 📦 Repository API

### FilesRepository

```javascript
import FilesRepository from './repositories/filesRepository.js';

const db = database.connection;
const repo = new FilesRepository(db);
```

#### Methods

```javascript
// Create
repo.create({
  name: 'Document',
  stored_path: '/path/to/storage/file.pdf',
  original_path: '/original/path/file.pdf',
  extension: '.pdf',
  mime_type: 'application/pdf',
  size_bytes: 1024000,
  folder_id: 5,
  source_file_id: null
});

// Read
repo.getById(id);
repo.getAll(filters);
repo.getByFolder(folderId);
repo.getPinned();
repo.getClones(sourceFileId);

// Update
repo.update(id, { name: 'New Name' });
repo.moveToFolder(fileId, folderId);
repo.togglePin(fileId);

// Delete
repo.delete(id);

// Utilities
repo.checkDependencies(id);
repo.getStats();
```

---

## 🎮 Controller API

### FilesController

```javascript
import FilesController from './controllers/filesController.js';
import FilesRepository from './repositories/filesRepository.js';

const repo = new FilesRepository(db);
const controller = new FilesController(repo, app.getPath.bind(app));
```

#### Methods

```javascript
// Upload
await controller.uploadFile('/path/to/file.pdf', {
  name: 'Document',
  folder_id: 5
});

// Clone
await controller.cloneFile(sourceFileId, {
  name: 'Clone Name',
  folder_id: 10
});

// CRUD
await controller.getFile(id);
await controller.getFiles(filters);
await controller.updateFile(id, updates);
await controller.deleteFile(id);

// File Operations
await controller.moveToFolder(fileId, folderId);
await controller.togglePin(fileId);
await controller.openFile(id);
await controller.exportFile(id, destinationPath);
await controller.showInFolder(id);

// Queries
await controller.getPinnedFiles();
await controller.getClones(sourceFileId);
await controller.getStats();
await controller.checkDependencies(id);
```

---

## 🛠️ File System Utilities

### Available Functions

```javascript
import FileSystemUtils from './utils/fileSystem.js';

// Generate storage path
const paths = FileSystemUtils.generateStoredPath(
  basePath,
  originalPath,
  date
);
// Returns: { directory, filename, fullPath }

// Ensure directory exists
await FileSystemUtils.ensureDirectory('/path/to/dir');

// Get MIME type
const mimeType = FileSystemUtils.getMimeType('.pdf');
// Returns: 'application/pdf'

// Validate file
const validation = await FileSystemUtils.validateFile('/path/to/file');
// Returns: { valid: boolean, stats?: {...}, error?: string }

// Copy file
await FileSystemUtils.copyFile(source, destination);

// Delete file
await FileSystemUtils.deleteFile(filePath);

// Extract PDF pages
await FileSystemUtils.extractPdfPages(
  sourcePath,
  [1, 3, 5],           // Page numbers (1-based)
  destinationPath
);

// Get PDF page count
const count = await FileSystemUtils.getPdfPageCount(pdfPath);

// Get file info
const info = await FileSystemUtils.getFileInfo(filePath);
// Returns: { name, extension, mimeType, size, created, modified }

// Generate unique filename
const filename = FileSystemUtils.generateUniqueFilename(
  'document',
  '.pdf',
  ['document.pdf', 'document (1).pdf']
);
// Returns: 'document (2).pdf'

// Format file size
const formatted = FileSystemUtils.formatFileSize(1024000);
// Returns: '1000 KB'

// Check if supported
const isSupported = FileSystemUtils.isSupportedFileType('.pdf');

// Get category
const category = FileSystemUtils.getFileCategory('.pdf');
// Returns: 'document' | 'image' | 'spreadsheet' | 'presentation' | 'archive' | 'other'
```

---

## 🔒 Security & Safety

### File Upload Safety

1. **Validation**: كل ملف يتم التحقق من وجوده قبل المعالجة
2. **Sanitization**: الملفات تُنسخ إلى مجلد محمي
3. **Isolation**: الملفات المخزنة منفصلة عن الملفات الأصلية

### Delete Safety

```javascript
// قبل حذف أي ملف، يتم التحقق من:
const deps = repo.checkDependencies(fileId);

if (deps.blocking.length > 0) {
  // الملف مستخدم في: original_faxes, filtered_faxes, templates, replies, etc.
  // لا يمكن حذفه
  throw new Error('Cannot delete');
}

// الحذف الآمن:
// 1. حذف من قاعدة البيانات أولاً
// 2. حذف الملف الفعلي ثانيًا
// 3. إذا فشل حذف الملف الفعلي، لا تفشل العملية بالكامل
```

### Clone Safety

```javascript
// Clone creates:
// 1. نسخة فعلية جديدة من الملف
// 2. سجل جديد في قاعدة البيانات
// 3. ربط بالملف المصدر عبر source_file_id
// 4. الملف الأصلي والنسخة مستقلان تمامًا
```

---

## 📂 File Storage Structure

```
userData/
└── files/
    ├── 2024/
    │   ├── 01/
    │   │   ├── a1b2c3d4e5f6.pdf
    │   │   ├── f6e5d4c3b2a1.docx
    │   │   └── ...
    │   ├── 02/
    │   └── ...
    └── 2025/
        └── ...
```

- السنة → الشهر → ملفات بأسماء فريدة
- كل ملف له معرف فريد (hex) لتجنب التصادمات
- الامتداد الأصلي محفوظ

---

## 🚨 Error Handling

جميع الوظائف تُرجع:

```javascript
{
  success: boolean,
  data?: any,
  error?: string,
  message?: string
}
```

### مثال:

```javascript
const result = await window.api.files.upload(filePath);

if (result.success) {
  console.log('Success:', result.data);
} else {
  console.error('Error:', result.error);
}
```

---

## ✅ Best Practices

### 1. Always Check Dependencies Before Delete

```javascript
const deps = await window.api.files.checkDependencies(fileId);

if (deps.success && deps.data.blocking.length === 0) {
  // Safe to delete
  await window.api.files.delete(fileId);
}
```

### 2. Use Filters for Performance

```javascript
// ❌ Bad: Get all then filter in JavaScript
const all = await window.api.files.getAll();
const pdfs = all.data.filter(f => f.extension === '.pdf');

// ✅ Good: Filter in database
const pdfs = await window.api.files.getAll({ extension: '.pdf' });
```

### 3. Handle Upload Errors

```javascript
const result = await window.api.files.uploadWithDialog();

if (result.canceled) {
  // User canceled
  return;
}

if (!result.success) {
  // Show error to user
  alert(result.error);
  return;
}

// Success
console.log('Uploaded:', result.data);
```

### 4. Clone vs Reference

```javascript
// Clone: نسخة مستقلة
const clone = await window.api.files.clone(sourceId);

// Reference: نفس الملف في أكثر من مكان
// استخدم نفس file_id في جداول مختلفة
```

---

## 📝 Complete Example

```javascript
// Upload a file
const uploadResult = await window.api.files.uploadWithDialog({
  filters: [{ name: 'PDF', extensions: ['pdf'] }]
});

if (!uploadResult.success) {
  console.error('Upload failed:', uploadResult.error);
  return;
}

const fileId = uploadResult.data.id;

// Pin it
await window.api.files.togglePin(fileId);

// Move to folder
await window.api.files.moveToFolder(fileId, 5);

// Clone it
const cloneResult = await window.api.files.clone(fileId, {
  name: 'نسخة من الملف'
});

// Open original
await window.api.files.open(fileId);

// Check clones
const clonesResult = await window.api.files.getClones(fileId);
console.log(`Total clones: ${clonesResult.data.length}`);

// Before delete
const depsResult = await window.api.files.checkDependencies(fileId);

if (depsResult.data.blocking.length > 0) {
  console.log('Cannot delete - used by:', depsResult.data.blocking);
} else {
  // Safe to delete
  await window.api.files.delete(fileId);
}
```

---

## 🔗 Related Documentation

- [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md) - جدول files الكامل
- [FILES_MANAGEMENT.md](./FILES_MANAGEMENT.md) - سيناريوهات إدارة الملفات
- [DATABASE_SETUP.md](./DATABASE_SETUP.md) - إعداد قاعدة البيانات

---

## 📊 Summary

### ✅ Features

- ✅ Upload files
- ✅ Clone files
- ✅ Delete with safety checks
- ✅ Move to folders
- ✅ Pin/unpin files
- ✅ Open with default app
- ✅ Export to location
- ✅ Show in folder
- ✅ Filter and search
- ✅ Get statistics
- ✅ Check dependencies
- ✅ PDF page extraction
- ✅ File validation
- ✅ MIME type detection

### 📦 Components

- Repository (data access)
- Controller (business logic)
- File System Utils (file operations)
- IPC Handlers (communication)
- Preload API (safe exposure)

### 🎯 Status

**Ready for use** ✅

All components tested and documented.
