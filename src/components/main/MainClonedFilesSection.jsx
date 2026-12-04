/**
 * MainClonedFilesSection Component
 * قسم الملفات المستنسخة في الصفحة الرئيسية
 * 
 * Features:
 * - عرض الملفات المستنسخة من القوالب
 * - عرض الملفات المستنسخة من ملفات الأرشيف
 * - إمكانية فتح الملف المستنسخ
 * - عرض المصدر الأصلي للملف (قالب أو ملف أرشيف)
 * - مودال معاينة للملفات
 */

import React, { useState } from 'react';
import { useMainPage } from '../../context/MainPageContext';
import filesAPI from '../../services/filesAPI';
import FileDetailModal from '../archive/FileDetailModal';
import ClonedFilePreviewModal from './ClonedFilePreviewModal';

const MainClonedFilesSection = () => {
    const { clonedFiles, loading } = useMainPage();
    const [selectedFile, setSelectedFile] = useState(null);
    const [showFileDetail, setShowFileDetail] = useState(false);
    const [showPreviewModal, setShowPreviewModal] = useState(false);

    console.log('🎨 MainClonedFilesSection render:', {
        loading,
        clonedFilesCount: clonedFiles?.length,
        clonedFiles
    });

    const handleFileClick = (file) => {
        setSelectedFile(file);
        setShowPreviewModal(true);
    };

    const handleOpenFileDetails = (file) => {
        if (!file.isReply) {
            setShowPreviewModal(false);
            setShowFileDetail(true);
        }
    };

    const handleOpenFile = async (file) => {
        try {
            if (filesAPI.getCurrentMode() === 'ipc') {
                const result = await filesAPI.openFile(file.id);
                if (!result.success) {
                    alert('فشل فتح الملف: ' + result.error);
                }
            } else {
                alert('فتح الملفات متاح فقط في وضع Electron');
            }
        } catch (err) {
            console.error('Error opening file:', err);
            alert('فشل في فتح الملف');
        }
    };

    const getFileIcon = (filename) => {
        if (!filename) return '📄';
        const ext = filename.split('.').pop()?.toLowerCase();
        
        switch (ext) {
            case 'pdf':
                return '📄';
            case 'doc':
            case 'docx':
                return '📘';
            case 'xls':
            case 'xlsx':
                return '📗';
            case 'ppt':
            case 'pptx':
                return '📙';
            case 'txt':
                return '📃';
            case 'zip':
            case 'rar':
                return '📦';
            default:
                return '📄';
        }
    };

    const getFileExtension = (filename) => {
        if (!filename) return 'FILE';
        const ext = filename.split('.').pop();
        return ext ? ext.toUpperCase().slice(0, 5) : 'FILE';
    };

    const formatDate = (dateString) => {
        if (!dateString) return '';
        const date = new Date(dateString);
        return date.toLocaleDateString('ar-EG', {
            day: 'numeric',
            month: 'short',
            year: 'numeric'
        });
    };

    if (loading) {
        return (
            <>
                <div className="cloned-files-head">
                    <div className="section-title">
                        <h2>الملفات المستنسخة</h2>
                        <span className="count">جاري التحميل...</span>
                    </div>
                </div>
                <div className="cloned-files-empty">
                    جاري تحميل الملفات المستنسخة...
                </div>
            </>
        );
    }

    return (
        <>
            <div className="cloned-files-head">
                <div className="section-title">
                    <h2>الملفات المستنسخة</h2>
                    <span className="count">{clonedFiles.length} ملف</span>
                </div>
            </div>

            {clonedFiles.length === 0 ? (
                <div className="cloned-files-empty">
                    لا توجد ملفات مستنسخة حتى الآن
                </div>
            ) : (
                <div className="cloned-files-gallery">
                    {clonedFiles.map((file) => {
                        // استخراج نوع الملف من extension
                        const fileExt = file.extension || '';
                        const extension = fileExt.replace('.', '').toUpperCase();
                        
                        return (
                            <article 
                                key={file.id}
                                className="cloned-document-card"
                                onClick={() => handleFileClick(file)}
                            >
                                <div className="cloned-preview">
                                    <span className={`cloned-type ${extension === 'DOCX' || extension === 'DOC' ? 'word' : extension === 'XLSX' || extension === 'XLS' ? 'excel' : extension === 'PPTX' || extension === 'PPT' ? 'ppt' : ''}`}>
                                        {extension}
                                    </span>
                                    <div className="cloned-paper">
                                        {extension === 'PDF' ? (
                                            <>
                                                <div className="paper-head"></div>
                                                <div className="paper-line"></div>
                                                <div className="paper-line medium"></div>
                                                <div className="paper-line short"></div>
                                                <div className="paper-gap"></div>
                                                <div className="paper-line"></div>
                                                <div className="paper-line medium"></div>
                                                <div className="paper-block"></div>
                                                <div className="paper-line"></div>
                                                <div className="paper-line short"></div>
                                                <div className="paper-table">
                                                    <span></span><span></span><span></span>
                                                    <span></span><span></span><span></span>
                                                    <span></span><span></span><span></span>
                                                </div>
                                            </>
                                        ) : (
                                            <>
                                                <div className="paper-head"></div>
                                                <div className="paper-gap"></div>
                                                <div className="paper-line"></div>
                                                <div className="paper-line"></div>
                                                <div className="paper-line medium"></div>
                                                <div className="paper-gap"></div>
                                                <div className="paper-line"></div>
                                                <div className="paper-line short"></div>
                                                <div className="paper-block"></div>
                                                <div className="paper-gap"></div>
                                                <div className="paper-line"></div>
                                                <div className="paper-line medium"></div>
                                                <div className="paper-line"></div>
                                            </>
                                        )}
                                    </div>
                                </div>
                                <div className="cloned-details">
                                    <div className="cloned-filename">
                                        {file.name}
                                    </div>
                                    <div className="cloned-meta">
                                        <span>{formatDate(file.created_at)}</span>
                                        {file.source_file_id && (
                                            <span className="open-hint">منسوخ من #{file.source_file_id}</span>
                                        )}
                                    </div>
                                </div>
                            </article>
                        );
                    })}
                </div>
            )}

            {/* Preview Modal */}
            {showPreviewModal && selectedFile && (
                <ClonedFilePreviewModal
                    file={selectedFile}
                    isOpen={showPreviewModal}
                    onClose={() => {
                        setShowPreviewModal(false);
                        setSelectedFile(null);
                    }}
                    onOpenDetails={handleOpenFileDetails}
                    onOpenFile={handleOpenFile}
                />
            )}

            {/* File Detail Modal */}
            {showFileDetail && selectedFile && (
                <FileDetailModal
                    file={selectedFile}
                    isOpen={showFileDetail}
                    onClose={() => {
                        setShowFileDetail(false);
                        setSelectedFile(null);
                    }}
                />
            )}
        </>
    );
};

export default MainClonedFilesSection;
