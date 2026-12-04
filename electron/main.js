const { app, BrowserWindow, protocol } = require('electron');
const path = require('path');
const url = require('url');

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1200,
    minHeight: 700,
    frame: false, // Custom title bar
    backgroundColor: '#1a1a2e',
    show: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      enableRemoteModule: false,
      preload: path.join(__dirname, '../src/preload/preload.js')
    }
  });

  // Load the app
  const isDev = !app.isPackaged;
  
  if (isDev) {
    mainWindow.loadURL('http://localhost:3000');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist-vite/index.html'));
  }

  // Show window when ready
  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  // Handle window closed
  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// Register custom protocols
function registerCustomProtocols() {
  // asset:// protocol for local files
  protocol.registerFileProtocol('asset', (request, callback) => {
    const filePath = request.url.replace('asset://', '');
    try {
      return callback(decodeURIComponent(filePath));
    } catch (error) {
      console.error('ERROR: registerFileProtocol: asset://', error);
      return callback(404);
    }
  });

  // emoji:// protocol for emoji images
  protocol.registerFileProtocol('emoji', (request, callback) => {
    const fileName = request.url.replace('emoji://', '');
    const filePath = path.join(__dirname, '../public/emoji-images', fileName);
    try {
      return callback(decodeURIComponent(filePath));
    } catch (error) {
      console.error('ERROR: registerFileProtocol: emoji://', error);
      return callback(404);
    }
  });
}

// Import IPC handlers
const { registerWindowHandlers } = require('./ipc/window-handlers');
const { registerFileHandlers } = require('./ipc/file-handlers');
const { registerDocumentHandlers } = require('./ipc/document-handlers');
const { registerThumbnailHandlers } = require('./ipc/thumbnail-handlers');
const { registerPrintHandlers } = require('./ipc/print-handlers');
const { registerDataHandlers } = require('./ipc/data-handlers');
const { registerSettingsHandlers: registerOldSettingsHandlers } = require('./ipc/settings-handlers');

// Import database
const { initializeDatabase, closeDatabase } = require('./ipc/database-init');

// Import new MVC-based API system
let database, settingsController, filesController, originalFaxesController, 
    filteredFaxesController, repliesController, templatesController, 
    listsController, remindersController, tasksController, archiveController,
    registerAllHandlers;

// Try to import ES6 modules (new system)
async function loadNewAPISystem() {
  try {
    // Dynamic import for ES6 modules
    const dbModule = await import(path.join(__dirname, '../src/main/database/connection/database.js'));
    const tablesModule = await import(path.join(__dirname, '../src/main/database/tables/index.js'));
    const ipcModule = await import(path.join(__dirname, '../src/main/ipc/index.js'));
    
    // Import all repositories
    const settingsRepoModule = await import(path.join(__dirname, '../src/shared/repositories/settingsRepository.js'));
    const filesRepoModule = await import(path.join(__dirname, '../src/shared/repositories/filesRepository.js'));
    const archiveRepoModule = await import(path.join(__dirname, '../src/shared/repositories/archiveRepository.js'));
    const originalFaxesRepoModule = await import(path.join(__dirname, '../src/shared/repositories/originalFaxesRepository.js'));
    const filteredFaxesRepoModule = await import(path.join(__dirname, '../src/shared/repositories/filteredFaxesRepository.js'));
    const repliesRepoModule = await import(path.join(__dirname, '../src/shared/repositories/repliesRepository.js'));
    const templatesRepoModule = await import(path.join(__dirname, '../src/shared/repositories/templatesRepository.js'));
    const listsRepoModule = await import(path.join(__dirname, '../src/shared/repositories/listsRepository.js'));
    const remindersRepoModule = await import(path.join(__dirname, '../src/shared/repositories/remindersRepository.js'));
    const tasksRepoModule = await import(path.join(__dirname, '../src/shared/repositories/tasksRepository.js'));
    
    // Import all controllers
    const settingsCtrlModule = await import(path.join(__dirname, '../src/shared/controllers/settingsController.js'));
    const filesCtrlModule = await import(path.join(__dirname, '../src/shared/controllers/filesController.js'));
    const originalFaxesCtrlModule = await import(path.join(__dirname, '../src/shared/controllers/originalFaxesController.js'));
    const filteredFaxesCtrlModule = await import(path.join(__dirname, '../src/shared/controllers/filteredFaxesController.js'));
    const repliesCtrlModule = await import(path.join(__dirname, '../src/shared/controllers/repliesController.js'));
    const templatesCtrlModule = await import(path.join(__dirname, '../src/shared/controllers/templatesController.js'));
    const listsCtrlModule = await import(path.join(__dirname, '../src/shared/controllers/listsController.js'));
    const remindersCtrlModule = await import(path.join(__dirname, '../src/shared/controllers/remindersController.js'));
    const tasksCtrlModule = await import(path.join(__dirname, '../src/shared/controllers/tasksController.js'));
    const archiveCtrlModule = await import(path.join(__dirname, '../src/shared/controllers/archiveController.js'));
    
    database = dbModule.default;
    
    // Extract classes
    const SettingsRepository = settingsRepoModule.default;
    const FilesRepository = filesRepoModule.default;
    const ArchiveRepository = archiveRepoModule.default;
    const OriginalFaxesRepository = originalFaxesRepoModule.default;
    const FilteredFaxesRepository = filteredFaxesRepoModule.default;
    const RepliesRepository = repliesRepoModule.default;
    const TemplatesRepository = templatesRepoModule.default;
    const ListsRepository = listsRepoModule.default;
    const RemindersRepository = remindersRepoModule.default;
    const TasksRepository = tasksRepoModule.default;
    
    const SettingsController = settingsCtrlModule.default;
    const FilesController = filesCtrlModule.default;
    const OriginalFaxesController = originalFaxesCtrlModule.default;
    const FilteredFaxesController = filteredFaxesCtrlModule.default;
    const RepliesController = repliesCtrlModule.default;
    const TemplatesController = templatesCtrlModule.default;
    const ListsController = listsCtrlModule.default;
    const RemindersController = remindersCtrlModule.default;
    const TasksController = tasksCtrlModule.default;
    const ArchiveController = archiveCtrlModule.default;
    
    registerAllHandlers = ipcModule.registerAllHandlers;
    
    // Initialize new database system
    console.log('🔄 Initializing new MVC database system...');
    database.initialize();
    tablesModule.initializeTables();
    
    // Initialize all repositories
    console.log('🔄 Initializing repositories...');
    const settingsRepo = new SettingsRepository(database.connection);
    const filesRepo = new FilesRepository(database.connection);
    const archiveRepo = new ArchiveRepository(database.connection);
    const originalFaxesRepo = new OriginalFaxesRepository(database.connection);
    const filteredFaxesRepo = new FilteredFaxesRepository(database.connection);
    const repliesRepo = new RepliesRepository(database.connection);
    const templatesRepo = new TemplatesRepository(database.connection);
    const listsRepo = new ListsRepository(database.connection);
    const remindersRepo = new RemindersRepository(database.connection);
    const tasksRepo = new TasksRepository(database.connection);
    
    // Initialize all controllers
    console.log('🔄 Initializing controllers...');
    
    // Settings controller
    settingsController = new SettingsController(
      settingsRepo,
      app.getPath.bind(app)
    );
    
    // Files controller
    filesController = new FilesController(
      filesRepo,
      app.getPath.bind(app),
      archiveRepo
    );
    
    // Original Faxes controller
    originalFaxesController = new OriginalFaxesController(
      originalFaxesRepo,
      filesRepo,
      app.getPath.bind(app)
    );
    
    // Filtered Faxes controller
    filteredFaxesController = new FilteredFaxesController(
      filteredFaxesRepo,
      originalFaxesRepo,
      filesRepo,
      app.getPath.bind(app)
    );
    
    // Replies controller
    repliesController = new RepliesController(
      repliesRepo,
      filteredFaxesRepo,
      filesRepo,
      app.getPath.bind(app)
    );
    
    // Templates controller
    templatesController = new TemplatesController(
      templatesRepo,
      filesRepo,
      repliesRepo,
      app.getPath.bind(app),
      filesController
    );
    
    // Lists controller
    listsController = new ListsController(
      listsRepo,
      filesRepo,
      app.getPath.bind(app)
    );
    
    // Reminders controller
    remindersController = new RemindersController(
      remindersRepo,
      originalFaxesRepo,
      filteredFaxesRepo,
      filesRepo,
      app.getPath.bind(app)
    );
    
    // Tasks controller
    tasksController = new TasksController(
      tasksRepo,
      app.getPath.bind(app)
    );
    
    // Archive controller
    archiveController = new ArchiveController(
      archiveRepo,
      app.getPath.bind(app)
    );
    
    // Initialize default settings
    console.log('🔄 Initializing default settings...');
    const documentsPath = app.getPath('documents');
    await settingsController.initializeDefaults(documentsPath);
    
    // Register ALL IPC handlers with ALL controllers
    console.log('🔄 Registering all IPC handlers...');
    registerAllHandlers(
      settingsController,
      filesController,
      originalFaxesController,
      filteredFaxesController,
      repliesController,
      templatesController,
      listsController,
      remindersController,
      tasksController,
      archiveController
    );
    
    console.log('✅ New MVC API system loaded successfully!');
    console.log('✅ All 10 controllers initialized');
    console.log('✅ All IPC handlers registered');
    return true;
  } catch (error) {
    console.warn('⚠️ New API system not available yet, using legacy handlers:', error.message);
    console.error(error.stack);
    return false;
  }
}

// App ready
app.whenReady().then(async () => {
  registerCustomProtocols();
  
  // Try to load new API system first
  const newSystemLoaded = await loadNewAPISystem();
  
  if (!newSystemLoaded) {
    // Fallback to old database system
    const dbResult = initializeDatabase();
    if (dbResult.success) {
      console.log("✅", dbResult.message);
      console.log("📁 Database path:", dbResult.path);
    } else {
      console.error("❌ Database initialization failed:", dbResult.message);
    }
    
    // Register old handlers
    registerOldSettingsHandlers();
  }
  
  // Register all legacy IPC handlers (keep for backward compatibility)
  registerFileHandlers();
  registerDocumentHandlers();
  registerThumbnailHandlers();
  registerPrintHandlers();
  registerDataHandlers();
  
  // Create window after registering handlers
  createWindow();
  
  // Register window handlers that need mainWindow
  registerWindowHandlers(mainWindow);

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

// Quit when all windows are closed
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// Clean up before quit
app.on('before-quit', () => {
  const result = closeDatabase();
  if (result.success) {
    console.log("✅ Database closed successfully");
  }
});
