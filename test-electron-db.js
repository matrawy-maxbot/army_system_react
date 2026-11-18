/**
 * Electron Database Test
 * 
 * Tests database initialization in Electron context
 * Run this after starting Electron app
 */

const { app } = require('electron');
const path = require('path');
const fs = require('fs');

// Wait for app to be ready
app.whenReady().then(() => {
  console.log('\n========================================');
  console.log('🧪 Testing Electron Database');
  console.log('========================================\n');

  try {
    // Test 1: Check userData path
    const userDataPath = app.getPath('userData');
    console.log('✓ Test 1: userData path:', userDataPath);

    // Test 2: Check database directory
    const dbDir = path.join(userDataPath, 'database');
    console.log(`✓ Test 2: Database directory should be: ${dbDir}`);

    // Test 3: Try to load ES6 database module
    console.log('✓ Test 3: Attempting to load database module...');
    
    // Dynamic import for ES6 modules
    import(path.join(__dirname, 'src/main/database/connection/database.js'))
      .then((dbModule) => {
        const database = dbModule.default;
        
        console.log('✓ Test 4: Database module loaded successfully');
        
        // Test 5: Initialize database
        const db = database.initialize();
        console.log('✓ Test 5: Database initialized');
        console.log('   Database path:', database.databasePath);
        console.log('   Connection status:', database.isConnected);

        // Test 6: Load tables module
        return import(path.join(__dirname, 'src/main/database/tables/index.js'))
          .then((tablesModule) => {
            console.log('✓ Test 6: Tables module loaded');
            
            // Test 7: Initialize tables
            tablesModule.initializeTables();
            console.log('✓ Test 7: Tables initialized');

            // Test 8: Verify tables exist
            const tables = db.prepare(`
              SELECT name FROM sqlite_master 
              WHERE type='table' 
              ORDER BY name
            `).all();

            console.log(`✓ Test 8: Found ${tables.length} tables:`);
            tables.forEach((table, index) => {
              console.log(`   ${index + 1}. ${table.name}`);
            });

            // Test 9: Check specific tables
            const requiredTables = [
              'archive_categories',
              'archive_folders',
              'files',
              'original_faxes',
              'filtered_faxes',
              'filtered_fax_pages',
              'templates',
              'replies',
              'reply_attachments',
              'lists',
              'list_items',
              'reminders',
              'reminder_attachments',
              'tasks',
              'settings'
            ];

            const tableNames = tables.map(t => t.name);
            const missingTables = requiredTables.filter(t => !tableNames.includes(t));
            
            if (missingTables.length === 0) {
              console.log('✓ Test 9: All 15 required tables exist');
            } else {
              throw new Error(`Missing tables: ${missingTables.join(', ')}`);
            }

            // Test 10: Check Favorites list
            const favorites = db.prepare('SELECT * FROM lists WHERE id = 1').get();
            if (favorites && favorites.name === 'المفضلة') {
              console.log('✓ Test 10: Default Favorites list created');
            } else {
              throw new Error('Favorites list not found');
            }

            // Test 11: Verify indexes
            const indexes = db.prepare(`
              SELECT name FROM sqlite_master 
              WHERE type='index' 
              AND name LIKE 'idx_%'
            `).all();

            console.log(`✓ Test 11: Found ${indexes.length} indexes`);

            // Test 12: Test settings operations
            const SettingsRepository = require('./src/shared/repositories/settingsRepository.js').default;
            const settingsRepo = new SettingsRepository(db);
            
            settingsRepo.set('test_key', 'test_value');
            const testSetting = settingsRepo.getByKey('test_key');
            
            if (testSetting && testSetting.value === 'test_value') {
              console.log('✓ Test 12: Settings CRUD operations working');
              settingsRepo.delete('test_key');
            } else {
              throw new Error('Settings operations failed');
            }

            console.log('\n========================================');
            console.log('✅ All Electron Database Tests Passed!');
            console.log('========================================');
            console.log('📊 Database is fully operational in Electron');
            console.log(`📁 Database location: ${database.databasePath}`);
            
            // Close and exit
            database.close();
            console.log('✓ Database connection closed');
            
            setTimeout(() => {
              app.quit();
            }, 1000);
          });
      })
      .catch((error) => {
        console.error('\n❌ Test Failed:');
        console.error(error.message);
        console.error(error.stack);
        app.quit();
        process.exit(1);
      });

  } catch (error) {
    console.error('\n❌ Test Failed:');
    console.error(error.message);
    console.error(error.stack);
    app.quit();
    process.exit(1);
  }
});
