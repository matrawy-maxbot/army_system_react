/**
 * Filtered Faxes Controller
 * 
 * Business logic for filtered faxes management.
 * Handles page extraction, ordering, and validation.
 */

import * as fileSystem from '../../main/utils/fileSystem.js';
import path from 'path';

export default class FilteredFaxesController {
  constructor(filteredFaxesRepository, originalFaxesRepository, filesRepository, app = null) {
    this.filteredFaxesRepo = filteredFaxesRepository;
    this.originalFaxesRepo = originalFaxesRepository;
    this.filesRepo = filesRepository;
    this.app = app;
  }

  /**
   * Get base storage path
   */
  getStoragePath() {
    if (this.app && typeof this.app === 'function') {
      // Electron: use userData
      const storagePath = path.join(this.app('userData'), 'storage');
      console.log('[FilteredFaxesController] Using Electron storage path:', storagePath);
      return storagePath;
    } else {
      // Dev: use local directory
      const storagePath = path.join(process.cwd(), 'storage');
      console.log('[FilteredFaxesController] Using dev storage path:', storagePath);
      return storagePath;
    }
  }

  /**
   * Create a new filtered fax by extracting pages from original fax
   * @param {number} originalFaxId - Original fax ID
   * @param {string} name - Name for the filtered fax
   * @param {Array<number>} pageNumbers - Page numbers to extract (1-based)
   * @param {string} note - Optional note
   * @returns {Promise<Object>} Created filtered fax with details
   */
  async createFilteredFax(originalFaxId, name, pageNumbers, note = null) {
    try {
      console.log('[FilteredFaxesController] Creating filtered fax:', {
        originalFaxId,
        name,
        pageNumbers,
        note
      });

      // 1. Validate original fax exists
      const originalFax = this.originalFaxesRepo.getById(originalFaxId);
      console.log('[FilteredFaxesController] Original fax:', originalFax);
      
      if (!originalFax) {
        console.error('[FilteredFaxesController] Original fax not found');
        return {
          success: false,
          error: 'Original fax not found'
        };
      }

      // 2. Get original fax file
      const originalFile = this.filesRepo.getById(originalFax.file_id);
      console.log('[FilteredFaxesController] Original file:', originalFile);
      
      if (!originalFile) {
        console.error('[FilteredFaxesController] Original fax file not found');
        return {
          success: false,
          error: 'Original fax file not found'
        };
      }

      // 3. Validate file exists physically
      const fileValidation = await fileSystem.validateFile(originalFile.stored_path);
      console.log('[FilteredFaxesController] File validation:', fileValidation);
      
      if (!fileValidation.valid) {
        console.error('[FilteredFaxesController] File validation failed:', fileValidation.error);
        return {
          success: false,
          error: `Original fax file error: ${fileValidation.error}`
        };
      }

      // 4. Get PDF page count
      const pageCountResult = await fileSystem.getPdfPageCount(originalFile.stored_path);
      console.log('[FilteredFaxesController] Page count result:', pageCountResult);
      
      if (!pageCountResult.success) {
        console.error('[FilteredFaxesController] Failed to read PDF page count');
        return {
          success: false,
          error: 'Failed to read PDF page count'
        };
      }

      const totalPages = pageCountResult.pageCount;
      console.log('[FilteredFaxesController] Total pages:', totalPages);

      // 5. Validate page numbers
      if (!pageNumbers || pageNumbers.length === 0) {
        console.error('[FilteredFaxesController] No page numbers provided');
        return {
          success: false,
          error: 'At least one page must be selected'
        };
      }

      const invalidPages = pageNumbers.filter(num => num < 1 || num > totalPages);
      if (invalidPages.length > 0) {
        console.error('[FilteredFaxesController] Invalid page numbers:', invalidPages);
        return {
          success: false,
          error: `Invalid page numbers: ${invalidPages.join(', ')}. PDF has ${totalPages} pages.`
        };
      }

      // 6. Check if any page is already used
      for (const pageNum of pageNumbers) {
        const used = this.filteredFaxesRepo.checkIfPageUsed(originalFaxId, pageNum);
        if (used) {
          console.error('[FilteredFaxesController] Page already used:', { pageNum, used });
          return {
            success: false,
            error: `Page ${pageNum} is already used in "${used.filtered_fax_name}"`,
            usedInFilteredFax: {
              id: used.filtered_fax_id,
              name: used.filtered_fax_name
            }
          };
        }
      }

      // 7. Get storage path
      const storagePath = this.getStoragePath();
      console.log('[FilteredFaxesController] Storage path:', storagePath);

      // 8. Generate new file path
      const filePathInfo = fileSystem.generateStoredPath(
        path.join(storagePath, 'files'),
        `${name}.pdf`
      );
      console.log('[FilteredFaxesController] File path info:', filePathInfo);

      // Ensure directory exists
      await fileSystem.ensureDirectory(filePathInfo.directory);
      console.log('[FilteredFaxesController] Directory ensured:', filePathInfo.directory);

      // 9. Extract pages to new PDF
      console.log('[FilteredFaxesController] Extracting pages from:', originalFile.stored_path);
      console.log('[FilteredFaxesController] Extracting to:', filePathInfo.fullPath);
      
      const extractResult = await fileSystem.extractPdfPages(
        originalFile.stored_path,
        pageNumbers,
        filePathInfo.fullPath
      );
      console.log('[FilteredFaxesController] Extract result:', extractResult);

      if (!extractResult.success) {
        console.error('[FilteredFaxesController] Failed to extract pages:', extractResult.error);
        return {
          success: false,
          error: `Failed to extract pages: ${extractResult.error || 'Unknown error'}`
        };
      }

      // 10. Get file size
      const fileStats = await fileSystem.validateFile(filePathInfo.fullPath);
      const fileSize = fileStats.stats.size;
      console.log('[FilteredFaxesController] File size:', fileSize);

      // 11. Create file record in database
      const fileRecord = this.filesRepo.create({
        name: `${name}.pdf`,
        stored_path: filePathInfo.fullPath,
        original_path: null,
        extension: '.pdf',
        mime_type: 'application/pdf',
        size_bytes: fileSize,
        folder_id: null,
        source_file_id: originalFile.id
      });
      console.log('[FilteredFaxesController] File record created:', fileRecord);

      // 12. Prepare pages data
      const pagesData = pageNumbers.map((pageNum, index) => ({
        sourcePageNumber: pageNum,
        pageOrder: index + 1,
        isPrimary: index === pageNumbers.length - 1 // Last page is primary by default
      }));
      console.log('[FilteredFaxesController] Pages data:', pagesData);

      // 13. Create filtered fax record with pages (transaction)
      const filteredFax = this.filteredFaxesRepo.createTransaction(
        originalFaxId,
        fileRecord.id,
        name,
        pagesData,
        note
      );
      console.log('[FilteredFaxesController] Filtered fax created:', filteredFax);

      // 14. Get complete statistics
      const statistics = this.filteredFaxesRepo.getStatistics(filteredFax.id);
      console.log('[FilteredFaxesController] Statistics:', statistics);

      return {
        success: true,
        data: statistics
      };

    } catch (error) {
      console.error('[FilteredFaxesController] Error creating filtered fax:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get all filtered faxes
   * @returns {Promise<Object>} All filtered faxes
   */
  async getAllFilteredFaxes() {
    try {
      const faxes = this.filteredFaxesRepo.getAll();
      return {
        success: true,
        data: faxes
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get filtered fax by ID
   * @param {number} id - Filtered fax ID
   * @returns {Promise<Object>} Filtered fax details
   */
  async getFilteredFaxById(id) {
    try {
      const fax = this.filteredFaxesRepo.getById(id);
      if (!fax) {
        return {
          success: false,
          error: 'Filtered fax not found'
        };
      }

      return {
        success: true,
        data: fax
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get all filtered faxes for an original fax
   * @param {number} originalFaxId - Original fax ID
   * @returns {Promise<Object>} Filtered faxes
   */
  async getByOriginalFaxId(originalFaxId) {
    try {
      const faxes = this.filteredFaxesRepo.getByOriginalFaxId(originalFaxId);
      return {
        success: true,
        data: faxes
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Update filtered fax metadata
   * @param {number} id - Filtered fax ID
   * @param {Object} data - Data to update (name, note)
   * @returns {Promise<Object>} Update result
   */
  async updateFilteredFax(id, data) {
    try {
      console.log('[FilteredFaxesController] updateFilteredFax() called');
      console.log('[FilteredFaxesController] ID:', id);
      console.log('[FilteredFaxesController] Data:', JSON.stringify(data, null, 2));
      
      const fax = this.filteredFaxesRepo.getById(id);
      console.log('[FilteredFaxesController] Found fax:', fax ? `Yes (name: ${fax.name})` : 'No');
      
      if (!fax) {
        console.error('[FilteredFaxesController] Fax not found!');
        return {
          success: false,
          error: 'Filtered fax not found'
        };
      }

      console.log('[FilteredFaxesController] Calling repository update...');
      const updated = this.filteredFaxesRepo.update(id, data);
      console.log('[FilteredFaxesController] Update result:', updated);
      
      if (!updated) {
        console.error('[FilteredFaxesController] Update returned false - no changes made');
        return {
          success: false,
          error: 'No changes made'
        };
      }

      console.log('[FilteredFaxesController] Getting updated fax data...');
      const updatedFax = this.filteredFaxesRepo.getById(id);
      console.log('[FilteredFaxesController] Updated fax:', updatedFax);
      
      return {
        success: true,
        data: updatedFax
      };
    } catch (error) {
      console.error('[FilteredFaxesController] Error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Delete filtered fax (and its reply if exists via CASCADE)
   * @param {number} id - Filtered fax ID
   * @returns {Promise<Object>} Delete result
   */
  async deleteFilteredFax(id) {
    try {
      console.log('\n' + '='.repeat(60));
      console.log('🗑️  بدء عملية حذف الفاكس المفلتر');
      console.log('='.repeat(60));
      console.log(`📋 معرف الفاكس: ${id}`);
      
      const fax = this.filteredFaxesRepo.getById(id);
      if (!fax) {
        console.error('❌ الفاكس المفلتر غير موجود');
        return {
          success: false,
          error: 'Filtered fax not found'
        };
      }

      console.log(`✅ تم العثور على الفاكس: "${fax.name}"`);
      console.log(`📄 معرف الملف: ${fax.file_id}`);
      console.log(`📁 مسار الملف: ${fax.stored_path}`);

      // Check if has reply - for informational purposes and to delete reply's file
      const reply = this.filteredFaxesRepo.checkHasReply(id);
      let replyFileId = null;
      let replyFilePath = null;
      
      if (reply) {
        console.log('\n📬 تم العثور على رد مرتبط بالفاكس:');
        console.log(`   معرف الرد: ${reply.id}`);
        console.log(`   اسم الرد: "${reply.name}"`);
        console.log(`   حالة الرد: ${reply.status}`);
        console.log(`   📌 سيتم حذف الرد تلقائياً عبر CASCADE`);
        
        // Get reply's file info before it gets deleted by CASCADE
        const replyFile = this.filesRepo.getById(reply.file_id);
        if (replyFile) {
          replyFileId = replyFile.id;
          replyFilePath = replyFile.stored_path;
          console.log(`   معرف ملف الرد: ${replyFileId}`);
          console.log(`   مسار ملف الرد: ${replyFilePath}`);
        }
      } else {
        console.log('\n📭 لا يوجد رد مرتبط بهذا الفاكس');
      }

      const fileId = fax.file_id;
      const filePath = fax.stored_path;

      // 1. Delete filtered fax record first (pages cascade automatically, reply cascades via ON DELETE CASCADE)
      console.log('\n' + '-'.repeat(60));
      console.log('المرحلة 1️⃣: حذف سجل الفاكس من قاعدة البيانات');
      console.log('-'.repeat(60));
      this.filteredFaxesRepo.delete(id);
      console.log('✅ تم حذف سجل الفاكس من قاعدة البيانات');
      if (reply) {
        console.log('✅ تم حذف سجل الرد تلقائياً (CASCADE)');
      }
      console.log('✅ تم حذف جميع صفحات الفاكس تلقائياً (CASCADE)');

      // 2. Delete filtered fax file record
      console.log('\n' + '-'.repeat(60));
      console.log('المرحلة 2️⃣: حذف سجل ملف الفاكس من جدول الملفات');
      console.log('-'.repeat(60));
      console.log(`🔄 حذف سجل الملف: ${fileId}`);
      this.filesRepo.delete(fileId);
      console.log('✅ تم حذف سجل ملف الفاكس');

      // 3. Delete filtered fax physical file
      console.log('\n' + '-'.repeat(60));
      console.log('المرحلة 3️⃣: حذف الملف الفعلي للفاكس من القرص');
      console.log('-'.repeat(60));
      console.log(`🔄 حذف الملف: ${filePath}`);
      await fileSystem.deleteFile(filePath);
      console.log('✅ تم حذف الملف الفعلي للفاكس');

      // 4. Delete reply's file record and physical file if reply existed
      if (replyFileId && replyFilePath) {
        console.log('\n' + '-'.repeat(60));
        console.log('المرحلة 4️⃣: حذف ملفات الرد');
        console.log('-'.repeat(60));
        
        console.log(`🔄 حذف سجل ملف الرد: ${replyFileId}`);
        this.filesRepo.delete(replyFileId);
        console.log('✅ تم حذف سجل ملف الرد');
        
        console.log(`🔄 حذف الملف الفعلي للرد: ${replyFilePath}`);
        try {
          await fileSystem.deleteFile(replyFilePath);
          console.log('✅ تم حذف الملف الفعلي للرد');
        } catch (fileError) {
          console.warn('⚠️  فشل حذف الملف الفعلي للرد:', fileError.message);
          console.warn('   (تم تجاهل الخطأ - السجلات محذوفة)');
        }
      }

      const result = {
        success: true,
        message: 'Filtered fax deleted successfully' + (reply ? ' (and its reply)' : '')
      };
      
      console.log('\n' + '='.repeat(60));
      console.log('✅ اكتملت عملية الحذف بنجاح');
      console.log('='.repeat(60));
      console.log(`📊 النتيجة: تم حذف الفاكس${reply ? ' والرد المرتبط به' : ''}`);
      console.log('='.repeat(60) + '\n');
      
      return result;
    } catch (error) {
      console.error('\n' + '='.repeat(60));
      console.error('❌ فشلت عملية حذف الفاكس');
      console.error('='.repeat(60));
      console.error('الخطأ:', error.message);
      console.error('تفاصيل:', error.stack);
      console.error('='.repeat(60) + '\n');
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get pages for a filtered fax
   * @param {number} filteredFaxId - Filtered fax ID
   * @returns {Promise<Object>} Pages list
   */
  async getPages(filteredFaxId) {
    try {
      const fax = this.filteredFaxesRepo.getById(filteredFaxId);
      if (!fax) {
        return {
          success: false,
          error: 'Filtered fax not found'
        };
      }

      const pages = this.filteredFaxesRepo.getPages(filteredFaxId);
      return {
        success: true,
        data: pages
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get unused pages for an original fax
   * @param {number} originalFaxId - Original fax ID
   * @returns {Promise<Object>} Unused page numbers
   */
  async getUnusedPages(originalFaxId) {
    try {
      const originalFax = this.originalFaxesRepo.getById(originalFaxId);
      if (!originalFax) {
        return {
          success: false,
          error: 'Original fax not found'
        };
      }

      const file = this.filesRepo.getById(originalFax.file_id);
      if (!file) {
        return {
          success: false,
          error: 'Original fax file not found'
        };
      }

      // Get total page count
      const pageCountResult = await fileSystem.getPdfPageCount(file.stored_path);
      if (!pageCountResult.success) {
        return {
          success: false,
          error: 'Failed to read PDF'
        };
      }

      const totalPages = pageCountResult.pageCount;
      const usedPages = this.filteredFaxesRepo.getUsedPageNumbers(originalFaxId);

      // Calculate unused pages
      const unusedPages = [];
      for (let i = 1; i <= totalPages; i++) {
        if (!usedPages.includes(i)) {
          unusedPages.push(i);
        }
      }

      return {
        success: true,
        data: {
          total_pages: totalPages,
          used_pages: usedPages,
          unused_pages: unusedPages,
          unused_count: unusedPages.length
        }
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Set primary page for a filtered fax
   * @param {number} filteredFaxId - Filtered fax ID
   * @param {number} pageId - Page ID to set as primary
   * @returns {Promise<Object>} Result
   */
  async setPrimaryPage(filteredFaxId, pageId) {
    try {
      const fax = this.filteredFaxesRepo.getById(filteredFaxId);
      if (!fax) {
        return {
          success: false,
          error: 'Filtered fax not found'
        };
      }

      const page = this.filteredFaxesRepo.getPageById(pageId);
      if (!page) {
        return {
          success: false,
          error: 'Page not found'
        };
      }

      if (page.filtered_fax_id !== filteredFaxId) {
        return {
          success: false,
          error: 'Page does not belong to this filtered fax'
        };
      }

      const updated = this.filteredFaxesRepo.setPrimaryPage(filteredFaxId, pageId);
      if (!updated) {
        return {
          success: false,
          error: 'Failed to set primary page'
        };
      }

      return {
        success: true,
        message: 'Primary page set successfully'
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get statistics for a filtered fax
   * @param {number} filteredFaxId - Filtered fax ID
   * @returns {Promise<Object>} Statistics
   */
  async getStatistics(filteredFaxId) {
    try {
      const statistics = this.filteredFaxesRepo.getStatistics(filteredFaxId);
      if (!statistics) {
        return {
          success: false,
          error: 'Filtered fax not found'
        };
      }

      return {
        success: true,
        data: statistics
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Check dependencies (reply) before delete
   * @param {number} filteredFaxId - Filtered fax ID
   * @returns {Promise<Object>} Dependencies info
   */
  async checkDependencies(filteredFaxId) {
    try {
      const fax = this.filteredFaxesRepo.getById(filteredFaxId);
      if (!fax) {
        return {
          success: false,
          error: 'Filtered fax not found'
        };
      }

      const reply = this.filteredFaxesRepo.checkHasReply(filteredFaxId);

      return {
        success: true,
        data: {
          has_reply: !!reply,
          reply: reply || null,
          can_delete: !reply
        }
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get file details for a filtered fax
   * @param {number} filteredFaxId - Filtered fax ID
   * @returns {Promise<Object>} File details
   */
  async getFile(filteredFaxId) {
    try {
      const fax = this.filteredFaxesRepo.getById(filteredFaxId);
      if (!fax) {
        return {
          success: false,
          error: 'Filtered fax not found'
        };
      }

      const file = this.filesRepo.getById(fax.file_id);
      if (!file) {
        return {
          success: false,
          error: 'File not found'
        };
      }

      return {
        success: true,
        data: file
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Proxy methods to FilesController for file operations
   */

  async readFile(filteredFaxId) {
    const fileResult = await this.getFile(filteredFaxId);
    if (!fileResult.success) return fileResult;
    
    return await fileSystem.validateFile(fileResult.data.stored_path);
  }

  async pinFile(filteredFaxId) {
    const fax = this.filteredFaxesRepo.getById(filteredFaxId);
    if (!fax) {
      return { success: false, error: 'Filtered fax not found' };
    }
    return { success: true, message: 'Use filesController.pinFile with file_id' };
  }

  async unpinFile(filteredFaxId) {
    const fax = this.filteredFaxesRepo.getById(filteredFaxId);
    if (!fax) {
      return { success: false, error: 'Filtered fax not found' };
    }
    return { success: true, message: 'Use filesController.unpinFile with file_id' };
  }
}
