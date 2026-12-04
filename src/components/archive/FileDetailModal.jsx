/**
 * FileDetailModal Component
 * نافذة عرض تفاصيل الملف - Minimal Enterprise UX
 */

import { useState, useEffect } from 'react';
import filesAPI from '../../services/filesAPI';
import AddToListsModal from '../common/AddToListsModal';
import './FileDetailModal.css';

const FileDetailModal = ({ file, onClose, onUpdate }) => {
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showAddToListsModal, setShowAddToListsModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [currentFile, setCurrentFile] = useState(file);

  // Update currentFile when file prop changes
  useEffect(() => {
    setCurrentFile(file);
  }, [file]);

  if (!currentFile) return null;

  const handleOpenFile = async () => {
    try {
      const result = await filesAPI.open(currentFile.id);
      if (!result.success) {
        // في dev mode، نحاول فتح الملف عبر endpoint خاص
        if (filesAPI.getCurrentMode() === 'http') {
          // فتح الملف في تاب جديد
          window.open(`http://localhost:3001/api/files/${currentFile.id}/open`, '_blank');
        } else {
          alert('فشل في فتح الملف: ' + result.error);
        }
      }
    } catch (err) {
      console.error('Error opening file:', err);
      alert('فشل في فتح الملف');
    }
  };

  const handlePinFile = async () => {
    try {
      setLoading(true);
      const result = await filesAPI.togglePin(currentFile.id);
      
      if (result.success) {
        // تحديث حالة الملف محلياً فوراً
        const updatedFile = {
          ...currentFile,
          is_pinned: result.file?.is_pinned ?? !currentFile.is_pinned
        };
        setCurrentFile(updatedFile);
        
        // إطلاق حدث لتحديث Sidebar
        window.dispatchEvent(new CustomEvent('pinnedItemsChanged'));
        
        if (onUpdate) {
          await onUpdate();
        }
      } else {
        alert('فشل في تحديث حالة التثبيت: ' + result.error);
      }
    } catch (err) {
      console.error('Error toggling pin:', err);
      alert('حدث خطأ أثناء تحديث حالة التثبيت');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteFile = async () => {
    try {
      setLoading(true);
      const result = await filesAPI.delete(currentFile.id);
      
      if (result.success) {
        setShowDeleteModal(false);
        
        // إطلاق حدث لتحديث Sidebar
        window.dispatchEvent(new CustomEvent('pinnedItemsChanged'));
        
        if (onUpdate) {
          await onUpdate();
        }
        
        onClose();
      } else {
        alert('فشل في حذف الملف: ' + result.error);
      }
    } catch (err) {
      console.error('Error deleting file:', err);
      alert('حدث خطأ أثناء حذف الملف');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleFavorite = () => {
    setShowAddToListsModal(true);
  };

  const handleOpenFilePath = async () => {
    try {
      const result = await filesAPI.showInFolder(currentFile.id);
      
      if (!result.success) {
        // في dev mode، نعرض رسالة مفيدة مع المسار
        if (filesAPI.getCurrentMode() === 'http') {
          // جلب معلومات الملف للحصول على المسار
          const fileInfo = await filesAPI.get(currentFile.id);
          if (fileInfo.success && fileInfo.data?.stored_path) {
            alert(`مسار الملف:\n${fileInfo.data.stored_path}\n\nملاحظة: فتح المجلد متاح فقط في وضع Electron`);
          } else {
            alert('فتح المجلد متاح فقط في وضع Electron.\nيرجى تشغيل التطبيق عبر npm start لاستخدام هذه الميزة.');
          }
        } else {
          alert('فشل في فتح مسار الملف: ' + result.error);
        }
      }
    } catch (err) {
      console.error('Error opening file path:', err);
      alert('فشل في فتح مسار الملف');
    }
  };

  const handleCloneFile = async () => {
    try {
      setLoading(true);
      
      const result = await filesAPI.clone(currentFile.id, {
        name: `${currentFile.name} - نسخة`,
        folder_id: currentFile.folder_id
      });
      
      if (result.success) {
        if (onUpdate) {
          await onUpdate();
        }
        
        alert('تم استنساخ الملف بنجاح');
      } else {
        alert('فشل في استنساخ الملف: ' + result.error);
      }
    } catch (err) {
      console.error('Error cloning file:', err);
      alert('فشل في استنساخ الملف');
    } finally {
      setLoading(false);
    }
  };

  const formatFileSize = (bytes) => {
    if (!bytes || bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  const getFileExtension = (filename) => {
    if (!filename) return 'FILE';
    const ext = filename.split('.').pop();
    return ext ? ext.toUpperCase().slice(0, 5) : 'FILE';
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'غير متوفر';
    const date = new Date(dateString);
    return date.toLocaleDateString('ar-EG', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const extension = getFileExtension(currentFile.name);
  const fileType = extension === 'PDF' ? 'مستند PDF' :
                   extension === 'DOCX' || extension === 'DOC' ? 'مستند Word' :
                   extension === 'XLSX' || extension === 'XLS' ? 'جدول Excel' :
                   extension === 'PPTX' || extension === 'PPT' ? 'عرض PowerPoint' :
                   extension === 'PNG' || extension === 'JPG' || extension === 'JPEG' ? 'صورة' :
                   'ملف';

  return (
    <>
      <div className="file-detail-backdrop" onClick={onClose}>
        <section 
          className="file-detail-dialog" 
          role="dialog" 
          aria-modal="true"
          aria-labelledby="file-detail-heading"
          onClick={(e) => e.stopPropagation()}
        >
          <header className="file-detail-head">
            <div className="file-head-left">
              <button 
                className="file-head-favorite-btn"
                aria-label="إضافة إلى قائمة"
                title="إضافة إلى قائمة"
                onClick={handleToggleFavorite}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 17.75l-6.172 3.245l1.179 -6.873l-5 -4.867l6.9 -1l3.086 -6.253l3.086 6.253l6.9 1l-5 4.867l1.179 6.873z"></path></svg>
              </button>
              <h1 id="file-detail-heading">تفاصيل الملف</h1>
            </div>
            <button 
              className="file-detail-close" 
              aria-label="إغلاق" 
              onClick={onClose}
            >
              ×
            </button>
          </header>

          <main className="file-detail-main">
            <div className="file-identity">
              <div className="file-mark">{extension}</div>
              <div className="file-identity-text">
                <div className="file-identity-filename">
                  {currentFile.name}
                </div>
                <div className="file-identity-sub">
                  {fileType} <span aria-hidden="true">·</span> {formatFileSize(currentFile.size_bytes || currentFile.size)}
                </div>
              </div>
              <div className="file-actions-wrap">
                <button 
                  className="file-action-btn folder-btn" 
                  aria-label="فتح مسار الملف"
                  title="فتح مسار الملف"
                  onClick={handleOpenFilePath}
                  disabled={loading}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
                  </svg>
                </button>
                <button 
                  className={`file-action-btn pin-btn ${currentFile.is_pinned ? 'active' : ''}`}
                  aria-label={currentFile.is_pinned ? 'إزالة التثبيت' : 'تثبيت في الشريط الجانبي'}
                  title={currentFile.is_pinned ? 'إزالة التثبيت' : 'تثبيت في الشريط الجانبي'}
                  onClick={handlePinFile}
                  disabled={loading}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    {currentFile.is_pinned ? (
                      <>
                        <path d="M3 3l18 18" />
                        <path d="M15 4.5l-3.249 3.249m-2.57 1.433l-2.181 .818l-1.5 1.5l7 7l1.5 -1.5l.82 -2.186m1.43 -2.563l3.25 -3.251" />
                        <path d="M9 15l-4.5 4.5" />
                        <path d="M14.5 4l5.5 5.5" />
                      </>
                    ) : (
                      <>
                        <path d="M15 4.5l-4 4l-4 1.5l-1.5 1.5l7 7l1.5 -1.5l1.5 -4l4 -4" />
                        <path d="M9 15l-4.5 4.5" />
                        <path d="M14.5 4l5.5 5.5" />
                      </>
                    )}
                  </svg>
                </button>
                <button 
                  className="file-action-btn delete-btn" 
                  aria-label="حذف الملف"
                  title="حذف الملف"
                  onClick={() => setShowDeleteModal(true)}
                  disabled={loading}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 6h18M8 6V4h8v2m3 0-.9 14H5.9L5 6m4 4v6m6-6v6"/>
                  </svg>
                </button>
              </div>
            </div>

            <div className="file-summary" aria-label="معلومات الملف">
              <div className="file-meta">
                <div className="file-meta-label">المجلد</div>
                <div className="file-meta-value">{currentFile.folderName || 'غير محدد'}</div>
              </div>
              <div className="file-meta">
                <div className="file-meta-label">الفئة</div>
                <div className="file-meta-value">{currentFile.categoryName || 'غير محدد'}</div>
              </div>
              <div className="file-meta">
                <div className="file-meta-label">تاريخ الإضافة</div>
                <div className="file-meta-value">{formatDate(currentFile.created_at)}</div>
              </div>
              <div className="file-meta">
                <div className="file-meta-label">آخر تحديث</div>
                <div className="file-meta-value">{formatDate(currentFile.updated_at)}</div>
              </div>
            </div>

            <div className="file-location">
              <span className={`file-pin-dot ${currentFile.is_pinned ? 'active' : ''}`}></span>
              <span>الحالة:</span>
              <strong>
                {currentFile.is_pinned ? 'مثبت في الشريط الجانبي' : 'غير مثبت في الشريط الجانبي'}
              </strong>
            </div>
          </main>

          <footer className="file-detail-footer">
            <span className="file-hint">يتم حفظ التغييرات تلقائيًا</span>
            <div className="file-footer-actions">
              <button 
                className="file-open-btn" 
                onClick={handleOpenFile}
                disabled={loading}
              >
                فتح الملف <span aria-hidden="true">↗</span>
              </button>
              <button 
                className="file-clone-btn" 
                onClick={handleCloneFile}
                disabled={loading}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                </svg>
                استنساخ
              </button>
            </div>
          </footer>

          {/* Delete Confirmation Overlay */}
          <div className={`file-confirm-overlay ${showDeleteModal ? 'show' : ''}`}>
            <div className="file-confirm-box">
              <h2>حذف هذا الملف؟</h2>
              <p>
                سيتم حذف <strong>{currentFile.name}</strong>. 
                لا يمكن التراجع عن هذه العملية.
              </p>
              <div className="file-confirm-actions">
                <button 
                  className="file-confirm-cancel"
                  onClick={() => setShowDeleteModal(false)}
                  disabled={loading}
                >
                  إلغاء
                </button>
                <button 
                  className="file-confirm-delete"
                  onClick={handleDeleteFile}
                  disabled={loading}
                >
                  {loading ? 'جاري الحذف...' : 'حذف الملف'}
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Add to Lists Modal */}
      <AddToListsModal
        isOpen={showAddToListsModal}
        onClose={() => setShowAddToListsModal(false)}
        item={{
          id: currentFile.id,
          type: 'file',
          title: currentFile.name,
          categoryName: currentFile.categoryName,
          folderName: currentFile.folderName
        }}
      />
    </>
  );
};

export default FileDetailModal;
