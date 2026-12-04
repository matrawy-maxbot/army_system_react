/**
 * Original Faxes API Routes
 * 
 * Express routes for Original Faxes operations in Dev mode
 */

import express from 'express';
import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';

const router = express.Router();

// Configure multer for PDF uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(process.cwd(), 'uploads', 'temp');
    
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    // Keep original extension
    const ext = path.extname(file.originalname);
    cb(null, uniqueSuffix + ext);
  }
});

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      'application/pdf',
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/gif',
      'image/bmp',
      'image/webp'
    ];
    
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF and image files are allowed'));
    }
  },
  limits: {
    fileSize: 50 * 1024 * 1024 // 50MB max per file
  }
});

/**
 * Initialize routes with controller
 * @param {OriginalFaxesController} originalFaxesController
 * @returns {express.Router}
 */
export function createOriginalFaxesRoutes(originalFaxesController) {
  
  /**
   * POST /api/original-faxes/upload - Upload a fax
   */
  router.post('/upload', upload.single('file'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ success: false, error: 'No PDF file provided' });
      }

      const options = {
        name: req.body.name || path.parse(req.file.originalname).name,
        uploaded_at: req.body.uploaded_at || new Date().toISOString(),
        folder_id: req.body.folder_id ? parseInt(req.body.folder_id) : null
      };

      const result = await originalFaxesController.uploadFax(req.file.path, options);
      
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
   * POST /api/original-faxes/upload-multiple - Upload multiple files (PDFs + images) and merge
   */
  router.post('/upload-multiple', upload.array('files', 50), async (req, res) => {
    try {
      if (!req.files || req.files.length === 0) {
        return res.status(400).json({ success: false, error: 'No files provided' });
      }

      console.log('[OriginalFaxesRoutes] Received', req.files.length, 'files');

      // Prepare files array with metadata
      const files = req.files.map(file => ({
        path: file.path,
        name: file.originalname,
        mimetype: file.mimetype
      }));

      const options = {
        name: req.body.name || `فاكس_${new Date().toLocaleDateString('ar-EG')}`,
        uploaded_at: req.body.uploaded_at || new Date().toISOString(),
        folder_id: req.body.folder_id ? parseInt(req.body.folder_id) : null
      };

      const result = await originalFaxesController.uploadMultipleFiles(files, options);
      
      // Clean up all temp files (uploadMultipleFiles cleans its own temps, but we clean the originals)
      for (const file of req.files) {
        try {
          fs.unlinkSync(file.path);
        } catch (e) {
          console.warn('Failed to delete temp file:', e);
        }
      }

      if (result.success) {
        res.json(result);
      } else {
        res.status(500).json(result);
      }
    } catch (error) {
      console.error('[OriginalFaxesRoutes] Error:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  });

  /**
   * GET /api/original-faxes/:id - Get fax by ID
   */
  router.get('/:id', async (req, res) => {
    const faxId = parseInt(req.params.id);
    const result = await originalFaxesController.getFax(faxId);
    
    if (result.success) {
      res.json(result);
    } else {
      res.status(404).json(result);
    }
  });

  /**
   * GET /api/original-faxes - Get all faxes with filters
   */
  router.get('/', async (req, res) => {
    const filters = {
      date: req.query.date,
      start_date: req.query.start_date,
      end_date: req.query.end_date,
      folder_id: req.query.folder_id ? parseInt(req.query.folder_id) : undefined,
      is_pinned: req.query.is_pinned ? parseInt(req.query.is_pinned) : undefined,
      search: req.query.search,
      order_by: req.query.order_by || 'uploaded_at',
      order_dir: req.query.order_dir || 'DESC',
      limit: req.query.limit ? parseInt(req.query.limit) : undefined
    };

    const result = await originalFaxesController.getFaxes(filters);
    
    if (result.success) {
      res.json(result);
    } else {
      res.status(500).json(result);
    }
  });

  /**
   * GET /api/original-faxes/by-date/:date - Get faxes by date
   */
  router.get('/by-date/:date', async (req, res) => {
    const { date } = req.params;
    const result = await originalFaxesController.getFaxesByDate(date);
    
    if (result.success) {
      res.json(result);
    } else {
      res.status(500).json(result);
    }
  });

  /**
   * GET /api/original-faxes/by-range/:start/:end - Get faxes by date range
   */
  router.get('/by-range/:start/:end', async (req, res) => {
    const { start, end } = req.params;
    const result = await originalFaxesController.getFaxesByDateRange(start, end);
    
    if (result.success) {
      res.json(result);
    } else {
      res.status(500).json(result);
    }
  });

  /**
   * DELETE /api/original-faxes/:id - Delete fax
   */
  router.delete('/:id', async (req, res) => {
    const faxId = parseInt(req.params.id);
    const result = await originalFaxesController.deleteFax(faxId);
    
    if (result.success) {
      res.json(result);
    } else {
      res.status(400).json(result);
    }
  });

  /**
   * GET /api/original-faxes/:id/filtered - Get filtered faxes
   */
  router.get('/:id/filtered', async (req, res) => {
    const faxId = parseInt(req.params.id);
    const result = await originalFaxesController.getFilteredFaxes(faxId);
    
    if (result.success) {
      res.json(result);
    } else {
      res.status(500).json(result);
    }
  });

  /**
   * PUT /api/original-faxes/:id/move - Move to folder
   */
  router.put('/:id/move', async (req, res) => {
    const faxId = parseInt(req.params.id);
    const { folder_id } = req.body;

    const result = await originalFaxesController.moveToFolder(faxId, folder_id);
    
    if (result.success) {
      res.json(result);
    } else {
      res.status(400).json(result);
    }
  });

  /**
   * PUT /api/original-faxes/:id/toggle-pin - Toggle pin
   */
  router.put('/:id/toggle-pin', async (req, res) => {
    const faxId = parseInt(req.params.id);
    const result = await originalFaxesController.togglePin(faxId);
    
    if (result.success) {
      res.json(result);
    } else {
      res.status(400).json(result);
    }
  });

  /**
   * PUT /api/original-faxes/:id/uploaded-at - Update uploaded_at
   */
  router.put('/:id/uploaded-at', async (req, res) => {
    const faxId = parseInt(req.params.id);
    const { uploaded_at } = req.body;

    const result = await originalFaxesController.updateUploadedAt(faxId, uploaded_at);
    
    if (result.success) {
      res.json(result);
    } else {
      res.status(400).json(result);
    }
  });

  /**
   * GET /api/original-faxes/stats/all - Get statistics
   */
  router.get('/stats/all', async (req, res) => {
    const result = await originalFaxesController.getStats();
    
    if (result.success) {
      res.json(result);
    } else {
      res.status(500).json(result);
    }
  });

  /**
   * GET /api/original-faxes/dates/all - Get upload dates
   */
  router.get('/dates/all', async (req, res) => {
    const year = req.query.year ? parseInt(req.query.year) : null;
    const month = req.query.month ? parseInt(req.query.month) : null;

    const result = await originalFaxesController.getUploadDates(year, month);
    
    if (result.success) {
      res.json(result);
    } else {
      res.status(500).json(result);
    }
  });

  /**
   * GET /api/original-faxes/:id/dependencies - Check dependencies
   */
  router.get('/:id/dependencies', async (req, res) => {
    const faxId = parseInt(req.params.id);
    const result = await originalFaxesController.checkDependencies(faxId);
    
    if (result.success) {
      res.json(result);
    } else {
      res.status(500).json(result);
    }
  });

  /**
   * GET /api/original-faxes/:id/page-count - Get page count
   */
  router.get('/:id/page-count', async (req, res) => {
    const faxId = parseInt(req.params.id);
    const result = await originalFaxesController.getPageCount(faxId);
    
    if (result.success) {
      res.json(result);
    } else {
      res.status(500).json(result);
    }
  });

  /**
   * GET /api/original-faxes/:id/page-images - Get page images
   * Query params: pages (comma-separated page numbers)
   */
  router.get('/:id/page-images', async (req, res) => {
    try {
      const faxId = parseInt(req.params.id);
      const pagesParam = req.query.pages;
      
      let pageNumbers = [];
      if (pagesParam) {
        pageNumbers = pagesParam.split(',').map(p => parseInt(p)).filter(p => !isNaN(p));
      }
      
      console.log('[OriginalFaxesRoutes] Getting page images for fax:', faxId, 'pages:', pageNumbers);
      
      const result = await originalFaxesController.getPageImages(faxId, pageNumbers);
      
      if (result.success) {
        res.json(result);
      } else {
        res.status(500).json(result);
      }
    } catch (error) {
      console.error('[OriginalFaxesRoutes] Error getting page images:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  });

  return router;
}

export default createOriginalFaxesRoutes;
