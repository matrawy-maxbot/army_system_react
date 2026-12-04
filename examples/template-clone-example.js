/**
 * مثال على استخدام ميزة استنساخ القوالب
 * Example: Template Clone Usage
 */

// ==========================================
// مثال 1: استخدام من React Component
// ==========================================

import React from 'react';
import { useTemplates } from '../context/TemplatesContext';

function MyTemplateUser() {
  const { templates, cloneTemplate } = useTemplates();
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState(null);
  const [clonedFile, setClonedFile] = React.useState(null);

  const handleUseTemplate = async (templateId) => {
    setLoading(true);
    setError(null);
    setClonedFile(null);

    try {
      // استنساخ القالب
      const result = await cloneTemplate(templateId);

      if (result.success) {
        setClonedFile(result.data.clonedFile);
        
        // طباعة معلومات الملف المنسوخ
        console.log('Template cloned successfully!');
        console.log('File ID:', result.data.clonedFile.id);
        console.log('File Path:', result.data.clonedFile.stored_path);
        console.log('File Size:', result.data.clonedFile.size_bytes, 'bytes');
        
        // يمكنك الآن فتح الملف أو القيام بعمليات أخرى
        // openFile(result.data.clonedFile.stored_path);
      } else {
        setError(result.error);
        console.error('Clone failed:', result.error);
      }
    } catch (err) {
      setError(err.message);
      console.error('Error:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h2>القوالب المتاحة</h2>
      
      {templates.map(template => (
        <div key={template.id}>
          <h3>{template.name}</h3>
          <button 
            onClick={() => handleUseTemplate(template.id)}
            disabled={loading}
          >
            {loading ? 'جاري الاستنساخ...' : 'استخدام القالب'}
          </button>
        </div>
      ))}

      {error && (
        <div style={{ color: 'red' }}>
          خطأ: {error}
        </div>
      )}

      {clonedFile && (
        <div style={{ color: 'green' }}>
          تم الاستنساخ بنجاح! المسار: {clonedFile.stored_path}
        </div>
      )}
    </div>
  );
}

// ==========================================
// مثال 2: استخدام مباشر من API
// ==========================================

import templatesAPI from '../services/templatesAPI';

async function cloneTemplateDirectly(templateId) {
  try {
    const result = await templatesAPI.clone(templateId);
    
    if (result.success) {
      console.log('✅ Template cloned!');
      console.log('Template:', result.data.template);
      console.log('Cloned File:', result.data.clonedFile);
      
      return result.data.clonedFile;
    } else {
      console.error('❌ Clone failed:', result.error);
      return null;
    }
  } catch (error) {
    console.error('❌ Error:', error);
    return null;
  }
}

// الاستخدام:
// const clonedFile = await cloneTemplateDirectly(1);

// ==========================================
// مثال 3: استخدام مع معالجة متقدمة
// ==========================================

async function useTemplateAdvanced(templateId, options = {}) {
  try {
    console.log(`Starting clone process for template ${templateId}...`);
    
    // 1. استنساخ القالب
    const cloneResult = await templatesAPI.clone(templateId);
    
    if (!cloneResult.success) {
      throw new Error(cloneResult.error);
    }
    
    const clonedFile = cloneResult.data.clonedFile;
    
    // 2. الحصول على معلومات التاريخ من المسار
    const pathMatch = clonedFile.stored_path.match(/copies[\\\/](\d+)[\\\/](\d+)[\\\/](\d+)/);
    if (pathMatch) {
      const [, year, month, day] = pathMatch;
      console.log(`File saved in: ${year}/${month}/${day}`);
    }
    
    // 3. فتح الملف (إذا كانت الوظيفة متاحة)
    if (options.openAfterClone && window.electron) {
      await window.electron.ipcRenderer.invoke('files:open', clonedFile.id);
    }
    
    // 4. إضافة إلى قائمة الملفات الحديثة (إذا لزم الأمر)
    if (options.addToRecent) {
      // addToRecentFiles(clonedFile);
    }
    
    // 5. إرجاع النتيجة
    return {
      success: true,
      file: clonedFile,
      template: cloneResult.data.template
    };
    
  } catch (error) {
    console.error('Failed to use template:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

// الاستخدام:
/*
const result = await useTemplateAdvanced(1, {
  openAfterClone: true,
  addToRecent: true
});

if (result.success) {
  console.log('Template ready:', result.file.stored_path);
}
*/

// ==========================================
// مثال 4: دفعة استنساخ (Batch Clone)
// ==========================================

async function cloneMultipleTemplates(templateIds) {
  const results = [];
  
  for (const templateId of templateIds) {
    try {
      console.log(`Cloning template ${templateId}...`);
      
      const result = await templatesAPI.clone(templateId);
      
      results.push({
        templateId,
        success: result.success,
        file: result.success ? result.data.clonedFile : null,
        error: result.success ? null : result.error
      });
      
      // إضافة تأخير صغير بين كل عملية
      await new Promise(resolve => setTimeout(resolve, 100));
      
    } catch (error) {
      results.push({
        templateId,
        success: false,
        file: null,
        error: error.message
      });
    }
  }
  
  // إحصائيات
  const successful = results.filter(r => r.success).length;
  const failed = results.filter(r => !r.success).length;
  
  console.log(`Clone batch completed: ${successful} succeeded, ${failed} failed`);
  
  return results;
}

// الاستخدام:
/*
const templateIds = [1, 2, 3, 4, 5];
const results = await cloneMultipleTemplates(templateIds);

results.forEach(result => {
  if (result.success) {
    console.log(`✅ Template ${result.templateId}: ${result.file.stored_path}`);
  } else {
    console.log(`❌ Template ${result.templateId}: ${result.error}`);
  }
});
*/

// ==========================================
// مثال 5: مع Error Handling متقدم
// ==========================================

class TemplateCloneError extends Error {
  constructor(message, code, details) {
    super(message);
    this.name = 'TemplateCloneError';
    this.code = code;
    this.details = details;
  }
}

async function safeCloneTemplate(templateId) {
  try {
    // 1. التحقق من صحة المعامل
    if (!templateId || typeof templateId !== 'number') {
      throw new TemplateCloneError(
        'Invalid template ID',
        'INVALID_INPUT',
        { templateId }
      );
    }
    
    // 2. محاولة الاستنساخ
    const result = await templatesAPI.clone(templateId);
    
    if (!result.success) {
      // تحديد نوع الخطأ
      let errorCode = 'UNKNOWN_ERROR';
      
      if (result.error.includes('not found')) {
        errorCode = 'TEMPLATE_NOT_FOUND';
      } else if (result.error.includes('permission')) {
        errorCode = 'PERMISSION_DENIED';
      } else if (result.error.includes('disk')) {
        errorCode = 'DISK_ERROR';
      }
      
      throw new TemplateCloneError(
        result.error,
        errorCode,
        { templateId, originalError: result.error }
      );
    }
    
    // 3. التحقق من صحة النتيجة
    if (!result.data || !result.data.clonedFile) {
      throw new TemplateCloneError(
        'Invalid response from server',
        'INVALID_RESPONSE',
        { result }
      );
    }
    
    return result.data.clonedFile;
    
  } catch (error) {
    // معالجة الأخطاء المخصصة
    if (error instanceof TemplateCloneError) {
      console.error(`Template Clone Error [${error.code}]:`, error.message);
      console.error('Details:', error.details);
      
      // يمكنك إضافة معالجة خاصة حسب نوع الخطأ
      switch (error.code) {
        case 'TEMPLATE_NOT_FOUND':
          alert('القالب المطلوب غير موجود');
          break;
        case 'PERMISSION_DENIED':
          alert('لا توجد صلاحيات كافية');
          break;
        case 'DISK_ERROR':
          alert('خطأ في القرص الصلب');
          break;
        default:
          alert('حدث خطأ غير متوقع');
      }
    } else {
      // أخطاء غير متوقعة
      console.error('Unexpected error:', error);
      alert('حدث خطأ غير متوقع');
    }
    
    throw error;
  }
}

// الاستخدام:
/*
try {
  const clonedFile = await safeCloneTemplate(1);
  console.log('Success:', clonedFile.stored_path);
} catch (error) {
  console.error('Failed to clone:', error.message);
}
*/

// ==========================================
// مثال 6: Hook مخصص لـ React
// ==========================================

import { useState, useCallback } from 'react';

function useTemplateClone() {
  const { cloneTemplate } = useTemplates();
  const [isCloning, setIsCloning] = useState(false);
  const [error, setError] = useState(null);
  const [lastClonedFile, setLastClonedFile] = useState(null);

  const clone = useCallback(async (templateId) => {
    setIsCloning(true);
    setError(null);
    
    try {
      const result = await cloneTemplate(templateId);
      
      if (result.success) {
        setLastClonedFile(result.data.clonedFile);
        return result.data.clonedFile;
      } else {
        setError(result.error);
        return null;
      }
    } catch (err) {
      setError(err.message);
      return null;
    } finally {
      setIsCloning(false);
    }
  }, [cloneTemplate]);

  const reset = useCallback(() => {
    setError(null);
    setLastClonedFile(null);
  }, []);

  return {
    clone,
    isCloning,
    error,
    lastClonedFile,
    reset
  };
}

// الاستخدام:
/*
function MyComponent() {
  const { clone, isCloning, error, lastClonedFile } = useTemplateClone();

  const handleClick = async () => {
    const file = await clone(1);
    if (file) {
      console.log('Cloned:', file.stored_path);
    }
  };

  return (
    <div>
      <button onClick={handleClick} disabled={isCloning}>
        {isCloning ? 'Cloning...' : 'Clone Template'}
      </button>
      {error && <div>Error: {error}</div>}
      {lastClonedFile && <div>Success: {lastClonedFile.stored_path}</div>}
    </div>
  );
}
*/

export {
  cloneTemplateDirectly,
  useTemplateAdvanced,
  cloneMultipleTemplates,
  safeCloneTemplate,
  useTemplateClone
};
