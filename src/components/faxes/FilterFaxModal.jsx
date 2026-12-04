import React, { useState, useEffect } from 'react';
import { useMainPage } from '../../context/MainPageContext';
import { useToast } from '../common/ToastContainer';

const FilterFaxModal = ({ isOpen, onClose, originalFaxId }) => {
    const {
        getOriginalFax,
        getOriginalFaxPageCount,
        getOriginalFaxPageImages,
        getOriginalFaxFilteredFaxes,
        createFilteredFax,
        deleteFilteredFax,
        fetchFilteredFaxes,
        loading
    } = useMainPage();
    const toast = useToast();
    
    const [tempFaxes, setTempFaxes] = useState([]);
    const [localPages, setLocalPages] = useState([]);
    const [viewMode, setViewMode] = useState('single'); // 'single', 'double', 'five'
    const [originalFax, setOriginalFax] = useState(null);
    const [pageCount, setPageCount] = useState(0);

    // Load original fax data when modal opens
    useEffect(() => {
        if (isOpen && originalFaxId) {
            loadOriginalFaxData();
        }
    }, [isOpen, originalFaxId]);

    const loadOriginalFaxData = async () => {
        try {
            console.log('[FilterFaxModal] Loading original fax data for ID:', originalFaxId);
            
            if (originalFaxId) {
                // Get original fax details
                console.log('[FilterFaxModal] Fetching original fax details...');
                const faxResult = await getOriginalFax(originalFaxId);
                console.log('[FilterFaxModal] Original fax result:', faxResult);
                
                if (faxResult.success) {
                    setOriginalFax(faxResult.data);
                    console.log('[FilterFaxModal] Original fax set:', faxResult.data);
                    
                    // Get page count
                    console.log('[FilterFaxModal] Fetching page count...');
                    const countResult = await getOriginalFaxPageCount(originalFaxId);
                    console.log('[FilterFaxModal] Page count result:', countResult);
                    
                    if (countResult.success) {
                        const pageCountValue = countResult.data.pageCount || 0;
                        setPageCount(pageCountValue);
                        console.log('[FilterFaxModal] Page count set:', pageCountValue);
                        
                        // Get existing filtered faxes for this original fax
                        console.log('[FilterFaxModal] Fetching existing filtered faxes...');
                        const filteredFaxesResult = await getOriginalFaxFilteredFaxes(originalFaxId);
                        console.log('[FilterFaxModal] Filtered faxes result:', filteredFaxesResult);
                        
                        // Get page images
                        console.log('[FilterFaxModal] Fetching page images...');
                        const imagesResult = await getOriginalFaxPageImages(originalFaxId);
                        console.log('[FilterFaxModal] Images result:', imagesResult);
                        
                        const pageImagesMap = new Map();
                        if (imagesResult.success && imagesResult.images) {
                            imagesResult.images.forEach(img => {
                                pageImagesMap.set(img.page, img.base64);
                            });
                        }
                        
                        // Build a map of page assignments from filtered_fax_pages
                        const pageAssignments = new Map(); // pageNumber -> { filteredFaxId, isPrimary }
                        const filteredFaxesMap = new Map(); // filteredFaxId -> fax data
                        
                        if (filteredFaxesResult.success && filteredFaxesResult.data) {
                            // Process each filtered fax
                            filteredFaxesResult.data.forEach((filteredFax, index) => {
                                filteredFaxesMap.set(filteredFax.id, {
                                    ...filteredFax,
                                    faxNumber: index + 1
                                });
                                
                                // Parse page_numbers if it's a JSON string
                                let pageNumbers = filteredFax.page_numbers;
                                if (typeof pageNumbers === 'string') {
                                    try {
                                        pageNumbers = JSON.parse(pageNumbers);
                                    } catch (e) {
                                        console.error('[FilterFaxModal] Failed to parse page_numbers:', e);
                                        pageNumbers = [];
                                    }
                                }
                                
                                // Mark pages as assigned
                                if (Array.isArray(pageNumbers)) {
                                    pageNumbers.forEach((pageNum, idx) => {
                                        pageAssignments.set(pageNum, {
                                            filteredFaxId: filteredFax.id,
                                            isPrimary: idx === 0 // First page is primary/standalone
                                        });
                                    });
                                }
                            });
                            
                            console.log('[FilterFaxModal] Page assignments map:', Array.from(pageAssignments.entries()));
                            console.log('[FilterFaxModal] Filtered faxes map:', Array.from(filteredFaxesMap.entries()));
                        }
                        
                        // Generate local pages with assignments and real images
                        const pages = [];
                        for (let i = 0; i < pageCountValue; i++) {
                            const pageNumber = i + 1;
                            const assignment = pageAssignments.get(pageNumber);
                            const thumbnailUrl = pageImagesMap.get(pageNumber) || `https://via.placeholder.com/200x280/e8eaed/1a202c?text=صفحة+${pageNumber}`;
                            
                            pages.push({
                                id: `page-${i}`,
                                pageIndex: i,
                                pageNumber: pageNumber,
                                thumbnailUrl: thumbnailUrl,
                                assignedFaxId: assignment ? `fax-${assignment.filteredFaxId}` : null,
                                isStandalone: assignment ? assignment.isPrimary : false
                            });
                        }
                        setLocalPages(pages);
                        console.log('[FilterFaxModal] Generated pages with assignments and images:', pages.length);
                        
                        // Reconstruct temp faxes from filtered faxes
                        const tempFaxesList = [];
                        filteredFaxesMap.forEach((filteredFax, filteredFaxId) => {
                            // Find all pages for this fax
                            const faxPages = pages.filter(p => p.assignedFaxId === `fax-${filteredFaxId}`);
                            const standalonePage = faxPages.find(p => p.isStandalone);
                            const dependentPages = faxPages.filter(p => !p.isStandalone);
                            
                            if (standalonePage) {
                                tempFaxesList.push({
                                    id: `fax-${filteredFaxId}`,
                                    existingId: filteredFaxId, // Track original ID for updates
                                    faxNumber: filteredFax.faxNumber,
                                    name: filteredFax.name,
                                    pageIds: [standalonePage.id],
                                    dependentPageIds: dependentPages.map(p => p.id),
                                    note: filteredFax.note || '',
                                    createdDate: filteredFax.created_at
                                });
                            }
                        });
                        
                        setTempFaxes(tempFaxesList);
                        console.log('[FilterFaxModal] Reconstructed temp faxes:', tempFaxesList);
                    }
                }
            }
        } catch (error) {
            console.error('[FilterFaxModal] Failed to load original fax data:', error);
        }
    };

    if (!isOpen) return null;

    const handleBackdropClick = (e) => {
        // إغلاق المودال فقط عند الضغط على الخلفية وليس على المحتوى
        if (e.target.classList.contains('modal')) {
            onClose();
        }
    };

    const createStandaloneFax = (pageId) => {
        const page = localPages.find(p => p.id === pageId);
        if (!page) return;

        const faxId = `fax-${Date.now()}`;
        
        // الرقم التالي هو عدد الفاكسات الموجودة + 1
        const faxNumber = tempFaxes.length + 1;

        const newFax = {
            id: faxId,
            faxNumber: faxNumber,
            name: `فاكس ${faxNumber}`,
            pageIds: [pageId],
            dependentPageIds: [],
            note: '',
            createdDate: new Date().toISOString()
        };

        setTempFaxes(prev => [...prev, newFax]);

        // Update page assignment locally
        const updatedPages = localPages.map(p =>
            p.id === pageId ? { ...p, assignedFaxId: faxId, isStandalone: true } : p
        );
        
        setLocalPages(updatedPages);
    };

    const addPageToFax = (pageId, faxId) => {
        const page = localPages.find(p => p.id === pageId);
        const fax = tempFaxes.find(f => f.id === faxId);
        if (!page || !fax) return;

        // Add to dependent pages
        setTempFaxes(prev => prev.map(f =>
            f.id === faxId
                ? { ...f, dependentPageIds: [...f.dependentPageIds, pageId] }
                : f
        ));

        // Update page locally
        const updatedPages = localPages.map(p =>
            p.id === pageId ? { ...p, assignedFaxId: faxId, isStandalone: false } : p
        );
        
        setLocalPages(updatedPages);
    };

    const unassignPage = (pageId) => {
        const page = localPages.find(p => p.id === pageId);
        if (!page) return;

        if (page.isStandalone) {
            // Remove the fax and reorder remaining faxes
            const updatedFaxes = tempFaxes
                .filter(f => f.id !== page.assignedFaxId)
                .map((fax, index) => ({
                    ...fax,
                    faxNumber: index + 1,
                    name: `فاكس ${index + 1}`
                }));
            
            setTempFaxes(updatedFaxes);
        } else {
            // Remove from dependent pages
            setTempFaxes(prev => prev.map(f =>
                f.id === page.assignedFaxId
                    ? { ...f, dependentPageIds: f.dependentPageIds.filter(id => id !== pageId) }
                    : f
            ));
        }

        // Update page locally
        const updatedPages = localPages.map(p =>
            p.id === pageId ? { ...p, assignedFaxId: null, isStandalone: false } : p
        );
        
        setLocalPages(updatedPages);
    };

    const handleConfirm = async () => {
        if (tempFaxes.length === 0) {
            toast.error('الرجاء إنشاء فاكس واحد على الأقل', 'خطأ');
            return;
        }

        try {
            console.log('[FilterFaxModal] Starting confirmation with', tempFaxes.length, 'faxes');
            let successCount = 0;
            let failCount = 0;
            let deleteCount = 0;

            // First, delete existing filtered faxes that were modified
            const faxesToDelete = tempFaxes.filter(fax => fax.existingId);
            if (faxesToDelete.length > 0) {
                console.log('[FilterFaxModal] Deleting', faxesToDelete.length, 'existing faxes before recreating...');
                
                for (const fax of faxesToDelete) {
                    try {
                        const deleteResult = await deleteFilteredFax(fax.existingId);
                        if (deleteResult.success) {
                            deleteCount++;
                            console.log('[FilterFaxModal] Deleted existing fax ID:', fax.existingId);
                        } else {
                            console.error('[FilterFaxModal] Failed to delete fax:', deleteResult.error);
                        }
                    } catch (error) {
                        console.error('[FilterFaxModal] Error deleting fax:', error);
                    }
                }
                
                console.log('[FilterFaxModal] Deleted', deleteCount, 'existing faxes');
            }

            // Now create/recreate all faxes
            for (const fax of tempFaxes) {
                console.log('[FilterFaxModal] Processing fax:', fax);
                
                // Get the main page (first page)
                const mainPage = localPages.find(p => p.id === fax.pageIds[0]);
                
                if (!mainPage) {
                    console.error('[FilterFaxModal] No main page found for fax:', fax);
                    failCount++;
                    continue;
                }

                console.log('[FilterFaxModal] Main page:', mainPage);

                // جمع كل أرقام الصفحات (الأساسية + التابعة)
                const allPageNumbers = [
                    mainPage.pageNumber, // الصفحة الأساسية
                    ...fax.dependentPageIds.map(pageId => {
                        const page = localPages.find(p => p.id === pageId);
                        return page?.pageNumber;
                    }).filter(Boolean) // إزالة أي undefined
                ];

                console.log('[FilterFaxModal] All page numbers:', allPageNumbers);

                const createData = {
                    original_fax_id: originalFaxId || originalFax?.id,
                    name: fax.name,
                    page_numbers: allPageNumbers,
                    note: fax.note || ''
                };
                
                console.log('[FilterFaxModal] Creating filtered fax with data:', createData);

                // إنشاء الفاكس المفلتر في الباك إند
                const result = await createFilteredFax(createData);
                console.log('[FilterFaxModal] Create result:', result);

                if (result.success) {
                    successCount++;
                    console.log('[FilterFaxModal] Success! Total successes:', successCount);
                } else {
                    console.error('[FilterFaxModal] Failed to create filtered fax:', result.error);
                    failCount++;
                }
            }

            // عرض النتيجة
            if (deleteCount > 0) {
                console.log('[FilterFaxModal] Deleted and recreated', deleteCount, 'existing faxes');
            }
            if (successCount > 0) {
                toast.success(`تم حفظ ${successCount} فاكس مفلتر بنجاح`, 'نجح');
            }
            if (failCount > 0) {
                toast.error(`فشل حفظ ${failCount} فاكس`, 'خطأ');
            }

            // إغلاق المودال وإعادة تحميل القائمة
            if (successCount > 0) {
                await fetchFilteredFaxes(); // Refresh the list
                onClose();
            }
            
        } catch (error) {
            console.error('[FilterFaxModal] Failed to save filtered faxes:', error);
            toast.error('حدث خطأ أثناء حفظ الفاكسات المفلترة', 'خطأ');
        }
    };

    const totalPages = localPages.length;
    const assignedPages = localPages.filter(p => p.assignedFaxId !== null).length;
    const unassignedPages = totalPages - assignedPages;

    const availableFaxes = tempFaxes.filter(f => f.faxNumber);

    return (
        <div className="modal active" id="faxFilterModal" onClick={handleBackdropClick}>
            <div className="modal-content modal-large">
                <div className="modal-header">
                    <button className="btn-close" id="closeFaxFilterModal" onClick={onClose}>
                        <svg className="svg-icon" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M6.707 5.293l5.293 5.292l5.293 -5.292a1 1 0 0 1 1.414 1.414l-5.292 5.293l5.292 5.293a1 1 0 0 1 -1.414 1.414l-5.293 -5.292l-5.293 5.292a1 1 0 1 1 -1.414 -1.414l5.292 -5.293l-5.292 -5.293a1 1 0 0 1 1.414 -1.414"/>
                        </svg>
                    </button>
                    
                    <div className="modal-header-content">
                        <h2>
                            <svg className="svg-icon-md" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M14 6m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0"/>
                                <path d="M4 6l8 0"/>
                                <path d="M16 6l4 0"/>
                                <path d="M8 12m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0"/>
                                <path d="M4 12l2 0"/>
                                <path d="M10 12l10 0"/>
                                <path d="M17 18m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0"/>
                                <path d="M4 18l11 0"/>
                                <path d="M19 18l1 0"/>
                            </svg>
                            فلترة صفحات الفاكس - حدد الصفحات التي تخصك
                        </h2>
                        
                        {/* أزرار طرق العرض */}
                        <div className="view-mode-buttons">
                            <button 
                                className={`view-mode-btn ${viewMode === 'single' ? 'active' : ''}`}
                                onClick={() => setViewMode('single')}
                                title="صفحة واحدة بعرض المودال"
                            >
                                <svg className="svg-icon-sm" viewBox="0 0 24 24" fill="currentColor">
                                    <rect x="4" y="4" width="16" height="16" rx="2" />
                                </svg>
                                <span>صفحة واحدة</span>
                            </button>
                            <button 
                                className={`view-mode-btn ${viewMode === 'double' ? 'active' : ''}`}
                                onClick={() => setViewMode('double')}
                                title="صفحتان بجانب بعض"
                            >
                                <svg className="svg-icon-sm" viewBox="0 0 24 24" fill="currentColor">
                                    <rect x="3" y="4" width="8" height="16" rx="2" />
                                    <rect x="13" y="4" width="8" height="16" rx="2" />
                                </svg>
                                <span>صفحتان</span>
                            </button>
                            <button 
                                className={`view-mode-btn ${viewMode === 'five' ? 'active' : ''}`}
                                onClick={() => setViewMode('five')}
                                title="خمس صفحات"
                            >
                                <svg className="svg-icon-sm" viewBox="0 0 24 24" fill="currentColor">
                                    <rect x="2" y="4" width="4" height="16" rx="1" />
                                    <rect x="7" y="4" width="4" height="16" rx="1" />
                                    <rect x="12" y="4" width="4" height="16" rx="1" />
                                    <rect x="17" y="4" width="5" height="16" rx="1" />
                                </svg>
                                <span>خمس صفحات</span>
                            </button>
                        </div>
                    </div>
                </div>

                <div className="modal-body">
                    <div className="filter-instructions">
                        <svg className="svg-icon" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M12 2c5.523 0 10 4.477 10 10a10 10 0 0 1 -19.995 .324l-.005 -.324l.004 -.28c.148 -5.393 4.566 -9.72 9.996 -9.72zm.01 13l-.127 .007a1 1 0 0 0 0 1.986l.117 .007l.127 -.007a1 1 0 0 0 0 -1.986l-.117 -.007zm-.01 -8a1 1 0 0 0 -.993 .883l-.007 .117v4l.007 .117a1 1 0 0 0 1.986 0l.007 -.117v-4l-.007 -.117a1 1 0 0 0 -.993 -.883z"/>
                        </svg>
                        <div>
                            <strong>طريقة الاستخدام:</strong>
                            <ul>
                                <li>اضغط على زر <strong>(+)</strong> الأزرق لإنشاء فاكس مستقل جديد</li>
                                <li>اضغط على أي <strong>رقم فاكس أخضر</strong> لإضافة الصفحة كتابعة لذلك الفاكس</li>
                                <li>جميع أرقام الفاكسات تظهر تلقائياً على الصفحات غير المخصصة</li>
                                <li>الصفحات المستقلة لها إطار أزرق، والصفحات التابعة لها إطار أخضر</li>
                            </ul>
                        </div>
                    </div>
                    
                    <div className="filter-stats" id="filterStats">
                        <div className="stat-item">
                            <span className="stat-label">إجمالي الصفحات:</span>
                            <span className="stat-value" id="totalPagesCount">{totalPages}</span>
                        </div>
                        <div className="stat-item">
                            <span className="stat-label">الفاكسات المنشأة:</span>
                            <span className="stat-value" id="createdFaxesCount">{tempFaxes.length}</span>
                        </div>
                        <div className="stat-item">
                            <span className="stat-label">صفحات غير مخصصة:</span>
                            <span className="stat-value" id="unassignedPagesCount">{unassignedPages}</span>
                        </div>
                    </div>
                    
                    <div className={`fax-pages-grid view-${viewMode}`} id="faxPagesGrid">
                        {localPages.map(page => {
                            const isAssigned = page.assignedFaxId !== null;
                            const isStandalone = page.isStandalone;
                            const fax = tempFaxes.find(f => f.id === page.assignedFaxId);

                            let itemClass = 'fax-page-item';
                            if (isAssigned && isStandalone) itemClass += ' standalone';
                            else if (isAssigned) itemClass += ' dependent';

                            return (
                                <div 
                                    key={page.id} 
                                    className={itemClass}
                                >
                                    <div className="fax-page-thumbnail">
                                        <img src={page.thumbnailUrl} alt={`صفحة ${page.pageIndex + 1}`} />
                                        <div className="fax-page-number">صفحة {page.pageIndex + 1}</div>
                                        
                                        {/* عرض جميع أرقام الفاكسات المتاحة + زر إضافة فاكس جديد */}
                                        {!isAssigned && availableFaxes.length > 0 && (
                                            <div className="fax-numbers-overlay">
                                                {availableFaxes.map(f => (
                                                    <button
                                                        key={f.id}
                                                        className="fax-number-btn"
                                                        onClick={() => addPageToFax(page.id, f.id)}
                                                        title={`إضافة إلى فاكس ${f.faxNumber}`}
                                                    >
                                                        {f.faxNumber}
                                                    </button>
                                                ))}
                                                <button 
                                                    className="fax-page-add-absolute"
                                                    onClick={() => createStandaloneFax(page.id)}
                                                    title="إنشاء فاكس مستقل جديد"
                                                >
                                                    <svg viewBox="0 0 24 24" fill="currentColor">
                                                        <path d="M12 4a1 1 0 0 1 1 1v6h6a1 1 0 0 1 0 2h-6v6a1 1 0 0 1 -2 0v-6h-6a1 1 0 0 1 0 -2h6v-6a1 1 0 0 1 1 -1"/>
                                                    </svg>
                                                </button>
                                            </div>
                                        )}
                                        
                                        {/* في حالة عدم وجود فاكسات، عرض زر (+) فقط */}
                                        {!isAssigned && availableFaxes.length === 0 && (
                                            <div className="fax-numbers-overlay">
                                                <button 
                                                    className="fax-page-add-absolute"
                                                    onClick={() => createStandaloneFax(page.id)}
                                                    title="إنشاء فاكس مستقل"
                                                >
                                                    <svg viewBox="0 0 24 24" fill="currentColor">
                                                        <path d="M12 4a1 1 0 0 1 1 1v6h6a1 1 0 0 1 0 2h-6v6a1 1 0 0 1 -2 0v-6h-6a1 1 0 0 1 0 -2h6v-6a1 1 0 0 1 1 -1"/>
                                                    </svg>
                                                </button>
                                            </div>
                                        )}
                                        
                                        {/* رقم الفاكس المخصص */}
                                        {isAssigned && (
                                            <div className={`fax-number-badge-assigned ${isStandalone ? 'standalone' : 'dependent'}`}>
                                                <span className="fax-number-text">{fax ? fax.faxNumber : '?'}</span>
                                            </div>
                                        )}
                                    </div>
                                    
                                    {/* Overlay للمعلومات والإجراءات */}
                                    <div className="fax-page-overlay">
                                        {isAssigned ? (
                                            <>
                                                <div className={`fax-status-overlay ${isStandalone ? 'standalone' : 'dependent'}`}>
                                                    <svg className="svg-icon-xs" viewBox="0 0 24 24" fill="currentColor">
                                                        <path d="M9 5H7a2 2 0 0 0 -2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2V7a2 2 0 0 0 -2 -2h-2" />
                                                        <rect x="9" y="3" width="6" height="4" rx="2" />
                                                    </svg>
                                                    <span>{isStandalone ? 'فاكس مستقل' : `تابع لفاكس ${fax?.faxNumber}`}</span>
                                                </div>
                                                <button 
                                                    className="fax-unassign-overlay-btn"
                                                    onClick={() => unassignPage(page.id)}
                                                    title="إلغاء التخصيص"
                                                >
                                                    <svg viewBox="0 0 24 24" fill="currentColor">
                                                        <path d="M6.707 5.293l5.293 5.292l5.293 -5.292a1 1 0 0 1 1.414 1.414l-5.292 5.293l5.292 5.293a1 1 0 0 1 -1.414 1.414l-5.293 -5.292l-5.293 5.292a1 1 0 1 1 -1.414 -1.414l5.292 -5.293l-5.292 -5.293a1 1 0 0 1 1.414 -1.414"/>
                                                    </svg>
                                                </button>
                                            </>
                                        ) : (
                                            <div className="fax-unassigned-overlay">
                                                <svg className="svg-icon-xs" viewBox="0 0 24 24" fill="currentColor">
                                                    <path d="M12 2c5.523 0 10 4.477 10 10a10 10 0 0 1 -19.995 .324l-.005 -.324l.004 -.28c.148 -5.393 4.566 -9.72 9.996 -9.72zm.01 13l-.127 .007a1 1 0 0 0 0 1.986l.117 .007l.127 -.007a1 1 0 0 0 0 -1.986l-.117 -.007zm-.01 -8a1 1 0 0 0 -.993 .883l-.007 .117v4l.007 .117a1 1 0 0 0 1.986 0l.007 -.117v-4l-.007 -.117a1 1 0 0 0 -.993 -.883z"/>
                                                </svg>
                                                <span>اختر رقم فاكس أو أنشئ جديداً</span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                    
                    <div className="form-actions" style={{ marginTop: '32px' }}>
                        <button type="button" className="btn-secondary" id="cancelFilterFax" onClick={onClose}>
                            إلغاء
                        </button>
                        <button type="button" className="btn-success" id="confirmFilterFax" onClick={handleConfirm}>
                            <svg className="svg-icon" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M17 3.34a10 10 0 1 1 -14.995 8.984l-.005 -.324l.005 -.324a10 10 0 0 1 14.995 -8.336zm-1.293 5.953a1 1 0 0 0 -1.32 -.083l-.094 .083l-3.293 3.292l-1.293 -1.292l-.094 -.083a1 1 0 0 0 -1.403 1.403l.083 .094l2 2l.094 .083a1 1 0 0 0 1.226 0l.094 -.083l4 -4l.083 -.094a1 1 0 0 0 -.083 -1.32z"/>
                            </svg>
                            تم - حفظ الفاكسات
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default FilterFaxModal;
