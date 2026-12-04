# تحديث API Services - دعم Electron و Dev Mode

## 🎯 الهدف
تحديث النظام ليستخدم ملفات API services بدلاً من `window.api` المباشر، مما يوفر:
- ✅ دعم **Electron App** (IPC)
- ✅ دعم **Dev Mode** (HTTP API)
- ✅ التبديل التلقائي بين الوضعين

---

## 📁 الملفات الجديدة

### 1. **repliesAPI.js** ✨ (جديد)
```javascript
src/services/repliesAPI.js
```

**الوظائف:**
- ✅ `create(data)` - إنشاء رد جديد
- ✅ `getById(id)` - جلب رد بالـ ID
- ✅ `getAll()` - جلب جميع الردود
- ✅ `update(id, data)` - تحديث رد
- ✅ `delete(id)` - حذف رد
- ✅ `getByFilteredFaxId(filteredFaxId)` - جلب رد بواسطة filtered fax ID
- ✅ `addAttachment(replyId, fileId)` - إضافة مرفق
- ✅ `removeAttachment(replyId, attachmentId)` - حذف مرفق
- ✅ `getAttachments(replyId)` - جلب المرفقات
- ✅ `updateAttachmentOrder(replyId, orderData)` - ترتيب المرفقات
- ✅ `getStatistics(replyId)` - إحصائيات الرد
- ✅ `getFile(replyId)` - معلومات الملف
- ✅ `readFile(replyId)` - قراءة الملف (HTTP فقط)
- ✅ `openFile(replyId)` - فتح الملف (Electron فقط)

**التبديل التلقائي:**
```javascript
function isElectron() {
  return !!(window.electron?.ipcRenderer);
}

// Auto-select between Electron IPC and HTTP API
const repliesAPI = {
  _getAPI() {
    if (isElectron()) {
      return electronRepliesAPI;
    } else {
      return httpRepliesAPI;
    }
  },
  // ... methods
};
```

---

## 🔄 الملفات المحدّثة

### 1. **MainPageContext.jsx**

#### التغييرات:
1. ✅ إضافة imports للـ APIs:
```javascript
import originalFaxesAPI from '../services/originalFaxesAPI';
import filteredFaxesAPI from '../services/filteredFaxesAPI';
import repliesAPI from '../services/repliesAPI';
```

2. ✅ استبدال جميع `window.api.originalFaxes.*` بـ `originalFaxesAPI.*`
3. ✅ استبدال جميع `window.api.filteredFaxes.*` بـ `filteredFaxesAPI.*`
4. ✅ استبدال جميع `window.api.replies.*` بـ `repliesAPI.*`

#### مثال على التغييرات:

**قبل:**
```javascript
const result = await window.api.replies.create(data);
```

**بعد:**
```javascript
const result = await repliesAPI.create(data);
```

---

## 📊 مقارنة قبل وبعد

### Original Faxes

| الوظيفة | قبل | بعد |
|---------|-----|-----|
| رفع فاكس | `window.api.originalFaxes.upload()` | `originalFaxesAPI.upload()` |
| جلب الكل | `window.api.originalFaxes.getAll()` | `originalFaxesAPI.getAll()` |
| جلب بالـ ID | `window.api.originalFaxes.get()` | `originalFaxesAPI.getById()` |
| حذف | `window.api.originalFaxes.delete()` | `originalFaxesAPI.delete()` |

### Filtered Faxes

| الوظيفة | قبل | بعد |
|---------|-----|-----|
| إنشاء | `window.api.filteredFaxes.create()` | `filteredFaxesAPI.create()` |
| جلب الكل | `window.api.filteredFaxes.getAll()` | `filteredFaxesAPI.getAll()` |
| تحديث | `window.api.filteredFaxes.update()` | `filteredFaxesAPI.update()` |
| حذف | `window.api.filteredFaxes.delete()` | `filteredFaxesAPI.delete()` |
| تعيين أساسي | `window.api.filteredFaxes.setPrimaryPage()` | `filteredFaxesAPI.setPrimary()` |

### Replies (جديد!)

| الوظيفة | قبل | بعد |
|---------|-----|-----|
| إنشاء | `window.api.replies.create()` | `repliesAPI.create()` |
| جلب الكل | `window.api.replies.getAll()` | `repliesAPI.getAll()` |
| تحديث | `window.api.replies.update()` | `repliesAPI.update()` |
| حذف | `window.api.replies.delete()` | `repliesAPI.delete()` |

---

## 🎨 كيفية عمل التبديل التلقائي

### في Electron App:
```javascript
console.log('🔌 Using Electron IPC API (Replies)');
// يستخدم: window.electron.ipcRenderer.invoke('replies:create', data)
```

### في Dev Mode (Browser):
```javascript
console.log('🌐 Using HTTP API (Replies - Dev Server)');
// يستخدم: fetch('http://localhost:3001/api/replies', {...})
```

---

## ✅ الفوائد

### 1. **وحدة الكود**
- كود واحد يعمل في كلا الوضعين
- لا حاجة للتفريق يدوياً بين Electron و Browser

### 2. **سهولة الصيانة**
- تحديث واحد في API service يطبق على كل المشروع
- مركزية إدارة الـ endpoints

### 3. **التطوير السريع**
- يمكن التطوير والاختبار في Browser بدون Electron
- `npm run dev` يعمل مباشرة مع Dev Server

### 4. **الاختبار**
- سهولة اختبار APIs في Dev Tools
- إمكانية استخدام Postman أو Thunder Client

---

## 🔧 كيفية الاستخدام

### في أي Component:

```javascript
import { useMainPage } from '../../context/MainPageContext';

function MyComponent() {
  const { 
    createReply,
    updateReply,
    deleteReply,
    replies 
  } = useMainPage();

  const handleCreateReply = async () => {
    const result = await createReply({
      filtered_fax_id: 1,
      name: 'رد جديد',
      status: 'draft'
    });
    
    if (result.success) {
      console.log('تم الإنشاء:', result.data);
    }
  };

  return <div>...</div>;
}
```

---

## 🚀 التشغيل

### Dev Mode (Browser):
```bash
# Terminal 1 - Backend Server
npm run server

# Terminal 2 - Frontend Dev Server
npm run dev
```
**URL:** http://localhost:3000

### Electron App:
```bash
npm run electron
```

---

## 📝 ملاحظات مهمة

### 1. **uploadWithDialog**
```javascript
// متاح فقط في Electron mode
await originalFaxesAPI.uploadWithDialog(options);
```

### 2. **readFile vs openFile**
```javascript
// readFile - HTTP mode فقط
const blob = await repliesAPI.readFile(replyId);

// openFile - Electron mode فقط
await repliesAPI.openFile(replyId);
```

### 3. **getCurrentMode**
```javascript
// معرفة الوضع الحالي
console.log(repliesAPI.getCurrentMode()); // 'electron' or 'http'
console.log(repliesAPI.isElectronMode()); // true or false
```

---

## 🎯 الحالة الحالية

### ✅ ما تم:
1. ✅ إنشاء `repliesAPI.js` بنفس نمط originalFaxesAPI و filteredFaxesAPI
2. ✅ تحديث `MainPageContext.jsx` لاستخدام جميع API services
3. ✅ إزالة جميع استدعاءات `window.api.*` المباشرة
4. ✅ دعم التبديل التلقائي بين Electron و Dev mode
5. ✅ الاختبار الأولي - الخادم يعمل بنجاح

### 📊 الملفات:
- ✅ `src/services/repliesAPI.js` - **جديد**
- ✅ `src/context/MainPageContext.jsx` - **محدّث**
- ✅ APIs الأخرى موجودة مسبقاً:
  - `originalFaxesAPI.js`
  - `filteredFaxesAPI.js`
  - `archiveAPI.js`
  - `filesAPI.js`
  - `remindersAPI.js`
  - `tasksAPI.js`
  - `templatesAPI.js`
  - إلخ...

---

## 🔍 الاختبار

### للتأكد من عمل النظام:

1. **تشغيل Dev Server:**
```bash
npm run dev
```
✅ يجب أن ترى في Console:
```
🌐 Using HTTP API (Replies - Dev Server)
🌐 Using HTTP API (Filtered Faxes - Dev Server)
🌐 Using HTTP API (Original Faxes - Dev Server)
```

2. **تشغيل Electron:**
```bash
npm run electron
```
✅ يجب أن ترى في Console:
```
🔌 Using Electron IPC API (Replies)
🔌 Using Electron IPC API (Filtered Faxes)
🔌 Using Electron IPC API (Original Faxes)
```

---

## 📚 الخلاصة

تم بنجاح:
- ✅ إنشاء `repliesAPI.js` بدعم كامل لـ Electron و HTTP
- ✅ تحديث `MainPageContext` لاستخدام API services
- ✅ توحيد الكود بين Electron App و Dev Mode
- ✅ تحسين قابلية الصيانة والتطوير

**النظام الآن جاهز للعمل في كلا الوضعين!** 🎉

---

**تاريخ التحديث:** ${new Date().toLocaleDateString('ar-EG', {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit'
})}
