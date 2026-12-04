# إصلاح مشكلة مسار القالب

## 🐛 المشكلة

عند الضغط على "استخدام القالب"، كانت تظهر رسالة خطأ:
```
فشل استنساخ القالب: Source file not found on disk
```

## 🔍 السبب

القالب `id=1` ("الشكل الاساسي") كان مرتبطًا بـ `file_id=13`، وسجل الملف في قاعدة البيانات كان يشير إلى مسار خاطئ:

**المسار المسجل (خاطئ):**
```
C:\Users\moham\OneDrive\Desktop\army_system_react\storage\2026\12\2b88e7c67b26bebd722716939b2b2195.docx
```

**المسار الفعلي (صحيح):**
```
C:\Users\moham\OneDrive\Desktop\army_system_react\storage\templates\2b88e7c67b26bebd722716939b2b2195.docx
```

الملف موجود في مجلد `templates/` وليس في `2026/12/`!

## ✅ الحل

تم تحديث سجل الملف في قاعدة البيانات:

```sql
UPDATE files 
SET stored_path = 'C:\Users\moham\OneDrive\Desktop\army_system_react\storage\templates\2b88e7c67b26bebd722716939b2b2195.docx'
WHERE id = 13;
```

## 📍 قاعدة البيانات المستخدمة

السيرفر يستخدم قاعدة البيانات الموجودة في:
```
C:\Users\moham\AppData\Roaming\army-system-electron\database\application.db
```

وليس `army_system.db` في مجلد المشروع.

## 🧪 للتأكد من الإصلاح

```bash
npm run dev
```

ثم:
1. اذهب إلى صفحة **القوالب**
2. اضغط على قالب "الشكل الاساسي"
3. اضغط **"استخدام القالب ↗"**
4. **يجب أن يعمل الآن!** ✅

## 📂 النتيجة المتوقعة

عند نجاح العملية:
1. ✅ يتم استنساخ الملف
2. ✅ يحفظ في: `storage/copies/2026/12/03/`
3. ✅ تظهر رسالة نجاح
4. ✅ console.log يطبع المسار الكامل

---

## 🔧 ملاحظة مهمة للمستقبل

عند إضافة قالب جديد، يجب أن:
1. يتم رفع الملف أولاً
2. يتم نقله إلى `storage/templates/`
3. يتم حفظ المسار الصحيح في قاعدة البيانات

الكود الموجود في `templatesController.createTemplate()` يفعل ذلك تلقائياً عبر:
```javascript
await this.filesController.moveFileToTemplatesFolder(fileId);
```

لكن يبدو أن هذا القالب تم إضافته يدوياً أو قبل تطبيق هذه الوظيفة.

---

**تم الإصلاح! جرب الآن! 🚀**
