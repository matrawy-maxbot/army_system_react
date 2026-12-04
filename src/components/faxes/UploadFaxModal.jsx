import React, { useState } from 'react';
import originalFaxesAPI from '../../services/originalFaxesAPI';
import { useToast } from '../common/ToastContainer';

const UploadFaxModal = ({ isOpen, onClose }) => {
    const [pdfFiles, setPdfFiles] = useState([]);
    const [imageFiles, setImageFiles] = useState([]);
    const [isUploading, setIsUploading] = useState(false);
    const toast = useToast();

    const handlePdfSelect = (e) => {
        const files = Array.from(e.target.files);
        if (files.length > 0) {
            const newPdfs = files.map((file, index) => ({
                id: Date.now() + index,
                name: file.name,
                size: file.size,
                file: file,
                type: 'pdf',
                order: pdfFiles.length + index + 1
            }));
            setPdfFiles(prev => [...prev, ...newPdfs]);
        }
    };

    const handleImageSelect = (e) => {
        const files = Array.from(e.target.files);
        if (files.length > 0) {
            const newImages = files.map((file, index) => ({
                id: Date.now() + index + 1000,
                name: file.name,
                size: file.size,
                file: file,
                type: 'image',
                preview: URL.createObjectURL(file),
                order: imageFiles.length + index + 1
            }));
            setImageFiles(prev => [...prev, ...newImages]);
        }
    };

    const removePdf = (pdfId) => {
        setPdfFiles(prev => prev.filter(pdf => pdf.id !== pdfId).map((pdf, idx) => ({
            ...pdf,
            order: idx + 1
        })));
    };

    const removeImage = (imageId) => {
        setImageFiles(prev => {
            const removed = prev.find(img => img.id === imageId);
            if (removed?.preview) {
                URL.revokeObjectURL(removed.preview);
            }
            return prev.filter(img => img.id !== imageId).map((img, idx) => ({
                ...img,
                order: idx + 1
            }));
        });
    };

    const handleSubmit = async () => {
        const totalFiles = pdfFiles.length + imageFiles.length;
        
        if (totalFiles === 0) {
            toast.error('الرجاء اختيار ملفات PDF أو صور', 'خطأ');
            return;
        }

        setIsUploading(true);

        try {
            console.log('[UploadFaxModal] Starting upload:', { pdfFiles: pdfFiles.length, imageFiles: imageFiles.length });
            
            // Create FormData with all files
            const formData = new FormData();
            
            // Add all PDF files
            pdfFiles.forEach(pdfFile => {
                formData.append('files', pdfFile.file);
            });
            
            // Add all image files
            imageFiles.forEach(imageFile => {
                formData.append('files', imageFile.file);
            });
            
            // Add metadata
            formData.append('name', `فاكس_${new Date().toLocaleDateString('ar-EG')}`);
            formData.append('uploaded_at', new Date().toISOString());
            
            console.log('[UploadFaxModal] Uploading', totalFiles, 'files...');
            
            // Upload all files at once (they will be merged in backend)
            const result = await originalFaxesAPI.uploadMultiple(formData);
            console.log('[UploadFaxModal] Upload result:', result);

            if (result.success) {
                toast.success(`تم رفع ودمج ${totalFiles} ملف بنجاح`, 'نجح');
                handleClose();
            } else {
                toast.error('فشل رفع الملفات: ' + result.error, 'خطأ');
            }

        } catch (error) {
            console.error('[UploadFaxModal] Error uploading files:', error);
            toast.error('حدث خطأ أثناء رفع الملفات', 'خطأ');
        } finally {
            setIsUploading(false);
        }
    };

    const handleClose = () => {
        // تنظيف preview URLs
        imageFiles.forEach(img => {
            if (img.preview) {
                URL.revokeObjectURL(img.preview);
            }
        });
        
        setPdfFiles([]);
        setImageFiles([]);
        onClose();
    };

    const formatFileSize = (bytes) => {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
    };

    if (!isOpen) return null;

    const handleBackdropClick = (e) => {
        if (e.target.classList.contains('modal')) {
            handleClose();
        }
    };

    return (
        <div className="modal active" onClick={handleBackdropClick}>
            <div className="modal-content">
                <div className="modal-header">
                    <h2>رفع الفاكس الأصلي</h2>
                    <button className="btn-close" onClick={handleClose}>
                        <svg className="svg-icon" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M6.707 5.293l5.293 5.292l5.293 -5.292a1 1 0 0 1 1.414 1.414l-5.292 5.293l5.292 5.293a1 1 0 0 1 -1.414 1.414l-5.293 -5.292l-5.293 5.292a1 1 0 1 1 -1.414 -1.414l5.292 -5.293l-5.292 -5.293a1 1 0 0 1 1.414 -1.414"/>
                        </svg>
                    </button>
                </div>
                
                <div className="modal-body">
                    <div className="upload-section">
                        <h3 className="upload-section-title">
                            <svg className="svg-icon" viewBox="0 0 24 24" fill="currentColor" style={{color: '#ef4444'}}>
                                <path d="M14 3v4a1 1 0 0 0 1 1h4"/>
                                <path d="M17 21h-10a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v11a2 2 0 0 1 -2 2"/>
                            </svg>
                            ملفات PDF
                        </h3>
                        <div className="upload-area">
                            <input 
                                type="file" 
                                id="pdfFileInput" 
                                accept=".pdf,.PDF" 
                                multiple
                                style={{ display: 'none' }}
                                onChange={handlePdfSelect}
                                disabled={isUploading}
                            />
                            {pdfFiles.length === 0 ? (
                                <div 
                                    className="upload-placeholder"
                                    onClick={() => !isUploading && document.getElementById('pdfFileInput').click()}
                                    style={{ cursor: isUploading ? 'not-allowed' : 'pointer' }}
                                >
                                    <svg className="svg-icon-xl" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                        <path d="M7 18a4.6 4.4 0 0 1 0 -9a5 4.5 0 0 1 11 2h1a3.5 3.5 0 0 1 0 7h-1"/>
                                        <path d="M9 15l3 -3l3 3"/>
                                        <path d="M12 12l0 9"/>
                                    </svg>
                                    <p>انقر لاختيار ملفات PDF أو اسحبها هنا</p>
                                    <small>يمكنك اختيار ملف واحد أو عدة ملفات PDF</small>
                                </div>
                            ) : (
                                <>
                                    <div className="upload-preview">
                                        {pdfFiles.map((pdf) => (
                                            <div key={pdf.id} className="preview-file">
                                                <svg className="svg-icon-lg" viewBox="0 0 24 24" fill="currentColor" style={{color: '#ef4444'}}>
                                                    <path d="M14 3v4a1 1 0 0 0 1 1h4"/>
                                                    <path d="M17 21h-10a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v11a2 2 0 0 1 -2 2"/>
                                                </svg>
                                                <div className="preview-file-info">
                                                    <h4>{pdf.name}</h4>
                                                    <small>{formatFileSize(pdf.size)}</small>
                                                </div>
                                                <button 
                                                    className="btn-icon-small" 
                                                    type="button" 
                                                    onClick={() => removePdf(pdf.id)}
                                                    disabled={isUploading}
                                                >
                                                    <svg className="svg-icon" viewBox="0 0 24 24" fill="currentColor">
                                                        <path d="M6.707 5.293l5.293 5.292l5.293 -5.292a1 1 0 0 1 1.414 1.414l-5.292 5.293l5.292 5.293a1 1 0 0 1 -1.414 1.414l-5.293 -5.292l-5.293 5.292a1 1 0 1 1 -1.414 -1.414l5.292 -5.293l-5.292 -5.293a1 1 0 0 1 1.414 -1.414"/>
                                                    </svg>
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                    <button 
                                        className="btn-add-more" 
                                        onClick={() => document.getElementById('pdfFileInput').click()}
                                        disabled={isUploading}
                                    >
                                        <svg className="svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                            <path d="M12 5l0 14"/>
                                            <path d="M5 12l14 0"/>
                                        </svg>
                                        إضافة المزيد من ملفات PDF
                                    </button>
                                </>
                            )}
                        </div>
                    </div>

                    <div className="upload-section" style={{ marginTop: '24px' }}>
                        <h3 className="upload-section-title">
                            <svg className="svg-icon" viewBox="0 0 24 24" fill="currentColor" style={{color: '#3b82f6'}}>
                                <path d="M15 8h.01"/>
                                <path d="M3 6a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v12a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3v-12z"/>
                                <path d="M3 16l5 -5c.928 -.893 2.072 -.893 3 0l5 5"/>
                                <path d="M14 14l1 -1c.928 -.893 2.072 -.893 3 0l3 3"/>
                            </svg>
                            صور الفاكس
                        </h3>
                        <div className="upload-area">
                            <input 
                                type="file" 
                                id="imageFileInput" 
                                accept="image/*,.jpg,.jpeg,.png,.gif,.bmp,.webp" 
                                multiple
                                style={{ display: 'none' }}
                                onChange={handleImageSelect}
                                disabled={isUploading}
                            />
                            {imageFiles.length === 0 ? (
                                <div 
                                    className="upload-placeholder"
                                    onClick={() => !isUploading && document.getElementById('imageFileInput').click()}
                                    style={{ cursor: isUploading ? 'not-allowed' : 'pointer' }}
                                >
                                    <svg className="svg-icon-xl" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                        <path d="M15 8h.01"/>
                                        <path d="M3 6a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v12a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3v-12z"/>
                                        <path d="M3 16l5 -5c.928 -.893 2.072 -.893 3 0l5 5"/>
                                        <path d="M14 14l1 -1c.928 -.893 2.072 -.893 3 0l3 3"/>
                                    </svg>
                                    <p>انقر لاختيار الصور أو اسحبها هنا</p>
                                    <small>يمكنك اختيار صورة واحدة أو عدة صور (JPG, PNG, GIF, etc.)</small>
                                </div>
                            ) : (
                                <>
                                    <div className="upload-preview upload-preview-images">
                                        {imageFiles.map((image) => (
                                            <div key={image.id} className="preview-image">
                                                <img src={image.preview} alt={image.name} />
                                                <div className="preview-image-overlay">
                                                    <span className="preview-image-name">{image.name}</span>
                                                    <button 
                                                        className="btn-icon-small" 
                                                        type="button" 
                                                        onClick={() => removeImage(image.id)}
                                                        disabled={isUploading}
                                                    >
                                                        <svg className="svg-icon" viewBox="0 0 24 24" fill="currentColor">
                                                            <path d="M6.707 5.293l5.293 5.292l5.293 -5.292a1 1 0 0 1 1.414 1.414l-5.292 5.293l5.292 5.293a1 1 0 0 1 -1.414 1.414l-5.293 -5.292l-5.293 5.292a1 1 0 1 1 -1.414 -1.414l5.292 -5.293l-5.292 -5.293a1 1 0 0 1 1.414 -1.414"/>
                                                        </svg>
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                    <button 
                                        className="btn-add-more" 
                                        onClick={() => document.getElementById('imageFileInput').click()}
                                        disabled={isUploading}
                                    >
                                        <svg className="svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                            <path d="M12 5l0 14"/>
                                            <path d="M5 12l14 0"/>
                                        </svg>
                                        إضافة المزيد من الصور
                                    </button>
                                </>
                            )}
                        </div>
                    </div>

                    <div className="form-actions">
                        <button 
                            type="button" 
                            className="btn-secondary" 
                            onClick={handleClose}
                            disabled={isUploading}
                        >
                            إلغاء
                        </button>
                        <button 
                            type="button" 
                            className="btn-success" 
                            onClick={handleSubmit}
                            disabled={isUploading || (pdfFiles.length === 0 && imageFiles.length === 0)}
                        >
                            {isUploading ? (
                                <>
                                    <svg className="svg-icon spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                        <path d="M12 3a9 9 0 1 0 9 9"/>
                                    </svg>
                                    جاري الرفع...
                                </>
                            ) : (
                                <>
                                    <svg className="svg-icon" viewBox="0 0 24 24" fill="currentColor">
                                        <path d="M18 15a1 1 0 0 1 .993 .883l.007 .117v2a3 3 0 0 1 -2.824 2.995l-.176 .005h-10a3 3 0 0 1 -2.995 -2.824l-.005 -.176v-2a1 1 0 0 1 1.993 -.117l.007 .117v2a1 1 0 0 0 .883 .993l.117 .007h10a1 1 0 0 0 .993 -.883l.007 -.117v-2a1 1 0 0 1 1 -1"/>
                                    </svg>
                                    رفع الفاكس ({pdfFiles.length + imageFiles.length} ملف)
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default UploadFaxModal;
