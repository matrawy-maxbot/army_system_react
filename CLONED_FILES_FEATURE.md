# ميزة عرض الملفات المستنسخة في الصفحة الرئيسية

## ✅ تم الإنجاز

تم إضافة قسم "الملفات المستنسخة" في الصفحة الرئيسية يعرض جميع الملفات الموجودة في مجلد `copies`.

---

## 🎯 الهدف

عرض جميع الملفات المستنسخة (من القوالب أو الأرشيف) في الصفحة الرئيسية، أي أي ملف مساره يحتوي على `copies`.

---

## 🔧 التعديلات المنفذة

### 1. Backend

#### أ) `src/shared/controllers/filesController.js`
- ✅ إضافة دالة `getClonedFiles()`
- تقوم بجلب جميع الملفات التي مسارها يحتوي على `copies`
- ترتيبها حسب تاريخ الإنشاء (الأحدث أولاً)

```javascript
async getClonedFiles() {
  const files = this.repository.getAll();
  const clonedFiles = files.filter(file => 
    file.stored_path && file.stored_path.includes('copies')
  );
  clonedFiles.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  return { success: true, data: clonedFiles };
}
```

#### ب) `server/routes/filesRoutes.js`
- ✅ إضافة endpoint: `GET /api/files/cloned/all`
- يرجع جميع الملفات المستنسخة

#### ج) `src/main/ipc/filesIpc.js`
- ✅ إضافة IPC handler: `files:getClonedFiles`
- دعم Electron في وضع الإنتاج

### 2. Frontend

#### أ) `src/services/filesAPI.js`
- ✅ إضافة دالة `getClonedFiles()`
- تدعم HTTP (Dev) و IPC (Production)

```javascript
async getClonedFiles() {
  const mode = this.detectMode();
  if (mode === 'ipc') {
    return await window.api.files.getClonedFiles();
  } else {
    return await this.httpRequest('/files/cloned/all');
  }
}
```

#### ب) `src/context/MainPageContext.jsx`
- ✅ إضافة state: `clonedFiles`
- ✅ إضافة دالة: `fetchClonedFiles()`
- ✅ تحديث `fetchAllData()` لجلب الملفات المستنسخة
- ✅ إضافة `clonedFiles` و `fetchClonedFiles` في value

#### ج) `src/components/main/ClonedFilesSection.jsx` (جديد)
- ✅ مكون جديد لعرض الملفات المستنسخة
- يعرض:
  - اسم الملف
  - نوع الملف (امتداد)
  - حجم الملف
  - تاريخ الإنشاء
  - رابط للملف المصدر (source_file_id)
- وظائف:
  - فتح الملف (في Electron)
  - فتح مجلد الملف

#### د) `src/components/main/ClonedFilesSection.css` (جديد)
- ✅ تصميم كامل للقسم
- Grid layout responsive
- Hover effects
- Empty state
- Loading state

#### هـ) `src/pages/MainPage.jsx`
- ✅ إضافة import: `ClonedFilesSection`
- ✅ إضافة المكون في الصفحة قبل نهاية main

---

## 📂 مثال على الملفات المعروضة

الملفات التي مسارها يحتوي على `copies` سيتم عرضها:

```
storage/copies/2026/12/02/1234 - نسخة.jpeg
storage/copies/2026/12/03/الشكل الاساسي.docx
storage/copies/2026/12/03/رد رسمي.docx
```

---

## 🎨 مظهر القسم

### البطاقة تحتوي على:
- 📄 **أيقونة الملف**: حسب النوع (PDF, Word, صورة، إلخ)
- 🏷️ **وسم "نسخة"**: يظهر أن الملف منسوخ
- 📝 **اسم الملف**: اسم كامل مع ellipsis
- 📊 **معلومات الملف**: 
  - نوع الملف (DOCX, PDF, JPG)
  - حجم الملف (KB/MB)
  - تاريخ الإنشاء
- 🔗 **رابط المصدر**: "منسوخ من #13"
- 📁 **زر فتح المجلد**: يظهر عند hover

### حالات خاصة:
- **Empty State**: عندما لا توجد ملفات مستنسخة
- **Loading State**: أثناء التحميل

---

## 🧪 للتجربة

```bash
npm run dev
```

### الخطوات:
1. ✅ افتح الصفحة الرئيسية
2. ✅ انتقل لصفحة القوالب
3. ✅ اضغط على "استخدام القالب" لأي قالب
4. ✅ ارجع للصفحة الرئيسية
5. ✅ ستجد الملف المنسوخ في قسم "الملفات المستنسخة"!

أو:

1. ✅ اذهب للأرشيف
2. ✅ استنسخ أي ملف
3. ✅ ارجع للصفحة الرئيسية
4. ✅ سترى الملف في القسم!

---

## 📊 معلومات الملف المعروضة

```javascript
{
  id: 12,
  name: "1234 - نسخة",
  stored_path: "C:\\...\\storage\\copies\\2026\\12\\02\\0fbf4f893058f02463fe448104d38df9.jpeg",
  extension: ".jpeg",
  size_bytes: 97801,
  source_file_id: 8,
  created_at: "2026-12-02 16:03:54"
}
```

---

## 🔄 التحديث التلقائي

عند:
- استنساخ قالب
- استنساخ ملف من الأرشيف

يمكنك:
1. إعادة تحميل الصفحة
2. أو استدعاء `fetchClonedFiles()` يدوياً

```javascript
const { fetchClonedFiles } = useMainPage();

// بعد الاستنساخ
await fetchClonedFiles();
```

---

## 🎯 الميزات

### ✅ ما تم تنفيذه:
- عرض جميع الملفات المستنسخة
- معلومات كاملة عن كل ملف
- رابط للملف المصدر
- فتح الملف (في Electron)
- فتح مجلد الملف
- تصميم responsive
- Empty state
- Loading state

### 🔮 تحسينات مستقبلية:
- [ ] تصفية حسب نوع الملف
- [ ] بحث في الملفات المستنسخة
- [ ] حذف ملف منسوخ
- [ ] إعادة تسمية ملف منسوخ
- [ ] تجميع حسب التاريخ
- [ ] إحصائيات (إجمالي الحجم، عدد الملفات)

---

## 📁 الملفات الجديدة

1. ✅ `src/components/main/ClonedFilesSection.jsx`
2. ✅ `src/components/main/ClonedFilesSection.css`

## 📝 الملفات المعدلة

1. ✅ `src/shared/controllers/filesController.js`
2. ✅ `server/routes/filesRoutes.js`
3. ✅ `src/main/ipc/filesIpc.js`
4. ✅ `src/services/filesAPI.js`
5. ✅ `src/context/MainPageContext.jsx`
6. ✅ `src/pages/MainPage.jsx`

---

**الميزة جاهزة! جربها الآن! 🎉**
