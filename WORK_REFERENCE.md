# 🎯 Work Reference - Army System Backend

## ✅ ما تم إنجازه (4/15 modules = 46.67%)

### 1. Settings Management ✅
- Repository: 12 methods
- Controller: 18 methods
- IPC: 8 handlers
- Routes: 7 endpoints

### 2. Files Management ✅
- Repository: 17 methods
- Controller: 15 methods
- IPC: 16 handlers
- Routes: 14 endpoints
- FileSystem Utils: 14 functions

### 3. Original Faxes Management ✅
- Repository: 18 methods
- Controller: 17 methods
- IPC: 18 handlers
- Routes: 18 endpoints
- PDF-only validation
- Date-based organization

### 4. Filtered Faxes Management ✅
- Repository: 20 methods
- Controller: 14 methods
- IPC: 14 handlers
- Routes: 14 endpoints
- Page extraction from original fax
- Page uniqueness (one page = one filtered fax)
- Primary page tracking

---

## 📋 النمط الموحد (Pattern) - MUST FOLLOW

### Structure for Each Module:
```
1. Repository (src/shared/repositories/)
   - Data access only
   - CRUD operations
   - No business logic
   
2. Controller (src/shared/controllers/)
   - Business logic
   - Validation
   - Calls Repository
   - Returns { success, data/error }
   
3. IPC Handlers (src/main/ipc/)
   - ipcMain.handle()
   - Calls Controller
   - Electron mode only
   
4. Express Routes (server/routes/)
   - REST endpoints
   - Calls Controller
   - Dev mode only
   
5. Update Integration:
   - src/main/ipc/index.js (import + register)
   - src/preload/preload.js (window.api.*)
   - server/index.js (import + initialize + register)
```

### Response Format (ALWAYS):
```javascript
// Success
{
  success: true,
  data: {...}
}

// Error
{
  success: false,
  error: "message"
}
```

### File Naming (ALWAYS):
```
Repository: {module}Repository.js
Controller: {module}Controller.js
IPC: {module}Ipc.js
Routes: {module}Routes.js
```

### Controller Constructor (ALWAYS):
```javascript
constructor(ownRepo, ...dependentRepos, app = null) {
  this.ownRepo = ownRepo;
  this.otherRepo = otherRepo;
  this.app = app; // null in dev mode
}
```

---

## 🎯 القواعد الثابتة (Rules) - NEVER BREAK

### 1. Database
- Foreign Keys ON
- WAL mode
- Transactions for multi-step operations
- UNIQUE constraints where needed
- CHECK constraints for validation

### 2. Files
- Physical storage: `{storage_path}/files/YYYY/MM/{uniqueId}.ext`
- Always track in `files` table
- Check dependencies before delete
- Clone = copy physical + new record

### 3. Validation Order
```javascript
1. Check required parameters
2. Validate data types
3. Check if parent exists (FK)
4. Check business rules
5. Perform operation
6. Return result
```

### 4. Delete Safety
```javascript
1. Check if exists
2. Check dependencies (FK references)
3. If has dependencies → error with details
4. Delete physical files if any
5. Delete database records (cascades handle rest)
```

### 5. IPC vs Routes
- **Same Controller** - reused by both
- **IPC** - for Electron app
- **Routes** - for dev/testing
- **No duplication** of business logic

---

## ⏳ المتبقي (Next Modules)

### 5. Replies Management (NEXT)
**Dependencies:** Filtered Faxes ✅, Templates (optional)

**Must Have:**
- One-to-one with filtered_faxes (UNIQUE filtered_fax_id)
- file_id for reply PDF
- template_id (optional FK to templates)
- status: draft | in_progress | completed
- reply_attachments (many attachments)

**Key Rules:**
- Cannot create reply if filtered fax already has one
- Cannot delete filtered fax if has reply
- Status workflow validation
- Attachments via files table

**Tables:**
```sql
replies (id, filtered_fax_id UNIQUE, file_id UNIQUE, template_id, name, status, note)
reply_attachments (id, reply_id, file_id, sort_order, UNIQUE(reply_id, file_id))
```

---

### 6. Templates Management
**Independent module**

**Must Have:**
- file_id for template PDF/DOCX
- name, sort_order
- Used by replies (optional)

**Key Rules:**
- Cannot delete if used by any reply
- Sort order for UI display

**Tables:**
```sql
templates (id, file_id UNIQUE, name, sort_order)
```

---

### 7. Lists Management
**Independent module**

**Must Have:**
- Lists with names
- is_default flag (for Favorites)
- is_system flag (cannot delete)
- list_items (many-to-many)

**Key Rules:**
- Favorites (id=1) cannot be deleted
- Items can be: file, original_fax, filtered_fax, reply
- UNIQUE(list_id, item_type, file_id)

**Tables:**
```sql
lists (id, name UNIQUE, is_default, is_system, sort_order)
list_items (id, list_id, item_type, file_id, UNIQUE(list_id, item_type, file_id))
```

---

### 8. Reminders Management
**Dependencies:** Original Faxes, Filtered Faxes

**Must Have:**
- Optional FK to original_fax_id
- Optional FK to filtered_fax_id
- title, description
- start_date, end_date
- is_active flag
- reminder_attachments

**Key Rules:**
- Can link to original fax OR filtered fax OR standalone
- Attachments via files table
- Date inherited from linked fax

**Tables:**
```sql
reminders (id, original_fax_id NULL, filtered_fax_id NULL, title, description, start_date, end_date, is_active, sort_order)
reminder_attachments (id, reminder_id, file_id, sort_order, UNIQUE(reminder_id, file_id))
```

---

### 9. Tasks Management
**Independent module**

**Must Have:**
- title, description
- is_completed flag
- completed_at timestamp
- sort_order

**Key Rules:**
- Simple CRUD
- Toggle completion
- Sort by sort_order

**Tables:**
```sql
tasks (id, title, description, is_completed, sort_order, completed_at)
```

---

### 10. Archive Categories & Folders
**Dependencies:** None (but used by files)

**Must Have:**
- Categories (top level)
- Folders (under categories)
- Both have sort_order
- Folders have category_id FK

**Key Rules:**
- Cannot delete category if has folders
- Cannot delete folder if has files
- Sort order for UI

**Tables:**
```sql
archive_categories (id, name, description, sort_order)
archive_folders (id, category_id, name, description, sort_order)
```

---

## 🔄 Workflow for Each New Module

### Step 1: Repository
```javascript
// Create: src/shared/repositories/{module}Repository.js
export default class {
  constructor(db) {
    this.db = db;
  }
  
  // CRUD methods
  // Queries return data directly
  // Use transactions for multi-step
}
```

### Step 2: Controller
```javascript
// Create: src/shared/controllers/{module}Controller.js
export default class {
  constructor(repo, ...deps, app = null) {
    this.repo = repo;
    this.app = app;
  }
  
  // Business logic methods
  // Always return { success, data/error }
  // Validate before calling repo
  // Use try-catch
}
```

### Step 3: IPC
```javascript
// Create: src/main/ipc/{module}Ipc.js
import { ipcMain } from 'electron';

export function register{Module}Handlers(controller) {
  ipcMain.handle('{module}:method', async (event, ...args) => {
    return await controller.method(...args);
  });
}
```

### Step 4: Routes
```javascript
// Create: server/routes/{module}Routes.js
export default function create{Module}Routes(controller) {
  const router = express.Router();
  
  router.get('/', async (req, res) => {
    const result = await controller.getAll();
    res.json(result);
  });
  
  // ... more routes
  
  return router;
}
```

### Step 5: Integration
```javascript
// Update: src/main/ipc/index.js
import { register{Module}Handlers } from './{module}Ipc.js';
// Add to registerAllHandlers()

// Update: src/preload/preload.js
{module}: {
  method: (...args) => ipcRenderer.invoke('{module}:method', ...args)
}

// Update: server/index.js
import {Module}Repository from '../src/shared/repositories/{module}Repository.js';
import {Module}Controller from '../src/shared/controllers/{module}Controller.js';
import create{Module}Routes from './routes/{module}Routes.js';
// Initialize and register
```

### Step 6: Test
```bash
npm run server
# Check startup banner includes new endpoints
# Test with curl or browser
```

---

## 🚫 ما يجب تجنبه (Anti-Patterns)

### ❌ DON'T
1. **Read files yourself** when delegating to workflow
2. **Create docs for every small thing** - only this reference
3. **Duplicate business logic** between IPC and Routes
4. **Skip validation** in Controller
5. **Use raw SQL** - use prepared statements
6. **Forget transactions** for multi-step operations
7. **Return different response formats** from Controller
8. **Break FK constraints** - check before delete
9. **Store dates as strings** without validation
10. **Skip error handling** with try-catch

### ✅ DO
1. **Reuse Controller** in both IPC and Routes
2. **Validate early** before expensive operations
3. **Use transactions** for atomicity
4. **Check dependencies** before delete
5. **Return consistent** { success, data/error }
6. **Follow naming** conventions exactly
7. **Update integration** files immediately
8. **Test startup** after each module
9. **Keep this file updated** as single source of truth
10. **Follow the pattern** - no exceptions

---

## 📊 Progress Tracking

### Completed: 4 modules
- Settings ✅
- Files ✅
- Original Faxes ✅
- Filtered Faxes ✅

### In Progress: 0 modules

### Remaining: 11 modules
1. Replies (NEXT)
2. Templates
3. Lists
4. Reminders
5. Tasks
6. Archive Categories
7. Archive Folders
8. Reply Attachments (part of Replies)
9. Reminder Attachments (part of Reminders)
10. List Items (part of Lists)
11. Filtered Fax Pages (DONE with Filtered Faxes ✅)

**Actual Remaining: 6 major modules + 4 sub-systems**

### Real Progress: 4/10 = 40% (excluding sub-systems)

---

## 🎯 Current State

### APIs Ready
- REST: 54 endpoints (1 health + 53 API)
- IPC: 56 handlers
- **Total: 110 APIs**

### Server Working
```bash
npm run server
# Port 3001
# All 4 modules accessible
```

### Database
- 15 tables created ✅
- 19 indexes ✅
- Foreign Keys ON ✅
- WAL mode ✅

---

## 📝 Quick Commands

```bash
# Start server
npm run server

# Test database
npm run test:db

# Test files
npm run test:files

# Test API
node test-api-endpoints.js
```

---

## 🎯 Next Action

**START: Replies Management**

1. Create `src/shared/repositories/repliesRepository.js`
2. Create `src/shared/controllers/repliesController.js`
3. Create `src/main/ipc/repliesIpc.js`
4. Create `server/routes/repliesRoutes.js`
5. Update integration files
6. Test server startup

**Remember:**
- One-to-one with filtered_faxes
- Check if filtered fax already has reply before create
- Status validation: draft → in_progress → completed
- Support attachments (many files)

---

**Last Updated:** Now  
**Current Module:** Filtered Faxes ✅  
**Next Module:** Replies  
**Progress:** 40% (4/10 major modules)
