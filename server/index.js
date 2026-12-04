/**
 * Development Server for Browser Mode
 * 
 * This Express server runs during development (npm run dev)
 * Provides the same API endpoints that Electron IPC provides
 */

import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import Database from 'better-sqlite3';
import fs from 'fs';
import os from 'os';
import { initializeTables } from '../src/main/database/tables/index.js';
import SettingsRepository from '../src/shared/repositories/settingsRepository.js';
import SettingsController from '../src/shared/controllers/settingsController.js';
import FilesRepository from '../src/shared/repositories/filesRepository.js';
import FilesController from '../src/shared/controllers/filesController.js';
import OriginalFaxesRepository from '../src/shared/repositories/originalFaxesRepository.js';
import OriginalFaxesController from '../src/shared/controllers/originalFaxesController.js';
import FilteredFaxesRepository from '../src/shared/repositories/filteredFaxesRepository.js';
import FilteredFaxesController from '../src/shared/controllers/filteredFaxesController.js';
import RepliesRepository from '../src/shared/repositories/repliesRepository.js';
import RepliesController from '../src/shared/controllers/repliesController.js';
import TemplatesRepository from '../src/shared/repositories/templatesRepository.js';
import TemplatesController from '../src/shared/controllers/templatesController.js';
import ListsRepository from '../src/shared/repositories/listsRepository.js';
import ListsController from '../src/shared/controllers/listsController.js';
import RemindersRepository from '../src/shared/repositories/remindersRepository.js';
import RemindersController from '../src/shared/controllers/remindersController.js';
import TasksRepository from '../src/shared/repositories/tasksRepository.js';
import TasksController from '../src/shared/controllers/tasksController.js';
import ArchiveRepository from '../src/shared/repositories/archiveRepository.js';
import ArchiveController from '../src/shared/controllers/archiveController.js';
import createSettingsRoutes from './routes/settingsRoutes.js';
import createFilesRoutes from './routes/filesRoutes.js';
import createOriginalFaxesRoutes from './routes/originalFaxesRoutes.js';
import createFilteredFaxesRoutes from './routes/filteredFaxesRoutes.js';
import createRepliesRoutes from './routes/repliesRoutes.js';
import createTemplatesRoutes from './routes/templatesRoutes.js';
import createListsRoutes from './routes/listsRoutes.js';
import createRemindersRoutes from './routes/remindersRoutes.js';
import createTasksRoutes from './routes/tasksRoutes.js';
import createArchiveRoutes from './routes/archiveRoutes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Main async function
async function startServer() {
  const app = express();
  const PORT = 3001;

  // Middleware
  app.use(cors());
  app.use(express.json());

  // Database setup
  const userDataPath = path.join(os.homedir(), 'AppData', 'Roaming', 'army-system-electron');
  const dbDirectory = path.join(userDataPath, 'database');
  const dbPath = path.join(dbDirectory, 'application.db');

  console.log('📁 Database path:', dbPath);

  // Create directory
  fs.mkdirSync(dbDirectory, { recursive: true });

  // Initialize database
  const db = new Database(dbPath, {
    timeout: 5000,
    fileMustExist: false,
  });

  // Configure database
  db.pragma('foreign_keys = ON');
  db.pragma('busy_timeout = 5000');
  db.pragma('journal_mode = WAL');
  db.pragma('synchronous = NORMAL');
  db.pragma('temp_store = MEMORY');
  db.pragma('cache_size = -8000');

  console.log('✅ Database initialized');

  // Create all 15 tables
  console.log('🔄 Creating all 15 tables...');
  initializeTables(db);
  console.log('✅ All 15 tables created with indexes');

  // Initialize Repository and Controller
  const settingsRepository = new SettingsRepository(db);
  const settingsController = new SettingsController(
    settingsRepository,
    null // No Electron app in dev mode
  );

  const archiveRepository = new ArchiveRepository(db);
  const archiveController = new ArchiveController(
    archiveRepository,
    null // No Electron app in dev mode
  );

  const filesRepository = new FilesRepository(db);
  const filesController = new FilesController(
    filesRepository,
    null, // No Electron app in dev mode
    archiveRepository // Pass archive repo for folder/category names
  );

  const originalFaxesRepository = new OriginalFaxesRepository(db);
  const originalFaxesController = new OriginalFaxesController(
    originalFaxesRepository,
    filesRepository,
    null // No Electron app in dev mode
  );

  const filteredFaxesRepository = new FilteredFaxesRepository(db);
  const filteredFaxesController = new FilteredFaxesController(
    filteredFaxesRepository,
    originalFaxesRepository,
    filesRepository,
    null // No Electron app in dev mode
  );

  const repliesRepository = new RepliesRepository(db);
  const repliesController = new RepliesController(
    repliesRepository,
    filteredFaxesRepository,
    filesRepository,
    null // No Electron app in dev mode
  );

  const templatesRepository = new TemplatesRepository(db);
  const templatesController = new TemplatesController(
    templatesRepository,
    filesRepository,
    repliesRepository,
    null, // No Electron app in dev mode
    filesController // Pass files controller for moving files
  );

  const listsRepository = new ListsRepository(db);
  const listsController = new ListsController(
    listsRepository,
    filesRepository,
    null // No Electron app in dev mode
  );

  const remindersRepository = new RemindersRepository(db);
  const remindersController = new RemindersController(
    remindersRepository,
    originalFaxesRepository,
    filteredFaxesRepository,
    filesRepository,
    null // No Electron app in dev mode
  );

  const tasksRepository = new TasksRepository(db);
  const tasksController = new TasksController(
    tasksRepository,
    null // No Electron app in dev mode
  );

  // Initialize default settings (async - wait for it!)
  const documentsPath = path.join(os.homedir(), 'Documents');
  await settingsController.initializeDefaults(documentsPath);

  console.log('✅ Default settings initialized');
  console.log('✅ All controllers initialized');

  // ==================== API Routes ====================

  // Settings routes
  app.use('/api/settings', createSettingsRoutes(settingsController));

  // Files routes
  app.use('/api/files', createFilesRoutes(filesController));

  // Original Faxes routes
  app.use('/api/original-faxes', createOriginalFaxesRoutes(originalFaxesController));

  // Filtered Faxes routes
  app.use('/api/filtered-faxes', createFilteredFaxesRoutes(filteredFaxesController));

  // Replies routes
  app.use('/api/replies', createRepliesRoutes(repliesController));

  // Templates routes
  app.use('/api/templates', createTemplatesRoutes(templatesController));

  // Lists routes
  app.use('/api/lists', createListsRoutes(listsController));

  // Reminders routes
  app.use('/api/reminders', createRemindersRoutes(remindersController));

  // Tasks routes
  app.use('/api/tasks', createTasksRoutes(tasksController));

  // Archive routes
  app.use('/api/archive', createArchiveRoutes(archiveController));

  // ==================== Health Check ====================

  app.get('/health', (req, res) => {
    res.json({
      status: 'ok',
      database: 'connected',
      path: dbPath,
      size: `${(fs.statSync(dbPath).size / 1024).toFixed(2)} KB`
    });
  });

  // ==================== Start Server ====================

  const server = app.listen(PORT, () => {
    console.log('');
    console.log('='.repeat(60));
    console.log('🚀 Development Server Started!');
    console.log('='.repeat(60));
    console.log(`📡 API Server: http://localhost:${PORT}`);
    console.log(`💾 Database: ${dbPath}`);
    console.log(`📊 Database Size: ${(fs.statSync(dbPath).size / 1024).toFixed(2)} KB`);
    console.log('');
    console.log('📋 Available Endpoints:');
    console.log('');
    console.log('   🏥 Health Check:');
    console.log('      GET    /health');
    console.log('');
    console.log('   ⚙️  Settings API (7 endpoints):');
    console.log('      GET    /api/settings');
    console.log('      GET    /api/settings/:key');
    console.log('      POST   /api/settings');
    console.log('      PUT    /api/settings/:key');
    console.log('      POST   /api/settings/formatted-path');
    console.log('      POST   /api/settings/validate-path');
    console.log('      POST   /api/settings/ensure-directory');
    console.log('');
    console.log('   📁 Files API (14 endpoints):');
    console.log('      POST   /api/files/upload');
    console.log('      GET    /api/files');
    console.log('      GET    /api/files/by-folder/:folderId');
    console.log('      GET    /api/files/pinned');
    console.log('      GET    /api/files/:id');
    console.log('      PUT    /api/files/:id');
    console.log('      DELETE /api/files/:id');
    console.log('      POST   /api/files/:id/clone');
    console.log('      POST   /api/files/:id/move');
    console.log('      POST   /api/files/:id/pin');
    console.log('      POST   /api/files/:id/unpin');
    console.log('      GET    /api/files/:id/pdf-pages');
    console.log('      GET    /api/files/:id/read');
    console.log('      GET    /api/files/:id/open');
    console.log('');
    console.log('   📠 Original Faxes API (18 endpoints):');
    console.log('      POST   /api/original-faxes/upload');
    console.log('      GET    /api/original-faxes');
    console.log('      GET    /api/original-faxes/dates');
    console.log('      GET    /api/original-faxes/by-date');
    console.log('      GET    /api/original-faxes/:id');
    console.log('      PUT    /api/original-faxes/:id');
    console.log('      DELETE /api/original-faxes/:id');
    console.log('      POST   /api/original-faxes/:id/clone');
    console.log('      POST   /api/original-faxes/:id/move-file');
    console.log('      POST   /api/original-faxes/:id/pin-file');
    console.log('      POST   /api/original-faxes/:id/unpin-file');
    console.log('      GET    /api/original-faxes/:id/file');
    console.log('      GET    /api/original-faxes/:id/file-read');
    console.log('      GET    /api/original-faxes/:id/file-open');
    console.log('      GET    /api/original-faxes/:id/pdf-pages');
    console.log('      GET    /api/original-faxes/:id/dependencies');
    console.log('      GET    /api/original-faxes/:id/statistics');
    console.log('      GET    /api/original-faxes/date/:date/statistics');
    console.log('');
    console.log('   📄 Filtered Faxes API (14 endpoints):');
    console.log('      POST   /api/filtered-faxes');
    console.log('      GET    /api/filtered-faxes');
    console.log('      GET    /api/filtered-faxes/by-original-fax/:originalFaxId');
    console.log('      GET    /api/filtered-faxes/:id');
    console.log('      PUT    /api/filtered-faxes/:id');
    console.log('      DELETE /api/filtered-faxes/:id');
    console.log('      GET    /api/filtered-faxes/:id/pages');
    console.log('      GET    /api/filtered-faxes/unused-pages/:originalFaxId');
    console.log('      PUT    /api/filtered-faxes/:id/pages/:pageId/primary');
    console.log('      GET    /api/filtered-faxes/:id/statistics');
    console.log('      GET    /api/filtered-faxes/:id/dependencies');
    console.log('      GET    /api/filtered-faxes/:id/file');
    console.log('      GET    /api/filtered-faxes/:id/file-read');
    console.log('      GET    /api/filtered-faxes/:id/file-open');
    console.log('');
    console.log('   ✉️  Replies API (14 endpoints):');
    console.log('      POST   /api/replies');
    console.log('      GET    /api/replies');
    console.log('      GET    /api/replies/by-filtered-fax/:filteredFaxId');
    console.log('      GET    /api/replies/:id');
    console.log('      PUT    /api/replies/:id');
    console.log('      DELETE /api/replies/:id');
    console.log('      POST   /api/replies/:id/attachments');
    console.log('      DELETE /api/replies/:id/attachments/:attachmentId');
    console.log('      GET    /api/replies/:id/attachments');
    console.log('      PUT    /api/replies/:id/attachments/reorder');
    console.log('      GET    /api/replies/:id/statistics');
    console.log('      GET    /api/replies/:id/file');
    console.log('      GET    /api/replies/:id/file-read');
    console.log('      GET    /api/replies/:id/file-open');
    console.log('');
    console.log('   📋 Templates API (7 endpoints):');
    console.log('      POST   /api/templates');
    console.log('      GET    /api/templates');
    console.log('      GET    /api/templates/:id');
    console.log('      PUT    /api/templates/:id');
    console.log('      DELETE /api/templates/:id');
    console.log('      PUT    /api/templates/sort-order');
    console.log('      GET    /api/templates/:id/replies');
    console.log('');
    console.log('   📝 Lists API (13 endpoints):');
    console.log('      POST   /api/lists');
    console.log('      GET    /api/lists');
    console.log('      GET    /api/lists/:id');
    console.log('      GET    /api/lists/:id/with-items');
    console.log('      PUT    /api/lists/:id');
    console.log('      DELETE /api/lists/:id');
    console.log('      PUT    /api/lists/sort-order');
    console.log('      GET    /api/lists/:id/items');
    console.log('      POST   /api/lists/:id/items');
    console.log('      DELETE /api/lists/:id/items');
    console.log('      GET    /api/lists/:id/check-item');
    console.log('      DELETE /api/lists/:id/clear');
    console.log('      GET    /api/lists/item-lists');
    console.log('');
    console.log('   ⏰ Reminders API (16 endpoints):');
    console.log('      POST   /api/reminders');
    console.log('      GET    /api/reminders');
    console.log('      GET    /api/reminders/standalone');
    console.log('      GET    /api/reminders/active-today');
    console.log('      GET    /api/reminders/date-range');
    console.log('      GET    /api/reminders/original-fax/:originalFaxId');
    console.log('      GET    /api/reminders/filtered-fax/:filteredFaxId');
    console.log('      GET    /api/reminders/:id');
    console.log('      PATCH  /api/reminders/:id');
    console.log('      PATCH  /api/reminders/:id/toggle-active');
    console.log('      DELETE /api/reminders/:id');
    console.log('      POST   /api/reminders/reorder');
    console.log('      GET    /api/reminders/:id/attachments');
    console.log('      POST   /api/reminders/:id/attachments');
    console.log('      DELETE /api/reminders/attachments/:attachmentId');
    console.log('      POST   /api/reminders/:id/attachments/reorder');
    console.log('');
    console.log('   ✅ Tasks API (11 endpoints):');
    console.log('      POST   /api/tasks');
    console.log('      GET    /api/tasks');
    console.log('      GET    /api/tasks/completed');
    console.log('      GET    /api/tasks/pending');
    console.log('      GET    /api/tasks/statistics');
    console.log('      GET    /api/tasks/:id');
    console.log('      PUT    /api/tasks/:id');
    console.log('      PATCH  /api/tasks/:id/toggle');
    console.log('      PATCH  /api/tasks/:id/sort-order');
    console.log('      POST   /api/tasks/bulk/sort-order');
    console.log('      DELETE /api/tasks/:id');
    console.log('');
    console.log('   🗂️  Archive API (21 endpoints):');
    console.log('      # Categories');
    console.log('      GET    /api/archive/categories');
    console.log('      GET    /api/archive/categories/stats');
    console.log('      GET    /api/archive/categories/:id');
    console.log('      GET    /api/archive/categories/:id/stats');
    console.log('      POST   /api/archive/categories');
    console.log('      PUT    /api/archive/categories/:id');
    console.log('      DELETE /api/archive/categories/:id');
    console.log('      POST   /api/archive/categories/sort-order');
    console.log('      # Folders');
    console.log('      GET    /api/archive/folders');
    console.log('      GET    /api/archive/folders/stats');
    console.log('      GET    /api/archive/folders/:id');
    console.log('      GET    /api/archive/folders/:id/stats');
    console.log('      GET    /api/archive/categories/:categoryId/folders');
    console.log('      POST   /api/archive/folders');
    console.log('      PUT    /api/archive/folders/:id');
    console.log('      DELETE /api/archive/folders/:id');
    console.log('      POST   /api/archive/folders/sort-order');
    console.log('      # General');
    console.log('      GET    /api/archive/tree');
    console.log('      GET    /api/archive/statistics');
    console.log('='.repeat(60));
    console.log('');
    console.log('💡 Press Ctrl+C to stop the server');
  });

  // Graceful shutdown
  process.on('SIGINT', () => {
    console.log('\n\n🔚 Closing database...');
    db.close();
    console.log('✅ Database closed. Goodbye!');
    server.close(() => {
      console.log('✅ Server closed. Goodbye!');
      process.exit(0);
    });
  });

  process.on('SIGTERM', () => {
    console.log('\n\n🔚 Received SIGTERM, closing...');
    db.close();
    server.close(() => {
      process.exit(0);
    });
  });
}

// Start the server
startServer().catch(err => {
  console.error('❌ Failed to start server:', err);
  process.exit(1);
});
