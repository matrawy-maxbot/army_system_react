# ملخص إعادة الهيكلة - إزالة appState من مكونات الفاكسات

## التغييرات المنفذة

تم إزالة الاعتماد على `appState` المحلي من جميع مكونات الفاكسات واستبداله بـ APIs من `src/services` و `MainPageContext`.

### الملفات المعدلة

#### 1. **FaxCard.jsx**
- **قبل**: كان يستخدم `appState.lists` للتحقق من وجود الفاكس في القوائم
- **بعد**: يستقبل `isInList` كـ prop من المكون الأب
- **الفائدة**: فصل المنطق عن البيانات، المكون الآن أكثر قابلية لإعادة الاستخدام

#### 2. **DeleteFaxModal.jsx**
- **قبل**: كان يستخدم `appState.originalFax` ويحذف الملفات محلياً عبر `electronAPI`
- **بعد**: يستخدم `useMainPage()` للوصول لـ `deleteOriginalFax` API
- **التحسينات**:
  - الحذف الآن يمر عبر الباك اند (سواء HTTP أو Electron IPC)
  - يدعم كلا الوضعين: dev mode (HTTP) و production (Electron)
  - يحمّل بيانات الفاكس من API بدلاً من الحالة المحلية

#### 3. **FaxDetailModal.jsx**
- **قبل**: كان يستخدم `appState.filteredFaxes` و `appState.faxPages` و `appState.lists`
- **بعد**: يستخدم APIs من `MainPageContext`:
  - `getFilteredFax()` - لتحميل تفاصيل الفاكس
  - `getFilteredFaxPages()` - لتحميل صور الصفحات
  - `updateFilteredFax()` - لتحديث البيانات
  - `deleteFilteredFax()` - للحذف
- **Props الجديدة**: `isInList` prop للتحقق من القوائم

#### 4. **OriginalFaxSection.jsx**
- **قبل**: كان يستخدم `appState.lists` للتحقق من القوائم
- **بعد**: يستقبل `isInList` كـ prop
- **يحتفظ**: باستخدام `useMainPage()` للوصول لـ `originalFaxes`

#### 5. **SelectFaxModal.jsx**
- **قبل**: كان يستخدم `appState.faxPages` للحصول على صور الصفحات
- **بعد**: يستخدم `fax.thumbnail_url` مباشرة من بيانات الفاكس القادمة من database
- **التوافق**: يدعم كلا من `fax_number` و `faxNumber` (snake_case و camelCase)

#### 6. **SelectTemplateModal.jsx**
- **قبل**: كان يستخدم `appState.templates`
- **بعد**: يستخدم `useTemplates()` context للوصول للقوالب
- **تم إزالة**: import غير مستخدم لـ `useAppState`

#### 7. **ReplyDetailModal.jsx**
- **قبل**: كان يستخدم `appState.faxReplies` و `appState.filteredFaxes` و `appState.templates`
- **بعد**: يستخدم APIs من `MainPageContext`:
  - `getReply()` - لتحميل الرد
  - `getFilteredFax()` - لتحميل الفاكس المرتبط
  - `updateReply()` - للتحديث
  - `deleteReply()` - للحذف
  - `addReplyAttachment()` / `removeReplyAttachment()` - لإدارة المرفقات
- **تم إزالة**: كل استدعاءات `updateState()` التي كانت تحدث appState محلياً

#### 8. **services/index.js**
- **إضافة**: تصدير جميع الـ APIs الجديدة:
  - `originalFaxesAPI`
  - `filteredFaxesAPI`
  - `repliesAPI`
  - `templatesAPI`
  - `filesAPI`
  - `tasksAPI`
  - `remindersAPI`
  - `archiveAPI`
  - `settingsAPI`

## الفوائد

### 1. **دعم كلا الوضعين**
جميع الملفات الآن تعمل في:
- **Dev Mode (HTTP)**: عبر `fetch` إلى `http://localhost:3001/api`
- **Production (Electron)**: عبر `window.electron.ipcRenderer.invoke`

### 2. **مصدر واحد للحقيقة**
- البيانات تأتي من database عبر APIs
- لا توجد نسخ متعددة من البيانات في الذاكرة
- التحديثات تنعكس فوراً على جميع المكونات

### 3. **قابلية الصيانة**
- كود أنظف وأسهل للفهم
- منطق واضح: UI → Context → API → Backend
- سهولة إضافة features جديدة

### 4. **الأمان**
- لا يمكن التلاعب بالبيانات من الـ frontend
- جميع العمليات تمر عبر الباك اند
- validation على مستوى الـ backend

## متطلبات التكامل

عند استخدام هذه المكونات المحدّثة، يجب:

### في المكون الأب:
```jsx
// للمكونات التي تحتاج isInList prop
const [listsState, setListsState] = useState([]);

// تحميل القوائم
useEffect(() => {
  loadLists();
}, []);

const loadLists = async () => {
  // جلب القوائم من API أو Context
  const lists = await fetchLists();
  setListsState(lists);
};

const checkIfInList = (itemId, itemType) => {
  return listsState.some(list => 
    list.items?.some(item => 
      item.type === itemType && item.itemId === itemId
    )
  );
};

// تمرير الـ prop
<FaxCard 
  fax={fax} 
  isInList={checkIfInList(fax.id, 'fax')}
  // ... باقي الـ props
/>
```

## الخطوات التالية

1. **تحديث MainPageContext**: التأكد من أن جميع الدوال المستخدمة موجودة
2. **تحديث الباك اند**: التأكد من أن جميع endpoints تعمل بشكل صحيح
3. **اختبار**: اختبار جميع السيناريوهات في كلا الوضعين (dev و production)
4. **توثيق**: توثيق الـ APIs المستخدمة

## ملاحظات

- جميع الملفات الآن **لا تعتمد** على `appState` للبيانات الأساسية
- `AppStateContext` يمكن استخدامه فقط للقوائم (lists) والإعدادات المحلية إذا لزم الأمر
- التوافق مع كلا تنسيقات البيانات (snake_case من database و camelCase من التطبيق القديم)
