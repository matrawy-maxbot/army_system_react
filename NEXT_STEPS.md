# 🎯 Next Steps - Filtered Faxes Management

## 📋 What We Have Now

✅ **Complete Backend for:**
- Settings Management
- Files Management  
- Original Faxes Management

✅ **Infrastructure:**
- Database (15 tables ready)
- Express Server (working)
- Electron IPC (setup)
- Testing Framework

---

## 🎯 Next Module: Filtered Faxes Management

### Overview
Filtered Faxes are extracted pages from Original Faxes. They represent the actual documents that need replies.

### Key Features
1. **Link to Original Fax** - Each filtered fax belongs to one original fax
2. **Page Selection** - Select specific pages from the original PDF
3. **Page Ordering** - Custom page order in the filtered fax
4. **Primary Page** - Mark one page as primary (for thumbnails/previews)
5. **One-to-One with Reply** - Each filtered fax can have one reply
6. **Date Inheritance** - Inherits uploaded_at from original fax

### Database Structure (Already Created)
```sql
-- Main table
filtered_faxes (
  id, original_fax_id, file_id, name, note,
  UNIQUE(id, original_fax_id) -- for page relationship
)

-- Pages mapping
filtered_fax_pages (
  id, original_fax_id, filtered_fax_id,
  source_page_number, page_order, is_primary,
  UNIQUE(original_fax_id, source_page_number), -- one page = one fax
  UNIQUE(filtered_fax_id, page_order) -- ordered pages
)
```

---

## 📝 Implementation Checklist

### 1. Repository Layer
```
[ ] Create: src/shared/repositories/filteredFaxesRepository.js

Methods needed:
- create(originalFaxId, name, pages, note)
- getAll()
- getById(id)
- getByOriginalFaxId(originalFaxId)
- update(id, data)
- delete(id)
- addPages(filteredFaxId, pages)
- removePages(filteredFaxId, pageIds)
- reorderPages(filteredFaxId, pageOrders)
- setPrimaryPage(filteredFaxId, pageId)
- getPages(filteredFaxId)
- getPageDetails(pageId)
- checkIfPageUsed(originalFaxId, pageNumber)
- getUnusedPages(originalFaxId)
- getStatistics(filteredFaxId)
```

### 2. Controller Layer
```
[ ] Create: src/shared/controllers/filteredFaxesController.js

Dependencies:
- FilteredFaxesRepository
- OriginalFaxesRepository
- FilesRepository
- FileSystemUtils

Methods needed:
- createFilteredFax(originalFaxId, name, pageNumbers, note)
  * Validate original fax exists
  * Validate page numbers are valid
  * Check pages not already used
  * Extract pages from original PDF
  * Create new PDF file
  * Create database records (filtered_fax + pages)
  * Return complete filtered fax with pages

- getAllFilteredFaxes()
- getFilteredFaxById(id)
- getByOriginalFaxId(originalFaxId)
- updateFilteredFax(id, { name, note })
- deleteFilteredFax(id)
  * Check if has reply
  * Delete file
  * Delete database record (pages cascade)

- addPagesToFilteredFax(id, pageNumbers)
  * Validate pages available
  * Extract pages from original PDF
  * Add to filtered fax PDF
  * Create page records

- removePagesFromFilteredFax(id, pageIds)
  * Cannot remove primary page if it's the only one
  * Regenerate PDF without those pages
  * Delete page records

- reorderPages(id, pageOrders)
  * Update page_order for each page
  * Regenerate PDF in new order

- setPrimaryPage(id, pageId)
  * Validate page belongs to this fax
  * Update is_primary

- getPages(id)
- getUnusedPages(originalFaxId)
- getStatistics(id)
- checkDependencies(id) -- check if has reply
```

### 3. IPC Layer
```
[ ] Create: src/main/ipc/filteredFaxesIpc.js

Handlers:
- filtered-faxes:create
- filtered-faxes:get-all
- filtered-faxes:get-by-id
- filtered-faxes:get-by-original-fax
- filtered-faxes:update
- filtered-faxes:delete
- filtered-faxes:add-pages
- filtered-faxes:remove-pages
- filtered-faxes:reorder-pages
- filtered-faxes:set-primary-page
- filtered-faxes:get-pages
- filtered-faxes:get-unused-pages
- filtered-faxes:get-statistics
- filtered-faxes:check-dependencies

[ ] Update: src/main/ipc/index.js
- Import and register filteredFaxesHandlers

[ ] Update: src/preload/preload.js
- Add window.api.filteredFaxes
```

### 4. Express Routes
```
[ ] Create: server/routes/filteredFaxesRoutes.js

Endpoints:
POST   /api/filtered-faxes
       Body: { original_fax_id, name, page_numbers[], note }

GET    /api/filtered-faxes
GET    /api/filtered-faxes/by-original-fax/:originalFaxId
GET    /api/filtered-faxes/:id
PUT    /api/filtered-faxes/:id
       Body: { name, note }

DELETE /api/filtered-faxes/:id

POST   /api/filtered-faxes/:id/pages
       Body: { page_numbers[] }

DELETE /api/filtered-faxes/:id/pages
       Body: { page_ids[] }

PUT    /api/filtered-faxes/:id/pages/reorder
       Body: { page_orders: [{ id, order }] }

PUT    /api/filtered-faxes/:id/pages/:pageId/primary

GET    /api/filtered-faxes/:id/pages
GET    /api/filtered-faxes/:id/unused-pages
GET    /api/filtered-faxes/:id/statistics
GET    /api/filtered-faxes/:id/dependencies

GET    /api/filtered-faxes/:id/file
GET    /api/filtered-faxes/:id/file-read
GET    /api/filtered-faxes/:id/file-open

[ ] Update: server/index.js
- Import FilteredFaxesRepository, Controller
- Create instances
- Register routes
```

### 5. Testing
```
[ ] Create: test-filtered-faxes-management.js
- Test create filtered fax
- Test page extraction
- Test page ordering
- Test primary page
- Test unused pages detection
- Test delete with dependencies

[ ] Update: test-api-endpoints.js
- Add filtered faxes endpoints
```

### 6. Documentation
```
[ ] Create: docs/FILTERED_FAXES_API.md
- Complete API reference
- Request/response examples

[ ] Create: FILTERED_FAXES_COMPLETE.md
- Implementation summary
- Features overview

[ ] Update: PROJECT_STATUS.md
- Add Filtered Faxes section
- Update progress percentage
```

---

## 🔧 Key Implementation Details

### PDF Page Extraction

Use existing `extractPdfPages()` from `fileSystem.js`:
```javascript
const pages = await fileSystem.extractPdfPages(
  originalFaxFile.stored_path,
  pageNumbers, // [1, 3, 5]
  outputPath
);
```

### Page Validation

Before creating filtered fax:
1. Check original fax exists
2. Validate page numbers are within PDF page count
3. Check each page is not already used in another filtered fax
4. Ensure at least one page is selected

### Primary Page Logic

- One filtered fax = exactly one primary page
- Primary page is marked for thumbnails/previews
- If primary page is deleted, auto-assign new primary
- If only one page, it must be primary

### Date Inheritance

```javascript
// Filtered fax shows date from original fax
const filteredFax = await getById(id);
const originalFax = await originalFaxesRepo.getById(
  filteredFax.original_fax_id
);
const displayDate = originalFax.uploaded_at;
```

### Delete Safety

Cannot delete filtered fax if:
- It has a reply (check replies table)
- Show error: "Cannot delete. This filtered fax has a reply."

---

## 🧪 Testing Scenarios

### Scenario 1: Create Filtered Fax
```javascript
// Original fax has 10 pages
// Extract pages 2, 5, 7 into new filtered fax
const filteredFax = await create({
  original_fax_id: 1,
  name: "Important Pages",
  page_numbers: [2, 5, 7],
  note: "Main content only"
});

// Result:
// - New PDF file with 3 pages
// - 3 records in filtered_fax_pages
// - page 2 -> order 1
// - page 5 -> order 2
// - page 7 -> order 3 (primary by default)
```

### Scenario 2: Reorder Pages
```javascript
// Change order to [5, 2, 7]
await reorderPages(filteredFaxId, [
  { page_id: pageId_5, order: 1 },
  { page_id: pageId_2, order: 2 },
  { page_id: pageId_7, order: 3 }
]);

// Regenerate PDF with new page order
```

### Scenario 3: Get Unused Pages
```javascript
// Original fax has pages 1-10
// Pages 2, 5, 7 are used in filtered fax A
// Pages 3, 9 are used in filtered fax B
const unused = await getUnusedPages(originalFaxId);
// Returns: [1, 4, 6, 8, 10]
```

### Scenario 4: Cannot Reuse Page
```javascript
// Try to create new filtered fax with page 5
// But page 5 is already in filtered fax A
const result = await create({
  original_fax_id: 1,
  page_numbers: [5, 8]
});
// Error: "Page 5 is already used in another filtered fax"
```

---

## 📊 Expected Statistics

For a filtered fax, statistics should show:
```javascript
{
  id: 1,
  name: "Important Pages",
  original_fax_id: 1,
  page_count: 3,
  pages: [
    { source_page: 2, order: 1, is_primary: false },
    { source_page: 5, order: 2, is_primary: false },
    { source_page: 7, order: 3, is_primary: true }
  ],
  has_reply: true,
  reply_status: "draft",
  file: {
    id: 15,
    name: "important_pages.pdf",
    size_bytes: 125000
  }
}
```

---

## 🎯 Success Criteria

Filtered Faxes Management is complete when:

- ✅ Can create filtered fax from original fax pages
- ✅ Pages are correctly extracted and ordered
- ✅ Primary page is tracked
- ✅ Cannot reuse pages across filtered faxes
- ✅ Can reorder pages (PDF regenerates)
- ✅ Can add/remove pages
- ✅ Cannot delete if has reply
- ✅ Shows unused pages for original fax
- ✅ Statistics are accurate
- ✅ All REST endpoints work
- ✅ All IPC handlers work
- ✅ Tests pass
- ✅ Documentation complete

---

## 📚 References

- **Files Management** - Use for file operations
- **Original Faxes** - Parent entity
- **fileSystem.js** - PDF extraction utilities
- **Better-sqlite3** - Transaction support needed

---

## 💡 Tips

1. **Use Transactions** - Creating filtered fax involves multiple operations
2. **Validate Early** - Check pages before PDF extraction
3. **Regenerate PDF** - When pages change, regenerate the PDF file
4. **Clear Errors** - Give specific error messages for validation failures
5. **Cascade Deletes** - Database handles page cascade, but check replies first
6. **Primary Page** - Always ensure exactly one primary page exists

---

## 🚀 Ready to Start?

```bash
# When ready to implement:
# 1. Read this checklist
# 2. Create Repository
# 3. Create Controller
# 4. Create IPC handlers
# 5. Create Express routes
# 6. Test thoroughly
# 7. Document everything
```

**Let me know when you want to start Filtered Faxes Management!**
