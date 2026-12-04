# 📖 MainPageContext - أمثلة الاستخدام

## 🎯 استيراد الـ Context

```jsx
import { useMainPage } from '../context/MainPageContext';

function MyComponent() {
    const {
        // State
        originalFaxes,
        filteredFaxes,
        replies,
        loading,
        error,
        
        // Original Faxes Methods
        uploadOriginalFax,
        uploadOriginalFaxWithDialog,
        fetchOriginalFaxes,
        getOriginalFax,
        deleteOriginalFax,
        
        // Filtered Faxes Methods
        createFilteredFax,
        updateFilteredFax,
        deleteFilteredFax,
        
        // Replies Methods
        createReply,
        updateReply,
        deleteReply,
        
        // Helpers
        getFilteredFaxWithReply
    } = useMainPage();
    
    // استخدام البيانات والدوال...
}
```

---

## 📤 مثال 1: رفع فاكس أصلي مع نافذة اختيار الملف

### في UploadFaxModal.jsx أو MainPage.jsx:

```jsx
import { useMainPage } from '../context/MainPageContext';
import { useToast } from './ToastContainer';

function UploadButton() {
    const { uploadOriginalFaxWithDialog, loading } = useMainPage();
    const toast = useToast();
    
    const handleUpload = async () => {
        const result = await uploadOriginalFaxWithDialog({
            folder_id: null // أو ID المجلد المطلوب
        });
        
        if (result.success) {
            toast.success('تم رفع الفاكس الأصلي بنجاح');
        } else if (result.canceled) {
            // المستخدم ألغى العملية
        } else {
            toast.error(result.error || 'فشل رفع الفاكس');
        }
    };
    
    return (
        <button 
            onClick={handleUpload} 
            disabled={loading}
        >
            {loading ? 'جاري الرفع...' : '+ رفع فاكس أصلي'}
        </button>
    );
}
```

---

## 📋 مثال 2: عرض الفاكسات الأصلية

### في MainPage.jsx:

```jsx
import { useMainPage } from '../context/MainPageContext';

function FaxesSection() {
    const { originalFaxes, filteredFaxes, loading } = useMainPage();
    
    if (loading) {
        return <div>جاري التحميل...</div>;
    }
    
    return (
        <section>
            <h2>الفاكسات</h2>
            <div className="fax-grid">
                {/* الفاكس الأصلي */}
                {originalFaxes.map(fax => (
                    <article key={fax.id} className="fax-card original">
                        <div className="card-body">
                            <strong>{fax.file_name}</strong>
                            <span>PDF · {fax.uploaded_at}</span>
                        </div>
                    </article>
                ))}
                
                {/* الفاكسات المفلترة */}
                {filteredFaxes.map((fax, index) => (
                    <article key={fax.id} className="fax-card">
                        <div className="card-body">
                            <strong>فاكس {index + 1}</strong>
                            <span>صفحة {fax.page_number}</span>
                        </div>
                    </article>
                ))}
            </div>
        </section>
    );
}
```

---

## ✂️ مثال 3: إنشاء فاكس مفلتر (فلترة الصفحات)

### في FilterFaxModal.jsx:

```jsx
import { useMainPage } from '../context/MainPageContext';
import { useToast } from './ToastContainer';

function FilterFaxModal({ originalFaxId, onClose }) {
    const { createFilteredFax, getOriginalFaxPageCount } = useMainPage();
    const toast = useToast();
    const [selectedPages, setSelectedPages] = useState([]);
    
    const handleCreateFiltered = async () => {
        // إنشاء فاكس مفلتر لكل صفحة محددة
        for (const pageNumber of selectedPages) {
            const result = await createFilteredFax({
                original_fax_id: originalFaxId,
                file_id: null, // سيتم إنشاء الملف تلقائياً من الصفحة
                page_number: pageNumber,
                is_primary_page: pageNumber === selectedPages[0] ? 1 : 0,
                custom_name: `فاكس ${selectedPages.indexOf(pageNumber) + 1}`
            });
            
            if (!result.success) {
                toast.error(`فشل إنشاء فاكس للصفحة ${pageNumber}`);
                return;
            }
        }
        
        toast.success(`تم إنشاء ${selectedPages.length} فاكس مفلتر`);
        onClose();
    };
    
    return (
        <div className="modal">
            {/* UI لاختيار الصفحات */}
            <button onClick={handleCreateFiltered}>
                إنشاء الفاكسات المفلترة
            </button>
        </div>
    );
}
```

---

## 📝 مثال 4: إنشاء رد لفاكس مفلتر

### في CreateReplyModal.jsx:

```jsx
import { useMainPage } from '../context/MainPageContext';
import { useToast } from './ToastContainer';

function CreateReplyButton({ filteredFaxId, templateId }) {
    const { createReply } = useMainPage();
    const toast = useToast();
    
    const handleCreateReply = async () => {
        const result = await createReply({
            filtered_fax_id: filteredFaxId,
            file_id: templateId, // ملف القالب
            subject: 'رد على الفاكس',
            status: 'draft',
            notes: null
        });
        
        if (result.success) {
            toast.success('تم إنشاء الرد بنجاح');
        } else {
            toast.error(result.error || 'فشل إنشاء الرد');
        }
    };
    
    return (
        <button onClick={handleCreateReply}>
            + إنشاء رد لهذا الفاكس
        </button>
    );
}
```

---

## 🔍 مثال 5: عرض فاكس مفلتر مع رده

### في FaxDetailModal.jsx:

```jsx
import { useMainPage } from '../context/MainPageContext';
import { useEffect, useState } from 'react';

function FaxDetailModal({ filteredFaxId, onClose }) {
    const { getFilteredFaxWithReply } = useMainPage();
    const [faxData, setFaxData] = useState(null);
    const [reply, setReply] = useState(null);
    
    useEffect(() => {
        const { fax, reply } = getFilteredFaxWithReply(filteredFaxId);
        setFaxData(fax);
        setReply(reply);
    }, [filteredFaxId, getFilteredFaxWithReply]);
    
    if (!faxData) {
        return <div>جاري التحميل...</div>;
    }
    
    return (
        <div className="modal">
            <h2>{faxData.custom_name || `فاكس ${faxData.page_number}`}</h2>
            <div className="fax-info">
                <p>الصفحة: {faxData.page_number}</p>
                <p>صفحة أساسية: {faxData.is_primary_page ? 'نعم' : 'لا'}</p>
            </div>
            
            {reply ? (
                <div className="reply-info">
                    <h3>الرد</h3>
                    <p>الموضوع: {reply.subject}</p>
                    <p>الحالة: {reply.status}</p>
                    <p>الملاحظات: {reply.notes}</p>
                </div>
            ) : (
                <button onClick={() => {/* إنشاء رد */}}>
                    + إنشاء رد لهذا الفاكس
                </button>
            )}
            
            <button onClick={onClose}>إغلاق</button>
        </div>
    );
}
```

---

## 🗑️ مثال 6: حذف فاكس مفلتر

### في FaxCard.jsx أو FaxDetailModal.jsx:

```jsx
import { useMainPage } from '../context/MainPageContext';
import { useToast } from './ToastContainer';

function DeleteFaxButton({ filteredFaxId, onDeleted }) {
    const { deleteFilteredFax } = useMainPage();
    const toast = useToast();
    const [showConfirm, setShowConfirm] = useState(false);
    
    const handleDelete = async () => {
        const result = await deleteFilteredFax(filteredFaxId);
        
        if (result.success) {
            toast.success('تم حذف الفاكس بنجاح');
            onDeleted?.();
        } else {
            toast.error(result.error || 'فشل حذف الفاكس');
        }
        
        setShowConfirm(false);
    };
    
    return (
        <>
            <button 
                onClick={() => setShowConfirm(true)}
                className="btn-danger"
            >
                🗑️ حذف
            </button>
            
            {showConfirm && (
                <div className="confirm-modal">
                    <p>هل أنت متأكد من حذف هذا الفاكس؟</p>
                    <button onClick={handleDelete}>نعم، احذف</button>
                    <button onClick={() => setShowConfirm(false)}>إلغاء</button>
                </div>
            )}
        </>
    );
}
```

---

## 📎 مثال 7: إضافة مرفق لرد

### في ReplyDetailModal.jsx:

```jsx
import { useMainPage } from '../context/MainPageContext';
import { useToast } from './ToastContainer';

function AddAttachmentButton({ replyId }) {
    const { addReplyAttachment, getReplyAttachments } = useMainPage();
    const toast = useToast();
    const [attachments, setAttachments] = useState([]);
    
    useEffect(() => {
        loadAttachments();
    }, [replyId]);
    
    const loadAttachments = async () => {
        const result = await getReplyAttachments(replyId);
        if (result.success) {
            setAttachments(result.data || []);
        }
    };
    
    const handleAddAttachment = async (fileId) => {
        const result = await addReplyAttachment(replyId, fileId);
        
        if (result.success) {
            toast.success('تم إضافة المرفق بنجاح');
            await loadAttachments();
        } else {
            toast.error(result.error || 'فشل إضافة المرفق');
        }
    };
    
    return (
        <div className="attachments-section">
            <h3>المرفقات ({attachments.length})</h3>
            <ul>
                {attachments.map(att => (
                    <li key={att.id}>{att.file_name}</li>
                ))}
            </ul>
            <button onClick={() => {/* فتح نافذة اختيار الملف */}}>
                + إضافة مرفق
            </button>
        </div>
    );
}
```

---

## 🔄 مثال 8: تحديث حالة الرد

### في ReplyCard.jsx:

```jsx
import { useMainPage } from '../context/MainPageContext';
import { useToast } from './ToastContainer';

function ReplyStatusToggle({ replyId, currentStatus }) {
    const { updateReplyStatus } = useMainPage();
    const toast = useToast();
    
    const statuses = ['draft', 'in_progress', 'completed'];
    const statusLabels = {
        draft: 'مسودة',
        in_progress: 'قيد التنفيذ',
        completed: 'مكتمل'
    };
    
    const handleStatusChange = async (newStatus) => {
        const result = await updateReplyStatus(replyId, newStatus);
        
        if (result.success) {
            toast.success(`تم تغيير الحالة إلى: ${statusLabels[newStatus]}`);
        } else {
            toast.error(result.error || 'فشل تغيير الحالة');
        }
    };
    
    return (
        <select 
            value={currentStatus} 
            onChange={(e) => handleStatusChange(e.target.value)}
        >
            {statuses.map(status => (
                <option key={status} value={status}>
                    {statusLabels[status]}
                </option>
            ))}
        </select>
    );
}
```

---

## 🔄 مثال 9: Refresh البيانات يدوياً

### في أي Component:

```jsx
import { useMainPage } from '../context/MainPageContext';

function RefreshButton() {
    const { fetchAllData, loading } = useMainPage();
    
    const handleRefresh = async () => {
        const result = await fetchAllData();
        
        if (result.success) {
            console.log('تم تحديث البيانات');
        } else {
            console.error('فشل تحديث البيانات');
        }
    };
    
    return (
        <button 
            onClick={handleRefresh}
            disabled={loading}
        >
            {loading ? '🔄 جاري التحديث...' : '🔄 تحديث'}
        </button>
    );
}
```

---

## ⚠️ مثال 10: معالجة الأخطاء

### في أي Component:

```jsx
import { useMainPage } from '../context/MainPageContext';
import { useEffect } from 'react';

function ErrorDisplay() {
    const { error } = useMainPage();
    
    useEffect(() => {
        if (error) {
            console.error('خطأ في MainPageContext:', error);
        }
    }, [error]);
    
    if (error) {
        return (
            <div className="error-banner">
                ⚠️ {error}
            </div>
        );
    }
    
    return null;
}
```

---

## 📊 مثال 11: عرض إحصائيات الصفحة الرئيسية

### في Dashboard أو Stats Component:

```jsx
import { useMainPage } from '../context/MainPageContext';

function MainPageStats() {
    const { 
        originalFaxes, 
        filteredFaxes, 
        replies,
        getRepliesByOriginal 
    } = useMainPage();
    
    // حساب الإحصائيات
    const stats = {
        totalOriginalFaxes: originalFaxes.length,
        totalFilteredFaxes: filteredFaxes.length,
        totalReplies: replies.length,
        repliesByStatus: {
            draft: replies.filter(r => r.status === 'draft').length,
            in_progress: replies.filter(r => r.status === 'in_progress').length,
            completed: replies.filter(r => r.status === 'completed').length
        }
    };
    
    return (
        <div className="stats-grid">
            <div className="stat-card">
                <h3>{stats.totalOriginalFaxes}</h3>
                <p>فاكسات أصلية</p>
            </div>
            <div className="stat-card">
                <h3>{stats.totalFilteredFaxes}</h3>
                <p>فاكسات مفلترة</p>
            </div>
            <div className="stat-card">
                <h3>{stats.totalReplies}</h3>
                <p>الردود</p>
            </div>
            <div className="stat-card">
                <h3>{stats.repliesByStatus.completed}</h3>
                <p>ردود مكتملة</p>
            </div>
        </div>
    );
}
```

---

## 🎯 ملاحظات مهمة

### 1. Auto-loading
البيانات تُحمّل تلقائياً عند تهيئة الـ Context. لا حاجة لاستدعاء `fetchAllData()` يدوياً إلا للتحديث.

### 2. Real-time Updates
البيانات تُحدّث تلقائياً بعد كل عملية (create, update, delete).

### 3. Error Handling
كل دالة تُرجع `{ success, data/error }`. تحقق من `success` قبل استخدام `data`.

### 4. Loading State
استخدم `loading` state لإظهار loaders أو تعطيل الأزرار أثناء العمليات.

### 5. Helper Functions
استخدم Helper Functions مثل `getFilteredFaxWithReply` للحصول على بيانات مرتبطة بسهولة.

---

**Last Updated:** Now  
**Version:** 1.0  
**Context File:** `src/context/MainPageContext.jsx`
