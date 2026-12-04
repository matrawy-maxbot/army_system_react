# 🧪 دليل الاختبار - Testing Guide

## 📌 نظرة عامة

هذا الدليل يشرح كيفية اختبار التكامل الكامل لنظام القوائم (Lists) بعد تنفيذ Backend.

---

## ✅ المتطلبات الأولية

### Frontend (تم ✅)
- ✅ `listsAPI.js` - موجود
- ✅ `MainPageContext` - محدّث
- ✅ `FaxGrid` - محدّث
- ✅ `App.jsx` - محدّث
- ✅ Build - يعمل بدون أخطاء

### Backend (مطلوب ⏳)
- ⏳ HTTP API endpoints
- ⏳ Electron IPC handlers
- ⏳ Database tables
- ⏳ Database migrations

---

## 🔧 إعداد البيئة

### 1. Dev Mode (HTTP)

#### Backend Server
```bash
# في terminal منفصل
cd backend
npm install
npm run server
# يجب أن يعمل على http://localhost:3001
```

#### Frontend
```bash
npm start
# يعمل على http://localhost:5173
```

---

### 2. Production Mode (Electron)

#### Build & Run
```bash
npm run build
npm run electron
```

---

## 🧪 سيناريوهات الاختبار

### 1. اختبار تحميل القوائم

#### الخطوات:
1. افتح التطبيق
2. افتح Console (F12)
3. ابحث عن: `✅ API connected`

#### النتيجة المتوقعة:
```
✅ API connected: http mode
✅ Lists loaded: X items
```

#### في حالة الخطأ:
```
❌ API connection failed: Failed to fetch lists
```

**الحل:**
- تأكد من تشغيل Backend Server
- تأكد من تنفيذ `GET /api/lists` endpoint
- تحقق من Console للأخطاء

---

### 2. اختبار التحقق من القوائم

#### الخطوات:
1. افتح الصفحة الرئيسية
2. ابحث عن أيقونة النجمة ⭐ على بطاقة الفاكس
3. إذا كان الفاكس في قائمة، النجمة ملونة 🌟
4. إذا لم يكن في قائمة، النجمة فارغة ⭐

#### النتيجة المتوقعة:
- ✅ النجمة ملونة للفاكسات الموجودة في القوائم
- ✅ النجمة فارغة للفاكسات غير الموجودة

#### الكود المسؤول:
```jsx
// FaxCard.jsx
{isInList && (
    <button className="fax-favorite-btn-fixed in-list">
        {/* نجمة ملونة */}
    </button>
)}
```

---

### 3. اختبار إضافة فاكس إلى قائمة

#### الخطوات:
1. اضغط على أيقونة النجمة ⭐
2. يجب أن تفتح نافذة "إضافة إلى القوائم"
3. اختر قائمة
4. اضغط "إضافة"

#### النتيجة المتوقعة:
```
✅ تم إضافة الفاكس إلى القائمة
✅ النجمة أصبحت ملونة 🌟
✅ القائمة تحتوي على الفاكس الجديد
```

#### API Calls:
```javascript
// 1. إضافة عنصر
POST /api/lists/:listId/items
Body: {
    type: 'fax',
    itemId: 123,
    name: 'فاكس 1'
}

// 2. تحديث القوائم
GET /api/lists
```

---

### 4. اختبار حذف فاكس من قائمة

#### الخطوات:
1. افتح قائمة تحتوي على فاكس
2. اضغط على "حذف" بجانب الفاكس
3. أكّد الحذف

#### النتيجة المتوقعة:
```
✅ تم حذف الفاكس من القائمة
✅ النجمة أصبحت فارغة ⭐
✅ القائمة لا تحتوي على الفاكس
```

#### API Calls:
```javascript
// 1. حذف عنصر
DELETE /api/lists/:listId/items/:itemId

// 2. تحديث القوائم
GET /api/lists
```

---

### 5. اختبار FaxGrid

#### الخطوات:
1. افتح الصفحة الرئيسية
2. تأكد من وجود فاكسات مفلترة
3. كل فاكس يجب أن يظهر isInList بشكل صحيح

#### النتيجة المتوقعة:
```jsx
<FaxCard
    key={fax.id}
    fax={fax}
    isInList={true/false}  // ✅ حسب وجود الفاكس في القوائم
/>
```

#### Console Output:
```
FaxGrid rendered: 5 faxes
Fax 1: isInList = true
Fax 2: isInList = false
Fax 3: isInList = true
...
```

---

### 6. اختبار FaxDetailModal

#### الخطوات:
1. اضغط على بطاقة فاكس
2. يجب أن تفتح نافذة التفاصيل
3. أيقونة النجمة يجب أن تظهر الحالة الصحيحة

#### النتيجة المتوقعة:
```jsx
<FaxDetailModal
    isOpen={true}
    faxId={123}
    isInList={true}  // ✅ حسب checkIfInList(123, 'fax')
/>
```

---

### 7. اختبار الفاكس الأصلي (Original Fax)

#### الخطوات:
1. ارفع فاكس أصلي
2. اضغط على النجمة بجانبه
3. يجب أن تفتح نافذة "إضافة إلى القوائم"

#### النتيجة المتوقعة:
```javascript
// App.jsx
checkIfInList(originalFaxId, 'originalFax')  // ✅ يعمل
```

---

## 🔍 أدوات التشخيص

### 1. Console Logs

#### في MainPageContext:
```javascript
// عند تحميل القوائم
console.log('✅ Lists loaded:', lists.length);

// عند التحقق
console.log('checkIfInList:', itemId, itemType, result);
```

#### في FaxGrid:
```javascript
// عند رسم الفاكسات
console.log('FaxCard:', fax.id, 'isInList:', isInList);
```

---

### 2. Network Tab

افتح DevTools → Network → XHR/Fetch

#### Dev Mode:
```
GET  http://localhost:3001/api/lists
POST http://localhost:3001/api/lists/:id/items
DELETE http://localhost:3001/api/lists/:id/items/:itemId
```

#### Production Mode:
لا يوجد network calls (يستخدم IPC)

---

### 3. React DevTools

افتح React DevTools → Components → MainPageProvider

#### State يجب أن يحتوي:
```javascript
{
    lists: [
        {
            id: 1,
            name: "المفضلة",
            items: [
                { type: 'fax', itemId: 123, name: 'فاكس 1' }
            ]
        }
    ]
}
```

---

## ❌ الأخطاء الشائعة وحلولها

### خطأ 1: `Failed to fetch lists`

**السبب:** Backend Server غير مشغول

**الحل:**
```bash
cd backend
npm run server
```

---

### خطأ 2: `checkIfInList is not a function`

**السبب:** لم يتم استيراد checkIfInList من MainPageContext

**الحل:**
```javascript
const { checkIfInList } = useMainPage();
```

---

### خطأ 3: النجمة لا تظهر ملونة

**السبب:** isInList prop غير ممرر بشكل صحيح

**الحل:**
```jsx
<FaxCard
    fax={fax}
    isInList={checkIfInList(fax.id, 'fax')}  // ✅ تأكد من هذا
/>
```

---

### خطأ 4: `window.electron is undefined`

**السبب:** في Production Mode، Electron preload script غير محمّل

**الحل:**
تأكد من `preload.js`:
```javascript
contextBridge.exposeInMainWorld('electron', {
    ipcRenderer: {
        invoke: (channel, ...args) => ipcRenderer.invoke(channel, ...args)
    }
});
```

---

## 📊 Checklist اختبار كامل

### Dev Mode:
- [ ] Backend Server يعمل
- [ ] `GET /api/lists` يعمل
- [ ] Frontend يتصل بالـ Backend
- [ ] القوائم تُحمّل بنجاح
- [ ] `checkIfInList` يعمل
- [ ] النجمة تظهر بشكل صحيح
- [ ] إضافة فاكس إلى قائمة يعمل
- [ ] حذف فاكس من قائمة يعمل
- [ ] لا أخطاء في Console

### Production Mode:
- [ ] `npm run build` يعمل
- [ ] `npm run electron` يعمل
- [ ] IPC handlers موجودة
- [ ] القوائم تُحمّل بنجاح
- [ ] جميع الوظائف تعمل
- [ ] لا أخطاء في Console

---

## 🎯 معايير النجاح

### 1. الأداء
- ✅ تحميل القوائم < 1 ثانية
- ✅ `checkIfInList` < 10ms
- ✅ تحديث القوائم فوري

### 2. الموثوقية
- ✅ لا أخطاء في Console
- ✅ جميع API calls تنجح
- ✅ State يتحدث بشكل صحيح

### 3. تجربة المستخدم
- ✅ النجمة تظهر فوراً
- ✅ لا تأخير ملحوظ
- ✅ Feedback واضح للمستخدم

---

## 📝 ملاحظات نهائية

### للمطورين:
1. اقرأ `INTEGRATION_COMPLETE_AR.md` للتفاصيل الكاملة
2. راجع `IMPLEMENTATION_SUMMARY.md` لفهم البنية
3. استخدم هذا الدليل للاختبار المنهجي

### للاختبار:
1. ابدأ بـ Dev Mode أولاً
2. تأكد من جميع الوظائف
3. انتقل إلى Production Mode
4. كرر الاختبارات

### عند وجود مشاكل:
1. تحقق من Console
2. تحقق من Network Tab
3. تحقق من React DevTools
4. راجع قسم "الأخطاء الشائعة"

---

**آخر تحديث:** 2 ديسمبر 2026  
**الحالة:** جاهز للاختبار بمجرد تنفيذ Backend

---

**🧪 اختبار سعيد!**
