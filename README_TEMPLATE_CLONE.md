# ميزة استنساخ القوالب - دليل سريع
# Template Clone Feature - Quick Guide

> تم إضافة وظيفة استنساخ القالب تلقائياً عند استخدامه، مع حفظ النسخ في مجلد منظم حسب التاريخ.

---

## 🎯 الهدف

عندما يستخدم المستخدم قالباً لإنشاء مستند جديد، يتم تلقائياً:
1. إنشاء نسخة من ملف القالب
2. حفظها في مجلد منظم حسب التاريخ
3. الحفاظ على القالب الأصلي دون تعديل

---

## 📂 المسار

```
storage/copies/[السنة]/[الشهر]/[اليوم]/[اسم_الملف]
```

**أمثلة:**
```
storage/copies/2024/12/15/رد_رسمي.docx
storage/copies/2024/12/15/رد_رسمي (1).docx
storage/copies/2024/12/16/خطاب_إداري.docx
```

---

## 🚀 الاستخدام

### من واجهة المستخدم

1. اذهب إلى **الفاكسات** → **إنشاء رد**
2. اختر قالباً من القائمة
3. اضغط على **معاينة** (أيقونة العين 👁️)
4. اضغط على **استخدام القالب ↗**
5. انتظر رسالة "جاري الاستنساخ..."
6. تم! الملف المنسوخ جاهز للاستخدام

### من الكود

```javascript
import { useTemplates } from '../context/TemplatesContext';

function MyComponent() {
  const { cloneTemplate } = useTemplates();

  const handleUse = async (templateId) => {
    const result = await cloneTemplate(templateId);
    
    if (result.success) {
      console.log('File cloned to:', result.data.clonedFile.stored_path);
      // استخدم الملف المنسوخ
      openFile(result.data.clonedFile);
    } else {
      console.error('Clone failed:', result.error);
    }
  };

  return <button onClick={() => handleUse(1)}>Use Template</button>;
}
```

---

## 🔧 التثبيت

> الميزة مدمجة بالفعل! لا حاجة لأي تثبيت إضافي.

### التحقق من التشغيل

1. تأكد من وجود الملفات المحدثة:
   - ✅ `server/routes/templatesRoutes.js`
   - ✅ `src/shared/controllers/templatesController.js`
   - ✅ `src/services/templatesAPI.js`
   - ✅ `src/context/TemplatesContext.jsx`
   - ✅ `src/components/faxes/SelectTemplateModal.jsx`
   - ✅ `src/components/templates/TemplateDetailModal.jsx`
   - ✅ `src/main/ipc/templatesIpc.js`

2. أعد تشغيل السيرفر:
   ```bash
   npm run dev
   ```

3. جرب الميزة من الواجهة

---

## 📚 الوثائق الكاملة

- **[TEMPLATE_CLONE_FEATURE.md](./TEMPLATE_CLONE_FEATURE.md)** - توثيق تقني مفصل
- **[docs/template-clone-usage.md](./docs/template-clone-usage.md)** - دليل المستخدم الشامل
- **[examples/template-clone-example.js](./examples/template-clone-example.js)** - أمثلة على الاستخدام
- **[TEST_CHECKLIST.md](./TEST_CHECKLIST.md)** - قائمة الاختبارات
- **[CHANGES_SUMMARY.md](./CHANGES_SUMMARY.md)** - ملخص التعديلات

---

## ✨ الميزات

- ✅ **استنساخ تلقائي** عند استخدام القالب
- ✅ **تنظيم بالتاريخ** (سنة/شهر/يوم)
- ✅ **تجنب التضارب** (إضافة رقم تلقائياً)
- ✅ **واجهة واضحة** مع رسائل تحميل
- ✅ **دعم كامل** (Dev + Production)
- ✅ **معالجة أخطاء** شاملة

---

## 🔄 API

### HTTP Endpoint (Dev Mode)
```
POST /api/templates/:id/clone
```

**Response:**
```json
{
  "success": true,
  "data": {
    "template": {
      "id": 1,
      "name": "Template Name"
    },
    "clonedFile": {
      "id": 42,
      "name": "Template Name",
      "stored_path": "storage/copies/2024/12/15/template-name.docx",
      "size_bytes": 15234,
      "created_at": "2024-12-15T10:30:00.000Z"
    }
  }
}
```

### Electron IPC (Production Mode)
```javascript
// استدعاء من renderer process
const result = await window.electron.ipcRenderer.invoke('templates:clone', templateId);
```

---

## 🧪 الاختبار

### اختبار سريع
```bash
# 1. شغل السيرفر
npm run dev

# 2. افتح التطبيق في المتصفح
# http://localhost:5173

# 3. جرب الميزة:
# - اذهب للفاكسات → إنشاء رد
# - اختر قالب → معاينة → استخدام القالب
# - تحقق من console.log
# - تحقق من المجلد: storage/copies/[year]/[month]/[day]/
```

### اختبار شامل
راجع [TEST_CHECKLIST.md](./TEST_CHECKLIST.md) للقائمة الكاملة.

---

## ⚠️ ملاحظات مهمة

### 1. الصلاحيات
تأكد من وجود صلاحيات الكتابة على مجلد `storage/copies/`

### 2. المساحة
مع الوقت، قد يزداد حجم المجلد. يُنصح بأرشفة الملفات القديمة دورياً.

### 3. الأداء
- ملفات صغيرة (< 1 MB): فورية
- ملفات متوسطة (1-10 MB): 1-3 ثواني
- ملفات كبيرة (> 10 MB): قد تستغرق أكثر

### 4. التوافق
- ✅ Windows
- ✅ Linux
- ✅ macOS
- ✅ Dev Mode (HTTP)
- ✅ Production (Electron)

---

## 🐛 استكشاف الأخطاء

### المشكلة: "فشل استنساخ القالب"
**الحل:**
```bash
# 1. تحقق من وجود القالب
# في قاعدة البيانات وعلى القرص

# 2. تحقق من الصلاحيات
chmod -R 755 storage/copies/

# 3. تحقق من المساحة المتاحة
df -h
```

### المشكلة: "Template not found"
**الحل:**
1. تأكد من أن القالب موجود في قاعدة البيانات
2. تحقق من جدول `templates`
3. أعد إنشاء القالب إذا لزم الأمر

### المشكلة: عملية بطيئة
**الحل:**
1. تحقق من حجم الملف
2. تحقق من سرعة القرص
3. تحقق من برامج antivirus

راجع [docs/template-clone-usage.md](./docs/template-clone-usage.md) للمزيد.

---

## 📊 الإحصائيات

| المقياس | القيمة |
|---------|--------|
| عدد الملفات المعدلة | 7 |
| عدد الوظائف الجديدة | 4 |
| عدد الـ endpoints | 1 |
| عدد الـ IPC handlers | 1 |
| أسطر الكود المضافة | ~200 |

---

## 🤝 المساهمة

إذا وجدت مشكلة أو لديك اقتراح:
1. افتح issue في GitHub
2. أو تواصل مع الفريق
3. أو قدم Pull Request

---

## 📄 الترخيص

هذه الميزة جزء من مشروع Army System وتتبع نفس الترخيص.

---

## 📞 الدعم

**البريد الإلكتروني:** support@example.com  
**GitHub Issues:** [رابط المشروع]  
**التوثيق:** [docs/](./docs/)

---

## 🎉 شكراً!

تم تطوير هذه الميزة لتحسين تجربة المستخدم وتسهيل إدارة الملفات.

**Happy Coding! 🚀**
