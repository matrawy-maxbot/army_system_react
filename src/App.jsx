import React, { useState, useEffect } from 'react';
import { AppStateProvider, useAppState } from './context/AppStateContext';
import { SettingsProvider } from './context/SettingsContext';
import { ModalStackProvider } from './context/ModalStackContext';
import { RemindersProvider } from './context/RemindersContext';
import { TasksProvider } from './context/TasksContext';
import { TemplatesProvider } from './context/TemplatesContext';
import { ArchiveProvider } from './context/ArchiveContext';
import { MainPageProvider, useMainPage } from './context/MainPageContext';
import { ToastProvider, useToast } from './components/common/ToastContainer';
import { TitleBar, Header, Sidebar, TabBar, Footer } from './components/layout';
import { OriginalFaxSection, FaxGrid, UploadFaxModal, FilterFaxModal, DeleteFaxModal, FaxRepliesSection, FaxDetailModal, SelectFaxModal, SelectTemplateModal, ReplyDetailModal } from './components/faxes';
import AddToListsModal from './components/common/AddToListsModal';
import ConfirmPrintModal from './components/common/ConfirmPrintModal';
import ConfirmDeleteModal from './components/common/ConfirmDeleteModal';
import ListItemsView from './components/lists/ListItemsView';
import SearchResults from './components/common/SearchResults';
// import { FilesList } from './components/files';
import { RemindersList } from './components/reminders';
import { TasksList } from './components/tasks';
import { MainRemindersSection, MainClonedFilesSection } from './components/main';
import { ListsView } from './components/lists';
import { TemplatesView } from './components/templates';
import { SettingsModal } from './components/settings';
import settingsAPI from './services/settingsAPI';
import originalFaxesAPI from './services/originalFaxesAPI';

import ArchivePage from './pages/ArchivePage';
import BackupPage from './pages/BackupPage';
import TutorialPage from './pages/TutorialPage';
import LoginPage from './pages/LoginPage';
import WelcomePage from './pages/WelcomePage';
import './styles/files.css';
import './styles/main-page.css';

function AppContent() {
    const { updateState, appState } = useAppState();
    const { 
        originalFaxes,
        filteredFaxes: backendFilteredFaxes,
        replies,
        createReply,
        deleteFilteredFax,
        fetchFilteredFaxes,
        loading: mainPageLoading,
        error: mainPageError,
        checkIfInList
    } = useMainPage();
    const toast = useToast();
    
    // Check API connection on app start
    useEffect(() => {
        const checkConnection = async () => {
            try {
                console.log('🔄 Checking API connection...');
                const result = await settingsAPI.initialize();
                
                if (result.success) {
                    console.log('✅ API connected:', settingsAPI.getCurrentMode(), 'mode');
                    if (settingsAPI.getCurrentMode() === 'http') {
                        toast.success('متصل بـ Dev Server');
                    }
                } else {
                    console.error('❌ API connection failed:', result.error);
                    toast.error('فشل الاتصال بالخادم. تأكد من تشغيل: npm run server');
                }
            } catch (error) {
                console.error('❌ Failed to check connection:', error);
                toast.error('فشل الاتصال بالخادم');
            }
        };
        
        checkConnection();
    }, []);
    
    // Modal states
    const [showSettings, setShowSettings] = useState(false);
    const [showUploadFax, setShowUploadFax] = useState(false);
    const [showFilterFax, setShowFilterFax] = useState(false);
    const [showDeleteFax, setShowDeleteFax] = useState(false);
    const [showAddToLists, setShowAddToLists] = useState(false);
    const [itemToAddToLists, setItemToAddToLists] = useState(null);
    const [showListDetails, setShowListDetails] = useState(false);
    const [selectedList, setSelectedList] = useState(null);
    
    // Fax detail and reply modals
    const [showFaxDetail, setShowFaxDetail] = useState(false);
    const [selectedFaxId, setSelectedFaxId] = useState(null);
    const [showSelectFax, setShowSelectFax] = useState(false);
    const [showSelectTemplate, setShowSelectTemplate] = useState(false);
    const [tempSelectedFaxId, setTempSelectedFaxId] = useState(null);
    
    // Reply detail modal
    const [showReplyDetail, setShowReplyDetail] = useState(false);
    const [selectedReplyId, setSelectedReplyId] = useState(null);
    
    // Selection mode for faxes
    const [selectionMode, setSelectionMode] = useState(false);
    const [selectedFaxes, setSelectedFaxes] = useState(new Set());
    const [showPrintConfirm, setShowPrintConfirm] = useState(false);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    
    // Search mode
    const [searchMode, setSearchMode] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    
    // Section state - حالة التبديل بين الأقسام
    // Auth and onboarding states
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [hasSeenWelcome, setHasSeenWelcome] = useState(false);
    const [activeSection, setActiveSection] = useState('login');

    // Helper function to convert blob URL to base64 (not needed anymore - kept for compatibility)
    const blobUrlToBase64 = (blobUrl) => {
        return new Promise((resolve, reject) => {
            fetch(blobUrl)
                .then(res => res.blob())
                .then(blob => {
                    const reader = new FileReader();
                    reader.onloadend = () => resolve(reader.result);
                    reader.onerror = reject;
                    reader.readAsDataURL(blob);
                })
                .catch(reject);
        });
    };

    const handleSectionChange = (section) => {
        setActiveSection(section);
        
        // Update active class on sidebar buttons
        document.querySelectorAll('.sidebar-btn').forEach(btn => {
            btn.classList.remove('active');
            if (btn.dataset.section === section) {
                btn.classList.add('active');
            }
        });
    };

    const handleAddToLists = (item) => {
        setItemToAddToLists(item);
        setShowAddToLists(true);
    };

    const handleCloseAddToLists = () => {
        setShowAddToLists(false);
        setItemToAddToLists(null);
    };

    const handleShowListDetails = (list) => {
        setSelectedList(list);
        setShowListDetails(true);
    };

    const handleCloseListDetails = () => {
        setShowListDetails(false);
        setSelectedList(null);
    };

    const handleOpenPinnedFolder = (folderId) => {
        // الانتقال لصفحة الأرشيف وفتح المجلد
        setActiveSection('archive');
        // يمكن إضافة منطق لفتح المجلد مباشرة
    };

    // Handle fax card click
    const handleFaxCardClick = (faxId) => {
        setSelectedFaxId(faxId);
        setShowFaxDetail(true);
    };

    // Handle create reply
    const handleCreateReply = (faxId) => {
        setTempSelectedFaxId(faxId);
        setShowSelectTemplate(true);
    };

    // Handle template selected
    const handleTemplateSelected = async (template) => {
        if (!tempSelectedFaxId) return;

        const selectedFax = backendFilteredFaxes?.find(f => f.id === tempSelectedFaxId);

        // إنشاء رد جديد عبر Backend API
        const replyName = template ? `رد - ${template.name}` : 'مستند فارغ';
        const replyData = {
            filtered_fax_id: tempSelectedFaxId,
            file_id: null, // سيتم إضافته لاحقاً عند إنشاء الملف
            name: replyName,
            template_id: template?.id || null,
            status: 'draft',
            note: ''
        };

        const result = await createReply(replyData);

        if (result.success) {
            setShowSelectTemplate(false);
            setTempSelectedFaxId(null);

            toast.success(
                `تم إنشاء الرد "${replyName}" بنجاح للفاكس "${selectedFax?.name || selectedFax?.custom_name}"`,
                'تم إنشاء الرد'
            );
        } else {
            toast.error(result.error || 'فشل إنشاء الرد', 'خطأ');
        }
    };

    // Handle delete fax from detail modal
    const handleDeleteFaxFromDetail = async (faxId) => {
        const result = await deleteFilteredFax(faxId);
        
        if (result.success) {
            setShowFaxDetail(false);
            toast.success('تم حذف الفاكس بنجاح', 'تم الحذف');
        } else {
            toast.error(result.error || 'فشل حذف الفاكس', 'خطأ');
        }
    };

    // Check if fax is in lists - استخدام MainPageContext
    const isFaxInLists = (faxId) => {
        return checkIfInList(faxId, 'fax');
    };

    // Handle reply row click
    const handleReplyClick = (faxId) => {
        // Find the reply for this fax from backend replies
        const reply = replies?.find(r => r.filtered_fax_id === faxId);
        if (reply) {
            setSelectedReplyId(reply.id);
            setShowReplyDetail(true);
        }
    };

    // Selection mode handlers
    const handleToggleSelectionMode = () => {
        setSelectionMode(!selectionMode);
        setSelectedFaxes(new Set());
    };

    const handleToggleFaxSelection = (faxId) => {
        const newSelection = new Set(selectedFaxes);
        if (newSelection.has(faxId)) {
            newSelection.delete(faxId);
        } else {
            newSelection.add(faxId);
        }
        setSelectedFaxes(newSelection);
    };

    const handleSelectAll = () => {
        const allFaxIds = new Set();
        // Don't include original fax - only filtered faxes can be selected
        (backendFilteredFaxes || []).forEach(fax => allFaxIds.add(fax.id));
        setSelectedFaxes(allFaxIds);
    };

    const handleClearSelection = () => {
        setSelectedFaxes(new Set());
    };

    const handlePrintSelected = () => {
        if (selectedFaxes.size === 0) {
            toast.error('لم يتم تحديد أي فاكسات', 'خطأ');
            return;
        }
        setShowPrintConfirm(true);
    };

    const confirmPrint = () => {
        toast.success(`سيتم طباعة ${selectedFaxes.size} فاكس`, 'طباعة');
        console.log('Print faxes:', Array.from(selectedFaxes));
        setShowPrintConfirm(false);
    };

    const handleDeleteSelected = () => {
        if (selectedFaxes.size === 0) {
            toast.error('لم يتم تحديد أي فاكسات', 'خطأ');
            return;
        }
        setShowDeleteConfirm(true);
    };

    const confirmDelete = async () => {
        const faxIds = Array.from(selectedFaxes);
        let successCount = 0;
        let failCount = 0;

        for (const faxId of faxIds) {
            const result = await deleteFilteredFax(faxId);
            if (result.success) {
                successCount++;
            } else {
                failCount++;
            }
        }

        if (successCount > 0) {
            toast.success(`تم حذف ${successCount} فاكس بنجاح`, 'تم الحذف');
        }
        if (failCount > 0) {
            toast.error(`فشل حذف ${failCount} فاكس`, 'خطأ');
        }

        setSelectedFaxes(new Set());
        setSelectionMode(false);
        setShowDeleteConfirm(false);
    };

    return (
        <div className="app" dir="rtl">
            <TitleBar />
            
            {activeSection !== 'tutorial' && activeSection !== 'login' && activeSection !== 'welcome' && (
                <>
                    <TabBar onSectionChange={handleSectionChange} activeSection={activeSection} />
                    <Sidebar 
                        onSectionChange={handleSectionChange}
                        onShowListDetails={handleShowListDetails}
                        onOpenPinnedFolder={handleOpenPinnedFolder}
                        onSettingsClick={() => setShowSettings(true)}
                    />
                </>
            )}
            
            <main className={`container ${activeSection === 'tutorial' ? 'tutorial-mode' : ''} ${activeSection === 'login' ? 'login-mode' : ''} ${activeSection === 'welcome' ? 'welcome-mode' : ''}`}>
                {activeSection !== 'tutorial' && activeSection !== 'login' && activeSection !== 'welcome' && (
                    <Header 
                        onSettingsClick={() => setShowSettings(true)}
                        onDatePickerClick={() => toast.info('سيتم إضافة Date Picker قريباً')}
                        onSearch={(query) => {
                            // التوجيه إلى الصفحة الرئيسية تلقائياً
                            setActiveSection('main');
                            
                            // إذا كان الحقل فارغاً، إلغاء وضع البحث والرجوع للرئيسية
                            if (!query || query.trim() === '') {
                                setSearchMode(false);
                                setSearchQuery('');
                            } else {
                                // إذا كان هناك نص، تفعيل وضع البحث
                                setSearchQuery(query);
                                setSearchMode(true);
                            }
                        }}
                        onArchiveSearch={(query) => {
                            setActiveSection('archive');
                            toast.info(`البحث عن: ${query}`);
                        }}
                    />
                )}
                <div className="container-content">
                    {/* نتائج البحث */}
                    {searchMode && activeSection === 'main' && (
                        <SearchResults 
                            query={searchQuery} 
                            onClose={() => {
                                setSearchMode(false);
                                setSearchQuery('');
                            }} 
                        />
                    )}

                    {/* قسم الصفحة الرئيسية - الفئات والفاكسات */}
                    {activeSection === 'main' && !searchMode && (
                        <>
                            {/* Top Bar - Heading & Upload Button */}
                            <div className="topbar">
                                <div className="heading">
                                    <h1>الرئيسية</h1>
                                    <p>إدارة الفاكسات والردود والمتابعة</p>
                                </div>
                                <button 
                                    className="primary" 
                                    onClick={() => setShowUploadFax(true)}
                                >
                                    + رفع فاكس أصلي
                                </button>
                            </div>

                            {/* Workflow Progress */}
                            <div className="workflow">
                                <div className="workflow-head">
                                    <strong>مسار معالجة الفاكس</strong>
                                    <span>المرحلة 2 من 4</span>
                                </div>
                                <div className="steps">
                                    <div className="step done">
                                        <div className="circle">✓</div>
                                        <div className="label">
                                            رفع الفاكس
                                            <small>تم الرفع</small>
                                        </div>
                                    </div>
                                    <div className="step active">
                                        <div className="circle">2</div>
                                        <div className="label">
                                            فلترة الصفحات
                                            <small>قيد المعالجة</small>
                                        </div>
                                    </div>
                                    <div className="step">
                                        <div className="circle">3</div>
                                        <div className="label">
                                            الردود
                                            <small>إنشاء المستندات</small>
                                        </div>
                                    </div>
                                    <div className="step">
                                        <div className="circle">4</div>
                                        <div className="label">
                                            التذكيرات
                                            <small>المتابعة</small>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Faxes Section */}
                            <div className="section-head">
                                <div className="section-title">
                                    <h2>الفاكسات</h2>
                                    <span>{(backendFilteredFaxes?.length || 0) + (originalFaxes?.length || 0)} عناصر</span>
                                </div>
                                <div className="actions">
                                    {!selectionMode ? (
                                        <>
                                            <button onClick={handleToggleSelectionMode}>تحديد</button>
                                            <button 
                                                className="selected" 
                                                onClick={() => setShowFilterFax(true)}
                                            >
                                                فلترة الصفحات
                                            </button>
                                        </>
                                    ) : (
                                        <>
                                            <button 
                                                onClick={handlePrintSelected}
                                                disabled={selectedFaxes.size === 0}
                                                title="طباعة المحدد"
                                            >
                                                <svg className="svg-icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                                    <path d="M17 17h2a2 2 0 0 0 2 -2v-4a2 2 0 0 0 -2 -2h-14a2 2 0 0 0 -2 2v4a2 2 0 0 0 2 2h2"/>
                                                    <path d="M17 9v-4a2 2 0 0 0 -2 -2h-6a2 2 0 0 0 -2 2v4"/>
                                                    <path d="M7 13h10v8h-10z"/>
                                                </svg>
                                                طباعة
                                            </button>
                                            <button 
                                                onClick={handleDeleteSelected}
                                                disabled={selectedFaxes.size === 0}
                                                className="btn-danger"
                                                title="حذف المحدد"
                                            >
                                                <svg className="svg-icon-sm" viewBox="0 0 24 24" fill="currentColor">
                                                    <path d="M20 6a1 1 0 0 1 .117 1.993l-.117 .007h-.081l-.919 11a3 3 0 0 1 -2.824 2.995l-.176 .005h-8c-1.598 0 -2.904 -1.249 -2.992 -2.75l-.005 -.167l-.923 -11.083h-.08a1 1 0 0 1 -.117 -1.993l.117 -.007h16z"/>
                                                </svg>
                                                حذف
                                            </button>
                                            <button onClick={handleSelectAll} title="تحديد الكل">
                                                تحديد الكل
                                            </button>
                                            <button 
                                                onClick={handleToggleSelectionMode}
                                                className="selected"
                                                title="إلغاء التحديد"
                                            >
                                                إلغاء
                                            </button>
                                        </>
                                    )}
                                </div>
                            </div>

                            {/* Fax Grid */}
                            <div className="fax-grid">
                                {/* Original Fax Cards */}
                                {originalFaxes && originalFaxes.map((originalFax) => (
                                    <article 
                                        key={`original-${originalFax.id}`}
                                        className="fax-card original"
                                        data-name="الفاكس الأصلي"
                                        onClick={() => {
                                            // Original fax can always be clicked to open filter modal
                                            // It is not selectable in selection mode
                                            if (!selectionMode) {
                                                setShowFilterFax(true);
                                            }
                                        }}
                                        style={{ cursor: 'pointer' }}
                                    >
                                        
                                        <div className="preview">
                                            <span className="tag">الملف المصدر</span>
                                            <div className="paper">
                                                <i></i>
                                                <i></i>
                                                <i></i>
                                                <i></i>
                                                <div className="stamp"></div>
                                                <i></i>
                                            </div>
                                        </div>
                                        <div className="card-body">
                                            <div className="card-title">
                                                <strong>{originalFax.name || 'الفاكس الأصلي'}</strong>
                                                <span className="source">المصدر</span>
                                            </div>
                                            <div className="meta">
                                                <span>PDF · {originalFax.page_count || 0} صفحات · {originalFax.uploaded_at && new Date(originalFax.uploaded_at).toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
                                            </div>
                                        </div>
                                        
                                        {!selectionMode && (
                                            <>
                                                {/* Delete button - appears on hover */}
                                                <button 
                                                    className="fax-delete-btn"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setShowDeleteFax(true);
                                                    }}
                                                    title="حذف الفاكس الأصلي"
                                                >
                                                    <svg viewBox="0 0 24 24" fill="currentColor">
                                                        <path d="M20 6a1 1 0 0 1 .117 1.993l-.117 .007h-.081l-.919 11a3 3 0 0 1 -2.824 2.995l-.176 .005h-8c-1.598 0 -2.904 -1.249 -2.992 -2.75l-.005 -.167l-.923 -11.083h-.08a1 1 0 0 1 -.117 -1.993l.117 -.007h16z"/>
                                                        <path d="M14 2a2 2 0 0 1 2 2a1 1 0 0 1 -1.993 .117l-.007 -.117h-4l-.007 .117a1 1 0 0 1 -1.993 -.117a2 2 0 0 1 1.85 -1.995l.15 -.005h4z"/>
                                                    </svg>
                                                </button>
                                            </>
                                        )}
                                    </article>
                                ))}

                                {/* Filtered Faxes */}
                                {(backendFilteredFaxes || []).map((fax, index) => {
                                    const hasReply = replies?.some(r => r.filtered_fax_id === fax.id);
                                    const isInLists = isFaxInLists(fax.id);
                                    const isSelected = selectedFaxes.has(fax.id);
                                    
                                    // استخدام page_count من Backend مباشرة
                                    const totalPages = fax.page_count || 0;
                                    
                                    return (
                                        <article 
                                            key={fax.id} 
                                            className={`fax-card ${isSelected ? 'selected' : ''}`}
                                            data-name={fax.name || `فاكس ${index + 1}`}
                                            onClick={() => {
                                                if (selectionMode) {
                                                    handleToggleFaxSelection(fax.id);
                                                } else {
                                                    handleFaxCardClick(fax.id);
                                                }
                                            }}
                                        >
                                            {selectionMode && (
                                                <div className="selection-checkbox">
                                                    <input 
                                                        type="checkbox" 
                                                        checked={isSelected}
                                                        onChange={() => handleToggleFaxSelection(fax.id)}
                                                        onClick={(e) => e.stopPropagation()}
                                                    />
                                                </div>
                                            )}
                                            
                                            <div className="preview">
                                                <span className="tag">فاكس #{fax.faxNumber || index + 1}</span>
                                                <div className="paper">
                                                    <i></i>
                                                    <i></i>
                                                    <i></i>
                                                    <i></i>
                                                    <div className="stamp"></div>
                                                    <i></i>
                                                </div>
                                            </div>
                                            <div className="card-body">
                                                <div className="card-title">
                                                    <strong>{fax.name || `فاكس ${fax.faxNumber || index + 1}`}</strong>
                                                    <span className="meta">{new Date(fax.created_at || fax.uploaded_at || Date.now()).toLocaleDateString('ar-EG', { day: 'numeric', month: 'long' })}</span>
                                                </div>
                                                <div className="meta">
                                                    <span>{totalPages} صفحة · فاكس مفلتر</span>
                                                </div>
                                                
                                                {/* Check if there's a reply */}
                                                {hasReply ? (
                                                    <>
                                                        <div className="card-divider"></div>
                                                        <div 
                                                            className="file-row clickable" 
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                handleReplyClick(fax.id);
                                                            }}
                                                            title="عرض تفاصيل الرد"
                                                        >
                                                            <div className="word-icon">W</div>
                                                            <div className="file-info">
                                                                <strong>رد {fax.name || `فاكس ${index + 1}`}</strong>
                                                                <span>Word · مستند مرتبط</span>
                                                            </div>
                                                            <span className={`status status-${replies?.find(r => r.filtered_fax_id === fax.id)?.status || 'draft'}`}>
                                                                {replies?.find(r => r.filtered_fax_id === fax.id)?.status === 'completed' ? 'مكتمل' : 
                                                                 replies?.find(r => r.filtered_fax_id === fax.id)?.status === 'in_progress' ? 'قيد العمل' : 
                                                                 'مسودة'}
                                                            </span>
                                                            
                                                            {/* Chevron indicator - shows on hover */}
                                                            <span className="file-chevron">‹</span>
                                                        </div>
                                                    </>
                                                ) : (
                                                    <>
                                                        <div className="card-divider"></div>
                                                        <button 
                                                            className="add-filter" 
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                handleCreateReply(fax.id);
                                                            }}
                                                        >
                                                            + إنشاء رد لهذا الفاكس
                                                        </button>
                                                    </>
                                                )}
                                            </div>
                                            
                                            {!selectionMode && (
                                                <button 
                                                    className={`fax-star-btn ${isInLists ? 'in-list' : ''}`}
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        handleAddToLists({
                                                            type: 'fax',
                                                            id: fax.id,
                                                            fileName: fax.name || `فاكس ${index + 1}`
                                                        });
                                                    }}
                                                    title="إضافة إلى القوائم"
                                                >
                                                    <svg viewBox="0 0 24 24" fill={isInLists ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2">
                                                        <path d="M12 17.75l-6.172 3.245l1.179 -6.873l-5 -4.867l6.9 -1l3.086 -6.253l3.086 6.253l6.9 1l-5 4.867l1.179 6.873z"/>
                                                    </svg>
                                                </button>
                                            )}
                                        </article>
                                    );
                                })}
                            </div>

                            {/* Reminders Section */}
                            <div className="reminders">
                                <MainRemindersSection />
                            </div>

                            {/* Cloned Files Section */}
                            <div className="cloned-files-section">
                                <MainClonedFilesSection />
                            </div>
                        </>
                    )}

                    {/* قسم القوالب */}
                    {activeSection === 'templates' && <TemplatesView />}

                    {/* قسم التذكيرات */}
                    {activeSection === 'reminders' && <RemindersList />}

                    {/* قسم المهمات */}
                    {activeSection === 'tasks' && <TasksList />}

                    {/* قسم القوائم */}
                    {activeSection === 'lists' && <ListsView />}

                    {/* قسم الأرشفة */}
                    {activeSection === 'archive' && <ArchivePage />}
                    {activeSection === 'backup' && <BackupPage />}
                    
                    {/* صفحة الجولة التعليمية */}
                    {activeSection === 'tutorial' && <TutorialPage onBackClick={() => handleSectionChange('main')} />}
                    
                    {/* صفحة تسجيل الدخول */}
                    {activeSection === 'login' && <LoginPage onLogin={(password) => {
                        console.log('Login attempt with password:', password);
                        // يمكن إضافة منطق التحقق هنا
                        setIsAuthenticated(true);
                        toast.success('تم تسجيل الدخول بنجاح', 'تسجيل الدخول');
                        handleSectionChange('welcome');
                    }} />}
                    
                    {/* صفحة الترحيب */}
                    {activeSection === 'welcome' && (
                        <WelcomePage 
                            onBackClick={() => {
                                setHasSeenWelcome(true);
                                handleSectionChange('main');
                            }} 
                            onNavigateToTutorial={() => handleSectionChange('tutorial')}
                        />
                    )}
                </div>
            </main>
            
            {/* نظام الملفات اليومية */}
            {/* <FilesList /> */}
            
            {activeSection !== 'login' && activeSection !== 'welcome' && <Footer />}

            {/* Modals */}
            <UploadFaxModal 
                isOpen={showUploadFax}
                onClose={() => setShowUploadFax(false)}
            />

            <FilterFaxModal 
                isOpen={showFilterFax}
                onClose={() => setShowFilterFax(false)}
                originalFaxId={originalFaxes && originalFaxes.length > 0 ? originalFaxes[0].id : null}
            />

            <DeleteFaxModal 
                isOpen={showDeleteFax}
                onClose={() => setShowDeleteFax(false)}
                originalFaxId={originalFaxes && originalFaxes.length > 0 ? originalFaxes[0].id : null}
            />

            <AddToListsModal 
                isOpen={showAddToLists}
                onClose={handleCloseAddToLists}
                item={itemToAddToLists}
            />

            <SettingsModal 
                isOpen={showSettings}
                onClose={() => setShowSettings(false)}
            />

            {showListDetails && selectedList && (
                <ListItemsView
                    list={selectedList}
                    onClose={handleCloseListDetails}
                />
            )}

            {/* Fax Detail Modal */}
            {showFaxDetail && selectedFaxId && (
                <FaxDetailModal
                    isOpen={showFaxDetail}
                    onClose={() => setShowFaxDetail(false)}
                    faxId={selectedFaxId}
                    onAddToLists={(fax) => handleAddToLists({
                        type: 'fax',
                        id: fax.id,
                        fileName: fax.name
                    })}
                    onDelete={handleDeleteFaxFromDetail}
                />
            )}

            {/* Select Template Modal for Creating Reply */}
            {showSelectTemplate && (
                <SelectTemplateModal
                    isOpen={showSelectTemplate}
                    onClose={() => {
                        setShowSelectTemplate(false);
                        setTempSelectedFaxId(null);
                    }}
                    onSelect={handleTemplateSelected}
                    filteredFaxId={tempSelectedFaxId}
                />
            )}

            {/* Reply Detail Modal */}
            {showReplyDetail && selectedReplyId && (
                <ReplyDetailModal
                    isOpen={showReplyDetail}
                    onClose={() => setShowReplyDetail(false)}
                    replyId={selectedReplyId}
                />
            )}

            {/* Print Confirmation Modal */}
            <ConfirmPrintModal
                isOpen={showPrintConfirm}
                onClose={() => setShowPrintConfirm(false)}
                onConfirm={confirmPrint}
                title="تأكيد طباعة الفاكسات"
                message="هل أنت متأكد من طباعة الفاكسات المحددة؟"
                itemCount={`${selectedFaxes.size} فاكس`}
            />

            {/* Delete Confirmation Modal */}
            <ConfirmDeleteModal
                isOpen={showDeleteConfirm}
                onClose={() => setShowDeleteConfirm(false)}
                onConfirm={confirmDelete}
                title="تأكيد حذف الفاكسات"
                message="هل أنت متأكد من حذف الفاكسات المحددة؟"
                itemCount={`${selectedFaxes.size} فاكس`}
                warningNote="سيتم حذف الفاكسات نهائياً ولا يمكن التراجع عن هذا الإجراء"
            />
        </div>
    );
}

function App() {
    return (
        <ToastProvider>
            <SettingsProvider>
                <AppStateProvider>
                    <ModalStackProvider>
                        <RemindersProvider>
                            <TasksProvider>
                                <TemplatesProvider>
                                    <ArchiveProvider>
                                        <MainPageProvider>
                                            <AppContent />
                                        </MainPageProvider>
                                    </ArchiveProvider>
                                </TemplatesProvider>
                            </TasksProvider>
                        </RemindersProvider>
                    </ModalStackProvider>
                </AppStateProvider>
            </SettingsProvider>
        </ToastProvider>
    );
}

export default App;
