/**
 * Files API Routes
 * 
 * Express routes for Files operations in Dev mode
 */

import express from 'express';
import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(process.cwd(), 'uploads', 'temp');
    
    // Ensure directory exists
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ storage });

/**
 * Initialize routes with controller
 * @param {FilesController} filesController
 * @returns {express.Router}
 */
export function createFilesRoutes(filesController) {
  
  /**
   * POST /api/files/upload - Upload a file
   */
  router.post('/upload', upload.single('file'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ success: false, error: 'No file provided' });
      }

      const options = {
        name: req.body.name || path.parse(req.file.originalname).name,
        folder_id: req.body.folder_id ? parseInt(req.body.folder_id) : null
      };

      const result = await filesController.uploadFile(req.file.path, options);
      
      // Clean up temp file
      try {
        fs.unlinkSync(req.file.path);
      } catch (e) {
        console.warn('Failed to delete temp file:', e);
      }

      if (result.success) {
        res.json(result);
      } else {
        res.status(500).json(result);
      }
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  /**
   * POST /api/files/:id/clone - Clone a file
   */
  router.post('/:id/clone', async (req, res) => {
    const fileId = parseInt(req.params.id);
    const options = {
      name: req.body.name,
      folder_id: req.body.folder_id ? parseInt(req.body.folder_id) : null
    };

    const result = await filesController.cloneFile(fileId, options);
    
    if (result.success) {
      res.json(result);
    } else {
      res.status(500).json(result);
    }
  });

  /**
   * GET /api/files/:id - Get file by ID
   */
  router.get('/:id', async (req, res) => {
    const fileId = parseInt(req.params.id);
    const result = await filesController.getFile(fileId);
    
    if (result.success) {
      res.json(result);
    } else {
      res.status(404).json(result);
    }
  });

  /**
   * GET /api/files - Get all files with filters
   */
  router.get('/', async (req, res) => {
    const filters = {
      folder_id: req.query.folder_id ? parseInt(req.query.folder_id) : undefined,
      extension: req.query.extension,
      is_pinned: req.query.is_pinned ? parseInt(req.query.is_pinned) : undefined,
      is_clone: req.query.is_clone === 'true',
      search: req.query.search,
      order_by: req.query.order_by || 'created_at',
      order_dir: req.query.order_dir || 'DESC',
      limit: req.query.limit ? parseInt(req.query.limit) : undefined
    };

    const result = await filesController.getFiles(filters);
    
    if (result.success) {
      res.json(result);
    } else {
      res.status(500).json(result);
    }
  });

  /**
   * PUT /api/files/:id - Update file
   */
  router.put('/:id', async (req, res) => {
    const fileId = parseInt(req.params.id);
    const updates = req.body;

    const result = await filesController.updateFile(fileId, updates);
    
    if (result.success) {
      res.json(result);
    } else {
      res.status(400).json(result);
    }
  });

  /**
   * DELETE /api/files/:id - Delete file
   */
  router.delete('/:id', async (req, res) => {
    const fileId = parseInt(req.params.id);
    const result = await filesController.deleteFile(fileId);
    
    if (result.success) {
      res.json(result);
    } else {
      res.status(400).json(result);
    }
  });

  /**
   * PUT /api/files/:id/move - Move file to folder
   */
  router.put('/:id/move', async (req, res) => {
    const fileId = parseInt(req.params.id);
    const { folder_id } = req.body;

    const result = await filesController.moveToFolder(fileId, folder_id);
    
    if (result.success) {
      res.json(result);
    } else {
      res.status(400).json(result);
    }
  });

  /**
   * PUT /api/files/:id/toggle-pin - Toggle pin status
   */
  router.put('/:id/toggle-pin', async (req, res) => {
    const fileId = parseInt(req.params.id);
    const result = await filesController.togglePin(fileId);
    
    if (result.success) {
      res.json(result);
    } else {
      res.status(400).json(result);
    }
  });

  /**
   * GET /api/files/pinned - Get pinned files
   */
  router.get('/pinned/all', async (req, res) => {
    const result = await filesController.getPinnedFiles();
    
    if (result.success) {
      res.json(result);
    } else {
      res.status(500).json(result);
    }
  });

  /**
   * GET /api/files/:id/clones - Get file clones
   */
  router.get('/:id/clones', async (req, res) => {
    const fileId = parseInt(req.params.id);
    const result = await filesController.getClones(fileId);
    
    if (result.success) {
      res.json(result);
    } else {
      res.status(500).json(result);
    }
  });

  /**
   * GET /api/files/stats - Get statistics
   */
  router.get('/stats/all', async (req, res) => {
    const result = await filesController.getStats();
    
    if (result.success) {
      res.json(result);
    } else {
      res.status(500).json(result);
    }
  });

  /**
   * GET /api/files/cloned/all - Get all cloned files
   */
  router.get('/cloned/all', async (req, res) => {
    const result = await filesController.getClonedFiles();
    
    if (result.success) {
      res.json(result);
    } else {
      res.status(500).json(result);
    }
  });

  /**
   * GET /api/files/:id/dependencies - Check dependencies
   */
  router.get('/:id/dependencies', async (req, res) => {
    const fileId = parseInt(req.params.id);
    const result = await filesController.checkDependencies(fileId);
    
    if (result.success) {
      res.json(result);
    } else {
      res.status(500).json(result);
    }
  });

  /**
   * GET /api/files/:id/open - Open file (dev mode)
   */
  router.get('/:id/open', async (req, res) => {
    try {
      const fileId = parseInt(req.params.id);
      const result = await filesController.getFile(fileId);
      
      if (!result.success || !result.data) {
        return res.status(404).json({ success: false, error: 'File not found in database' });
      }

      // Use stored_path from result.data instead of result.file
      const filePath = result.data.stored_path;
      
      // Check if file path exists
      if (!filePath) {
        return res.status(404).json({ 
          success: false, 
          error: 'File path not set. Please upload the file first.',
          details: 'This file exists in the database but has no physical file associated with it.'
        });
      }

      // Check if file exists on disk
      if (!fs.existsSync(filePath)) {
        return res.status(404).json({ 
          success: false, 
          error: 'File not found on disk',
          path: filePath,
          details: 'The file path exists in the database but the physical file is missing. It may have been moved or deleted.'
        });
      }

      // Set proper content type based on file extension
      const ext = path.extname(filePath).toLowerCase();
      const contentTypes = {
        '.pdf': 'application/pdf',
        '.doc': 'application/msword',
        '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        '.xls': 'application/vnd.ms-excel',
        '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        '.ppt': 'application/vnd.ms-powerpoint',
        '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        '.png': 'image/png',
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
        '.gif': 'image/gif',
        '.txt': 'text/plain',
        '.csv': 'text/csv'
      };

      const contentType = contentTypes[ext] || 'application/octet-stream';
      
      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', `inline; filename="${path.basename(filePath)}"`);
      
      const fileStream = fs.createReadStream(filePath);
      fileStream.pipe(res);
      
    } catch (error) {
      console.error('Error opening file:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  });

  return router;
}

export default createFilesRoutes;
