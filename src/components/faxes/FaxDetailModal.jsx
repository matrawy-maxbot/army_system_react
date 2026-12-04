/**
 * FaxDetailModal Component
 * نافذة تفاصيل الفاكس مع معاينة الصور والإجراءات
 */

import { useState, useEffect } from 'react';
import { useMainPage } from '../../context/MainPageContext';
import Modal from '../common/Modal';
import Button from '../common/Button';
import ConfirmDeleteModal from '../common/ConfirmDeleteModal';
import ConfirmPrintModal from '../common/ConfirmPrintModal';
import './FaxDetailModal.css';

const FaxDetailModal = ({ isOpen, onClose, faxId, onAddToLists, onDelete, isInList = false }) => {
  const {
    getFilteredFax,
    getFilteredFaxWithReply,
    getOriginalFaxPageImages,
    updateFilteredFax,
    deleteFilteredFax,
    getFilteredFaxPages
  } = useMainPage();
  
  const [faxData, setFaxData] = useState(null);
  const [replyData, setReplyData] = useState(null);
  const [pageImages, setPageImages] = useState({ main: [], dependent: [], all: [] });
  const [isEditingName, setIsEditingName] = useState(false);
  const [editedName, setEditedName] = useState('');
  const [note, setNote] = useState('');
  const [isAddingNote, setIsAddingNote] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [showDeleteNoteModal, setShowDeleteNoteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);

  // Load fax data when modal opens
  useEffect(() => {
    if (isOpen && faxId) {
      loadFaxData();
    }
  }, [isOpen, faxId]);

  const loadFaxData = async () => {
    console.log('[FaxDetailModal] Loading fax data for ID:', faxId);
    
    // Load fax details
    const result = await getFilteredFax(faxId);
    console.log('[FaxDetailModal] Fax result:', result);
    
    if (result.success) {
      setFaxData(result.data);
      setNote(result.data.notes || result.data.note || '');
      
      // Load reply data
      const replyResult = getFilteredFaxWithReply(faxId);
      console.log('[FaxDetailModal] Reply result:', replyResult);
      setReplyData(replyResult?.reply);
      
      // Load page images for the filtered fax
      // We need to get the original fax and then get specific pages
      if (result.data.original_fax_id && result.data.page_numbers) {
        console.log('[FaxDetailModal] Loading page images for pages:', result.data.page_numbers);
        
        const pageNumbers = Array.isArray(result.data.page_numbers) 
          ? result.data.page_numbers 
          : JSON.parse(result.data.page_numbers || '[]');
        
        const imagesResult = await getOriginalFaxPageImages(result.data.original_fax_id, pageNumbers);
        console.log('[FaxDetailModal] Images result:', imagesResult);
        
        if (imagesResult.success && imagesResult.images) {
          // First image is the main (standalone), rest are dependent
          const allImages = imagesResult.images.map(img => img.base64);
          setPageImages({
            main: allImages.length > 0 ? [allImages[0]] : [],
            dependent: allImages.slice(1),
            all: allImages
          });
        }
      }
    }
  };

  const fax = faxData;

  if (!fax) return null;

  // استخدام prop بدلاً من التحقق المحلي
  const isInAnyList = () => isInList;

  const handleStartEditName = () => {
    setEditedName(fax.name);
    setIsEditingName(true);
  };

  const handleSaveName = async () => {
    if (!editedName.trim()) return;

    const result = await updateFilteredFax(fax.id, {
      custom_name: editedName.trim()
    });

    if (result.success) {
      setFaxData(result.data);
      setIsEditingName(false);
    } else {
      alert(result.error || 'فشل تحديث الاسم');
    }
  };

  const handleCancelEditName = () => {
    setIsEditingName(false);
    setEditedName('');
  };

  const handleAddNote = async () => {
    if (!note.trim()) return;

    const result = await updateFilteredFax(fax.id, {
      notes: note.trim()
    });

    if (result.success) {
      setFaxData(result.data);
      setNote('');
      setIsAddingNote(false);
    } else {
      alert(result.error || 'فشل حفظ الملاحظة');
    }
  };

  const handleEditNote = () => {
    setNote(fax.notes || fax.note || '');
    setIsAddingNote(true);
  };

  const handleDeleteNote = () => {
    setShowDeleteNoteModal(true);
  };

  const confirmDeleteNote = async () => {
    const result = await updateFilteredFax(fax.id, {
      notes: ''
    });

    if (result.success) {
      setFaxData(result.data);
      setShowDeleteNoteModal(false);
    } else {
      alert(result.error || 'فشل حذف الملاحظة');
    }
  };

  const handleOpenFolder = () => {
    // سيتم تفعيله لاحقاً مع الباك إند
    console.log('Open folder:', fax.id);
  };

  const handleOpenFile = (pageIndex = 0) => {
    // سيتم تفعيله لاحقاً مع الباك إند
    console.log('Open file:', fax.id, 'page:', pageIndex);
  };

  const handlePrint = () => {
    setShowPrintModal(true);
  };

  const confirmPrint = async () => {
    setIsPrinting(true);
    try {
      // سيتم تفعيله لاحقاً مع الباك إند
      console.log('Print fax:', fax.id);
      
      // محاكاة عملية الطباعة
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      alert(`تم إرسال الفاكس "${fax.name}" إلى الطابعة`);
      setShowPrintModal(false);
    } catch (error) {
      console.error('Error printing fax:', error);
      alert('حدث خطأ أثناء الطباعة');
    } finally {
      setIsPrinting(false);
    }
  };

  const handleDelete = () => {
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    setIsDeleting(true);
    try {
      const result = await deleteFilteredFax(fax.id);
      
      if (result.success) {
        // Also call parent's onDelete for compatibility
        if (onDelete) {
          await onDelete(fax.id);
        }
        setShowDeleteModal(false);
        onClose();
      } else {
        alert(result.error || 'فشل حذف الفاكس');
      }
    } catch (error) {
      console.error('Error deleting fax:', error);
      alert('حدث خطأ أثناء حذف الفاكس');
    } finally {
      setIsDeleting(false);
    }
  };

  const handlePreviousImage = () => {
    setCurrentImageIndex(prev => 
      prev > 0 ? prev - 1 : pageImages.all.length - 1
    );
  };

  const handleNextImage = () => {
    setCurrentImageIndex(prev => 
      prev < pageImages.all.length - 1 ? prev + 1 : 0
    );
  };

  return (
    <Modal 
      isOpen={isOpen} 
      onClose={onClose} 
      title={null} 
      size="normal"
      modalId={`fax-detail-${faxId}`}
      customHeader={
      <div className="fax-detail-modal-header">
        <div className="fax-header-right">
          {isEditingName ? (
            <div className="fax-name-edit-inline">
              <input
                type="text"
                value={editedName}
                onChange={(e) => setEditedName(e.target.value)}
                className="fax-name-input"
                autoFocus
                onKeyPress={(e) => e.key === 'Enter' && handleSaveName()}
              />
              <button className="btn-icon-small success" onClick={handleSaveName} title="حفظ">
                <svg className="svg-icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12"></polyline>
                </svg>
              </button>
              <button className="btn-icon-small danger" onClick={handleCancelEditName} title="إلغاء">
                <svg className="svg-icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>
          ) : (
            <>
              <h2 className="fax-modal-title">{fax.name}</h2>
              <button className="btn-icon-header" onClick={handleStartEditName} title="تعديل الاسم">
                <svg className="svg-icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M4 20h4l10.5 -10.5a2.828 2.828 0 1 0 -4 -4l-10.5 10.5v4"/>
                  <path d="M13.5 6.5l4 4"/>
                </svg>
              </button>
              <button 
                className={`btn-icon-header ${isInAnyList() ? 'in-list' : ''}`}
                onClick={() => onAddToLists(fax)}
                title={isInAnyList() ? 'موجود في القوائم' : 'إضافة إلى القوائم'}
              >
                <svg className="svg-icon-sm" viewBox="0 0 24 24" fill={isInAnyList() ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2">
                  <path d="M12 17.75l-6.172 3.245l1.179 -6.873l-5 -4.867l6.9 -1l3.086 -6.253l3.086 6.253l6.9 1l-5 4.867l1.179 6.873z"/>
                </svg>
              </button>
              <button className="btn-icon-header" onClick={handleOpenFolder} title="فتح مسار المجلد">
                <svg className="svg-icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M5 4h4l3 3h7a2 2 0 0 1 2 2v8a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-11a2 2 0 0 1 2 -2"/>
                </svg>
              </button>
              <button className="btn-icon-header" onClick={handlePrint} title="طباعة الفاكس">
                <svg className="svg-icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M17 17h2a2 2 0 0 0 2 -2v-4a2 2 0 0 0 -2 -2h-14a2 2 0 0 0 -2 2v4a2 2 0 0 0 2 2h2"/>
                  <path d="M17 9v-4a2 2 0 0 0 -2 -2h-6a2 2 0 0 0 -2 2v4"/>
                  <path d="M7 15a2 2 0 0 1 2 -2h6a2 2 0 0 1 2 2v4a2 2 0 0 1 -2 2h-6a2 2 0 0 1 -2 -2l0 -4"/>
                </svg>
              </button>
            </>
          )}
        </div>
        <button className="btn-close" onClick={onClose} title="إغلاق">
          <svg className="svg-icon" viewBox="0 0 24 24" fill="currentColor">
            <path d="M6.707 5.293l5.293 5.292l5.293 -5.292a1 1 0 0 1 1.414 1.414l-5.292 5.293l5.292 5.293a1 1 0 0 1 -1.414 1.414l-5.293 -5.292l-5.293 5.292a1 1 0 1 1 -1.414 -1.414l5.292 -5.293l-5.292 -5.293a1 1 0 0 1 1.414 -1.414"/>
          </svg>
        </button>
      </div>
    }>
      <div className="fax-detail-content">

        {/* معاينة الصور */}
        <div className="fax-detail-preview">
          {pageImages.all.length > 0 ? (
            <div className="fax-image-viewer">
              <div className="fax-image-container">
                <img 
                  src={pageImages.all[currentImageIndex]} 
                  alt={`صفحة ${currentImageIndex + 1}`}
                  className="fax-preview-image"
                />
                {pageImages.all.length > 1 && (
                  <>
                    <button className="fax-nav-btn prev" onClick={handlePreviousImage}>
                      <svg viewBox="0 0 24 24" fill="currentColor">
                        <path d="M13.293 6.293l-6 6l-.083 .094a1 1 0 0 0 .083 1.32l6 6l.094 .083a1 1 0 0 0 1.32 -1.497l-5.292 -5.293l5.292 -5.293l.083 -.094a1 1 0 0 0 -.083 -1.32l-.094 -.083a1 1 0 0 0 -1.32 .083z"/>
                      </svg>
                    </button>
                    <button className="fax-nav-btn next" onClick={handleNextImage}>
                      <svg viewBox="0 0 24 24" fill="currentColor">
                        <path d="M10.707 6.293a1 1 0 0 1 1.497 1.32l-.083 .094l-5.292 5.293l5.292 5.293a1 1 0 0 1 -1.32 1.497l-.094 -.083l-6 -6a1 1 0 0 1 -.083 -1.32l.083 -.094l6 -6z"/>
                      </svg>
                    </button>
                  </>
                )}
              </div>
              <div className="fax-image-info">
                <span>{currentImageIndex + 1} / {pageImages.all.length}</span>
                {currentImageIndex >= pageImages.main.length && (
                  <span className="dependent-badge">صفحة تابعة</span>
                )}
              </div>
            </div>
          ) : (
            <div className="fax-no-images">
              <svg className="svg-icon-xl" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M15 8h.01"/>
                <path d="M3 6a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v12a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3v-12z"/>
                <path d="M3 16l5 -5c.928 -.893 2.072 -.893 3 0l5 5"/>
                <path d="M14 14l1 -1c.928 -.893 2.072 -.893 3 0l3 3"/>
              </svg>
              <p>لا توجد صور متاحة</p>
            </div>
          )}
        </div>

        {/* صور مصغرة */}
        {pageImages.all.length > 1 && (
          <div className="fax-thumbnails">
            <div className="thumbnails-grid">
              {pageImages.main.map((imgBase64, index) => (
                <div 
                  key={`main-${index}`}
                  className={`thumbnail-item ${currentImageIndex === index ? 'active' : ''}`}
                  onClick={() => setCurrentImageIndex(index)}
                >
                  <img src={imgBase64} alt={`صفحة ${index + 1}`} />
                  <span className="thumbnail-number">{index + 1}</span>
                </div>
              ))}
              {pageImages.dependent.length > 0 && (
                <div className="thumbnails-divider">
                  <span>الصفحات التابعة</span>
                </div>
              )}
              {pageImages.dependent.map((imgBase64, index) => {
                const actualIndex = pageImages.main.length + index;
                return (
                  <div 
                    key={`dependent-${index}`}
                    className={`thumbnail-item dependent ${currentImageIndex === actualIndex ? 'active' : ''}`}
                    onClick={() => setCurrentImageIndex(actualIndex)}
                  >
                    <img src={imgBase64} alt={`صفحة تابعة ${index + 1}`} />
                    <span className="thumbnail-number">{actualIndex + 1}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* الملاحظة */}
        <div className="fax-detail-note">
          {fax.note && !isAddingNote ? (
            <div className="fax-note-display">
              <div className="fax-note-header">
                <label>الملاحظة:</label>
                <div className="fax-note-actions-inline">
                  <button className="btn-icon-small" onClick={handleEditNote} title="تعديل الملاحظة">
                    <svg className="svg-icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M4 20h4l10.5 -10.5a2.828 2.828 0 1 0 -4 -4l-10.5 10.5v4"/>
                      <path d="M13.5 6.5l4 4"/>
                    </svg>
                  </button>
                  <button className="btn-icon-small danger" onClick={handleDeleteNote} title="حذف الملاحظة">
                    <svg className="svg-icon-sm" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M6.707 5.293l5.293 5.292l5.293 -5.292a1 1 0 0 1 1.414 1.414l-5.292 5.293l5.292 5.293a1 1 0 0 1 -1.414 1.414l-5.293 -5.292l-5.293 5.292a1 1 0 1 1 -1.414 -1.414l5.292 -5.293l-5.292 -5.293a1 1 0 0 1 1.414 -1.414"/>
                    </svg>
                  </button>
                </div>
              </div>
              <p>{fax.note}</p>
            </div>
          ) : isAddingNote ? (
            <div className="fax-note-add">
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="أضف ملاحظة..."
                className="fax-note-textarea"
                autoFocus
                rows="3"
              />
              <div className="fax-note-actions">
                <Button variant="primary" onClick={handleAddNote}>
                  {fax.note ? 'حفظ التعديلات' : 'حفظ الملاحظة'}
                </Button>
                <Button variant="secondary" onClick={() => { setIsAddingNote(false); setNote(''); }}>إلغاء</Button>
              </div>
            </div>
          ) : (
            <button className="btn-add-note" onClick={() => setIsAddingNote(true)}>
              <svg className="svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 5l0 14"/>
                <path d="M5 12l14 0"/>
              </svg>
              إضافة ملاحظة
            </button>
          )}
        </div>
      </div>

      <div className="modal-actions">
        <Button variant="danger" onClick={handleDelete}>
          <svg className="svg-icon" viewBox="0 0 24 24" fill="currentColor">
            <path d="M20 6a1 1 0 0 1 .117 1.993l-.117 .007h-.081l-.919 11a3 3 0 0 1 -2.824 2.995l-.176 .005h-8c-1.598 0 -2.904 -1.249 -2.992 -2.75l-.005 -.167l-.923 -11.083h-.08a1 1 0 0 1 -.117 -1.993l.117 -.007zm-10 4a1 1 0 0 0 -1 1v6a1 1 0 0 0 2 0v-6a1 1 0 0 0 -1 -1m4 0a1 1 0 0 0 -1 1v6a1 1 0 0 0 2 0v-6a1 1 0 0 0 -1 -1"/>
            <path d="M14 2a2 2 0 0 1 2 2a1 1 0 0 1 -1.993 .117l-.007 -.117h-4l-.007 .117a1 1 0 0 1 -1.993 -.117a2 2 0 0 1 1.85 -1.995l.15 -.005z"/>
          </svg>
          حذف الفاكس
        </Button>
        <Button variant="primary" onClick={() => handleOpenFile(currentImageIndex)}>
          فتح الملف
        </Button>
        <Button variant="secondary" onClick={onClose}>
          إغلاق
        </Button>
      </div>

      <ConfirmDeleteModal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={confirmDelete}
        title="تأكيد حذف الفاكس"
        message="هل أنت متأكد من حذف هذا الفاكس؟"
        itemName={fax.name}
        warningNote="لا يمكن التراجع عن هذا الإجراء"
        loading={isDeleting}
      />

      <ConfirmPrintModal
        isOpen={showPrintModal}
        onClose={() => setShowPrintModal(false)}
        onConfirm={confirmPrint}
        title="تأكيد طباعة الفاكس"
        message="هل تريد طباعة هذا الفاكس؟"
        itemName={fax.name}
        pagesCount={`عدد الصفحات: ${pageImages.all.length}`}
        loading={isPrinting}
      />

      <ConfirmDeleteModal
        isOpen={showDeleteNoteModal}
        onClose={() => setShowDeleteNoteModal(false)}
        onConfirm={confirmDeleteNote}
        title="تأكيد حذف الملاحظة"
        message="هل أنت متأكد من حذف الملاحظة؟"
        warningNote="لا يمكن التراجع عن هذا الإجراء"
        loading={false}
      />
    </Modal>
  );
};

export default FaxDetailModal;
