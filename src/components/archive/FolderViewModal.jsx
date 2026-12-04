/**
 * FolderViewModal Component
 * نافذة عرض محتويات المجلد - Enterprise Minimal Design
 * Updated to use ArchiveContext and Files APIs
 */

import { useState, useEffect, useCallback } from 'react';
import { useArchive } from '../../context/ArchiveContext';
import AddToListsModal from '../common/AddToListsModal';
import FileDetailModal from './FileDetailModal';
import './FolderViewModal.css';

const FolderViewModal = ({ isOpen, onClose, folderId, onEdit, onMove, onDelete }) => {
  const { 
    getFolderById, 
    getCategoryById,
    getFilesInFolder,
    uploadFileToFolder,
    moveFileToFolder,
    deleteFile,
    toggleFilePin,
    updateFolder,
    categories
  } = useArchive();

  const [loading, setLoading] = useState(false);
  const [files, setFiles] = useState([]);
  const [selectedFiles, setSelectedFiles] = useState(new Set());
  const [showDeleteFileModal, setShowDeleteFileModal] = useState(false);
  const [showDeleteConfirmModal, setShowDeleteConfirmModal] = useState(false);
  const [fileToDelete, setFileToDelete] = useState(null);
  const [showAddToListsModal, setShowAddToListsModal] = useState(false);
  const [showMoveFilesModal, setShowMoveFilesModal] = useState(false);
  const [showFileDetailModal, setShowFileDetailModal] = useState(false);
  const [selectedFileForDetail, setSelectedFileForDetail] = useState(null);
  const [uploading, setUploading] = useState(false);

  // Get folder and category data
  const folder = getFolderById(folderId);
  const category = folder ? getCategoryById(folder.category_id) : null;

  // Load files when modal opens or folderId changes
  const loadFiles = useCallback(async () => {
    if (!folderId) return;

    try {
      setLoading(true);
      const result = await getFilesInFolder(folderId);
      
      if (result.success) {
        setFiles(result.data || []);
      } else {
        console.error('Failed to load files:', result.error);
      }
    } catch (err) {
      console.error('Error loading files:', err);
    } finally {
      setLoading(false);
    }
  }, [folderId, getFilesInFolder]);

  useEffect(() => {
    if (isOpen && folderId) {
      loadFiles();
      // إلغاء التحديد عند فتح المودال
      setSelectedFiles(new Set());
    }
    
    // إلغاء التحديد عند إغلاق المودال
    return () => {
      setSelectedFiles(new Set());
    };
  }, [isOpen, folderId, loadFiles]);

  const handleAddFiles = async (e) => {
    if (!folder) return;

    const selectedFiles = e?.target?.files;
    
    // If called from button click (no event), create file input
    if (!selectedFiles) {
      const fileInput = document.createElement('input');
      fileInput.type = 'file';
      fileInput.multiple = true;
      fileInput.onchange = handleAddFiles;
      fileInput.click();
      return;
    }

    // Check if files were selected
    if (!selectedFiles || selectedFiles.length === 0) return;

    setUploading(true);

    try {
      const isElectron = window.api?.files;
      let successCount = 0;
      let failCount = 0;

      if (isElectron) {
        // In Electron mode, we need file paths not File objects
        // Show message that this needs to be done through dialog
        alert(
          'في وضع Electron، استخدم زر "إضافة ملفات" لفتح نافذة اختيار الملفات.\n\n' +
          'أو استخدم npm run server للاختبار في وضع التطوير.'
        );
        setUploading(false);
        return;
      } else {
        // In HTTP dev mode, upload each file
        for (let i = 0; i < selectedFiles.length; i++) {
          const file = selectedFiles[i];
          
          console.log('Uploading file:', file.name, 'to folder:', folderId);
          
          const formData = new FormData();
          formData.append('file', file);
          formData.append('name', file.name.split('.')[0]); // Name without extension
          formData.append('folder_id', folderId);

          try {
            const result = await uploadFileToFolder(folderId, formData);
            
            console.log('Upload result for', file.name, ':', result);

            if (result && result.success) {
              successCount++;
            } else {
              failCount++;
              console.error('Failed to upload:', file.name, result?.error || 'Unknown error', result);
            }
          } catch (error) {
            failCount++;
            console.error('Exception uploading:', file.name, error);
          }
        }

        // Show result
        if (successCount > 0) {
          await loadFiles();
          
          if (failCount > 0) {
            alert(`تم رفع ${successCount} ملف بنجاح، وفشل ${failCount} ملف`);
          } else {
            // Success - files uploaded
          }
        } else if (failCount > 0) {
          alert('فشل رفع جميع الملفات. تحقق من Console للتفاصيل.');
        }
      }
    } catch (err) {
      console.error('Error uploading files:', err);
      alert('حدث خطأ أثناء رفع الملفات');
    } finally {
      setUploading(false);
      // Reset input
      if (e?.target) {
        e.target.value = '';
      }
    }
  };

  const handlePinFolder = async () => {
    if (!folder) return;

    try {
      const result = await updateFolder(folderId, {
        is_pinned: folder.is_pinned ? 0 : 1
      });

      if (result.success) {
        // إطلاق حدث لتحديث Sidebar
        window.dispatchEvent(new CustomEvent('pinnedItemsChanged'));
      } else {
        alert('فشل في تحديث حالة التثبيت: ' + result.error);
      }
    } catch (err) {
      console.error('Error toggling folder pin:', err);
      alert('حدث خطأ أثناء تحديث حالة التثبيت');
    }
  };

  const handleOpenFile = async (file) => {
    setSelectedFileForDetail({
      ...file,
      categoryId: folder.category_id,
      folderId: folder.id,
      categoryName: category?.name,
      folderName: folder.name
    });
    setShowFileDetailModal(true);
  };

  const handleToggleFolderFavorite = () => {
    setShowAddToListsModal(true);
  };

  const handleToggleFileFavorite = (file) => {
    setSelectedFileForDetail({
      ...file,
      categoryId: folder.category_id,
      folderId: folder.id,
      categoryName: category?.name,
      folderName: folder.name
    });
    setShowAddToListsModal(true);
  };

  const handleMoveSelectedFiles = () => {
    if (selectedFiles.size === 0) return;
    setShowMoveFilesModal(true);
  };

  const handleConfirmMoveFiles = async (targetFolderId) => {
    if (!folder || selectedFiles.size === 0) return;

    try {
      setLoading(true);
      
      // Move each selected file
      for (const fileId of selectedFiles) {
        await moveFileToFolder(fileId, targetFolderId);
      }

      // Reload files
      await loadFiles();
      setSelectedFiles(new Set());
      setShowMoveFilesModal(false);
    } catch (err) {
      console.error('Error moving files:', err);
      alert('حدث خطأ أثناء نقل الملفات');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleFileSelection = (fileId) => {
    const newSelected = new Set(selectedFiles);
    if (newSelected.has(fileId)) {
      newSelected.delete(fileId);
    } else {
      newSelected.add(fileId);
    }
    setSelectedFiles(newSelected);
  };

  const handleClearSelection = () => {
    setSelectedFiles(new Set());
  };

  const handleDeleteSelected = async () => {
    if (!folder || selectedFiles.size === 0) return;

    setShowDeleteConfirmModal(true);
  };

  const confirmBulkDelete = async () => {
    if (!folder || selectedFiles.size === 0) return;

    try {
      setLoading(true);

      // Delete each selected file
      for (const fileId of selectedFiles) {
        await deleteFile(fileId);
      }

      // Reload files
      await loadFiles();
      setSelectedFiles(new Set());
      setShowDeleteConfirmModal(false);
    } catch (err) {
      console.error('Error deleting files:', err);
      alert('حدث خطأ أثناء حذف الملفات');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteFile = (file) => {
    setFileToDelete(file);
    setShowDeleteFileModal(true);
  };

  const confirmDeleteFile = async () => {
    if (!folder || !fileToDelete) return;

    try {
      setLoading(true);
      const result = await deleteFile(fileToDelete.id);

      if (result.success) {
        // Reload files
        await loadFiles();
        setShowDeleteFileModal(false);
        setFileToDelete(null);
        
        // Remove from selection if selected
        if (selectedFiles.has(fileToDelete.id)) {
          const newSelected = new Set(selectedFiles);
          newSelected.delete(fileToDelete.id);
          setSelectedFiles(newSelected);
        }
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

  const handlePinFile = async (file) => {
    if (!folder) return;

    try {
      const result = await toggleFilePin(file.id);

      if (result.success) {
        // Reload files
        await loadFiles();
        
        // إطلاق حدث لتحديث Sidebar
        window.dispatchEvent(new CustomEvent('pinnedItemsChanged'));
      } else {
        alert('فشل في تحديث حالة التثبيت: ' + result.error);
      }
    } catch (err) {
      console.error('Error toggling file pin:', err);
      alert('حدث خطأ أثناء تحديث حالة التثبيت');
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

  if (!isOpen || !folder || !category) return null;

  const fileCount = files.length;

  return (
    <div className="fvm-overlay-backdrop" onClick={onClose}>
      <main 
        className="fvm-overlay" 
        role="dialog" 
        aria-label="تفاصيل المجلد"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="fvm-header">
          <div className="fvm-head-left">
            <button 
              className="fvm-head-btn fvm-head-favorite-btn"
              aria-label="إضافة المجلد إلى قائمة"
              title="إضافة المجلد إلى قائمة"
              onClick={handleToggleFolderFavorite}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 17.75l-6.172 3.245l1.179 -6.873l-5 -4.867l6.9 -1l3.086 -6.253l3.086 6.253l6.9 1l-5 4.867l1.179 6.873z"></path>
              </svg>
            </button>
            <div className="fvm-head-title">{folder.name}</div>
          </div>
          <button 
            className="fvm-close" 
            aria-label="إغلاق" 
            onClick={onClose}
          >
            ×
          </button>
        </header>

        <div className="fvm-content">
          <section className="fvm-folder-summary">
            <div className="fvm-details">
              <div className="fvm-detail">
                <span className="fvm-detail-label">الفئة</span>
                <span className="fvm-detail-value">{category.name}</span>
              </div>
              <div className="fvm-detail">
                <span className="fvm-detail-label">الوصف</span>
                <span className="fvm-detail-value">
                  {folder.description || 'لا يوجد وصف'}
                </span>
              </div>
            </div>
            <div className="fvm-folder-actions">
              <button 
                className="fvm-small-btn" 
                onClick={() => onMove(folderId)}
              >
                نقل إلى فئة
              </button>
              <button 
                className="fvm-folder-delete-btn" 
                type="button"
                onClick={() => onDelete(folderId)}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 6h18M8 6V4h8v2m3 0-.9 14H5.9L5 6m4 4v6m6-6v6"/>
                </svg>
                <span>حذف المجلد</span>
              </button>
              <button 
                className="fvm-text-btn" 
                onClick={() => onEdit(folderId)}
              >
                تعديل التفاصيل
              </button>
            </div>
          </section>

          <section className="fvm-file-section">
            <div className="fvm-section-head">
              <div className="fvm-section-title">
                الملفات <span className="fvm-count">({fileCount})</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <button 
                  className={`fvm-small-btn ${folder.is_pinned ? 'pinned-folder' : ''}`}
                  title="تثبيت المجلد في الشريط الجانبي"
                  onClick={handlePinFolder}
                  disabled={uploading}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: '14px', height: '14px' }}>
                    {folder.is_pinned ? (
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
                  {folder.is_pinned ? 'إزالة التثبيت' : 'تثبيت في الشريط الجانبي'}
                </button>
                <label 
                  className={`fvm-primary ${uploading ? 'disabled' : ''}`}
                  style={{ cursor: uploading ? 'not-allowed' : 'pointer', opacity: uploading ? 0.6 : 1 }}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <path d="M12 16V4m-5 5 5-5 5 5M4 16v4h16v-4"/>
                  </svg>
                  {uploading ? 'جاري الرفع...' : 'إضافة ملفات'}
                  <input 
                    type="file" 
                    multiple 
                    hidden 
                    onChange={handleAddFiles}
                    disabled={uploading || loading}
                  />
                </label>
              </div>
            </div>

            <div className={`fvm-bulk ${selectedFiles.size > 0 ? 'visible' : ''}`}>
              <span className="fvm-selected-label">
                تم تحديد {selectedFiles.size}
              </span>
              <button 
                className="fvm-small-btn" 
                onClick={() => {
                  const firstFileId = Array.from(selectedFiles)[0];
                  const firstFile = files.find(f => f.id === firstFileId);
                  if (firstFile) {
                    handleToggleFileFavorite(firstFile);
                  }
                }}
              >
                إضافة إلى المفضلة
              </button>
              <button 
                className="fvm-small-btn" 
                onClick={handleMoveSelectedFiles}
              >
                نقل إلى مجلد
              </button>
              <button 
                className="fvm-small-btn danger" 
                onClick={handleDeleteSelected}
              >
                حذف
              </button>
              <button 
                className="fvm-text-btn" 
                onClick={handleClearSelection}
              >
                إلغاء التحديد
              </button>
            </div>

            <div className="fvm-file-list">
              {loading ? (
                <div className="fvm-empty">جاري التحميل...</div>
              ) : fileCount === 0 ? (
                <div className="fvm-empty">
                  لا توجد ملفات في هذا المجلد — أضف ملفات للبدء
                </div>
              ) : (
                files.map(file => (
                  <div 
                    key={file.id} 
                    className={`fvm-file-row ${selectedFiles.has(file.id) ? 'selected' : ''}`}
                    data-id={file.id}
                  >
                    <input 
                      className="fvm-check" 
                      type="checkbox" 
                      aria-label={`تحديد الملف ${file.name}`}
                      checked={selectedFiles.has(file.id)}
                      onChange={() => handleToggleFileSelection(file.id)}
                    />
                    <div className="fvm-file-type">
                      {getFileExtension(file.name)}
                    </div>
                    <div 
                      style={{ minWidth: 0, cursor: 'pointer' }}
                      onClick={() => handleOpenFile(file)}
                    >
                      <div 
                        className="fvm-file-name" 
                        title={file.name}
                      >
                        {file.name}
                      </div>
                      <div className="fvm-file-sub">
                        ملف {file.extension}
                      </div>
                    </div>
                    <div className="fvm-file-size">
                      {formatFileSize(file.size_bytes)}
                    </div>
                    <div className="fvm-file-actions">
                      <button 
                        className="fvm-favorite-btn"
                        title="إضافة إلى المفضلة"
                        aria-label="إضافة الملف إلى قائمة"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggleFileFavorite(file);
                        }}
                      >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M12 17.75l-6.172 3.245l1.179 -6.873l-5 -4.867l6.9 -1l3.086 -6.253l3.086 6.253l6.9 1l-5 4.867l1.179 6.873z"></path>
                        </svg>
                      </button>
                      <button 
                        className={`fvm-pin-btn ${file.is_pinned ? 'pinned' : ''}`}
                        title={file.is_pinned ? 'إلغاء التثبيت' : 'تثبيت'}
                        aria-label={file.is_pinned ? 'إلغاء تثبيت الملف' : 'تثبيت الملف'}
                        onClick={() => handlePinFile(file)}
                      >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          {file.is_pinned ? (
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
                        className="fvm-delete-btn" 
                        title="حذف الملف" 
                        aria-label="حذف الملف"
                        onClick={() => handleDeleteFile(file)}
                      >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M3 6h18M8 6V4h8v2m3 0-.9 14H5.9L5 6m4 4v6m6-6v6"/>
                        </svg>
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>

        <footer className="fvm-footer">
          <span>{fileCount} ملف</span>
          <span>يتم حفظ التغييرات تلقائيًا</span>
        </footer>
      </main>

      {/* Delete File Confirmation Modal */}
      {showDeleteFileModal && fileToDelete && (
        <div 
          className="fvm-dialog-backdrop" 
          onClick={(e) => {
            e.stopPropagation();
            setShowDeleteFileModal(false);
            setFileToDelete(null);
          }}
        >
          <div 
            className="fvm-dialog" 
            onClick={(e) => e.stopPropagation()}
          >
            <div className="fvm-dialog-content">
              <h2 className="fvm-dialog-title">حذف الملف؟</h2>
              <p className="fvm-dialog-message">
                سيتم حذف الملف <strong>{fileToDelete.name}</strong> بشكل نهائي. 
                هذا الإجراء لا يمكن التراجع عنه.
              </p>
              <div className="fvm-dialog-actions">
                <button 
                  className="fvm-dialog-btn danger"
                  onClick={confirmDeleteFile}
                  disabled={loading}
                >
                  حذف الملف
                </button>
                <button 
                  className="fvm-dialog-btn secondary"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowDeleteFileModal(false);
                    setFileToDelete(null);
                  }}
                  disabled={loading}
                >
                  إلغاء
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add to Lists Modal */}
      <AddToListsModal
        isOpen={showAddToListsModal}
        onClose={() => setShowAddToListsModal(false)}
        item={{
          id: selectedFileForDetail?.id || folder.id,
          type: selectedFileForDetail ? 'file' : 'folder',
          title: selectedFileForDetail 
            ? selectedFileForDetail.name
            : folder.name,
          categoryName: category.name,
          folderName: folder.name
        }}
      />

      {/* Move Files Modal */}
      {showMoveFilesModal && (
        <div 
          className="fvm-dialog-backdrop" 
          onClick={(e) => {
            e.stopPropagation();
            setShowMoveFilesModal(false);
          }}
        >
          <div 
            className="fvm-dialog fvm-move-dialog" 
            onClick={(e) => e.stopPropagation()}
          >
            <div className="fvm-dialog-content">
              <h2 className="fvm-dialog-title">نقل الملفات</h2>
              <p className="fvm-dialog-message">
                اختر المجلد الذي تريد نقل {selectedFiles.size} ملف إليه:
              </p>
              <div className="fvm-folder-select-list">
                {categories && categories.length > 0 ? (
                  categories.map(cat => (
                    <div key={cat.id} className="fvm-category-group">
                      <div className="fvm-category-title">{cat.name}</div>
                      {cat.folders && cat.folders.length > 0 ? (
                        cat.folders
                          .filter(f => f.id !== folderId) // استبعاد المجلد الحالي
                          .map(targetFolder => (
                            <button
                              key={targetFolder.id}
                              className="fvm-folder-select-btn"
                              onClick={() => handleConfirmMoveFiles(targetFolder.id)}
                              disabled={loading}
                            >
                              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
                                <path d="M3 6.5A1.5 1.5 0 0 1 4.5 5H10l2 2h7.5A1.5 1.5 0 0 1 21 8.5v9 a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5z"/>
                              </svg>
                              {targetFolder.name}
                              <span className="fvm-folder-file-count">
                                ({targetFolder.file_count || 0} ملف)
                              </span>
                            </button>
                          ))
                      ) : (
                        <div className="fvm-no-folders">لا توجد مجلدات في هذه الفئة</div>
                      )}
                    </div>
                  ))
                ) : (
                  <div className="fvm-no-folders">لا توجد مجلدات متاحة</div>
                )}
              </div>
              <div className="fvm-dialog-actions">
                <button 
                  className="fvm-dialog-btn secondary"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowMoveFilesModal(false);
                  }}
                  disabled={loading}
                >
                  إلغاء
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Delete Confirmation Modal */}
      {showDeleteConfirmModal && (
        <div 
          className="fvm-dialog-backdrop" 
          onClick={(e) => {
            e.stopPropagation();
            setShowDeleteConfirmModal(false);
          }}
        >
          <div 
            className="fvm-dialog" 
            onClick={(e) => e.stopPropagation()}
          >
            <div className="fvm-dialog-content">
              <h2 className="fvm-dialog-title">حذف الملفات؟</h2>
              <p className="fvm-dialog-message">
                سيتم حذف <strong>{selectedFiles.size}</strong> ملف بشكل نهائي. 
                هذا الإجراء لا يمكن التراجع عنه.
              </p>
              <div className="fvm-dialog-actions">
                <button 
                  className="fvm-dialog-btn danger"
                  onClick={confirmBulkDelete}
                  disabled={loading}
                >
                  {loading ? 'جاري الحذف...' : 'حذف الملفات'}
                </button>
                <button 
                  className="fvm-dialog-btn secondary"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowDeleteConfirmModal(false);
                  }}
                  disabled={loading}
                >
                  إلغاء
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* File Detail Modal */}
      {showFileDetailModal && selectedFileForDetail && (
        <FileDetailModal
          file={selectedFileForDetail}
          onClose={() => {
            setShowFileDetailModal(false);
            setSelectedFileForDetail(null);
          }}
          onUpdate={async () => {
            // Reload files after update
            await loadFiles();
          }}
        />
      )}
    </div>
  );
};

export default FolderViewModal;
