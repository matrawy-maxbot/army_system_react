import React, { useState } from 'react';
import { useTemplates } from '../../context/TemplatesContext';
import TemplateCard from './TemplateCard';
import AddTemplateModal from './AddTemplateModal';
import ConfirmDeleteModal from '../common/ConfirmDeleteModal';
import ReorderTemplatesModal from './ReorderTemplatesModal';
import TemplateDetailModal from './TemplateDetailModal';
import filesAPI from '../../services/filesAPI';

const TemplatesView = () => {
    const {
        templates,
        loading,
        createTemplate,
        updateTemplate,
        deleteTemplate,
        updateSortOrder,
        getRepliesUsingTemplate,
        cloneTemplate
    } = useTemplates();

    const [showAddModal, setShowAddModal] = useState(false);
    const [renameModalOpen, setRenameModalOpen] = useState(false);
    const [templateBeingEdited, setTemplateBeingEdited] = useState(null);
    const [newTemplateName, setNewTemplateName] = useState('');
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [templateToDelete, setTemplateToDelete] = useState(null);
    const [showReorderModal, setShowReorderModal] = useState(false);
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [selectedTemplate, setSelectedTemplate] = useState(null);

    const handleAddTemplate = async (templateData) => {
        try {
            // إنشاء القالب باستخدام file_id الذي تم رفعه
            const result = await createTemplate(
                templateData.fileId,
                templateData.name
            );
            
            if (result.success) {
                setShowAddModal(false);
            } else {
                alert('حدث خطأ: ' + result.error);
            }
        } catch (error) {
            console.error('Error adding template:', error);
            alert('حدث خطأ أثناء إضافة القالب');
        }
    };

    const handleEditTemplate = async (templateId, newName) => {
        try {
            const result = await updateTemplate(templateId, { name: newName });
            
            if (!result.success) {
                alert('حدث خطأ: ' + result.error);
            }
        } catch (error) {
            console.error('Error editing template:', error);
            alert('حدث خطأ أثناء تعديل القالب');
        }
    };

    const handleDeleteTemplate = async (templateId) => {
        const template = templates.find(t => t.id === templateId);
        if (!template) return;

        setTemplateToDelete(template);
        setShowDeleteModal(true);
    };

    const confirmDeleteTemplate = async () => {
        if (!templateToDelete) return;

        try {
            // التحقق من استخدام القالب في ردود
            const repliesResult = await getRepliesUsingTemplate(templateToDelete.id);
            
            if (repliesResult.success && repliesResult.data.count > 0) {
                alert(
                    `لا يمكن حذف القالب لأنه مستخدم في ${repliesResult.data.count} رد/ردود.\n` +
                    'يجب حذف أو تغيير قالب الردود أولاً.'
                );
                setShowDeleteModal(false);
                setTemplateToDelete(null);
                return;
            }

            const result = await deleteTemplate(templateToDelete.id);
            
            if (result.success) {
                // إغلاق modal التعديل إذا كان القالب المحذوف هو المفتوح
                if (templateBeingEdited?.id === templateToDelete.id) {
                    setRenameModalOpen(false);
                    setTemplateBeingEdited(null);
                }
            } else {
                alert('حدث خطأ: ' + result.error);
            }
        } catch (error) {
            console.error('Error deleting template:', error);
            alert('حدث خطأ أثناء حذف القالب');
        } finally {
            setShowDeleteModal(false);
            setTemplateToDelete(null);
        }
    };

    const handleStartRename = (template) => {
        setTemplateBeingEdited(template);
        setNewTemplateName(template.name || '');
        setRenameModalOpen(true);
    };

    const handleCloseRenameModal = () => {
        setRenameModalOpen(false);
        setTemplateBeingEdited(null);
        setNewTemplateName('');
    };

    const handleSaveTemplateName = async () => {
        const cleanName = newTemplateName.trim();

        if (!cleanName) {
            alert('يرجى إدخال الاسم');
            return;
        }

        if (!templateBeingEdited) {
            return;
        }

        await handleEditTemplate(templateBeingEdited.id, cleanName);
        handleCloseRenameModal();
    };

    const handleOpenTemplate = async (template) => {
        setSelectedTemplate(template);
        setShowDetailModal(true);
    };

    const handleUseTemplate = async (template) => {
        try {
            // استنساخ القالب إلى مجلد copies
            const result = await cloneTemplate(template.id);
            
            if (result.success) {
                const clonedFile = result.data.clonedFile;
                
                // الحصول على التاريخ الحالي
                const now = new Date();
                const year = now.getFullYear();
                const month = String(now.getMonth() + 1).padStart(2, '0');
                const day = String(now.getDate()).padStart(2, '0');
                
                console.log(`✅ تم استنساخ القالب "${template.name}" إلى: storage/copies/${year}/${month}/${day}/`);
                console.log('معلومات الملف المنسوخ:', clonedFile);
                
                // إغلاق مودال التفاصيل
                setShowDetailModal(false);
                
                // عرض رسالة نجاح
                alert(
                    `تم استنساخ القالب بنجاح!\n\n` +
                    `القالب: ${template.name}\n` +
                    `المسار: storage/copies/${year}/${month}/${day}/\n` +
                    `اسم الملف: ${clonedFile.name}${clonedFile.extension}`
                );
                
                // في وضع Electron، افتح الملف المنسوخ
                if (filesAPI.isElectronMode()) {
                    const openResult = await filesAPI.openFile(clonedFile.id);
                    if (!openResult.success) {
                        console.error('فشل فتح الملف المنسوخ:', openResult.error);
                    }
                }
            } else {
                alert('فشل استنساخ القالب: ' + result.error);
            }
        } catch (error) {
            console.error('Error cloning template:', error);
            alert('حدث خطأ أثناء استنساخ القالب');
        }
    };

    const handleDownloadTemplate = async (template) => {
        try {
            if (filesAPI.isElectronMode()) {
                // في وضع Electron، اعرض الملف في المجلد
                const result = await filesAPI.showInFolder(template.file_id);
                if (!result.success) {
                    alert('فشل فتح مجلد الملف: ' + result.error);
                }
            } else {
                alert('هذه الوظيفة متاحة فقط في وضع Electron');
            }
        } catch (error) {
            console.error('Error showing template in folder:', error);
            alert('حدث خطأ أثناء فتح مجلد القالب');
        }
    };

    const handleSaveOrder = async (orderedTemplates) => {
        try {
            // تحويل القوالب المرتبة إلى الصيغة المطلوبة
            const templateOrders = orderedTemplates.map((template, index) => ({
                id: template.id,
                order: index
            }));

            const result = await updateSortOrder(templateOrders);
            
            if (!result.success) {
                alert('حدث خطأ: ' + result.error);
            }
        } catch (error) {
            console.error('Error saving templates order:', error);
            alert('حدث خطأ أثناء حفظ الترتيب');
        }
    };

    return (
        <section className="templates-section" dir="rtl">
            <div className="section-header">
                <h3>
                    القوالب <span className="count" id="templateCount">{String(templates.length).padStart(2, '0')}</span>
                </h3>
                <div className="templates-header-actions">
                    {templates.length > 1 && (
                        <button
                            type="button"
                            className="btn-reorder-templates"
                            onClick={() => setShowReorderModal(true)}
                        >
                            <svg
                                width="14"
                                height="14"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <path d="M3 8h18" />
                                <path d="M3 16h18" />
                                <path d="M11 3v18" />
                            </svg>
                            <span>إعادة الترتيب</span>
                        </button>
                    )}
                    <button
                        type="button"
                        className="btn-add-template"
                        onClick={() => setShowAddModal(true)}
                    >
                        <svg
                            width="14"
                            height="14"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <line x1="12" y1="5" x2="12" y2="19"></line>
                            <line x1="5" y1="12" x2="19" y2="12"></line>
                        </svg>
                        <span>إضافة قالب</span>
                    </button>
                </div>
            </div>

            {templates.length === 0 ? (
                <div className="templates-empty">
                    <div className="empty-icon">
                        <svg className="svg-icon-xl" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M14 3v4a1 1 0 0 0 1 1h4" />
                            <path d="M17 21h-10a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v11a2 2 0 0 1 -2 2" />
                        </svg>
                    </div>
                    <p>لا توجد قوالب</p>
                    <span className="empty-hint">أضف قوالب لإنشاء مستندات بسرعة</span>
                    <button
                        type="button"
                        className="btn-add-template"
                        style={{ marginTop: '16px' }}
                        onClick={() => setShowAddModal(true)}
                    >
                        إضافة قالب
                    </button>
                </div>
            ) : (
                <div className="templates-grid" id="templatesGrid">
                    {templates.map((template) => (
                        <TemplateCard
                            key={template.id}
                            template={template}
                            onOpen={() => handleOpenTemplate(template)}
                            onEdit={() => handleStartRename(template)}
                            onDelete={() => handleDeleteTemplate(template.id)}
                        />
                    ))}
                </div>
            )}

            {renameModalOpen && (
                <div className="template-rename-modal show" id="renameModal" onClick={handleCloseRenameModal}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                        <h3>تعديل اسم القالب</h3>
                        <input
                            id="templateNewName"
                            value={newTemplateName}
                            onChange={(e) => setNewTemplateName(e.target.value)}
                            placeholder="اسم القالب الجديد"
                            autoFocus
                            onKeyDown={(e) => e.key === 'Enter' && handleSaveTemplateName()}
                        />
                        <div className="modal-buttons">
                            <button id="saveTemplateName" type="button" onClick={handleSaveTemplateName}>
                                حفظ
                            </button>
                            <button id="cancelTemplateName" type="button" onClick={handleCloseRenameModal}>
                                إلغاء
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {showAddModal && (
                <AddTemplateModal
                    onClose={() => setShowAddModal(false)}
                    onSave={handleAddTemplate}
                />
            )}

            <ConfirmDeleteModal
                isOpen={showDeleteModal}
                onClose={() => {
                    setShowDeleteModal(false);
                    setTemplateToDelete(null);
                }}
                onConfirm={confirmDeleteTemplate}
                title="تأكيد حذف القالب"
                message="هل أنت متأكد من حذف هذا القالب؟"
                itemName={templateToDelete?.name}
                warningNote="لا يمكن التراجع عن هذا الإجراء"
            />

            {showReorderModal && (
                <ReorderTemplatesModal
                    templates={templates}
                    onClose={() => setShowReorderModal(false)}
                    onSave={handleSaveOrder}
                />
            )}

            <TemplateDetailModal
                template={selectedTemplate}
                isOpen={showDetailModal}
                onClose={() => {
                    setShowDetailModal(false);
                    setSelectedTemplate(null);
                }}
                onUseTemplate={handleUseTemplate}
                onDownloadTemplate={handleDownloadTemplate}
            />
        </section>
    );
};

export default TemplatesView;
