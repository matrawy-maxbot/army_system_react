# Quick Start Guide

## 🚀 تشغيل Development Server

### 1. تثبيت Dependencies (إن لم يتم بعد)

```bash
npm install
```

### 2. تشغيل السيرفر

```bash
# تشغيل Express server فقط (port 3001)
npm run server

# تشغيل Server + Vite dev server معاً
npm run dev:full
```

### 3. اختبار APIs

#### في المتصفح:
```
http://localhost:3001/health
http://localhost:3001/api/settings
http://localhost:3001/api/files
http://localhost:3001/api/original-faxes
```

#### باستخدام cURL:
```bash
# Health check
curl http://localhost:3001/health

# Get all settings
curl http://localhost:3001/api/settings

# Upload file
curl -X POST http://localhost:3001/api/files/upload -F "file=@document.pdf"

# Upload original fax
curl -X POST http://localhost:3001/api/original-faxes/upload \
  -F "file=@fax.pdf" \
  -F "uploaded_at=2024-01-15T10:00:00Z"
```

#### باستخدام Test Script:
```bash
# تأكد من تشغيل السيرفر أولاً
npm run server

# في terminal آخر
node test-api-endpoints.js
```

---

## 🧪 تشغيل الاختبارات

```bash
# اختبار قاعدة البيانات
npm run test:db

# اختبار نظام Files
npm run test:files

# اختبار API endpoints (السيرفر يجب أن يكون يعمل)
node test-api-endpoints.js
```

---

## 📁 موقع قاعدة البيانات

```
C:\Users\<username>\AppData\Roaming\army-system-electron\database\application.db
```

---

## 📋 الأنظمة الجاهزة

### 1. ⚙️ Settings Management
- ✅ 7 REST endpoints
- ✅ 8 IPC handlers
- ✅ Auto-initialization of default settings

### 2. 📁 Files Management  
- ✅ 14 REST endpoints
- ✅ 16 IPC handlers
- ✅ File upload/download
- ✅ PDF page extraction
- ✅ Clone support
- ✅ Pin/Unpin files

### 3. 📠 Original Faxes Management
- ✅ 18 REST endpoints
- ✅ 18 IPC handlers
- ✅ PDF-only upload
- ✅ Date-based organization
- ✅ Statistics & dependencies

---

## 🔗 الوثائق الكاملة

- **[BACKEND_API_COMPLETE.md](docs/BACKEND_API_COMPLETE.md)** - ملخص شامل للBackend
- **[API_TESTING_GUIDE.md](docs/API_TESTING_GUIDE.md)** - دليل اختبار API
- **[PROJECT_STATUS.md](PROJECT_STATUS.md)** - حالة المشروع الكاملة
- **[DATABASE_SCHEMA.md](docs/DATABASE_SCHEMA.md)** - تفاصيل قاعدة البيانات

---

## 📊 ملخص الProgress

**مكتمل:**
- ✅ Database (15 tables, 19 indexes)
- ✅ Settings Management
- ✅ Files Management
- ✅ Original Faxes Management
- ✅ Express Development Server
- ✅ Electron IPC Integration

**قادم:**
- ⏳ Filtered Faxes Management
- ⏳ Replies Management
- ⏳ Templates Management
- ⏳ Lists Management
- ⏳ Reminders Management
- ⏳ Tasks Management

**Progress:** 40% من Backend (3/15 نظام فرعي)

---

## 💡 أمثلة سريعة

### رفع ملف عادي
```bash
curl -X POST http://localhost:3001/api/files/upload \
  -F "file=@C:\path\to\document.pdf"
```

### رفع فاكس أصلي
```bash
curl -X POST http://localhost:3001/api/original-faxes/upload \
  -F "file=@C:\path\to\fax.pdf" \
  -F "uploaded_at=2024-01-15T10:00:00Z"
```

### استرجاع كل الإعدادات
```bash
curl http://localhost:3001/api/settings
```

### استرجاع تواريخ الفاكسات
```bash
curl http://localhost:3001/api/original-faxes/dates
```

### استرجاع فاكسات بتاريخ معين
```bash
curl "http://localhost:3001/api/original-faxes/by-date?date=2024-01-15"
```

---

## ⚠️ ملاحظات مهمة

1. **Port 3001** - تأكد من أن المنفذ غير مستخدم
2. **PDF Only** - Original Faxes يقبل PDF فقط
3. **Files** - يقبل أي نوع ملف
4. **Database** - يتم إنشاؤه تلقائياً في AppData
5. **CORS** - مفعل للتطوير

---

## 🆘 حل المشاكل

### السيرفر لا يعمل
```bash
# تحقق من المنفذ
netstat -ano | findstr :3001

# أوقف العملية
taskkill /PID <PID> /F

# شغل السيرفر من جديد
npm run server
```

### Database locked
```bash
# أغلق جميع الاتصالات
# احذف .db-shm و .db-wal
# شغل السيرفر من جديد
```

### رفع ملف يفشل
- تأكد من وجود الملف
- تأكد من أن الملف PDF (للفاكسات)
- تحقق من المساحة المتاحة
- تحقق من صلاحيات المجلد

---

**آخر تحديث:** 2024  
**الحالة:** ✅ جاهز للاختبار
