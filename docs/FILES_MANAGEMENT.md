# Files Management - إدارة الملفات

هذا المستند يوضح كيفية إدارة الملفات في النظام بشكل صحيح وآمن.

## المبادئ الأساسية

### 1. الفصل بين البيانات والملفات الفعلية

- **قاعدة البيانات**: تحفظ بيانات الملفات (الأسماء، المسارات، الأحجام، العلاقات)
- **نظام الملفات**: يحفظ الملفات الفعلية على القرص

**مهم جدًا**: SQLite لا يستطيع حذف أو نقل الملفات الفعلية. يجب إدارة الملفات الفعلية من خلال Node.js/Electron.

### 2. جدول files هو المركز

جميع الملفات في النظام يجب أن تُسجل في جدول `files`:

```sql
CREATE TABLE files (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,                    -- اسم الملف
  stored_path TEXT NOT NULL,             -- المسار الفعلي للملف على القرص
  original_path TEXT,                    -- المسار الأصلي إن وجد
  extension TEXT NOT NULL,               -- امتداد الملف
  mime_type TEXT,                        -- نوع الملف
  size_bytes INTEGER NOT NULL DEFAULT 0, -- حجم الملف بالبايت
  folder_id INTEGER,                     -- مجلد الأرشيف (اختياري)
  source_file_id INTEGER,                -- الملف المصدر عند الاستنساخ
  is_pinned INTEGER NOT NULL DEFAULT 0,  -- مثبت في Sidebar
  pin_order INTEGER,                     -- ترتيب التثبيت
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  
  FOREIGN KEY (folder_id) REFERENCES archive_folders(id) ON DELETE SET NULL,
  FOREIGN KEY (source_file_id) REFERENCES files(id) ON DELETE SET NULL
);
```

### 3. العلاقة بين files والجداول الأخرى

```
files (المركز)
├── original_faxes.file_id       → ملف PDF للفاكس الأصلي
├── filtered_faxes.file_id       → ملف PDF للفاكس المفلتر
├── templates.file_id            → ملف القالب (DOCX أو PDF)
├── replies.file_id              → ملف الرد (DOCX)
├── reply_attachments.file_id    → مرفقات الرد
└── reminder_attachments.file_id → مرفقات التذكير
```

**مهم**: كل هذه الجداول تشير إلى `files.id` ولا تكرر بيانات الملفات.

---

## سيناريوهات إدارة الملفات

### 1. رفع ملف جديد (Upload New File)

```javascript
async function uploadFile(filePath, targetFolderId = null) {
  const transaction = db.transaction(() => {
    // 1. نسخ الملف إلى مجلد التطبيق
    const storedPath = generateStoredPath(filePath);
    fs.copyFileSync(filePath, storedPath);
    
    // 2. استخراج معلومات الملف
    const stats = fs.statSync(storedPath);
    const extension = path.extname(filePath);
    const name = path.basename(filePath, extension);
    
    // 3. تسجيل الملف في قاعدة البيانات
    const result = db.prepare(`
      INSERT INTO files (
        name, stored_path, original_path, extension, 
        mime_type, size_bytes, folder_id
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      name,
      storedPath,
      filePath,
      extension,
      getMimeType(extension),
      stats.size,
      targetFolderId
    );
    
    return result.lastInsertRowid;
  });
  
  return transaction();
}
```

### 2. استنساخ ملف (Clone File)

عند استنساخ ملف، يتم إنشاء:
1. نسخة فعلية جديدة من الملف على القرص
2. سجل جديد في جدول `files`
3. ربط النسخة بالملف المصدر عبر `source_file_id`

```javascript
async function cloneFile(sourceFileId, newName = null) {
  const transaction = db.transaction(() => {
    // 1. قراءة بيانات الملف الأصلي
    const sourceFile = db.prepare(`
      SELECT * FROM files WHERE id = ?
    `).get(sourceFileId);
    
    if (!sourceFile) {
      throw new Error('Source file not found');
    }
    
    // 2. إنشاء مسار جديد للنسخة
    const clonedPath = generateClonedPath(sourceFile.stored_path);
    
    // 3. نسخ الملف الفعلي
    fs.copyFileSync(sourceFile.stored_path, clonedPath);
    
    // 4. تسجيل النسخة في قاعدة البيانات
    const result = db.prepare(`
      INSERT INTO files (
        name, stored_path, original_path, extension,
        mime_type, size_bytes, folder_id, source_file_id
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      newName || sourceFile.name + ' (نسخة)',
      clonedPath,
      sourceFile.original_path,
      sourceFile.extension,
      sourceFile.mime_type,
      sourceFile.size_bytes,
      sourceFile.folder_id,
      sourceFileId  // ربط بالملف المصدر
    );
    
    return result.lastInsertRowid;
  });
  
  return transaction();
}
```

### 3. نقل ملف إلى مجلد أرشيف

```javascript
async function moveFileToFolder(fileId, targetFolderId) {
  const result = db.prepare(`
    UPDATE files 
    SET folder_id = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(targetFolderId, fileId);
  
  return result.changes > 0;
}
```

**ملاحظة**: هذا لا ينقل الملف الفعلي على القرص، فقط يغير العلاقة في قاعدة البيانات.

### 4. حذف ملف (Delete File)

**خطوات الحذف الآمن**:

```javascript
async function deleteFile(fileId) {
  const transaction = db.transaction(() => {
    // 1. التحقق من عدم وجود علاقات تمنع الحذف
    const dependencies = checkFileDependencies(fileId);
    
    if (dependencies.blocking.length > 0) {
      throw new Error(
        `Cannot delete file: it is used by ${dependencies.blocking.join(', ')}`
      );
    }
    
    // 2. قراءة مسار الملف الفعلي
    const file = db.prepare('SELECT stored_path FROM files WHERE id = ?')
      .get(fileId);
    
    if (!file) {
      throw new Error('File not found');
    }
    
    // 3. حذف العلاقات غير الحاسمة
    db.prepare('DELETE FROM list_items WHERE file_id = ?').run(fileId);
    
    // 4. حذف السجل من قاعدة البيانات
    const result = db.prepare('DELETE FROM files WHERE id = ?').run(fileId);
    
    if (result.changes === 0) {
      throw new Error('Failed to delete file record');
    }
    
    // 5. حذف الملف الفعلي من القرص
    if (fs.existsSync(file.stored_path)) {
      fs.unlinkSync(file.stored_path);
    }
    
    // 6. التحقق من وجود نسخ من هذا الملف
    const clones = db.prepare(`
      SELECT id FROM files WHERE source_file_id = ?
    `).all(fileId);
    
    // إعادة تعيين source_file_id للنسخ إلى null
    if (clones.length > 0) {
      db.prepare(`
        UPDATE files 
        SET source_file_id = NULL 
        WHERE source_file_id = ?
      `).run(fileId);
    }
    
    return true;
  });
  
  return transaction();
}

function checkFileDependencies(fileId) {
  const blocking = [];
  const nonBlocking = [];
  
  // Original Faxes (ON DELETE RESTRICT)
  const originalFax = db.prepare(
    'SELECT id FROM original_faxes WHERE file_id = ?'
  ).get(fileId);
  if (originalFax) blocking.push('original_faxes');
  
  // Filtered Faxes (ON DELETE RESTRICT)
  const filteredFax = db.prepare(
    'SELECT id FROM filtered_faxes WHERE file_id = ?'
  ).get(fileId);
  if (filteredFax) blocking.push('filtered_faxes');
  
  // Templates (ON DELETE RESTRICT)
  const template = db.prepare(
    'SELECT id FROM templates WHERE file_id = ?'
  ).get(fileId);
  if (template) blocking.push('templates');
  
  // Replies (ON DELETE RESTRICT)
  const reply = db.prepare(
    'SELECT id FROM replies WHERE file_id = ?'
  ).get(fileId);
  if (reply) blocking.push('replies');
  
  // List Items (يمكن حذفها)
  const listItems = db.prepare(
    'SELECT COUNT(*) as count FROM list_items WHERE file_id = ?'
  ).get(fileId);
  if (listItems.count > 0) nonBlocking.push('list_items');
  
  return { blocking, nonBlocking };
}
```

### 5. إنشاء فاكس أصلي من ملف PDF

```javascript
async function createOriginalFax(pdfFilePath, uploadedAt = null) {
  const transaction = db.transaction(() => {
    // 1. رفع الملف
    const fileId = uploadFile(pdfFilePath);
    
    // 2. إنشاء سجل الفاكس الأصلي
    const result = db.prepare(`
      INSERT INTO original_faxes (file_id, uploaded_at)
      VALUES (?, ?)
    `).run(fileId, uploadedAt || new Date().toISOString());
    
    return {
      faxId: result.lastInsertRowid,
      fileId: fileId
    };
  });
  
  return transaction();
}
```

### 6. إنشاء فاكس مفلتر

```javascript
async function createFilteredFax(originalFaxId, selectedPages, name, note = null) {
  const transaction = db.transaction(() => {
    // 1. قراءة ملف الفاكس الأصلي
    const originalFax = db.prepare(`
      SELECT f.stored_path, f.extension, f.mime_type
      FROM original_faxes o
      JOIN files f ON o.file_id = f.id
      WHERE o.id = ?
    `).get(originalFaxId);
    
    if (!originalFax) {
      throw new Error('Original fax not found');
    }
    
    // 2. استخراج الصفحات المحددة إلى ملف PDF جديد
    const filteredPdfPath = extractPdfPages(
      originalFax.stored_path,
      selectedPages.map(p => p.pageNumber)
    );
    
    // 3. تسجيل الملف الجديد
    const stats = fs.statSync(filteredPdfPath);
    const fileResult = db.prepare(`
      INSERT INTO files (
        name, stored_path, extension, mime_type, size_bytes
      ) VALUES (?, ?, ?, ?, ?)
    `).run(
      name,
      filteredPdfPath,
      originalFax.extension,
      originalFax.mime_type,
      stats.size
    );
    
    const fileId = fileResult.lastInsertRowid;
    
    // 4. إنشاء سجل الفاكس المفلتر
    const faxResult = db.prepare(`
      INSERT INTO filtered_faxes (original_fax_id, file_id, name, note)
      VALUES (?, ?, ?, ?)
    `).run(originalFaxId, fileId, name, note);
    
    const filteredFaxId = faxResult.lastInsertRowid;
    
    // 5. تسجيل الصفحات المستخدمة
    const insertPage = db.prepare(`
      INSERT INTO filtered_fax_pages (
        original_fax_id, filtered_fax_id, 
        source_page_number, page_order, is_primary
      ) VALUES (?, ?, ?, ?, ?)
    `);
    
    selectedPages.forEach((page, index) => {
      insertPage.run(
        originalFaxId,
        filteredFaxId,
        page.pageNumber,
        index + 1,
        page.isPrimary ? 1 : 0
      );
    });
    
    return {
      filteredFaxId: filteredFaxId,
      fileId: fileId
    };
  });
  
  return transaction();
}
```

### 7. إضافة ملف إلى المفضلة

```javascript
async function addToFavorites(fileId, itemType = 'file') {
  const result = db.prepare(`
    INSERT OR IGNORE INTO list_items (list_id, item_type, file_id)
    VALUES (1, ?, ?)
  `).run(itemType, fileId);
  
  return result.changes > 0;
}

async function removeFromFavorites(fileId) {
  const result = db.prepare(`
    DELETE FROM list_items 
    WHERE list_id = 1 AND file_id = ?
  `).run(fileId);
  
  return result.changes > 0;
}
```

---

## القواعد المهمة

### 1. لا تحذف ملفًا فعليًا إذا كان لا يزال مرتبطًا

```javascript
// ❌ خطأ
fs.unlinkSync(file.stored_path);
db.prepare('DELETE FROM files WHERE id = ?').run(fileId);

// ✅ صحيح
const dependencies = checkFileDependencies(fileId);
if (dependencies.blocking.length > 0) {
  throw new Error('Cannot delete file: still in use');
}

db.prepare('DELETE FROM files WHERE id = ?').run(fileId);
fs.unlinkSync(file.stored_path);
```

### 2. استخدم Transactions عند تعديل سجلات متعددة

```javascript
const transaction = db.transaction(() => {
  // جميع العمليات هنا ذرية
  // إما تنجح جميعها أو تفشل جميعها
});

transaction();
```

### 3. ON DELETE RESTRICT تمنع الحذف

الجداول التالية تستخدم `ON DELETE RESTRICT` على `file_id`:

- `original_faxes`
- `filtered_faxes`
- `templates`
- `replies`
- `reply_attachments`
- `reminder_attachments`

**معنى ذلك**: لا يمكن حذف ملف من `files` إذا كان مرتبطًا بأي من هذه الجداول.

يجب حذف السجل المرتبط أولاً، ثم حذف الملف.

### 4. ON DELETE CASCADE تحذف تلقائيًا

الجداول التالية تستخدم `ON DELETE CASCADE`:

- `list_items` → عند حذف ملف من `files`، يُحذف تلقائيًا من جميع القوائم

### 5. Clone vs Reference

```javascript
// Reference: نفس الملف، سجل واحد
const fileId = 123;
db.prepare('INSERT INTO reply_attachments (reply_id, file_id) VALUES (?, ?)')
  .run(replyId, fileId);

// Clone: نسخة جديدة، ملف جديد، سجل جديد
const clonedFileId = cloneFile(123);
db.prepare('INSERT INTO reply_attachments (reply_id, file_id) VALUES (?, ?)')
  .run(replyId, clonedFileId);
```

**متى تستخدم Clone؟**
- عندما تريد تعديل النسخة دون التأثير على الأصل
- عندما تريد الاحتفاظ بنسخة في حالة حذف الأصل

**متى تستخدم Reference؟**
- عندما تريد مشاركة نفس الملف في أكثر من مكان
- لتوفير المساحة

---

## معالجة الأخطاء

```javascript
async function safeFileOperation(operation) {
  let tempFiles = [];
  
  try {
    const result = db.transaction(() => {
      // العمليات هنا
      return operation(tempFiles);
    })();
    
    return { success: true, data: result };
    
  } catch (error) {
    // حذف أي ملفات مؤقتة تم إنشاؤها
    tempFiles.forEach(filePath => {
      if (fs.existsSync(filePath)) {
        try {
          fs.unlinkSync(filePath);
        } catch (e) {
          console.error('Failed to cleanup temp file:', filePath, e);
        }
      }
    });
    
    return { 
      success: false, 
      error: error.message 
    };
  }
}
```

---

## Dashboard Date Logic

### عرض العناصر حسب التاريخ

```javascript
function getDashboardItems(date) {
  // 1. الفاكسات الأصلية
  const originalFaxes = db.prepare(`
    SELECT 
      o.id,
      o.uploaded_at as display_date,
      f.name,
      f.stored_path,
      'original_fax' as type
    FROM original_faxes o
    JOIN files f ON o.file_id = f.id
    WHERE DATE(o.uploaded_at) = DATE(?)
  `).all(date);
  
  // 2. الفاكسات المفلترة (تظهر مع تاريخ الفاكس الأصلي)
  const filteredFaxes = db.prepare(`
    SELECT 
      ff.id,
      o.uploaded_at as display_date,
      f.name,
      f.stored_path,
      'filtered_fax' as type
    FROM filtered_faxes ff
    JOIN original_faxes o ON ff.original_fax_id = o.id
    JOIN files f ON ff.file_id = f.id
    WHERE DATE(o.uploaded_at) = DATE(?)
  `).all(date);
  
  // 3. الردود (تظهر مع تاريخ الفاكس الأصلي)
  const replies = db.prepare(`
    SELECT 
      r.id,
      o.uploaded_at as display_date,
      f.name,
      f.stored_path,
      'reply' as type
    FROM replies r
    JOIN filtered_faxes ff ON r.filtered_fax_id = ff.id
    JOIN original_faxes o ON ff.original_fax_id = o.id
    JOIN files f ON r.file_id = f.id
    WHERE DATE(o.uploaded_at) = DATE(?)
  `).all(date);
  
  // 4. التذكيرات المرتبطة بفاكس (تظهر مع تاريخ الفاكس الأصلي)
  const linkedReminders = db.prepare(`
    SELECT 
      rem.id,
      o.uploaded_at as display_date,
      rem.title,
      rem.description,
      'reminder' as type
    FROM reminders rem
    JOIN original_faxes o ON rem.original_fax_id = o.id
    WHERE DATE(o.uploaded_at) = DATE(?)
  `).all(date);
  
  // 5. التذكيرات المستقلة (حسب created_at)
  const standaloneReminders = db.prepare(`
    SELECT 
      id,
      created_at as display_date,
      title,
      description,
      'reminder' as type
    FROM reminders
    WHERE original_fax_id IS NULL 
      AND filtered_fax_id IS NULL
      AND DATE(created_at) = DATE(?)
  `).all(date);
  
  // 6. الملفات المستنسخة (حسب files.created_at)
  const clonedFiles = db.prepare(`
    SELECT 
      f.id,
      f.created_at as display_date,
      f.name,
      f.stored_path,
      'cloned_file' as type
    FROM files f
    WHERE f.source_file_id IS NOT NULL
      AND DATE(f.created_at) = DATE(?)
  `).all(date);
  
  return [
    ...originalFaxes,
    ...filteredFaxes,
    ...replies,
    ...linkedReminders,
    ...standaloneReminders,
    ...clonedFiles
  ];
}
```

---

## الخلاصة

1. **جدول files هو المركز** - كل ملف يجب أن يُسجل فيه
2. **افصل بين البيانات والملفات الفعلية** - SQLite لا يحذف الملفات
3. **استخدم Transactions** - للعمليات المتعددة
4. **تحقق من العلاقات قبل الحذف** - ON DELETE RESTRICT
5. **Clone vs Reference** - افهم الفرق واستخدم المناسب
6. **Dashboard Date Logic** - العناصر تظهر حسب تاريخ الفاكس الأصلي أو created_at
7. **معالجة الأخطاء** - احذف الملفات المؤقتة عند الفشل

هذا النظام يضمن:
- ✅ سلامة البيانات
- ✅ عدم فقدان الملفات
- ✅ علاقات واضحة ومنطقية
- ✅ أداء جيد مع الفهارس المناسبة
