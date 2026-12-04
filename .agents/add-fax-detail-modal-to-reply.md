# إضافة modal تفاصيل الفاكس إلى modal تفاصيل الرد

## الميزة المضافة

عند الضغط على "الفاكس المرتبط" في modal تفاصيل الرد، يتم فتح modal تفاصيل الفاكس.

---

## التغييرات المطبقة

### 1. ✅ إضافة Import

```javascript
import FaxDetailModal from './FaxDetailModal';
```

### 2. ✅ إضافة State

```javascript
// إدارة مودال تفاصيل الفاكس
const [showFaxDetailModal, setShowFaxDetailModal] = useState(false);
```

### 3. ✅ تحديث handleViewFax

**قبل:**
```javascript
const handleViewFax = () => {
    console.log('View related fax:', reply.filtered_fax_id);
    // يمكن فتح مودال تفاصيل الفاكس هنا
};
```

**بعد:**
```javascript
const handleViewFax = () => {
    console.log('View related fax:', reply.filtered_fax_id);
    setShowFaxDetailModal(true);
};

const handleCloseFaxModal = () => {
    setShowFaxDetailModal(false);
};
```

### 4. ✅ إضافة Modal Component

```javascript
{/* مودال تفاصيل الفاكس */}
{showFaxDetailModal && fax && (
    <FaxDetailModal
        isOpen={showFaxDetailModal}
        onClose={handleCloseFaxModal}
        faxId={reply.filtered_fax_id}
    />
)}
```

---

## سير العمل

```
المستخدم يفتح modal تفاصيل الرد
   ↓
يضغط على "الفاكس المرتبط"
   ↓
handleViewFax() يُستدعى
   ↓
setShowFaxDetailModal(true)
   ↓
يظهر FaxDetailModal
   ↓
يتم تمرير reply.filtered_fax_id
   ↓
FaxDetailModal يجلب بيانات الفاكس ويعرضها
```

---

## الملفات المعدلة

✅ `src/components/faxes/ReplyDetailModal.jsx`
- إضافة import لـ FaxDetailModal
- إضافة state management
- تحديث handleViewFax
- إضافة FaxDetailModal component

---

## الاختبار

### ✅ السيناريو 1: فتح تفاصيل الفاكس
1. فتح modal تفاصيل رد
2. الضغط على "الفاكس المرتبط"
3. **النتيجة المتوقعة:** 
   - يفتح modal تفاصيل الفاكس ✅
   - يعرض معلومات الفاكس الكاملة ✅

### ✅ السيناريو 2: إغلاق modals متعددة
1. فتح modal تفاصيل رد
2. فتح modal تفاصيل الفاكس
3. إغلاق modal الفاكس
4. **النتيجة المتوقعة:** 
   - يغلق modal الفاكس ✅
   - modal الرد يبقى مفتوحاً ✅

### ✅ السيناريو 3: فتح القالب والفاكس معاً
1. فتح modal تفاصيل رد
2. فتح modal تفاصيل الفاكس
3. إغلاق modal الفاكس
4. فتح modal تفاصيل القالب
5. **النتيجة المتوقعة:** 
   - كل modal يعمل بشكل مستقل ✅
   - لا تداخل أو مشاكل ✅

---

## الميزات المتاحة الآن

في modal تفاصيل الرد:
- ✅ **الفاكس المرتبط** - يفتح modal تفاصيل الفاكس
- ✅ **القالب المستخدم** - يفتح modal تفاصيل القالب
- ✅ **المرفقات الإضافية** - عرض وإضافة وحذف
- ✅ **الملاحظات** - إضافة وتعديل وحذف
- ✅ **تغيير الحالة** - مسودة / قيد العمل / مكتمل
- ✅ **فتح الملف** - فتح ملف الرد
- ✅ **طباعة** - طباعة الرد
- ✅ **حذف** - حذف الرد

---

**التاريخ:** 2025
**الحالة:** ✅ مكتمل
