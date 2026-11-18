# Database Schema Documentation

## نظرة عامة

قاعدة بيانات SQLite بسيطة ومباشرة تتكون من 15 جدول تغطي جميع احتياجات النظام.

**المسار**: `%APPDATA%\army-system-electron\database\application.db`

**المحرك**: `better-sqlite3@11.8.1`

**الإعدادات**:
```javascript
db.pragma("foreign_keys = ON");
db.pragma("busy_timeout = 5000");
db.pragma("journal_mode = WAL");
db.pragma("synchronous = NORMAL");
db.pragma("temp_store = MEMORY");
db.pragma("cache_size = -8000");
```

---

## الجداول (15 Table)

### 1. archive_categories

تصنيفات الأرشيف الرئيسية.

```sql
CREATE TABLE archive_categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  description TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
```

**Indexes**:
- `idx_archive_folders_category_id` على `archive_folders.category_id`

**العلاقات**:
- `archive_folders.category_id` → `archive_categories.id` (ON DELETE CASCADE)

---

### 2. archive_folders

مجلدات الأرشيف داخل كل تصنيف.

```sql
CREATE TABLE archive_folders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  category_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  
  FOREIGN KEY (category_id) REFERENCES archive_categories(id) ON DELETE CASCADE
);
```

**Indexes**:
- `idx_archive_folders_category_id` على `category_id`
- `idx_files_folder_id` على `files.folder_id`

**العلاقات**:
- `files.folder_id` → `archive_folders.id` (ON DELETE SET NULL)

---

### 3. files ⭐ (الجدول المركزي)

جدول مركزي لجميع الملفات في النظام.

```sql
CREATE TABLE files (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  stored_path TEXT NOT NULL,             -- المسار الفعلي (بدون UNIQUE للسماح بالنسخ)
  original_path TEXT,                    -- المسار الأصلي عند الرفع
  extension TEXT NOT NULL,
  mime_type TEXT,
  size_bytes INTEGER NOT NULL DEFAULT 0,
  folder_id INTEGER,                     -- مجلد الأرشيف (اختياري)
  source_file_id INTEGER,                -- الملف المصدر عند الاستنساخ
  is_pinned INTEGER NOT NULL DEFAULT 0,
  pin_order INTEGER,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  
  FOREIGN KEY (folder_id) REFERENCES archive_folders(id) ON DELETE SET NULL,
  FOREIGN KEY (source_file_id) REFERENCES files(id) ON DELETE SET NULL
);
```

**Indexes**:
- `idx_files_folder_id` على `folder_id`
- `idx_files_source_file_id` على `source_file_id`
- `idx_files_created_at` على `created_at`
- `idx_files_is_pinned` على `is_pinned`

**ملاحظات مهمة**:
- `stored_path` بدون UNIQUE للسماح بالنسخ المتعددة
- `source_file_id` يشير إلى الملف الأصلي عند الاستنساخ
- جميع الملفات في النظام يجب تسجيلها هنا

---

### 4. original_faxes

الفاكسات الأصلية المرفوعة.

```sql
CREATE TABLE original_faxes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  file_id INTEGER NOT NULL UNIQUE,
  uploaded_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  
  FOREIGN KEY (file_id) REFERENCES files(id) ON DELETE RESTRICT
);
```

**Indexes**:
- `idx_original_faxes_uploaded_at` على `uploaded_at`

**العلاقات**:
- One-to-One مع `files`
- `filtered_faxes.original_fax_id` → `original_faxes.id`
- `reminders.original_fax_id` → `original_faxes.id`

**Dashboard Date**: يستخدم `uploaded_at`

---

### 5. filtered_faxes

الفاكسات المفلترة (صفحات محددة من فاكس أصلي).

```sql
CREATE TABLE filtered_faxes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  original_fax_id INTEGER NOT NULL,
  file_id INTEGER NOT NULL UNIQUE,
  name TEXT NOT NULL,
  note TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  
  FOREIGN KEY (original_fax_id) REFERENCES original_faxes(id) ON DELETE CASCADE,
  FOREIGN KEY (file_id) REFERENCES files(id) ON DELETE RESTRICT,
  
  -- لضمان التحقق من العلاقة في filtered_fax_pages
  UNIQUE(id, original_fax_id)
);
```

**Indexes**:
- `idx_filtered_faxes_original_fax_id` على `original_fax_id`

**العلاقات**:
- Many-to-One مع `original_faxes`
- One-to-One مع `files`
- One-to-One مع `replies` (اختياري)

**Dashboard Date**: يظهر مع تاريخ `original_faxes.uploaded_at`

---

### 6. filtered_fax_pages

الصفحات المستخدمة في كل فاكس مفلتر.

```sql
CREATE TABLE filtered_fax_pages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  original_fax_id INTEGER NOT NULL,
  filtered_fax_id INTEGER NOT NULL,
  source_page_number INTEGER NOT NULL CHECK (source_page_number > 0),
  page_order INTEGER NOT NULL CHECK (page_order > 0),
  is_primary INTEGER NOT NULL DEFAULT 0 CHECK (is_primary IN (0, 1)),
  
  FOREIGN KEY (original_fax_id) REFERENCES original_faxes(id) ON DELETE CASCADE,
  FOREIGN KEY (filtered_fax_id, original_fax_id) 
    REFERENCES filtered_faxes(id, original_fax_id) ON DELETE CASCADE,
  
  -- منع تكرار نفس الصفحة في أكثر من فاكس مفلتر
  UNIQUE(original_fax_id, source_page_number),
  
  -- منع تكرار ترتيب الصفحة داخل نفس الفاكس المفلتر
  UNIQUE(filtered_fax_id, page_order)
);
```

**Indexes**:
- `idx_filtered_fax_pages_filtered_fax_id` على `filtered_fax_id`
- `idx_filtered_fax_pages_original_fax_id` على `original_fax_id`
- **Partial Unique Index**: `idx_filtered_fax_pages_primary` 
  - `ON filtered_fax_pages(filtered_fax_id) WHERE is_primary = 1`
  - يضمن صفحة رئيسية واحدة كحد أقصى لكل فاكس مفلتر

**القيود**:
- صفحة واحدة من الفاكس الأصلي لا يمكن استخدامها في أكثر من فاكس مفلتر
- يجب أن يكون لكل فاكس مفلتر صفحة رئيسية واحدة بالضبط

---

### 7. templates

قوالب المستندات (DOCX أو PDF).

```sql
CREATE TABLE templates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  file_id INTEGER NOT NULL UNIQUE,
  name TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  
  FOREIGN KEY (file_id) REFERENCES files(id) ON DELETE RESTRICT
);
```

**Indexes**:
- `idx_templates_sort_order` على `sort_order`

**العلاقات**:
- One-to-One مع `files`
- `replies.template_id` → `templates.id` (اختياري)

---

### 8. replies

الردود على الفاكسات المفلترة.

```sql
CREATE TABLE replies (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  filtered_fax_id INTEGER NOT NULL UNIQUE,   -- One-to-One
  file_id INTEGER NOT NULL UNIQUE,
  template_id INTEGER,
  name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' 
    CHECK (status IN ('draft', 'in_progress', 'completed')),
  note TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  
  FOREIGN KEY (filtered_fax_id) REFERENCES filtered_faxes(id) ON DELETE CASCADE,
  FOREIGN KEY (file_id) REFERENCES files(id) ON DELETE RESTRICT,
  FOREIGN KEY (template_id) REFERENCES templates(id) ON DELETE SET NULL
);
```

**Indexes**:
- `idx_replies_filtered_fax_id` على `filtered_fax_id`

**العلاقات**:
- **One-to-One** مع `filtered_faxes` (كل فاكس مفلتر له رد واحد كحد أقصى)
- One-to-One مع `files`
- Many-to-One مع `templates` (اختياري)

**القيم المسموح بها**:
- `status`: 'draft' | 'in_progress' | 'completed'

**Dashboard Date**: يظهر مع تاريخ الفاكس الأصلي المرتبط

---

### 9. reply_attachments

مرفقات الردود.

```sql
CREATE TABLE reply_attachments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  reply_id INTEGER NOT NULL,
  file_id INTEGER NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  
  FOREIGN KEY (reply_id) REFERENCES replies(id) ON DELETE CASCADE,
  FOREIGN KEY (file_id) REFERENCES files(id) ON DELETE RESTRICT,
  
  UNIQUE(reply_id, file_id)
);
```

**Indexes**:
- `idx_reply_attachments_reply_id` على `reply_id`

**العلاقات**:
- Many-to-One مع `replies`
- Many-to-One مع `files`

---

### 10. lists

القوائم المخصصة (مثل المفضلة).

```sql
CREATE TABLE lists (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  is_default INTEGER NOT NULL DEFAULT 0,
  is_system INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
```

**البيانات الافتراضية**:
```sql
INSERT OR IGNORE INTO lists (id, name, is_default, is_system) 
VALUES (1, 'المفضلة', 1, 1);
```

**القائمة الافتراضية**:
- `id = 1`
- `name = 'المفضلة'`
- `is_system = 1` (لا يمكن حذفها)
- `is_default = 1` (القائمة الافتراضية)

---

### 11. list_items

عناصر القوائم.

```sql
CREATE TABLE list_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  list_id INTEGER NOT NULL,
  item_type TEXT NOT NULL DEFAULT 'file' 
    CHECK (item_type IN ('file', 'original_fax', 'filtered_fax', 'reply')),
  file_id INTEGER NOT NULL,
  added_at TEXT NOT NULL DEFAULT (datetime('now')),
  
  FOREIGN KEY (list_id) REFERENCES lists(id) ON DELETE CASCADE,
  FOREIGN KEY (file_id) REFERENCES files(id) ON DELETE CASCADE,
  
  UNIQUE(list_id, item_type, file_id)
);
```

**Indexes**:
- `idx_list_items_list_id` على `list_id`
- `idx_list_items_file_id` على `file_id`

**العلاقات**:
- Many-to-One مع `lists`
- Many-to-One مع `files`

**القيم المسموح بها**:
- `item_type`: 'file' | 'original_fax' | 'filtered_fax' | 'reply'

**ملاحظات**:
- الملف الواحد يمكن أن يكون في أكثر من قائمة
- نفس الملف لا يمكن تكراره في نفس القائمة بنفس النوع

---

### 12. reminders

التذكيرات (مستقلة أو مرتبطة بفاكس).

```sql
CREATE TABLE reminders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  original_fax_id INTEGER,               -- اختياري
  filtered_fax_id INTEGER,               -- اختياري
  title TEXT NOT NULL,
  description TEXT,
  start_date TEXT,
  end_date TEXT,
  is_active INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  
  FOREIGN KEY (original_fax_id) REFERENCES original_faxes(id) ON DELETE SET NULL,
  FOREIGN KEY (filtered_fax_id) REFERENCES filtered_faxes(id) ON DELETE SET NULL
);
```

**Indexes**:
- `idx_reminders_original_fax_id` على `original_fax_id`
- `idx_reminders_filtered_fax_id` على `filtered_fax_id`
- `idx_reminders_created_at` على `created_at`

**العلاقات**:
- Many-to-One مع `original_faxes` (اختياري)
- Many-to-One مع `filtered_faxes` (اختياري)

**Dashboard Date**:
- إذا كان مرتبط بفاكس: يظهر مع `original_faxes.uploaded_at`
- إذا كان مستقل: يظهر حسب `created_at`

**ملاحظات**:
- `is_expired` لا يُخزن، يتم حسابه من `end_date`
- يمكن أن يكون مستقلاً (`original_fax_id` و `filtered_fax_id` = NULL)

---

### 13. reminder_attachments

مرفقات التذكيرات.

```sql
CREATE TABLE reminder_attachments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  reminder_id INTEGER NOT NULL,
  file_id INTEGER NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  
  FOREIGN KEY (reminder_id) REFERENCES reminders(id) ON DELETE CASCADE,
  FOREIGN KEY (file_id) REFERENCES files(id) ON DELETE RESTRICT,
  
  UNIQUE(reminder_id, file_id)
);
```

**العلاقات**:
- Many-to-One مع `reminders`
- Many-to-One مع `files`

---

### 14. tasks

المهام المستقلة (غير مرتبطة بالفاكسات).

```sql
CREATE TABLE tasks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  description TEXT,
  is_completed INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  completed_at TEXT
);
```

**Indexes**:
- `idx_tasks_is_completed` على `is_completed`

**ملاحظات**:
- مستقلة تمامًا عن Reminders
- مستقلة عن الفاكسات
- `completed_at` يتم ضبطه عند إكمال المهمة

---

### 15. settings

إعدادات التطبيق.

```sql
CREATE TABLE settings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  key TEXT NOT NULL UNIQUE,
  value TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
```

**الإعدادات الافتراضية**:
- `save_path`: مسار حفظ المستندات
- `folder_pattern`: نمط تسمية المجلدات (YYYY-MM-DD)
- `auto_backup`: تفعيل النسخ الاحتياطي التلقائي
- `backup_interval`: فترة النسخ الاحتياطي
- `theme`: المظهر (light/dark)
- `language`: اللغة (ar/en)
- `font_size`: حجم الخط
- `notifications_enabled`: تفعيل الإشعارات

---

## Dashboard Date Logic - منطق التواريخ

### القاعدة الأساسية

| النوع | التاريخ المستخدم |
|------|-----------------|
| Original Fax | `original_faxes.uploaded_at` |
| Filtered Fax | تاريخ الفاكس الأصلي المرتبط |
| Reply | تاريخ الفاكس الأصلي المرتبط |
| Reminder (مرتبط) | تاريخ الفاكس الأصلي المرتبط |
| Reminder (مستقل) | `reminders.created_at` |
| Cloned File | `files.created_at` |

### لماذا هذا المنطق؟

1. **الفاكس الأصلي**: هو نقطة البداية، تاريخه هو `uploaded_at`
2. **الفاكس المفلتر**: جزء من الفاكس الأصلي، يظهر معه في نفس اليوم
3. **الرد**: مرتبط بالفاكس المفلتر، الذي هو جزء من الفاكس الأصلي
4. **التذكير المرتبط**: خاص بالفاكس، يظهر معه
5. **التذكير المستقل**: ليس له علاقة بفاكس، له تاريخه الخاص
6. **الملف المستنسخ**: نسخة جديدة، له تاريخ إنشاء مستقل

### استعلام Dashboard

```sql
-- الفاكسات الأصلية
SELECT o.id, o.uploaded_at as date, 'original_fax' as type
FROM original_faxes o
WHERE DATE(o.uploaded_at) = ?

-- الفاكسات المفلترة (مع تاريخ الأصلي)
SELECT ff.id, o.uploaded_at as date, 'filtered_fax' as type
FROM filtered_faxes ff
JOIN original_faxes o ON ff.original_fax_id = o.id
WHERE DATE(o.uploaded_at) = ?

-- الردود (مع تاريخ الأصلي)
SELECT r.id, o.uploaded_at as date, 'reply' as type
FROM replies r
JOIN filtered_faxes ff ON r.filtered_fax_id = ff.id
JOIN original_faxes o ON ff.original_fax_id = o.id
WHERE DATE(o.uploaded_at) = ?

-- التذكيرات المرتبطة
SELECT rem.id, o.uploaded_at as date, 'reminder' as type
FROM reminders rem
JOIN original_faxes o ON rem.original_fax_id = o.id
WHERE DATE(o.uploaded_at) = ?

-- التذكيرات المستقلة
SELECT id, created_at as date, 'reminder' as type
FROM reminders
WHERE original_fax_id IS NULL 
  AND filtered_fax_id IS NULL
  AND DATE(created_at) = ?
```

---

## العلاقات الرئيسية

### 1. Original Fax → Filtered Faxes → Reply

```
original_faxes (1) ─┬─ (N) filtered_faxes (1) ─── (1) replies
                    │
                    └─ (N) filtered_fax_pages
```

- فاكس أصلي واحد → عدة فاكسات مفلترة
- فاكس مفلتر واحد → رد واحد كحد أقصى (One-to-One)
- فاكس مفلتر واحد → عدة صفحات في `filtered_fax_pages`

### 2. Files Relationships

```
files (مركزي)
├── original_faxes.file_id
├── filtered_faxes.file_id
├── templates.file_id
├── replies.file_id
├── reply_attachments.file_id
└── reminder_attachments.file_id
```

### 3. Clone Relationship

```
files (source)
  └── files.source_file_id (clones)
```

---

## Constraints Summary

### ON DELETE CASCADE
- `archive_folders.category_id` → `archive_categories.id`
- `filtered_faxes.original_fax_id` → `original_faxes.id`
- `replies.filtered_fax_id` → `filtered_faxes.id`
- `reply_attachments.reply_id` → `replies.id`
- `list_items.list_id` → `lists.id`
- `list_items.file_id` → `files.id`
- `reminder_attachments.reminder_id` → `reminders.id`

### ON DELETE RESTRICT
- `original_faxes.file_id` → `files.id`
- `filtered_faxes.file_id` → `files.id`
- `templates.file_id` → `files.id`
- `replies.file_id` → `files.id`
- `reply_attachments.file_id` → `files.id`
- `reminder_attachments.file_id` → `files.id`

### ON DELETE SET NULL
- `files.folder_id` → `archive_folders.id`
- `files.source_file_id` → `files.id`
- `replies.template_id` → `templates.id`
- `reminders.original_fax_id` → `original_faxes.id`
- `reminders.filtered_fax_id` → `filtered_faxes.id`

---

## Indexes Summary

جميع الـ Indexes تم إنشاؤها على الأعمدة التي تستخدم بكثرة في:
- Foreign Keys
- WHERE clauses
- JOIN conditions
- ORDER BY operations

**إجمالي الـ Indexes**: 18 index + 1 partial unique index

---

## ملاحظات مهمة

1. **جميع التواريخ**: ISO 8601 UTC format
2. **Foreign Keys**: مفعلة ومُختبرة
3. **Transactions**: ضرورية للعمليات المتعددة
4. **WAL Mode**: أداء أفضل للقراءة والكتابة المتزامنة
5. **لا توجد**: ORM, Repository Pattern (زائد عن الحاجة), FTS5, Workers

---

## الاختبارات

```bash
# اختبار قاعدة البيانات العادي
npm run test:db

# اختبار داخل Electron
npm run electron:dev
```

---

## المصادر

- [SQLite Documentation](https://www.sqlite.org/docs.html)
- [better-sqlite3 Documentation](https://github.com/WiseLibs/better-sqlite3)
- [Electron + SQLite Best Practices](https://www.electronjs.org/docs/latest/tutorial/using-native-node-modules)
