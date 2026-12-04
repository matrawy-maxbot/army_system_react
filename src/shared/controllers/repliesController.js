/**
 * Replies Controller
 * 
 * Business logic for replies management.
 * Handles reply creation, validation, and attachment management.
 */

import * as fileSystem from '../../main/utils/fileSystem.js';

export default class RepliesController {
  constructor(repliesRepository, filteredFaxesRepository, filesRepository, app = null) {
    this.repliesRepo = repliesRepository;
    this.filteredFaxesRepo = filteredFaxesRepository;
    this.filesRepo = filesRepository;
    this.app = app;
  }

  /**
   * Validate status
   * @param {string} status - Status to validate
   * @returns {boolean} True if valid
   */
  _validateStatus(status) {
    return ['draft', 'in_progress', 'completed'].includes(status);
  }

  /**
   * Create a new reply
   * @param {number} filteredFaxId - Filtered fax ID
   * @param {number} fileId - Reply file ID (optional - will create blank DOCX if not provided)
   * @param {string} name - Reply name
   * @param {number} templateId - Optional template ID
   * @param {string} status - Status (default: draft)
   * @param {string} note - Optional note
   * @returns {Promise<Object>} Created reply
   */
  async createReply(filteredFaxId, fileId = null, name, templateId = null, status = 'draft', note = null) {
    try {
      console.log('\n' + '='.repeat(60));
      console.log('📝 بدء عملية إنشاء رد جديد');
      console.log('='.repeat(60));
      console.log('📋 البيانات المستلمة:');
      console.log(`   معرف الفاكس المفلتر: ${filteredFaxId}`);
      console.log(`   اسم الرد: "${name}"`);
      console.log(`   معرف الملف: ${fileId || 'سيتم إنشاء ملف فارغ'}`);
      console.log(`   معرف القالب: ${templateId || 'بدون قالب'}`);
      console.log(`   الحالة: ${status}`);
      console.log(`   ملاحظة: ${note || 'بدون ملاحظة'}`);
      
      // 1. Validate required parameters
      console.log('\n' + '-'.repeat(60));
      console.log('المرحلة 1️⃣: التحقق من صحة البيانات');
      console.log('-'.repeat(60));
      
      if (!filteredFaxId || !name) {
        console.error('❌ فشل التحقق: بيانات مفقودة (معرف الفاكس أو الاسم)');
        return {
          success: false,
          error: 'filtered_fax_id and name are required'
        };
      }
      console.log('✅ البيانات المطلوبة موجودة');

      // 2. Validate status
      if (!this._validateStatus(status)) {
        console.error(`❌ حالة غير صالحة: ${status}`);
        return {
          success: false,
          error: 'Invalid status. Must be: draft, in_progress, or completed'
        };
      }
      console.log(`✅ الحالة صالحة: ${status}`);

      // 3. Check if filtered fax exists
      console.log('\n' + '-'.repeat(60));
      console.log('المرحلة 2️⃣: التحقق من وجود الفاكس المفلتر');
      console.log('-'.repeat(60));
      
      const filteredFax = this.filteredFaxesRepo.getById(filteredFaxId);
      if (!filteredFax) {
        console.error(`❌ الفاكس المفلتر ${filteredFaxId} غير موجود`);
        return {
          success: false,
          error: 'Filtered fax not found'
        };
      }
      console.log(`✅ تم العثور على الفاكس: "${filteredFax.name}"`);

      // 4. Check if filtered fax already has a reply (one-to-one relationship)
      console.log('\n' + '-'.repeat(60));
      console.log('المرحلة 3️⃣: التحقق من عدم وجود رد سابق');
      console.log('-'.repeat(60));
      
      const existingReply = this.repliesRepo.getByFilteredFaxId(filteredFaxId);
      if (existingReply) {
        console.error('❌ يوجد رد سابق لهذا الفاكس:');
        console.error(`   معرف الرد: ${existingReply.id}`);
        console.error(`   اسم الرد: "${existingReply.name}"`);
        console.error(`   حالة الرد: ${existingReply.status}`);
        return {
          success: false,
          error: 'Filtered fax already has a reply',
          existingReply: {
            id: existingReply.id,
            name: existingReply.name,
            status: existingReply.status
          }
        };
      }
      console.log('✅ لا يوجد رد سابق - يمكن المتابعة');

      // 5. If fileId not provided, create blank DOCX
      console.log('\n' + '-'.repeat(60));
      console.log('المرحلة 4️⃣: تحضير الملف');
      console.log('-'.repeat(60));
      
      let actualFileId = fileId;
      if (!fileId) {
        console.log('🔄 لم يتم توفير ملف - سيتم إنشاء مستند DOCX فارغ');
        const blankFileResult = await this._createBlankDocument(name, filteredFax);
        if (!blankFileResult.success) {
          console.error('❌ فشل إنشاء المستند الفارغ:', blankFileResult.error);
          return {
            success: false,
            error: `Failed to create blank document: ${blankFileResult.error}`
          };
        }
        actualFileId = blankFileResult.fileId;
        console.log(`✅ تم إنشاء مستند فارغ - معرف الملف: ${actualFileId}`);
      } else {
        console.log(`🔄 التحقق من وجود الملف ${fileId}`);
        // If fileId provided, check if file exists
        const file = this.filesRepo.getById(fileId);
        if (!file) {
          console.error(`❌ الملف ${fileId} غير موجود`);
          return {
            success: false,
            error: 'File not found'
          };
        }

        // Validate file exists physically
        const fileValidation = await fileSystem.validateFile(file.stored_path);
        if (!fileValidation.valid) {
          console.error('❌ خطأ في الملف:', fileValidation.error);
          return {
            success: false,
            error: `File error: ${fileValidation.error}`
          };
        }
        console.log('✅ الملف موجود وصالح');
      }

      // 6. If template_id provided, check if template exists
      if (templateId) {
        console.log('\n' + '-'.repeat(60));
        console.log('المرحلة 5️⃣: التحقق من القالب');
        console.log('-'.repeat(60));
        console.log(`🔄 التحقق من وجود القالب ${templateId}`);
        
        const template = this.filesRepo.db.prepare(
          'SELECT id FROM templates WHERE id = ?'
        ).get(templateId);
        
        if (!template) {
          console.error(`❌ القالب ${templateId} غير موجود`);
          return {
            success: false,
            error: 'Template not found'
          };
        }
        console.log('✅ القالب موجود');
      }

      // 7. Create reply record
      console.log('\n' + '-'.repeat(60));
      console.log('المرحلة 6️⃣: إنشاء سجل الرد في قاعدة البيانات');
      console.log('-'.repeat(60));
      console.log('🔄 إدراج سجل الرد...');
      
      const reply = this.repliesRepo.create(
        filteredFaxId,
        actualFileId,
        name,
        templateId,
        status,
        note
      );
      console.log(`✅ تم إنشاء سجل الرد - معرف الرد: ${reply.id}`);

      // 8. Get complete statistics
      console.log('\n' + '-'.repeat(60));
      console.log('المرحلة 7️⃣: جلب إحصائيات الرد الكاملة');
      console.log('-'.repeat(60));
      
      const statistics = this.repliesRepo.getStatistics(reply.id);
      
      console.log('\n' + '='.repeat(60));
      console.log('✅ اكتملت عملية إنشاء الرد بنجاح');
      console.log('='.repeat(60));
      console.log('📊 ملخص الرد المنشأ:');
      console.log(`   معرف الرد: ${reply.id}`);
      console.log(`   اسم الرد: "${name}"`);
      console.log(`   معرف الفاكس: ${filteredFaxId}`);
      console.log(`   معرف الملف: ${actualFileId}`);
      console.log(`   الحالة: ${status}`);
      console.log('='.repeat(60) + '\n');

      return {
        success: true,
        data: statistics
      };

    } catch (error) {
      console.error('\n' + '='.repeat(60));
      console.error('❌ فشلت عملية إنشاء الرد');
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
   * Create a blank DOCX document
   * @private
   * @param {string} name - Document name
   * @param {Object} filteredFax - Filtered fax data for context
   * @returns {Promise<Object>} Result with fileId
   */
  async _createBlankDocument(name, filteredFax) {
    try {
      console.log('\n   ' + '·'.repeat(50));
      console.log('   📄 إنشاء مستند DOCX فارغ');
      console.log('   ' + '·'.repeat(50));
      console.log(`   اسم المستند: "${name}"`);
      
      const path = await import('path');
      const fs = await import('fs');
      const { Document, Packer, Paragraph, TextRun, AlignmentType } = await import('docx');
      
      // Get storage base path from app or use default
      const storagePath = this.app?.getPath?.('userData') || './storage';
      console.log(`   مسار التخزين: ${storagePath}`);
      
      // Create replies directory
      const repliesFolder = path.join(storagePath, 'replies');
      await fileSystem.ensureDirectory(repliesFolder);
      console.log(`   مجلد الردود: ${repliesFolder}`);
      
      // Create filename
      const timestamp = Date.now();
      const sanitizedName = name.replace(/[^a-zA-Z0-9\u0600-\u06FF\s]/g, '_');
      const fileName = `${sanitizedName}_${timestamp}.docx`;
      const filePath = path.join(repliesFolder, fileName);
      console.log(`   اسم الملف: ${fileName}`);
      
      // Create blank DOCX with basic structure
      console.log('   🔄 إنشاء محتوى المستند...');
      const doc = new Document({
        sections: [{
          properties: {
            page: {
              margin: {
                top: 1440,  // 1 inch
                right: 1440,
                bottom: 1440,
                left: 1440
              }
            }
          },
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [
                new TextRun({
                  text: name,
                  bold: true,
                  size: 32, // 16pt
                  font: 'Arial'
                })
              ]
            }),
            new Paragraph({
              text: ""
            }),
            new Paragraph({
              alignment: AlignmentType.RIGHT,
              children: [
                new TextRun({
                  text: `التاريخ: ${new Date().toLocaleDateString('ar-EG')}`,
                  font: 'Arial',
                  size: 24,
                  rightToLeft: true
                })
              ]
            }),
            new Paragraph({
              text: ""
            }),
            new Paragraph({
              alignment: AlignmentType.RIGHT,
              children: [
                new TextRun({
                  text: "",
                  font: 'Arial',
                  size: 24,
                  rightToLeft: true
                })
              ]
            })
          ]
        }]
      });
      
      // Generate and write DOCX
      console.log('   🔄 توليد ملف DOCX...');
      const buffer = await Packer.toBuffer(doc);
      console.log(`   ✅ تم توليد البيانات (${(buffer.length / 1024).toFixed(2)} KB)`);
      
      console.log('   🔄 كتابة الملف على القرص...');
      await fs.promises.writeFile(filePath, buffer);
      
      // Get file size
      const stats = await fs.promises.stat(filePath);
      console.log(`   ✅ تم حفظ الملف (${(stats.size / 1024).toFixed(2)} KB)`);
      
      // Register file in database
      console.log('   🔄 تسجيل الملف في قاعدة البيانات...');
      const fileRecord = this.filesRepo.create({
        name: fileName,
        stored_path: filePath,
        original_path: filePath,
        extension: 'docx',
        mime_type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        size_bytes: stats.size,
        folder_id: null,
        source_file_id: null,
        is_pinned: 0,
        pin_order: null
      });
      console.log(`   ✅ تم تسجيل الملف - معرف: ${fileRecord.id}`);
      console.log('   ' + '·'.repeat(50));
      
      return {
        success: true,
        fileId: fileRecord.id,
        filePath: filePath
      };
    } catch (error) {
      console.error('   ' + '·'.repeat(50));
      console.error('   ❌ فشل إنشاء المستند الفارغ');
      console.error('   ' + '·'.repeat(50));
      console.error('   الخطأ:', error.message);
      console.error('   تفاصيل:', error.stack);
      console.error('   ' + '·'.repeat(50));
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get all replies
   * @returns {Promise<Object>} All replies
   */
  async getAllReplies() {
    try {
      const replies = this.repliesRepo.getAll();
      return {
        success: true,
        data: replies
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get reply by ID
   * @param {number} id - Reply ID
   * @returns {Promise<Object>} Reply details
   */
  async getReplyById(id) {
    try {
      // استخدام getStatistics بدلاً من getById للحصول على معلومات القالب
      const reply = this.repliesRepo.getStatistics(id);
      if (!reply) {
        return {
          success: false,
          error: 'Reply not found'
        };
      }

      return {
        success: true,
        data: reply
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get reply by filtered fax ID
   * @param {number} filteredFaxId - Filtered fax ID
   * @returns {Promise<Object>} Reply details
   */
  async getReplyByFilteredFaxId(filteredFaxId) {
    try {
      const reply = this.repliesRepo.getByFilteredFaxId(filteredFaxId);
      if (!reply) {
        return {
          success: false,
          error: 'No reply found for this filtered fax'
        };
      }

      return {
        success: true,
        data: reply
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Update reply
   * @param {number} id - Reply ID
   * @param {Object} data - Data to update (name, status, note, template_id)
   * @returns {Promise<Object>} Update result
   */
  async updateReply(id, data) {
    try {
      const reply = this.repliesRepo.getById(id);
      if (!reply) {
        return {
          success: false,
          error: 'Reply not found'
        };
      }

      // Validate status if provided
      if (data.status && !this._validateStatus(data.status)) {
        return {
          success: false,
          error: 'Invalid status. Must be: draft, in_progress, or completed'
        };
      }

      // Validate template if provided
      if (data.template_id) {
        const template = this.filesRepo.db.prepare(
          'SELECT id FROM templates WHERE id = ?'
        ).get(data.template_id);
        
        if (!template) {
          return {
            success: false,
            error: 'Template not found'
          };
        }
      }

      const updated = this.repliesRepo.update(id, data);
      if (!updated) {
        return {
          success: false,
          error: 'No changes made'
        };
      }

      // استخدام getStatistics للحصول على البيانات الكاملة مع معلومات القالب
      const updatedReply = this.repliesRepo.getStatistics(id);
      return {
        success: true,
        data: updatedReply
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Delete reply
   * @param {number} id - Reply ID
   * @returns {Promise<Object>} Delete result
   */
  async deleteReply(id) {
    try {
      console.log('\n' + '='.repeat(60));
      console.log('🗑️  بدء عملية حذف الرد');
      console.log('='.repeat(60));
      console.log(`📋 معرف الرد: ${id}`);
      
      const reply = this.repliesRepo.getById(id);
      if (!reply) {
        console.error('❌ الرد غير موجود');
        return {
          success: false,
          error: 'Reply not found'
        };
      }

      console.log(`✅ تم العثور على الرد: "${reply.name}"`);
      console.log(`📄 معرف الملف: ${reply.file_id}`);
      console.log(`📋 معرف الفاكس المرتبط: ${reply.filtered_fax_id}`);
      console.log(`📊 الحالة: ${reply.status}`);

      const fileId = reply.file_id;
      
      // Get file details before deleting reply (need stored_path)
      console.log('\n' + '-'.repeat(60));
      console.log('المرحلة 1️⃣: جلب معلومات الملف');
      console.log('-'.repeat(60));
      
      const file = this.filesRepo.getById(fileId);
      if (!file) {
        console.error('❌ ملف الرد غير موجود في قاعدة البيانات');
        return {
          success: false,
          error: 'Associated file not found'
        };
      }
      
      const filePath = file.stored_path;
      console.log(`✅ تم العثور على الملف: ${file.name}`);
      console.log(`📁 المسار: ${filePath}`);
      console.log(`📏 الحجم: ${(file.size_bytes / 1024).toFixed(2)} KB`);

      // Check for attachments
      const attachments = this.repliesRepo.getAttachments(id);
      if (attachments && attachments.length > 0) {
        console.log(`\n📎 عدد المرفقات: ${attachments.length}`);
        console.log('   (سيتم حذفها تلقائياً عبر CASCADE)');
      }

      // 1. Delete reply record first (this removes the RESTRICT foreign key reference)
      //    Reply attachments cascade automatically via ON DELETE CASCADE
      console.log('\n' + '-'.repeat(60));
      console.log('المرحلة 2️⃣: حذف سجل الرد من قاعدة البيانات');
      console.log('-'.repeat(60));
      console.log('🔄 حذف سجل الرد...');
      
      this.repliesRepo.delete(id);
      console.log('✅ تم حذف سجل الرد');
      if (attachments && attachments.length > 0) {
        console.log(`✅ تم حذف ${attachments.length} مرفق(ات) تلقائياً (CASCADE)`);
      }

      // 2. Now we can safely delete the file record (no more references from replies)
      console.log('\n' + '-'.repeat(60));
      console.log('المرحلة 3️⃣: حذف سجل الملف من جدول الملفات');
      console.log('-'.repeat(60));
      console.log(`🔄 حذف سجل الملف: ${fileId}`);
      
      this.filesRepo.delete(fileId);
      console.log('✅ تم حذف سجل الملف');

      // 3. Delete physical file from filesystem
      console.log('\n' + '-'.repeat(60));
      console.log('المرحلة 4️⃣: حذف الملف الفعلي من القرص');
      console.log('-'.repeat(60));
      console.log(`🔄 حذف الملف: ${filePath}`);
      
      try {
        await fileSystem.deleteFile(filePath);
        console.log('✅ تم حذف الملف الفعلي');
      } catch (fileError) {
        console.warn('⚠️  فشل حذف الملف الفعلي:', fileError.message);
        console.warn('   (تم تجاهل الخطأ - السجلات محذوفة)');
      }

      console.log('\n' + '='.repeat(60));
      console.log('✅ اكتملت عملية حذف الرد بنجاح');
      console.log('='.repeat(60));
      console.log(`📊 النتيجة: تم حذف الرد "${reply.name}"`);
      console.log('='.repeat(60) + '\n');

      return {
        success: true,
        message: 'Reply deleted successfully'
      };
    } catch (error) {
      console.error('\n' + '='.repeat(60));
      console.error('❌ فشلت عملية حذف الرد');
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
   * Add attachment to reply
   * @param {number} replyId - Reply ID
   * @param {number} fileId - File ID
   * @returns {Promise<Object>} Added attachment
   */
  async addAttachment(replyId, fileId) {
    try {
      // 1. Check if reply exists
      const reply = this.repliesRepo.getById(replyId);
      if (!reply) {
        return {
          success: false,
          error: 'Reply not found'
        };
      }

      // 2. Check if file exists
      const file = this.filesRepo.getById(fileId);
      if (!file) {
        return {
          success: false,
          error: 'File not found'
        };
      }

      // 3. Check if file is already attached
      const existing = this.repliesRepo.checkFileAttached(replyId, fileId);
      if (existing) {
        return {
          success: false,
          error: 'File is already attached to this reply'
        };
      }

      // 4. Get next sort order
      const sortOrder = this.repliesRepo.getNextAttachmentSortOrder(replyId);

      // 5. Add attachment
      const attachment = this.repliesRepo.addAttachment(replyId, fileId, sortOrder);

      return {
        success: true,
        data: attachment
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Remove attachment from reply
   * @param {number} replyId - Reply ID
   * @param {number} attachmentId - Attachment ID
   * @returns {Promise<Object>} Remove result
   */
  async removeAttachment(replyId, attachmentId) {
    try {
      // 1. Check if reply exists
      const reply = this.repliesRepo.getById(replyId);
      if (!reply) {
        return {
          success: false,
          error: 'Reply not found'
        };
      }

      // 2. Check if attachment belongs to this reply
      const isOwner = this.repliesRepo.checkAttachmentOwnership(replyId, attachmentId);
      if (!isOwner) {
        return {
          success: false,
          error: 'Attachment not found or does not belong to this reply'
        };
      }

      // 3. Remove attachment
      const removed = this.repliesRepo.removeAttachment(attachmentId);
      if (!removed) {
        return {
          success: false,
          error: 'Failed to remove attachment'
        };
      }

      return {
        success: true,
        message: 'Attachment removed successfully'
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get attachments for a reply
   * @param {number} replyId - Reply ID
   * @returns {Promise<Object>} Attachments list
   */
  async getAttachments(replyId) {
    try {
      const reply = this.repliesRepo.getById(replyId);
      if (!reply) {
        return {
          success: false,
          error: 'Reply not found'
        };
      }

      const attachments = this.repliesRepo.getAttachments(replyId);
      return {
        success: true,
        data: attachments
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Update attachment order
   * @param {number} replyId - Reply ID
   * @param {Array<{id: number, order: number}>} attachmentOrders - New orders
   * @returns {Promise<Object>} Update result
   */
  async updateAttachmentOrder(replyId, attachmentOrders) {
    try {
      const reply = this.repliesRepo.getById(replyId);
      if (!reply) {
        return {
          success: false,
          error: 'Reply not found'
        };
      }

      if (!Array.isArray(attachmentOrders) || attachmentOrders.length === 0) {
        return {
          success: false,
          error: 'attachmentOrders must be a non-empty array'
        };
      }

      // Verify all attachments belong to this reply
      for (const item of attachmentOrders) {
        const isOwner = this.repliesRepo.checkAttachmentOwnership(replyId, item.id);
        if (!isOwner) {
          return {
            success: false,
            error: `Attachment ${item.id} does not belong to this reply`
          };
        }
      }

      this.repliesRepo.updateAttachmentOrder(attachmentOrders);

      return {
        success: true,
        message: 'Attachment order updated successfully'
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get statistics for a reply
   * @param {number} replyId - Reply ID
   * @returns {Promise<Object>} Statistics
   */
  async getStatistics(replyId) {
    try {
      const statistics = this.repliesRepo.getStatistics(replyId);
      if (!statistics) {
        return {
          success: false,
          error: 'Reply not found'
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
   * Get file details for a reply
   * @param {number} replyId - Reply ID
   * @returns {Promise<Object>} File details
   */
  async getFile(replyId) {
    try {
      const reply = this.repliesRepo.getById(replyId);
      if (!reply) {
        return {
          success: false,
          error: 'Reply not found'
        };
      }

      const file = this.filesRepo.getById(reply.file_id);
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
}
