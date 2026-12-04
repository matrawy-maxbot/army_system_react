# إصلاح مشكلة عدم ظهور الصفحات في مودال فلترة الفاكس

## المشكلة

عند فتح مودال فلترة صفحات الفاكس الأصلي، كانت الصفحات لا تظهر سواء كان الفاكس PDF أو صور.

## السبب

كان هناك سببان رئيسيان:

### 1. مشكلة في `FilterFaxModal.jsx`

الكود كان يتجاهل البيانات الموجودة في `appState.faxPages` ويقوم بإنشاء صفحات جديدة بـ placeholder images:

```javascript
// الكود القديم - كان يتجاهل البيانات الموجودة
const pages = [];
for (let i = 0; i < countResult.data.pageCount; i++) {
    pages.push({
        id: `page-${i}`,
        pageIndex: i,
        pageNumber: i + 1,
        thumbnailUrl: `https://via.placeholder.com/200x280/e8eaed/1a202c?text=صفحة+${i+1}`,
        // ...
    });
}
```

### 2. مشكلة في `App.jsx`

عند رفع الصور، كان يتم حفظ `preview` URLs الموقتة (blob URLs) في `appState.faxPages`:

```javascript
// الكود القديم - blob URLs موقتة
thumbnailUrl: img.preview,
```

هذه الـ blob URLs تُنشأ باستخدام `URL.createObjectURL()` وتُحذف عند:
- إغلاق المودال
- إعادة تحميل الصفحة
- تنظيف الذاكرة

## الحل

### 1. إصلاح `FilterFaxModal.jsx`

تم تعديل الكود ليستخدم البيانات الموجودة في `appState.faxPages` أولاً:

```javascript
// الكود الجديد - يستخدم البيانات الموجودة
const loadOriginalFaxData = async () => {
    try {
        // استخدم appState أولاً إذا كان متاحاً
        if (appState.originalFax && appState.faxPages) {
            setOriginalFax(appState.originalFax);
            setPageCount(appState.faxPages.length);
            
            // استخدم الصفحات الموجودة مع إضافة pageNumber
            const pages = appState.faxPages.map((page, index) => ({
                ...page,
                pageNumber: index + 1,
                assignedFaxId: null,
                isStandalone: false
            }));
            
            setLocalPages(pages);
            setTempFaxes([]);
            return;
        }

        // إذا لم يكن متاحاً، استخدم API
        // ...
    } catch (error) {
        console.error('Failed to load original fax data:', error);
    }
};
```

### 2. إصلاح `App.jsx`

تم تحويل الصور إلى Base64 قبل حفظها في الـ state:

```javascript
// إضافة دالة مساعدة لتحويل blob URL إلى base64
const blobUrlToBase64 = (blobUrl) => {
    return new Promise((resolve, reject) => {
        fetch(blobUrl)
            .then(res => res.blob())
            .then(blob => {
                const reader = new FileReader();
                reader.onloadend = () => resolve(reader.result);
                reader.onerror = reject;
                reader.readAsDataURL(blob);
            })
            .catch(reject);
    });
};

// استخدام الدالة عند رفع الصور
const imageBase64Array = await Promise.all(
    allImages.map(img => blobUrlToBase64(img.preview))
);

// حفظ base64 بدلاً من blob URL
faxPages.push({
    id: `page-${Date.now()}-${currentPageIndex}`,
    pageIndex: currentPageIndex,
    thumbnailUrl: imageBase64Array[i], // ✅ base64 دائم
    assignedFaxId: null,
    isStandalone: false,
    sourceType: 'image',
    sourceName: allImages[i].name
});
```

## الفوائد

### 1. الصور تظهر الآن بشكل صحيح
- عند رفع صور، يتم عرضها في مودال الفلترة
- عند رفع PDF، يتم استخدام البيانات الموجودة أو placeholder حتى يتم تطوير API استخراج الصور

### 2. البيانات دائمة
- Base64 يتم حفظه في localStorage/database
- الصور تبقى متاحة حتى بعد:
  - إغلاق المودال
  - إعادة تحميل الصفحة
  - إعادة تشغيل التطبيق

### 3. تجربة مستخدم أفضل
- المستخدم يرى الصور الفعلية التي رفعها
- لا حاجة لإعادة رفع الصور
- يمكن فلترة الصفحات بشكل بصري

## الملفات المُعدلة

1. `src/components/faxes/FilterFaxModal.jsx`
   - إصلاح دالة `loadOriginalFaxData` لاستخدام `appState.faxPages`
   - حذف دالة `loadFromAppState` غير المستخدمة

2. `src/App.jsx`
   - إضافة دالة `blobUrlToBase64` لتحويل blob URLs إلى base64
   - تعديل `handleUpload` لاستخدام base64 بدلاً من blob URLs

## ملاحظات للمستقبل

### للصور
✅ تم الحل - الصور تُحفظ كـ base64 وتظهر بشكل صحيح

### لملفات PDF
⚠️ يحتاج تطوير - حالياً يستخدم placeholder images
- يجب تطوير API لاستخراج صور الصفحات من PDF
- يمكن استخدام مكتبة مثل `pdf.js` أو `pdf-lib`
- يجب إنشاء thumbnails للصفحات وحفظها

## الاختبار

للتأكد من أن الإصلاح يعمل:

1. افتح التطبيق
2. اذهب إلى الصفحة الرئيسية
3. ارفع فاكس أصلي (صور)
4. اضغط على زر "فلترة الصفحات"
5. يجب أن تظهر جميع الصور في المودال

## التاريخ

- **تاريخ الإصلاح**: 2024
- **المُصلح**: Kiro AI Assistant
