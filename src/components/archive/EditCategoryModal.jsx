/**
 * EditCategoryModal Component
 * نافذة تعديل فئة أرشيف
 */

import { useState, useEffect } from 'react';
import { useArchive } from '../../context/ArchiveContext';
import Modal from '../common/Modal';
import Button from '../common/Button';

const EditCategoryModal = ({ isOpen, onClose, categoryId }) => {
  const { getCategoryById, updateCategory } = useArchive();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const category = getCategoryById(categoryId);

  useEffect(() => {
    if (isOpen && category) {
      setName(category.name || '');
      setDescription(category.description || '');
      setError('');
    }
  }, [isOpen, category]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!name.trim()) {
      setError('الرجاء إدخال اسم الفئة');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const result = await updateCategory(categoryId, {
        name: name.trim(),
        description: description.trim() || null
      });

      if (result.success) {
        handleClose();
      } else {
        setError(result.error || 'حدث خطأ أثناء تحديث الفئة');
      }
    } catch (err) {
      console.error('Error updating category:', err);
      setError('حدث خطأ أثناء تحديث الفئة');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setName('');
    setDescription('');
    setError('');
    onClose();
  };

  if (!category) return null;

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="تعديل الفئة">
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="category-name">اسم الفئة *</label>
          <input
            id="category-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="مثال: مستندات إدارية"
            required
            autoFocus
            style={{
              width: '100%',
              padding: '10px',
              border: '1px solid #cbd5e1',
              borderRadius: '8px',
              fontSize: '14px'
            }}
          />
        </div>

        <div className="form-group" style={{ marginTop: '15px' }}>
          <label htmlFor="category-description">الوصف</label>
          <textarea
            id="category-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="وصف اختياري للفئة"
            rows={3}
            style={{
              width: '100%',
              padding: '10px',
              border: '1px solid #cbd5e1',
              borderRadius: '8px',
              fontSize: '14px',
              resize: 'vertical'
            }}
          />
        </div>

        {error && (
          <div className="error-message" style={{ marginTop: '10px', color: '#ef4444' }}>
            {error}
          </div>
        )}

        <div className="modal-actions" style={{ marginTop: '20px' }}>
          <Button type="submit" variant="primary" disabled={loading}>
            {loading ? 'جاري التحديث...' : 'تحديث الفئة'}
          </Button>
          <Button type="button" variant="secondary" onClick={handleClose} disabled={loading}>
            إلغاء
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default EditCategoryModal;
