/**
 * Sidebar Component - Redesigned
 * الشريط الجانبي للوصول السريع
 * 
 * Features:
 * - Pinned archive items (المجلدات والملفات المثبتة)
 * - Quick reminders list (التذكيرات السريعة)
 * - Quick tasks list (المهمات السريعة)
 * - Quick lists access (الوصول السريع للقوائم)
 * - Backup management (إدارة النسخ الاحتياطية)
 */

import React, { useState, useEffect } from 'react';
import { dataAPI } from '../../services/electronAPI';
import { useAppState } from '../../context/AppStateContext';
import { useReminders } from '../../context/RemindersContext';
import { useTasks } from '../../context/TasksContext';
import { useArchive } from '../../context/ArchiveContext';
import archiveAPI from '../../services/archiveAPI';
import filesAPI from '../../services/filesAPI';
import listsAPI from '../../services/listsAPI';
import ReminderDetailModal from '../reminders/ReminderDetailModal';
import AddReminderModal from '../reminders/AddReminderModal';
import EditReminderModal from '../reminders/EditReminderModal';
import TaskDetailModal from '../tasks/TaskDetailModal';
import EditTaskModal from '../tasks/EditTaskModal';
import AddTaskModal from '../tasks/AddTaskModal';
import { 
    FolderViewModal, 
    EditFolderModal, 
    MoveFolderModal, 
    DeleteFolderModal,
    FileDetailModal 
} from '../archive';
import '../archive/FolderViewModal.css';

function Sidebar({ onSectionChange, onShowListDetails, onOpenPinnedFolder, onSettingsClick }) {
    const { 
        reminders: allReminders,
        getActiveReminders,
        toggleReminder,
        deleteReminder,
        createReminder,
        updateReminder
    } = useReminders();
    
    const {
        tasks: allTasks,
        getPendingTasks,
        createTask,
        updateTask,
        toggleTask,
        deleteTask
    } = useTasks();
    
    const {
        folders,
        getPinnedFolders,
        getFilesInFolder
    } = useArchive();
    
    const [sidebarReminders, setSidebarReminders] = useState([]);
    const [sidebarTasks, setSidebarTasks] = useState([]);
    const [lists, setLists] = useState([]);
    const [pinnedItems, setPinnedItems] = useState([]);
    const [pinnedFiles, setPinnedFiles] = useState([]);
    const { appState, setAppState, saveData } = useAppState();
    
    // Modal states
    const [viewingReminder, setViewingReminder] = useState(null);
    const [editingReminder, setEditingReminder] = useState(null);
    const [addingReminder, setAddingReminder] = useState(false);
    const [viewingTask, setViewingTask] = useState(null);
    const [editingTask, setEditingTask] = useState(null);
    const [addingTask, setAddingTask] = useState(false);
    const [viewingFolderId, setViewingFolderId] = useState(null);
    const [viewingFile, setViewingFile] = useState(null);
    const [editingFolderId, setEditingFolderId] = useState(null);
    const [movingFolderId, setMovingFolderId] = useState(null);
    const [deletingFolderId, setDeletingFolderId] = useState(null);
    const [unpinningItem, setUnpinningItem] = useState(null);
    
    // Section visibility states
    const [showPinned, setShowPinned] = useState(true);
    const [showReminders, setShowReminders] = useState(true);
    const [showTasks, setShowTasks] = useState(true);
    const [showLists, setShowLists] = useState(true);

    useEffect(() => {
        loadSidebarData();
    }, []);

    useEffect(() => {
        loadPinnedItems();
        
        // إضافة listener لتحديث العناصر المثبتة
        const handlePinnedItemsChanged = () => {
            loadPinnedItems();
        };
        
        window.addEventListener('pinnedItemsChanged', handlePinnedItemsChanged);
        
        return () => {
            window.removeEventListener('pinnedItemsChanged', handlePinnedItemsChanged);
        };
    }, [folders]); // Changed from appState.archiveCategories to folders

    // تحديث التذكيرات في Sidebar عند تغيير allReminders
    useEffect(() => {
        updateSidebarReminders();
    }, [allReminders]);

    // تحديث المهام في Sidebar عند تغيير allTasks
    useEffect(() => {
        updateSidebarTasks();
    }, [allTasks]);

    const updateSidebarReminders = () => {
        const activeReminders = getActiveReminders()
            .sort((a, b) => {
                const orderA = a.order !== undefined ? a.order : 999999;
                const orderB = b.order !== undefined ? b.order : 999999;
                return orderA - orderB;
            })
            .slice(0, 4);
        
        setSidebarReminders(activeReminders);
    };

    const updateSidebarTasks = () => {
        const pendingTasks = getPendingTasks()
            .sort((a, b) => {
                const orderA = a.sort_order !== undefined ? a.sort_order : 999999;
                const orderB = b.sort_order !== undefined ? b.sort_order : 999999;
                return orderA - orderB;
            })
            .slice(0, 3);
        
        setSidebarTasks(pendingTasks);
    };

    const loadSidebarData = async () => {
        try {
            // Load lists from backend API
            const listsResult = await listsAPI.getAll();
            console.log('Sidebar lists loaded:', listsResult); // Debug
            
            if (listsResult.success && listsResult.data) {
                // Sort lists by sort_order
                const sortedLists = (listsResult.data || []).sort((a, b) => {
                    const orderA = a.sort_order !== undefined ? a.sort_order : 999999;
                    const orderB = b.sort_order !== undefined ? b.sort_order : 999999;
                    return orderA - orderB;
                });

                setLists(sortedLists);
            } else {
                console.error('Failed to load lists:', listsResult.error);
                setLists([]);
            }
        } catch (error) {
            console.error('Error loading sidebar data:', error);
            setLists([]);
        }
    };

    const loadPinnedItems = async () => {
        // Get pinned folders from ArchiveContext
        const pinnedFolders = getPinnedFolders();
        
        const pinned = [];
        const allPinnedFiles = [];
        
        // Add pinned folders
        pinnedFolders.forEach(folder => {
            pinned.push({
                type: 'folder',
                id: folder.id,
                name: folder.name,
                categoryName: folder.categoryName,
                filesCount: folder.file_count || 0
            });
        });

        // Load pinned files from all folders
        try {
            // Get pinned files from Files API
            const pinnedFilesResult = await filesAPI.getAll({ is_pinned: 1 });
            
            if (pinnedFilesResult.success) {
                const files = pinnedFilesResult.data || [];
                
                files.forEach(file => {
                    // Find the folder this file belongs to
                    const folder = folders.find(f => f.id === file.folder_id);
                    
                    if (folder) {
                        allPinnedFiles.push({
                            type: 'file',
                            id: file.id,
                            name: file.name,
                            folderName: folder.name,
                            categoryName: folder.categoryName,
                            folderId: folder.id,
                            extension: file.extension,
                            size: file.size_bytes
                        });
                    }
                });
            }
        } catch (error) {
            console.error('Error loading pinned files:', error);
        }

        // Combine folders and files, sort by pin_order
        const allPinned = [...pinned, ...allPinnedFiles].sort((a, b) => {
            // Folders first, then files
            if (a.type === 'folder' && b.type === 'file') return -1;
            if (a.type === 'file' && b.type === 'folder') return 1;
            return 0;
        });

        setPinnedItems(allPinned);
        setPinnedFiles(allPinnedFiles);
    };

    const formatDate = (dateString) => {
        const date = new Date(dateString);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        const end = new Date(dateString);
        end.setHours(0, 0, 0, 0);
        
        const diffDays = Math.ceil((end - today) / (1000 * 60 * 60 * 24));
        
        if (diffDays === 0) {
            return `اليوم · ${date.getDate()} ${date.toLocaleDateString('ar-EG', { month: 'long' })}`;
        }
        
        return `${date.getDate()} ${date.toLocaleDateString('ar-EG', { month: 'long' })}`;
    };

    // حساب حالة التذكير بدقة
    const getReminderState = (endDate) => {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        const end = new Date(endDate);
        end.setHours(0, 0, 0, 0);
        
        const diffTime = end - today;
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        
        if (diffDays < 0) return { text: 'متأخر', class: 'overdue' };
        if (diffDays === 0) return { text: 'اليوم', class: 'today' };
        if (diffDays === 1) return { text: 'غداً', class: '' };
        
        // حساب الأشهر والأسابيع والأيام المتبقية بدقة
        const months = Math.floor(diffDays / 30);
        const remainingAfterMonths = diffDays % 30;
        const weeks = Math.floor(remainingAfterMonths / 7);
        const days = remainingAfterMonths % 7;
        
        // عد عدد المكونات (شهر، أسبوع، يوم)
        const componentsCount = (months > 0 ? 1 : 0) + (weeks > 0 ? 1 : 0) + (days > 0 ? 1 : 0);
        
        // إذا كانت المدة مكونة من جزئين أو أكثر، نعرضها كأيام
        if (componentsCount > 1) {
            if (diffDays === 2) return { text: 'بعد يومين', class: '' };
            return { text: `بعد ${diffDays} أيام`, class: '' };
        }
        
        // إذا كانت مكونة من جزء واحد فقط
        let text = 'بعد ';
        
        if (months > 0) {
            if (months === 1) text += 'شهر';
            else if (months === 2) text += 'شهرين';
            else text += `${months} أشهر`;
        } else if (weeks > 0) {
            if (weeks === 1) text += 'أسبوع';
            else if (weeks === 2) text += 'أسبوعين';
            else text += `${weeks} أسابيع`;
        } else if (days > 0) {
            if (days === 2) text += 'يومين';
            else text += `${days} أيام`;
        }
        
        return { text, class: '' };
    };

    const handleUnpinItem = async (item) => {
        try {
            if (item.type === 'folder') {
                // Unpin folder via API
                const result = await archiveAPI.updateFolder(item.id, {
                    is_pinned: 0
                });
                
                if (result.success) {
                    // Reload pinned items
                    await loadPinnedItems();
                } else {
                    alert('فشل في إلغاء التثبيت: ' + result.error);
                }
            } else if (item.type === 'file') {
                // Unpin file via API
                const result = await filesAPI.togglePin(item.id);
                
                if (result.success) {
                    // Reload pinned items
                    await loadPinnedItems();
                } else {
                    alert('فشل في إلغاء التثبيت: ' + result.error);
                }
            }
            
            setUnpinningItem(null);
        } catch (error) {
            console.error('Error unpinning item:', error);
            alert('حدث خطأ أثناء إلغاء التثبيت');
        }
    };

    const handleOpenPinnedItem = async (item) => {
        if (item.type === 'folder') {
            // تمرير folderId فقط مثل ArchivePage
            setViewingFolderId(item.id);
        } else if (item.type === 'file') {
            // Get file details from API
            try {
                const result = await filesAPI.get(item.id);
                
                if (result.success) {
                    const file = result.data;
                    const folder = folders.find(f => f.id === file.folder_id);
                    
                    setViewingFile({
                        ...file,
                        folderName: folder?.name || item.folderName,
                        folderId: file.folder_id,
                        categoryName: folder?.categoryName || item.categoryName,
                        categoryId: folder?.category_id
                    });
                }
            } catch (error) {
                console.error('Error loading file:', error);
            }
        }
    };

    const handleNavigate = (section) => {
        if (onSectionChange) {
            onSectionChange(section);
        }
        
        const sidebarButtons = document.querySelectorAll('.sidebar-btn');
        sidebarButtons.forEach(btn => {
            btn.classList.remove('active');
            if (btn.dataset.section === section) {
                btn.classList.add('active');
            }
        });
    };

    const handleListClick = (list) => {
        if (onShowListDetails) {
            onShowListDetails(list);
        }
    };

    const handleToggleTask = async (taskId) => {
        try {
            const result = await toggleTask(taskId);
            
            if (!result.success) {
                alert('حدث خطأ: ' + result.error);
            }
        } catch (error) {
            console.error('Error toggling task:', error);
            alert('حدث خطأ أثناء تحديث حالة المهمة');
        }
    };

    const handleAddTask = async (taskData) => {
        try {
            const data = {
                title: taskData.title,
                description: taskData.description || null,
                is_completed: false
            };

            const result = await createTask(data);
            
            if (result.success) {
                setAddingTask(false);
            } else {
                alert('حدث خطأ: ' + result.error);
            }
        } catch (error) {
            console.error('Error adding task:', error);
            alert('حدث خطأ أثناء إضافة المهمة');
        }
    };

    const handleEditTask = async (taskData) => {
        try {
            const data = {
                title: taskData.title,
                description: taskData.description || null
            };

            const result = await updateTask(editingTask.id, data);
            
            if (result.success) {
                setEditingTask(null);
            } else {
                alert('حدث خطأ: ' + result.error);
            }
        } catch (error) {
            console.error('Error editing task:', error);
            alert('حدث خطأ أثناء تعديل المهمة');
        }
    };

    const handleDeleteTask = async (taskId) => {
        if (!confirm('هل أنت متأكد من حذف هذه المهمة؟')) return;

        try {
            const result = await deleteTask(taskId);
            
            if (result.success) {
                setViewingTask(null);
                setEditingTask(null);
            } else {
                alert('حدث خطأ: ' + result.error);
            }
        } catch (error) {
            console.error('Error deleting task:', error);
            alert('حدث خطأ أثناء حذف المهمة');
        }
    };

    const handleToggleReminder = async (reminderId) => {
        try {
            await toggleReminder(reminderId);
            // لا حاجة لاستدعاء loadSidebarData - سيتم التحديث تلقائياً عبر useEffect
        } catch (error) {
            console.error('Error toggling reminder:', error);
        }
    };

    const handleDeleteReminder = async () => {
        try {
            if (!viewingReminder) return;
            
            await deleteReminder(viewingReminder.id);
            setViewingReminder(null);
            // لا حاجة لاستدعاء loadSidebarData - سيتم التحديث تلقائياً عبر useEffect
        } catch (error) {
            console.error('Error deleting reminder:', error);
        }
    };

    return (
        <>
            <aside className="sidebar">
                {/* Header */}
                <div className="sidebar-header">
                    <div>
                        <strong>مساحة العمل</strong>
                        <small className="sidebar-header-subtitle">الوصول السريع والمواعيد</small>
                    </div>
                    <div className="sidebar-toggle-buttons">
                        <button 
                            className="sidebar-toggle-btn welcome-btn"
                            onClick={() => handleNavigate('welcome')}
                            title="صفحة الترحيب"
                        >
                            <svg viewBox="0 0 24 24" fill="currentColor">
                                <path d="M12 2l.324 .001l.318 .004l.616 .017l.299 .013l.579 .034l.553 .046c4.785 .464 6.732 2.411 7.196 7.196l.046 .553l.034 .579c.005 .098 .01 .198 .013 .299l.017 .616l.005 .642l-.005 .642l-.017 .616l-.013 .299l-.034 .579l-.046 .553c-.464 4.785 -2.411 6.732 -7.196 7.196l-.553 .046l-.579 .034c-.098 .005 -.198 .01 -.299 .013l-.616 .017l-.642 .005l-.642 -.005l-.616 -.017l-.299 -.013l-.579 -.034l-.553 -.046c-4.785 -.464 -6.732 -2.411 -7.196 -7.196l-.046 -.553l-.034 -.579a28.058 28.058 0 0 1 -.013 -.299l-.017 -.616c-.003 -.21 -.005 -.424 -.005 -.642l.001 -.324l.004 -.318l.017 -.616l.013 -.299l.034 -.579l.046 -.553c.464 -4.785 2.411 -6.732 7.196 -7.196l.553 -.046l.579 -.034c.098 -.005 .198 -.01 .299 -.013l.616 -.017c.21 -.003 .424 -.005 .642 -.005zm.01 5l-.127 .007a1 1 0 0 0 0 1.986l.117 .007l.127 -.007a1 1 0 0 0 0 -1.986l-.117 -.007zm-.01 3a1 1 0 0 0 -.993 .883l-.007 .117v5l.007 .117a1 1 0 0 0 1.986 0l.007 -.117v-5l-.007 -.117a1 1 0 0 0 -.993 -.883z"/>
                            </svg>
                        </button>
                        <button 
                            className={`sidebar-toggle-btn ${showPinned ? 'active' : ''}`}
                            onClick={() => setShowPinned(!showPinned)}
                            title={showPinned ? 'إخفاء الملفات المثبتة' : 'إظهار الملفات المثبتة'}
                        >
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M15 4.5l-4 4l-4 1.5l-1.5 1.5l7 7l1.5 -1.5l1.5 -4l4 -4" />
                                <path d="M9 15l-4.5 4.5" />
                                <path d="M14.5 4l5.5 5.5" />
                            </svg>
                        </button>
                        <button 
                            className={`sidebar-toggle-btn ${showReminders ? 'active' : ''}`}
                            onClick={() => setShowReminders(!showReminders)}
                            title={showReminders ? 'إخفاء التذكيرات' : 'إظهار التذكيرات'}
                        >
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M10 5a2 2 0 1 1 4 0a7 7 0 0 1 4 6v3a4 4 0 0 0 2 3h-16a4 4 0 0 0 2 -3v-3a7 7 0 0 1 4 -6"/>
                                <path d="M9 17v1a3 3 0 0 0 6 0v-1"/>
                            </svg>
                        </button>
                        <button 
                            className={`sidebar-toggle-btn ${showTasks ? 'active' : ''}`}
                            onClick={() => setShowTasks(!showTasks)}
                            title={showTasks ? 'إخفاء المهام' : 'إظهار المهام'}
                        >
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M9 5H7a2 2 0 0 0 -2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2V7a2 2 0 0 0 -2 -2h-2"/>
                                <rect x="9" y="3" width="6" height="4" rx="2"/>
                                <path d="M9 12l2 2l4 -4"/>
                            </svg>
                        </button>
                        <button 
                            className={`sidebar-toggle-btn ${showLists ? 'active' : ''}`}
                            onClick={() => setShowLists(!showLists)}
                            title={showLists ? 'إخفاء القوائم' : 'إظهار القوائم'}
                        >
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <line x1="8" y1="6" x2="21" y2="6"/>
                                <line x1="8" y1="12" x2="21" y2="12"/>
                                <line x1="8" y1="18" x2="21" y2="18"/>
                                <line x1="3" y1="6" x2="3.01" y2="6"/>
                                <line x1="3" y1="12" x2="3.01" y2="12"/>
                                <line x1="3" y1="18" x2="3.01" y2="18"/>
                            </svg>
                        </button>
                        <button 
                            className="sidebar-toggle-btn settings-btn"
                            onClick={onSettingsClick}
                            title="الإعدادات"
                        >
                            <svg viewBox="0 0 24 24" fill="currentColor">
                                <path d="M14.647 4.081a.724 .724 0 0 0 1.08 .448c2.439 -1.485 5.23 1.305 3.745 3.744a.724 .724 0 0 0 .447 1.08c2.775 .673 2.775 4.62 0 5.294a.724 .724 0 0 0 -.448 1.08c1.485 2.439 -1.305 5.23 -3.744 3.745a.724 .724 0 0 0 -1.08 .447c-.673 2.775 -4.62 2.775 -5.294 0a.724 .724 0 0 0 -1.08 -.448c-2.439 1.485 -5.23 -1.305 -3.745 -3.744a.724 .724 0 0 0 -.447 -1.08c-2.775 -.673 -2.775 -4.62 0 -5.294a.724 .724 0 0 0 .448 -1.08c-1.485 -2.439 1.305 -5.23 3.744 -3.745a.722 .722 0 0 0 1.08 -.447c.673 -2.775 4.62 -2.775 5.294 0zm-2.647 4.919a3 3 0 1 0 0 6a3 3 0 0 0 0 -6" />
                            </svg>
                        </button>
                    </div>
                </div>

                {/* Content */}
                <div className="sidebar-content-wrapper">
                    <div className="sidebar-content">
                        {/* الملفات المثبتة */}
                        {showPinned && (
                        <section className="sidebar-section pinned">
                            <div className="sidebar-section-header">
                                <div className="sidebar-section-title">
                                    الملفات المثبتة
                                    {pinnedItems.length > 0 && (
                                        <span className="sidebar-count">{pinnedItems.length}</span>
                                    )}
                                </div>
                                <button 
                                    className="sidebar-view-all"
                                    onClick={() => handleNavigate('archive')}
                                >
                                    فتح الملفات ↗
                                </button>
                            </div>
                            <div className="sidebar-section-content">
                                {pinnedItems.length > 0 ? (
                                    <div className="file-grid">
                                        {pinnedItems.slice(0, 2).map(item => (
                                            <div 
                                                key={`${item.type}-${item.id}`}
                                                className="file"
                                            >
                                                <div className="file-top">
                                                    <span className="file-icon">
                                                        {item.type === 'folder' ? (
                                                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                                                                <path d="M5 4h4l3 3h7a2 2 0 0 1 2 2v8a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-11a2 2 0 0 1 2 -2"/>
                                                            </svg>
                                                        ) : (
                                                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                                                                <path d="M14 3v4a1 1 0 0 0 1 1h4"/>
                                                                <path d="M17 21h-10a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v11a2 2 0 0 1 -2 2z"/>
                                                            </svg>
                                                        )}
                                                    </span>
                                                    <span
                                                        style={{
                                                            background: 'transparent',
                                                            border: 'none',
                                                            cursor: 'pointer',
                                                            padding: '0',
                                                            color: '#f59e0b',
                                                            lineHeight: '1',
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            justifyContent: 'center'
                                                        }}
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            setUnpinningItem(item);
                                                        }}
                                                        title="إلغاء التثبيت"
                                                        role="button"
                                                        tabIndex={0}
                                                        onKeyPress={(e) => {
                                                            if (e.key === 'Enter' || e.key === ' ') {
                                                                e.stopPropagation();
                                                                setUnpinningItem(item);
                                                            }
                                                        }}
                                                    >
                                                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: '16px', height: '16px' }}>
                                                            <path d="M15 4.5l-4 4l-4 1.5l-1.5 1.5l7 7l1.5 -1.5l1.5 -4l4 -4" />
                                                            <path d="M9 15l-4.5 4.5" />
                                                            <path d="M14.5 4l5.5 5.5" />
                                                        </svg>
                                                    </span>
                                                </div>
                                                <div
                                                    style={{
                                                        background: 'transparent',
                                                        border: 'none',
                                                        cursor: 'pointer',
                                                        padding: '0',
                                                        width: '100%',
                                                        textAlign: 'right',
                                                        fontFamily: 'inherit'
                                                    }}
                                                    onClick={() => handleOpenPinnedItem(item)}
                                                    role="button"
                                                    tabIndex={0}
                                                    onKeyPress={(e) => {
                                                        if (e.key === 'Enter' || e.key === ' ') {
                                                            handleOpenPinnedItem(item);
                                                        }
                                                    }}
                                                >
                                                    <div className="file-title">{item.name}</div>
                                                    <div className="meta">
                                                        {item.type === 'folder' 
                                                            ? `مجلد · ${item.categoryName}`
                                                            : `مستند · ${item.folderName}`
                                                        }
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="sidebar-empty-state">
                                        <svg className="empty-icon" viewBox="0 0 24 24" fill="currentColor">
                                            <path d="M16 12a1 1 0 0 1 0 2v.01a1 1 0 0 1 0 -2.01v-.01z"/>
                                            <path d="M9 8a1 1 0 0 1 0 2v.01a1 1 0 1 1 0 -2.01v-.01z"/>
                                            <path d="M15 8a1 1 0 0 1 0 2v.01a1 1 0 0 1 0 -2.01v-.01z"/>
                                            <path d="M9 12a1 1 0 1 1 0 2v.01a1 1 0 0 1 0 -2.01v-.01z"/>
                                            <rect x="4" y="4" width="16" height="16" rx="2"/>
                                        </svg>
                                        <p>لا توجد عناصر مثبتة</p>
                                    </div>
                                )}
                            </div>
                        </section>
                        )}

                        {/* التذكيرات */}
                        {showReminders && (
                        <section className="sidebar-section reminders">
                            <div className="sidebar-section-header">
                                <div className="sidebar-section-title">
                                    التذكيرات
                                    {sidebarReminders.length > 0 && (
                                        <span className="sidebar-count">{sidebarReminders.length}</span>
                                    )}
                                </div>
                                <button 
                                    className="sidebar-add-btn"
                                    onClick={() => setAddingReminder(true)}
                                >
                                    + إضافة
                                </button>
                            </div>
                            <div className="sidebar-section-content">
                                {sidebarReminders.length > 0 ? (
                                    <>
                                        <div className="agenda">
                                            {sidebarReminders.map(reminder => {
                                                const state = getReminderState(reminder.reminder_date);
                                                return (
                                                    <button
                                                        key={reminder.id}
                                                        className={`reminder ${state.class}`}
                                                        style={{
                                                            background: 'transparent',
                                                            border: 'none',
                                                            cursor: 'pointer',
                                                            width: '100%',
                                                            fontFamily: 'inherit'
                                                        }}
                                                        onClick={() => setViewingReminder(reminder)}
                                                    >
                                                        <div>
                                                            <div className="rem-title">{reminder.title}</div>
                                                            <div className="rem-date">{formatDate(reminder.reminder_date)}</div>
                                                        </div>
                                                        <span className="state">{state.text}</span>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                        <div className="foot">
                                            <button 
                                                style={{
                                                    background: 'transparent',
                                                    border: 'none',
                                                    cursor: 'pointer',
                                                    fontFamily: 'inherit',
                                                    fontSize: '10px',
                                                    color: '#3478ed',
                                                    fontWeight: '600'
                                                }}
                                                onClick={() => handleNavigate('reminders')}
                                            >
                                                كل التذكيرات ←
                                            </button>
                                        </div>
                                    </>
                                ) : (
                                    <div className="sidebar-empty-state">
                                        <svg className="empty-icon" viewBox="0 0 24 24" fill="currentColor">
                                            <path d="M10 5a2 2 0 1 1 4 0a7 7 0 0 1 4 6v3a4 4 0 0 0 2 3h-16a4 4 0 0 0 2 -3v-3a7 7 0 0 1 4 -6"/>
                                            <path d="M9 17v1a3 3 0 0 0 6 0v-1"/>
                                        </svg>
                                        <p>لا توجد تذكيرات</p>
                                    </div>
                                )}
                            </div>
                        </section>
                        )}

                        {/* المهام */}
                        {showTasks && (
                        <section className="sidebar-section tasks">
                            <div className="sidebar-section-header">
                                <div className="sidebar-section-title">
                                    المهام
                                    {sidebarTasks.length > 0 && (
                                        <span className="sidebar-count">{sidebarTasks.length}</span>
                                    )}
                                </div>
                                <button 
                                    className="sidebar-add-btn"
                                    onClick={() => setAddingTask(true)}
                                >
                                    + إضافة
                                </button>
                            </div>
                            <div className="sidebar-section-content">
                                {sidebarTasks.length > 0 ? (
                                    sidebarTasks.map((task, index) => (
                                        <div
                                            key={task.id}
                                            className={`task ${task.isCompleted ? 'done' : ''}`}
                                            style={{
                                                background: 'white',
                                                border: '1px solid #e8eef8',
                                                borderRadius: '8px',
                                                cursor: 'pointer',
                                                fontFamily: 'inherit',
                                                width: '100%',
                                                marginBottom: index < sidebarTasks.length - 1 ? '8px' : '0'
                                            }}
                                            onClick={() => setViewingTask(task)}
                                            role="button"
                                            tabIndex={0}
                                            onKeyPress={(e) => {
                                                if (e.key === 'Enter' || e.key === ' ') {
                                                    setViewingTask(task);
                                                }
                                            }}
                                        >
                                            <button 
                                                className="check"
                                                style={{
                                                    border: '1.5px solid #9cb7e9',
                                                    cursor: 'pointer'
                                                }}
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleToggleTask(task.id);
                                                }}
                                                aria-label="إكمال المهمة"
                                            >
                                                {task.isCompleted ? '✓' : ''}
                                            </button>
                                            <div className="taskcopy">
                                                <b>{task.title}</b>
                                                <div className="meta">
                                                    موعد التسليم · {new Date(task.created_at).toLocaleDateString('ar-EG', {
                                                        day: 'numeric',
                                                        month: 'long'
                                                    })}
                                                </div>
                                            </div>
                                            <span className="priority">عادية</span>
                                        </div>
                                    ))
                                ) : (
                                    <div className="sidebar-empty-state">
                                        <svg className="empty-icon" viewBox="0 0 24 24" fill="currentColor">
                                            <path d="M9 5H7a2 2 0 0 0 -2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2V7a2 2 0 0 0 -2 -2h-2"/>
                                            <rect x="9" y="3" width="6" height="4" rx="2"/>
                                        </svg>
                                        <p>لا توجد مهمات</p>
                                    </div>
                                )}
                            </div>
                        </section>
                        )}

                        {/* القوائم */}
                        {showLists && (
                        <section className="sidebar-section lists">
                            <div className="sidebar-section-header">
                                <div className="sidebar-section-title">
                                    القوائم
                                    {lists.length > 0 && (
                                        <span className="sidebar-count">{lists.length}</span>
                                    )}
                                </div>
                                <button 
                                    className="sidebar-view-all"
                                    onClick={() => handleNavigate('lists')}
                                >
                                    إدارة ↗
                                </button>
                            </div>
                            <div className="sidebar-section-content">
                                {lists.length > 0 ? (
                                    <div className="chips">
                                        {lists.slice(0, 2).map(list => (
                                            <button
                                                key={list.id}
                                                className="chip"
                                                style={{
                                                    border: '1px solid #e5eaf1',
                                                    cursor: 'pointer',
                                                    fontFamily: 'inherit'
                                                }}
                                                onClick={() => handleListClick(list)}
                                            >
                                                <span 
                                                    className="dot" 
                                                    style={{ background: list.color || '#3478ed' }}
                                                ></span>
                                                <b>{list.name}</b>
                                                <span className="num">{list.items_count || 0}</span>
                                            </button>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="sidebar-empty-state">
                                        <svg className="empty-icon" viewBox="0 0 24 24" fill="currentColor">
                                            <path d="M9 5H7a2 2 0 0 0 -2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2V7a2 2 0 0 0 -2 -2h-2"/>
                                            <rect x="9" y="3" width="6" height="4" rx="2"/>
                                        </svg>
                                        <p>لا توجد قوائم</p>
                                    </div>
                                )}
                            </div>
                        </section>
                        )}

                        {/* النسخ الاحتياطية */}
                        <section className="sidebar-section">
                            <button
                                className="backup"
                                onClick={() => handleNavigate('backup')}
                                style={{
                                    cursor: 'pointer',
                                    fontFamily: 'inherit',
                                    width: '100%'
                                }}
                            >
                                <span className="backupicon">☁</span>
                                <span className="backupcopy">
                                    <b>النسخ الاحتياطية</b>
                                    <small>إدارة النسخ والاسترجاع</small>
                                </span>
                                <span className="arrow">‹</span>
                            </button>
                        </section>
                    </div>
                </div>
            </aside>

            {/* Modals */}
            {viewingReminder && (
                <ReminderDetailModal
                    reminder={viewingReminder}
                    onClose={() => setViewingReminder(null)}
                    onEdit={() => {
                        setEditingReminder(viewingReminder);
                        setViewingReminder(null);
                    }}
                    onToggle={handleToggleReminder}
                    onDelete={handleDeleteReminder}
                />
            )}

            {addingReminder && (
                <AddReminderModal
                    onClose={() => setAddingReminder(false)}
                    onSave={async (formData) => {
                        try {
                            const reminderData = {
                                title: formData.title,
                                description: formData.description || null,
                                reminder_date: formData.reminderDate,
                                filtered_fax_id: formData.linkedFilteredFaxId || null,
                                original_fax_id: formData.linkedOriginalFaxId || null,
                                is_active: true
                            };

                            const result = await createReminder(reminderData);
                            
                            if (result.success) {
                                setAddingReminder(false);
                            } else {
                                alert('فشل في إضافة التذكير: ' + (result.error || 'خطأ غير معروف'));
                            }
                        } catch (error) {
                            console.error('Error creating reminder:', error);
                            alert('حدث خطأ أثناء إضافة التذكير');
                        }
                    }}
                />
            )}

            {editingReminder && (
                <EditReminderModal
                    reminder={editingReminder}
                    onClose={() => setEditingReminder(null)}
                    onSave={async (formData) => {
                        try {
                            const reminderData = {
                                title: formData.title,
                                description: formData.description || null,
                                reminder_date: formData.reminderDate,
                                filtered_fax_id: formData.linkedFilteredFaxId || null,
                                original_fax_id: formData.linkedOriginalFaxId || null
                            };

                            const result = await updateReminder(editingReminder.id, reminderData);
                            
                            if (result.success) {
                                setEditingReminder(null);
                            } else {
                                alert('فشل في تحديث التذكير: ' + (result.error || 'خطأ غير معروف'));
                            }
                        } catch (error) {
                            console.error('Error updating reminder:', error);
                            alert('حدث خطأ أثناء تحديث التذكير');
                        }
                    }}
                />
            )}

            {viewingTask && !editingTask && (
                <TaskDetailModal
                    task={viewingTask}
                    onClose={() => setViewingTask(null)}
                    onEdit={() => setEditingTask(viewingTask)}
                    onDelete={handleDeleteTask}
                    onToggle={handleToggleTask}
                />
            )}

            {editingTask && (
                <EditTaskModal
                    task={editingTask}
                    onClose={() => {
                        setEditingTask(null);
                        setViewingTask(null);
                    }}
                    onSave={handleEditTask}
                />
            )}

            {addingTask && (
                <AddTaskModal
                    onClose={() => setAddingTask(false)}
                    onSave={handleAddTask}
                />
            )}

            {viewingFolderId && (
                <FolderViewModal
                    isOpen={true}
                    folderId={viewingFolderId}
                    onClose={() => setViewingFolderId(null)}
                    onEdit={(folderId) => {
                        setViewingFolderId(null);
                        setEditingFolderId(folderId);
                    }}
                    onMove={(folderId) => {
                        setViewingFolderId(null);
                        setMovingFolderId(folderId);
                    }}
                    onDelete={(folderId) => {
                        setViewingFolderId(null);
                        setDeletingFolderId(folderId);
                    }}
                />
            )}

            {editingFolderId && (
                <EditFolderModal
                    isOpen={true}
                    folderId={editingFolderId}
                    onClose={() => {
                        setEditingFolderId(null);
                    }}
                    onSave={() => {
                        setEditingFolderId(null);
                        loadSidebarData();
                    }}
                />
            )}

            {movingFolderId && (
                <MoveFolderModal
                    isOpen={true}
                    folderId={movingFolderId}
                    onClose={() => {
                        setMovingFolderId(null);
                    }}
                    onMove={() => {
                        setMovingFolderId(null);
                        loadSidebarData();
                    }}
                />
            )}

            {deletingFolderId && (
                <DeleteFolderModal
                    isOpen={true}
                    folderId={deletingFolderId}
                    onClose={() => {
                        setDeletingFolderId(null);
                    }}
                    onDelete={() => {
                        setDeletingFolderId(null);
                        loadSidebarData();
                    }}
                />
            )}

            {viewingFile && (
                <FileDetailModal
                    file={viewingFile}
                    onClose={() => setViewingFile(null)}
                    onUpdate={loadSidebarData}
                />
            )}

            {/* Unpin Confirmation Modal */}
            {unpinningItem && (
                <div 
                    className="fvm-dialog-backdrop" 
                    onClick={() => setUnpinningItem(null)}
                >
                    <div 
                        className="fvm-dialog" 
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="fvm-dialog-content">
                            <h2 className="fvm-dialog-title">إلغاء التثبيت؟</h2>
                            <p className="fvm-dialog-message">
                                سيتم إزالة <strong>{unpinningItem.name}</strong> من الملفات المثبتة في الشريط الجانبي.
                                <br />
                                يمكنك إعادة تثبيته في أي وقت.
                            </p>
                            <div className="fvm-dialog-actions">
                                <button 
                                    className="fvm-dialog-btn danger"
                                    onClick={() => handleUnpinItem(unpinningItem)}
                                >
                                    إلغاء التثبيت
                                </button>
                                <button 
                                    className="fvm-dialog-btn secondary"
                                    onClick={() => setUnpinningItem(null)}
                                >
                                    إلغاء
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}

export default Sidebar;
