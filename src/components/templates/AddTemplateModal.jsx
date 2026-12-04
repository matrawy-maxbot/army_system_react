import React, { useState } from 'react';
import filesAPI from '../../services/filesAPI';

const AddTemplateModal = ({ onClose, onSave }) => {
    const [templateName, setTemplateName] = useState('');
    const [selectedFile, setSelectedFile] = useState(null);
    const [uploading, setUploading] = useState(false);

    const isValidTemplateFile = (fileName) => {
        if (!fileName) return false;
        const extension = fileName.split('.').pop().toLowerCase();
        // القوالب تقبل فقط PDF و DOCX حسب المواصفات
        const validExtensions = ['pdf', 'docx'];
        return validExtensions.includes(extension);
    };

    const handleFileSelect = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (!isValidTemplateFile(file.name)) {
            alert('نوع الملف غير مدعوم. القوالب تقبل فقط ملفات PDF و DOCX.');
            e.target.value = ''; // Reset input
            return;
        }

        setSelectedFile(file);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!templateName.trim()) {
            alert('يرجى إدخال اسم القالب');
            return;
        }

        if (!selectedFile) {
            alert('يرجى اختيار ملف القالب');
            return;
        }

        setUploading(true);

        try {
            // رفع الملف أولاً باستخدام filesAPI
            let uploadResult;
            
            if (filesAPI.isElectronMode()) {
                // في وضع Electron، نستخدم dialog لاختيار الملف
                // لكن هنا لدينا الملف جاهز، لذا نحتاج لطريقة مختلفة
                // سنحفظ مسار الملف مؤقتاً ونرفعه
                alert('في وضع Electron، استخدم زر اختيار الملف من Dialog');
                setUploading(false);
                return;
            } else {
                // في وضع Browser، نستخدم FormData
                const formData = new FormData();
                formData.append('file', selectedFile);
                formData.append('name', selectedFile.name);
                
                uploadResult = await filesAPI.upload(formData);
            }

            if (!uploadResult.success) {
                alert('فشل رفع الملف: ' + uploadResult.error);
                setUploading(false);
                return;
            }

            // إرسال بيانات القالب مع file_id
            onSave({
                name: templateName.trim(),
                fileId: uploadResult.data.id,
                file: uploadResult.data
            });

        } catch (error) {
            console.error('Error uploading template:', error);
            alert('حدث خطأ أثناء رفع الملف');
        } finally {
            setUploading(false);
        }
    };

    return (
        <div className="modal active" onClick={onClose}>
            <div className="modal-content modal-small" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h2>إضافة قالب جديد</h2>
                    <button className="btn-close" onClick={onClose}>
                        <svg className="svg-icon" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M6.707 5.293l5.293 5.292l5.293 -5.292a1 1 0 0 1 1.414 1.414l-5.292 5.293l5.292 5.293a1 1 0 0 1 -1.414 1.414l-5.293 -5.292l-5.293 5.292a1 1 0 1 1 -1.414 -1.414l5.292 -5.293l-5.292 -5.293a1 1 0 0 1 1.414 -1.414" />
                        </svg>
                    </button>
                </div>

                <form className="modal-body" onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label>اسم القالب *</label>
                        <input
                            type="text"
                            value={templateName}
                            onChange={(e) => setTemplateName(e.target.value)}
                            placeholder="أدخل اسم القالب"
                            required
                            autoFocus
                        />
                    </div>

                    <div className="form-group">
                        <label>ملف القالب * (PDF أو DOCX فقط)</label>
                        <input
                            type="file"
                            accept=".pdf,.docx"
                            onChange={handleFileSelect}
                            style={{ width: '100%' }}
                        />
                        {selectedFile && (
                            <div style={{ marginTop: '8px', fontSize: '12px', color: '#64748b' }}>
                                الملف المحدد: {selectedFile.name}
                            </div>
                        )}
                    </div>

                    <div className="modal-footer">
                        <button 
                            type="button" 
                            className="btn-secondary" 
                            onClick={onClose}
                            disabled={uploading}
                        >
                            إلغاء
                        </button>
                        <button 
                            type="submit" 
                            className="btn-primary"
                            disabled={uploading}
                        >
                            {uploading ? 'جاري الرفع...' : 'حفظ'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default AddTemplateModal;
