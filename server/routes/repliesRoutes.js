/**
 * Replies Express Routes
 * 
 * REST API endpoints for replies management in dev mode.
 */

import express from 'express';

/**
 * Create replies routes
 * @param {Object} repliesController - Controller instance
 * @returns {express.Router} Express router
 */
export default function createRepliesRoutes(repliesController) {
  const router = express.Router();

  /**
   * POST /api/replies
   * Create a new reply
   * Body: { filtered_fax_id, file_id, name, template_id?, status?, note? }
   */
  router.post('/', async (req, res) => {
    try {
      const { filtered_fax_id, file_id, name, template_id, status, note } = req.body;

      if (!filtered_fax_id || !file_id || !name) {
        return res.status(400).json({
          success: false,
          error: 'filtered_fax_id, file_id, and name are required'
        });
      }

      const result = await repliesController.createReply(
        filtered_fax_id,
        file_id,
        name,
        template_id,
        status,
        note
      );

      if (!result.success) {
        return res.status(400).json(result);
      }

      res.status(201).json(result);
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  });

  /**
   * GET /api/replies
   * Get all replies
   */
  router.get('/', async (req, res) => {
    try {
      const result = await repliesController.getAllReplies();
      res.json(result);
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  });

  /**
   * GET /api/replies/by-filtered-fax/:filteredFaxId
   * Get reply by filtered fax ID
   */
  router.get('/by-filtered-fax/:filteredFaxId', async (req, res) => {
    try {
      const filteredFaxId = parseInt(req.params.filteredFaxId);
      
      if (isNaN(filteredFaxId)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid filtered_fax_id'
        });
      }

      const result = await repliesController.getReplyByFilteredFaxId(filteredFaxId);

      if (!result.success) {
        return res.status(404).json(result);
      }

      res.json(result);
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  });

  /**
   * GET /api/replies/:id
   * Get reply by ID
   */
  router.get('/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      
      if (isNaN(id)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid ID'
        });
      }

      const result = await repliesController.getReplyById(id);

      if (!result.success) {
        return res.status(404).json(result);
      }

      res.json(result);
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  });

  /**
   * PUT /api/replies/:id
   * Update reply
   * Body: { name?, status?, note?, template_id? }
   */
  router.put('/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      
      if (isNaN(id)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid ID'
        });
      }

      const result = await repliesController.updateReply(id, req.body);

      if (!result.success) {
        return res.status(400).json(result);
      }

      res.json(result);
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  });

  /**
   * DELETE /api/replies/:id
   * Delete reply
   */
  router.delete('/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      
      if (isNaN(id)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid ID'
        });
      }

      const result = await repliesController.deleteReply(id);

      if (!result.success) {
        return res.status(400).json(result);
      }

      res.json(result);
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  });

  /**
   * POST /api/replies/:id/attachments
   * Add attachment to reply
   * Body: { file_id }
   */
  router.post('/:id/attachments', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { file_id } = req.body;
      
      if (isNaN(id)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid ID'
        });
      }

      if (!file_id) {
        return res.status(400).json({
          success: false,
          error: 'file_id is required'
        });
      }

      const result = await repliesController.addAttachment(id, file_id);

      if (!result.success) {
        return res.status(400).json(result);
      }

      res.status(201).json(result);
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  });

  /**
   * DELETE /api/replies/:id/attachments/:attachmentId
   * Remove attachment from reply
   */
  router.delete('/:id/attachments/:attachmentId', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const attachmentId = parseInt(req.params.attachmentId);
      
      if (isNaN(id) || isNaN(attachmentId)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid ID or attachment ID'
        });
      }

      const result = await repliesController.removeAttachment(id, attachmentId);

      if (!result.success) {
        return res.status(400).json(result);
      }

      res.json(result);
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  });

  /**
   * GET /api/replies/:id/attachments
   * Get attachments for reply
   */
  router.get('/:id/attachments', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      
      if (isNaN(id)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid ID'
        });
      }

      const result = await repliesController.getAttachments(id);

      if (!result.success) {
        return res.status(404).json(result);
      }

      res.json(result);
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  });

  /**
   * PUT /api/replies/:id/attachments/reorder
   * Update attachment order
   * Body: [{ id, order }, ...]
   */
  router.put('/:id/attachments/reorder', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      
      if (isNaN(id)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid ID'
        });
      }

      if (!Array.isArray(req.body)) {
        return res.status(400).json({
          success: false,
          error: 'Body must be an array of { id, order } objects'
        });
      }

      const result = await repliesController.updateAttachmentOrder(id, req.body);

      if (!result.success) {
        return res.status(400).json(result);
      }

      res.json(result);
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  });

  /**
   * GET /api/replies/:id/statistics
   * Get statistics for reply
   */
  router.get('/:id/statistics', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      
      if (isNaN(id)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid ID'
        });
      }

      const result = await repliesController.getStatistics(id);

      if (!result.success) {
        return res.status(404).json(result);
      }

      res.json(result);
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  });

  /**
   * GET /api/replies/:id/file
   * Get file details
   */
  router.get('/:id/file', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      
      if (isNaN(id)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid ID'
        });
      }

      const result = await repliesController.getFile(id);

      if (!result.success) {
        return res.status(404).json(result);
      }

      res.json(result);
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  });

  /**
   * GET /api/replies/:id/file-read
   * Read file buffer
   */
  router.get('/:id/file-read', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      
      if (isNaN(id)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid ID'
        });
      }

      const fileResult = await repliesController.getFile(id);

      if (!fileResult.success) {
        return res.status(404).json(fileResult);
      }

      const fs = await import('fs/promises');
      const buffer = await fs.readFile(fileResult.data.stored_path);
      
      res.setHeader('Content-Type', fileResult.data.mime_type || 'application/pdf');
      res.setHeader('Content-Disposition', `inline; filename="${fileResult.data.name}"`);
      res.send(buffer);
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  });

  /**
   * GET /api/replies/:id/file-open
   * Open file in default application (only works in Electron)
   */
  router.get('/:id/file-open', async (req, res) => {
    res.status(501).json({
      success: false,
      error: 'File opening only available in Electron mode'
    });
  });

  return router;
}
