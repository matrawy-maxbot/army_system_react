import React, { useState } from 'react';
import AddTaskModal from './AddTaskModal';
import EditTaskModal from './EditTaskModal';
import { useTasks } from '../../context/TasksContext';

const TasksList = () => {
    const { 
        tasks: allTasks, 
        loading,
        statistics,
        createTask, 
        updateTask, 
        toggleTask, 
        deleteTask 
    } = useTasks();
    
    const [filter, setFilter] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [sortNewest, setSortNewest] = useState(true);
    const [showAddModal, setShowAddModal] = useState(false);
    const [editingTask, setEditingTask] = useState(null);

    const handleAddTask = async (taskData) => {
        try {
            const data = {
                title: taskData.title,
                description: taskData.description || null,
                is_completed: false
            };

            const result = await createTask(data);
            
            if (result.success) {
                setShowAddModal(false);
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

    const handleDeleteTask = async (taskId) => {
        if (!confirm('هل أنت متأكد من حذف هذه المهمة؟')) return;

        try {
            const result = await deleteTask(taskId);
            
            if (result.success) {
                setEditingTask(null);
            } else {
                alert('حدث خطأ: ' + result.error);
            }
        } catch (error) {
            console.error('Error deleting task:', error);
            alert('حدث خطأ أثناء حذف المهمة');
        }
    };

    const getRelativeDate = (dateString) => {
        const date = new Date(dateString);
        const today = new Date();
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);

        today.setHours(0, 0, 0, 0);
        yesterday.setHours(0, 0, 0, 0);
        date.setHours(0, 0, 0, 0);

        if (date.getTime() === today.getTime()) return 'اليوم';
        if (date.getTime() === yesterday.getTime()) return 'أمس';
        
        const diffDays = Math.floor((today - date) / (1000 * 60 * 60 * 24));
        if (diffDays < 7) return `منذ ${diffDays} يوم`;
        if (diffDays < 30) return `منذ ${Math.floor(diffDays / 7)} أسبوع`;
        return `منذ ${Math.floor(diffDays / 30)} شهر`;
    };

    const getFilteredAndSortedTasks = () => {
        let filtered = [...allTasks];

        // فلترة حسب الحالة
        if (filter === 'open') {
            filtered = filtered.filter(t => !t.isCompleted);
        } else if (filter === 'done') {
            filtered = filtered.filter(t => t.isCompleted);
        }

        // فلترة حسب البحث
        if (searchQuery.trim()) {
            const query = searchQuery.toLowerCase();
            filtered = filtered.filter(t => 
                t.title.toLowerCase().includes(query) || 
                (t.description && t.description.toLowerCase().includes(query))
            );
        }

        // ترتيب
        filtered.sort((a, b) => {
            const dateA = new Date(a.created_at);
            const dateB = new Date(b.created_at);
            return sortNewest ? dateB - dateA : dateA - dateB;
        });

        return filtered;
    };

    const filteredTasks = getFilteredAndSortedTasks();
    const totalCount = statistics.total;
    const openCount = statistics.pending;
    const doneCount = statistics.completed;
    const progressPercent = totalCount > 0 ? (doneCount / totalCount) * 100 : 0;

    return (
        <main className="task-shell">
            <header className="task-top">
                <div>
                    <h1>المهام</h1>
                    <div className="task-sub">نظرة عامة على ما يحتاج إلى إنجاز</div>
                </div>
                <button className="task-primary" onClick={() => setShowAddModal(true)}>
                    إضافة مهمة
                </button>
            </header>

            <section className="task-overview" aria-label="ملخص المهام">
                <div className="task-metric">
                    <strong>{totalCount}</strong>
                    <span>إجمالي المهام</span>
                </div>
                <div className="task-metric">
                    <strong>{openCount}</strong>
                    <span>قيد التنفيذ</span>
                </div>
                <div className="task-metric">
                    <strong>{doneCount}</strong>
                    <span>مكتملة</span>
                </div>
                <div className="task-progress" aria-label="نسبة الإنجاز">
                    <i style={{ width: `${progressPercent}%` }}></i>
                </div>
            </section>

            <section className="task-toolbar" aria-label="أدوات المهام">
                <label className="task-search">
                    <input
                        type="search"
                        placeholder="ابحث في المهام..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        aria-label="ابحث في المهام"
                    />
                </label>
                <div className="task-filters" role="group" aria-label="تصفية المهام">
                    <button
                        className={`task-filter ${filter === 'all' ? 'active' : ''}`}
                        onClick={() => setFilter('all')}
                    >
                        الكل
                    </button>
                    <button
                        className={`task-filter ${filter === 'open' ? 'active' : ''}`}
                        onClick={() => setFilter('open')}
                    >
                        قيد التنفيذ
                    </button>
                    <button
                        className={`task-filter ${filter === 'done' ? 'active' : ''}`}
                        onClick={() => setFilter('done')}
                    >
                        مكتملة
                    </button>
                </div>
                <button
                    className="task-sort"
                    onClick={() => setSortNewest(!sortNewest)}
                >
                    {sortNewest ? 'الأحدث أولاً ↕' : 'الأقدم أولاً ↕'}
                </button>
            </section>

            <section className="task-list-container" aria-live="polite">
                {filteredTasks.length === 0 ? (
                    <div className="task-empty">لا توجد مهام مطابقة</div>
                ) : (
                    filteredTasks.map((task) => (
                        <article
                            key={task.id}
                            className={`task-item ${task.isCompleted ? 'done' : ''}`}
                        >
                            <input
                                className="task-check"
                                type="checkbox"
                                checked={task.isCompleted}
                                onChange={() => handleToggleTask(task.id)}
                                aria-label={`تحديد ${task.title} كمكتملة`}
                            />
                            <div className="task-main">
                                <div className="task-title">{task.title}</div>
                                {task.description && (
                                    <div className="task-note">{task.description}</div>
                                )}
                            </div>
                            <div className="task-meta">
                                <span>{getRelativeDate(task.created_at)}</span>
                                <span className={`task-status ${task.isCompleted ? 'done' : ''}`}>
                                    {task.isCompleted ? 'مكتملة' : 'قيد التنفيذ'}
                                </span>
                                <span className="task-actions">
                                    <button
                                        className="task-icon-btn"
                                        type="button"
                                        onClick={() => setEditingTask(task)}
                                    >
                                        تعديل
                                    </button>
                                    <button
                                        className="task-icon-btn"
                                        type="button"
                                        onClick={() => handleDeleteTask(task.id)}
                                    >
                                        حذف
                                    </button>
                                </span>
                            </div>
                        </article>
                    ))
                )}
            </section>

            {showAddModal && (
                <AddTaskModal
                    onClose={() => setShowAddModal(false)}
                    onSave={handleAddTask}
                />
            )}

            {editingTask && (
                <EditTaskModal
                    task={editingTask}
                    onClose={() => setEditingTask(null)}
                    onSave={handleEditTask}
                    onDelete={handleDeleteTask}
                />
            )}
        </main>
    );
};

export default TasksList;
