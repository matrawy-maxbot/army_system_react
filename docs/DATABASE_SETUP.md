# Database Setup Guide

## المتطلبات

- **Node.js**: v16+ (مثبت بالفعل)
- **Electron**: 22.3.27 (مثبت بالفعل)
- **better-sqlite3**: 11.8.1 (مثبت بالفعل)
- **Windows**: 7 Professional 64-bit أو أحدث

---

## التثبيت والإعداد

### 1. تثبيت Dependencies

```bash
cd army_system_react
npm install
```

المكتبات المثبتة:
- `better-sqlite3@11.8.1`: محرك SQLite
- `@electron/rebuild`: لإعادة بناء المكتبات الأصلية

### 2. إعادة بناء better-sqlite3 (اختياري)

إذا كنت تواجه مشاكل في تشغيل better-sqlite3:

```bash
npm run rebuild
```

**ملاحظة**: هذا يتطلب Visual Studio Build Tools.

إذا لم تكن مثبتة:
1. حمّل [Visual Studio Build Tools](https://visualstudio.microsoft.com/downloads/)
2. اختر "Desktop development with C++"
3. أعد تشغيل `npm run rebuild`

### 3. اختبار قاعدة البيانات

```bash
npm run test:db
```

**النتيجة المتوقعة**:
```
========================================
🧪 Testing Database Connection
========================================

✓ Test 1: better-sqlite3 module loaded successfully
✓ Test 3: Database connection created
✓ Test 4: Foreign keys enabled
✓ Test 5: Test table created
✓ Test 6: Test record inserted (ID: 1)
✓ Test 7: Test record retrieved successfully
✓ Test 8: Transaction test passed (4 records total)
✓ Test 9: Foreign key constraint working correctly
✓ Test 10: Index created successfully

========================================
✅ All Tests Passed!
========================================
```

---

## هيكل المشروع

```
army_system_react/
├── src/
│   ├── main/
│   │   ├── database/
│   │   │   ├── connection/
│   │   │   │   └── database.js          # إدارة الاتصال
│   │   │   ├── tables/
│   │   │   │   └── index.js             # إنشاء الجداول
│   │   │   └── functions/
│   │   │       └── index.js             # وظائف قاعدة البيانات (مستقبلي)
│   │   └── ipc/
│   │       ├── index.js                 # تسجيل IPC handlers
│   │       └── settingsIpc.js           # Settings IPC
│   └── shared/
│       ├── repositories/
│       │   └── settingsRepository.js    # Settings data access
│       └── controllers/
│           └── settingsController.js    # Settings business logic
├── electron/
│   └── main.js                          # نقطة دخول Electron
├── docs/
│   ├── DATABASE_SCHEMA.md               # توثيق الجداول
│   ├── FILES_MANAGEMENT.md              # إدارة الملفات
│   └── DATABASE_SETUP.md                # هذا الملف
└── test-database.js                     # اختبار قاعدة البيانات
```

---

## الوظائف الحالية

### ✅ تم إنجازه

1. **تثبيت better-sqlite3**: ✅
2. **إنشاء جميع الجداول الـ 15**: ✅
3. **إنشاء جميع الـ Indexes**: ✅
4. **تفعيل Foreign Keys**: ✅
5. **إعداد WAL Mode**: ✅
6. **إنشاء قائمة المفضلة الافتراضية**: ✅
7. **Settings Management System**: ✅
   - Repository Pattern
   - Controller Logic
   - IPC Handlers (Electron)
   - Express Routes (Dev mode)
8. **اختبارات شاملة**: ✅

### 🚧 قيد التطوير

- إدارة الملفات (Files Management)
- الفاكسات (Faxes)
- الأرشيف (Archive)
- التذكيرات (Reminders)
- المهام (Tasks)

---

## كيفية الاستخدام

### 1. تشغيل Electron (Production Mode)

```bash
npm run electron:dev
```

**ما يحدث**:
1. يتم تشغيل Vite dev server على `http://localhost:3000`
2. يتم تشغيل Electron ويحمل التطبيق
3. يتم تهيئة قاعدة البيانات تلقائيًا في:
   ```
   %APPDATA%\army-system-electron\database\application.db
   ```
4. يتم إنشاء جميع الجداول
5. يتم إنشاء الإعدادات الافتراضية

### 2. تشغيل Dev Server (Development Mode)

```bash
npm run dev:full
```

**ما يحدث**:
1. Express server على `http://localhost:5000`
2. Vite dev server على `http://localhost:3000`
3. قاعدة بيانات منفصلة للتطوير

---

## قاعدة البيانات

### المسار

**Electron (Production)**:
```
C:\Users\<username>\AppData\Roaming\army-system-electron\database\application.db
```

**Dev Server**:
```
./server/database/application.db
```

### إعدادات SQLite

```javascript
foreign_keys = ON
busy_timeout = 5000
journal_mode = WAL
synchronous = NORMAL
temp_store = MEMORY
cache_size = -8000  // 8MB
```

### الجداول (15 Table)

1. `archive_categories` - التصنيفات
2. `archive_folders` - المجلدات
3. `files` - **المركزي** - جميع الملفات
4. `original_faxes` - الفاكسات الأصلية
5. `filtered_faxes` - الفاكسات المفلترة
6. `filtered_fax_pages` - صفحات الفاكسات المفلترة
7. `templates` - القوالب
8. `replies` - الردود
9. `reply_attachments` - مرفقات الردود
10. `list_items` - عناصر القوائم
11. `lists` - القوائم
12. `reminders` - التذكيرات
13. `reminder_attachments` - مرفقات التذكيرات
14. `tasks` - المهام
15. `settings` - الإعدادات

**للتفاصيل الكاملة**: انظر [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md)

---

## Settings Management

### الإعدادات الافتراضية

```javascript
{
  save_path: 'C:\\Users\\<username>\\Documents\\ArmySystem',
  folder_pattern: 'YYYY-MM-DD',
  auto_backup: '1',
  backup_interval: 'daily',
  theme: 'light',
  language: 'ar',
  font_size: 'medium',
  notifications_enabled: '1'
}
```

### استخدام Settings من Renderer

```javascript
// الحصول على جميع الإعدادات
const settings = await window.api.settings.getAll();

// الحصول على إعداد واحد
const savePath = await window.api.settings.get('save_path');

// تحديث إعداد واحد
await window.api.settings.update('theme', 'dark');

// تحديث عدة إعدادات
await window.api.settings.updateMultiple({
  theme: 'dark',
  font_size: 'large'
});

// الحصول على مسار مُنسق
const path = await window.api.settings.getFormattedPath('document.pdf');
// Result: C:\Users\...\Documents\ArmySystem\2024-01-15\document.pdf
```

---

## Files Management

**مهم جدًا**: جدول `files` هو المركز لجميع الملفات في النظام.

### المبادئ الأساسية

1. **كل ملف يجب أن يُسجل في `files`**
2. **SQLite لا يحذف الملفات الفعلية** - استخدم `fs.unlinkSync()`
3. **استخدم Transactions** للعمليات المتعددة
4. **تحقق من العلاقات** قبل الحذف

**للتفاصيل الكاملة**: انظر [FILES_MANAGEMENT.md](./FILES_MANAGEMENT.md)

---

## Debugging

### 1. فحص قاعدة البيانات

استخدم [DB Browser for SQLite](https://sqlitebrowser.org/):

1. حمّل البرنامج
2. افتح الملف:
   ```
   %APPDATA%\army-system-electron\database\application.db
   ```
3. استعرض الجداول والبيانات

### 2. فحص Electron Logs

افتح DevTools في Electron:
- `Ctrl+Shift+I` (Windows/Linux)
- `Cmd+Option+I` (Mac)

### 3. فحص Main Process Logs

في `electron/main.js`:

```javascript
console.log('Database path:', database.databasePath);
console.log('Connection status:', database.isConnected);
```

---

## المشاكل الشائعة وحلولها

### 1. `Error: Could not find any Visual Studio installation`

**السبب**: better-sqlite3 يحتاج Visual Studio Build Tools لإعادة البناء.

**الحل**:
- إما تثبيت Visual Studio Build Tools
- أو استخدام prebuilt binaries (موجودة بالفعل في v11.8.1)

**الحل السريع**: تجاهل الخطأ، المكتبة تعمل بالـ prebuilts.

### 2. `Error: Database is not initialized`

**السبب**: محاولة استخدام `database.connection` قبل `initialize()`.

**الحل**:
```javascript
// ❌ خطأ
const db = database.connection;

// ✅ صحيح
database.initialize();
const db = database.connection;
```

### 3. `Error: FOREIGN KEY constraint failed`

**السبب**: محاولة إدراج بيانات تشير إلى سجل غير موجود.

**الحل**: تحقق من وجود السجلات المرتبطة أولاً.

```javascript
// تحقق من وجود الفاكس الأصلي قبل إنشاء فاكس مفلتر
const originalFax = db.prepare(
  'SELECT id FROM original_faxes WHERE id = ?'
).get(originalFaxId);

if (!originalFax) {
  throw new Error('Original fax not found');
}
```

### 4. `Error: UNIQUE constraint failed`

**السبب**: محاولة إدراج قيمة مكررة في عمود UNIQUE.

**الحل**: استخدم `INSERT OR IGNORE` أو تحقق من وجود السجل أولاً.

```javascript
// استخدم OR IGNORE
db.prepare(`
  INSERT OR IGNORE INTO lists (id, name, is_default, is_system) 
  VALUES (1, 'المفضلة', 1, 1)
`).run();
```

### 5. قاعدة البيانات "مقفلة" (Database locked)

**السبب**: عملية أخرى تستخدم قاعدة البيانات.

**الحل**: 
- تأكد من إغلاق DB Browser
- تأكد من عدم وجود عمليات Electron متعددة
- WAL mode يجب أن يحل هذه المشكلة تلقائيًا

---

## الخطوات التالية

### المرحلة الحالية: Files Management ⚠️

**الأولوية القصوى**: إدارة الملفات

1. إنشاء Files Repository
2. إنشاء Files Controller
3. إنشاء Files IPC Handlers
4. وظائف:
   - رفع ملف جديد
   - استنساخ ملف
   - نقل ملف إلى مجلد
   - حذف ملف (مع التحقق من العلاقات)
   - فتح ملف
   - تصدير ملف

### المراحل القادمة

1. **Faxes Management**
   - رفع فاكسات أصلية
   - فلترة الفاكسات
   - إنشاء ردود
   
2. **Archive Management**
   - إدارة التصنيفات والمجلدات
   - نقل الملفات بين المجلدات
   
3. **Reminders & Tasks**
   - إنشاء تذكيرات
   - ربط التذكيرات بالفاكسات
   - إدارة المهام

---

## المصادر

- [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md) - توثيق الجداول الكامل
- [FILES_MANAGEMENT.md](./FILES_MANAGEMENT.md) - دليل إدارة الملفات
- [better-sqlite3 Docs](https://github.com/WiseLibs/better-sqlite3/blob/master/docs/api.md)
- [SQLite Documentation](https://www.sqlite.org/docs.html)

---

## الملخص

✅ **قاعدة البيانات جاهزة وتعمل بشكل كامل**

- 15 جدول تم إنشاؤها
- 19 index تم إنشاؤها
- Foreign Keys مفعلة ومُختبرة
- Settings Management System جاهز
- اختبارات شاملة تمر بنجاح

🚀 **الخطوة التالية**: Files Management
