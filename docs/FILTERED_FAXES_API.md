## Filtered Faxes Management API

Complete API reference for Filtered Faxes operations.

---

## Overview

Filtered Faxes represent extracted pages from Original Faxes. Each filtered fax:
- Contains specific pages from one original fax
- Has its own PDF file with selected pages
- Cannot reuse pages (each page belongs to only one filtered fax)
- Can have one reply (one-to-one relationship)
- Inherits the `uploaded_at` date from its original fax

---

## Database Schema

### filtered_faxes Table
```sql
CREATE TABLE filtered_faxes (
  id INTEGER PRIMARY KEY AUTO INCREMENT,
  original_fax_id INTEGER NOT NULL,
  file_id INTEGER NOT NULL UNIQUE,
  name TEXT NOT NULL,
  note TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  
  FOREIGN KEY (original_fax_id) REFERENCES original_faxes(id) ON DELETE CASCADE,
  FOREIGN KEY (file_id) REFERENCES files(id) ON DELETE RESTRICT,
  UNIQUE(id, original_fax_id) -- for page relationship
)
```

### filtered_fax_pages Table
```sql
CREATE TABLE filtered_fax_pages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  original_fax_id INTEGER NOT NULL,
  filtered_fax_id INTEGER NOT NULL,
  source_page_number INTEGER NOT NULL CHECK (source_page_number > 0),
  page_order INTEGER NOT NULL CHECK (page_order > 0),
  is_primary INTEGER NOT NULL DEFAULT 0 CHECK (is_primary IN (0, 1)),
  
  FOREIGN KEY (original_fax_id) REFERENCES original_faxes(id) ON DELETE CASCADE,
  FOREIGN KEY (filtered_fax_id, original_fax_id) REFERENCES filtered_faxes(id, original_fax_id) ON DELETE CASCADE,
  
  UNIQUE(original_fax_id, source_page_number), -- prevent page reuse
  UNIQUE(filtered_fax_id, page_order), -- enforce page order
  UNIQUE INDEX (filtered_fax_id) WHERE is_primary = 1 -- one primary page per fax
)
```

---

## REST API Endpoints (Dev Mode)

Base URL: `http://localhost:3001/api/filtered-faxes`

### 1. Create Filtered Fax

**POST** `/api/filtered-faxes`

Extract specific pages from an original fax to create a new filtered fax.

**Request Body:**
```json
{
  "original_fax_id": 1,
  "name": "Important Pages",
  "page_numbers": [2, 5, 7],
  "note": "Pages with main content only"
}
```

**Response (201 Created):**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "name": "Important Pages",
    "note": "Pages with main content only",
    "original_fax_id": 1,
    "uploaded_at": "2024-01-15T10:00:00Z",
    "page_count": 3,
    "pages": [
      {
        "id": 1,
        "source_page_number": 2,
        "page_order": 1,
        "is_primary": false
      },
      {
        "id": 2,
        "source_page_number": 5,
        "page_order": 2,
        "is_primary": false
      },
      {
        "id": 3,
        "source_page_number": 7,
        "page_order": 3,
        "is_primary": true
      }
    ],
    "has_reply": false,
    "reply": null,
    "file": {
      "id": 10,
      "name": "Important Pages.pdf",
      "stored_path": "C:\\...\\files\\2024\\01\\abc123.pdf",
      "size_bytes": 125000,
      "is_pinned": false,
      "pin_order": null
    },
    "created_at": "2024-01-15T10:30:00Z",
    "updated_at": "2024-01-15T10:30:00Z"
  }
}
```

**Error Responses:**
```json
// Page already used
{
  "success": false,
  "error": "Page 5 is already used in \"Other Filtered Fax\"",
  "usedInFilteredFax": {
    "id": 2,
    "name": "Other Filtered Fax"
  }
}

// Invalid page number
{
  "success": false,
  "error": "Invalid page numbers: 15, 20. PDF has 10 pages."
}

// Original fax not found
{
  "success": false,
  "error": "Original fax not found"
}
```

---

### 2. Get All Filtered Faxes

**GET** `/api/filtered-faxes`

Get all filtered faxes ordered by upload date (from original fax).

**Response (200 OK):**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "original_fax_id": 1,
      "file_id": 10,
      "name": "Important Pages",
      "note": "Main content",
      "file_name": "Important Pages.pdf",
      "stored_path": "C:\\...\\files\\2024\\01\\abc123.pdf",
      "size_bytes": 125000,
      "is_pinned": 0,
      "pin_order": null,
      "uploaded_at": "2024-01-15T10:00:00Z",
      "page_count": 3,
      "has_reply": 0,
      "created_at": "2024-01-15T10:30:00Z",
      "updated_at": "2024-01-15T10:30:00Z"
    }
  ]
}
```

---

### 3. Get Filtered Faxes by Original Fax

**GET** `/api/filtered-faxes/by-original-fax/:originalFaxId`

Get all filtered faxes created from a specific original fax.

**Parameters:**
- `originalFaxId` (path, required): Original fax ID

**Example:**
```
GET /api/filtered-faxes/by-original-fax/1
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "Important Pages",
      "page_count": 3,
      "has_reply": 0,
      "created_at": "2024-01-15T10:30:00Z"
    },
    {
      "id": 2,
      "name": "Secondary Pages",
      "page_count": 2,
      "has_reply": 1,
      "created_at": "2024-01-15T11:00:00Z"
    }
  ]
}
```

---

### 4. Get Filtered Fax by ID

**GET** `/api/filtered-faxes/:id`

Get detailed information for a specific filtered fax.

**Parameters:**
- `id` (path, required): Filtered fax ID

**Example:**
```
GET /api/filtered-faxes/1
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "original_fax_id": 1,
    "file_id": 10,
    "name": "Important Pages",
    "note": "Main content",
    "file_name": "Important Pages.pdf",
    "stored_path": "C:\\...\\files\\2024\\01\\abc123.pdf",
    "size_bytes": 125000,
    "is_pinned": 0,
    "uploaded_at": "2024-01-15T10:00:00Z",
    "page_count": 3,
    "has_reply": 0,
    "created_at": "2024-01-15T10:30:00Z",
    "updated_at": "2024-01-15T10:30:00Z"
  }
}
```

---

### 5. Update Filtered Fax

**PUT** `/api/filtered-faxes/:id`

Update filtered fax metadata (name and/or note).

**Parameters:**
- `id` (path, required): Filtered fax ID

**Request Body:**
```json
{
  "name": "Updated Name",
  "note": "Updated note"
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "name": "Updated Name",
    "note": "Updated note",
    "updated_at": "2024-01-15T12:00:00Z"
  }
}
```

---

### 6. Delete Filtered Fax

**DELETE** `/api/filtered-faxes/:id`

Delete a filtered fax (checks for reply first).

**Parameters:**
- `id` (path, required): Filtered fax ID

**Example:**
```
DELETE /api/filtered-faxes/1
```

**Response (200 OK):**
```json
{
  "success": true,
  "message": "Filtered fax deleted successfully"
}
```

**Error Response (Has Reply):**
```json
{
  "success": false,
  "error": "Cannot delete filtered fax that has a reply",
  "hasReply": true,
  "reply": {
    "id": 5,
    "name": "Reply to Important Pages",
    "status": "draft"
  }
}
```

---

### 7. Get Pages for Filtered Fax

**GET** `/api/filtered-faxes/:id/pages`

Get all pages for a filtered fax, ordered by `page_order`.

**Parameters:**
- `id` (path, required): Filtered fax ID

**Example:**
```
GET /api/filtered-faxes/1/pages
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "original_fax_id": 1,
      "filtered_fax_id": 1,
      "source_page_number": 2,
      "page_order": 1,
      "is_primary": 0
    },
    {
      "id": 2,
      "original_fax_id": 1,
      "filtered_fax_id": 1,
      "source_page_number": 5,
      "page_order": 2,
      "is_primary": 0
    },
    {
      "id": 3,
      "original_fax_id": 1,
      "filtered_fax_id": 1,
      "source_page_number": 7,
      "page_order": 3,
      "is_primary": 1
    }
  ]
}
```

---

### 8. Get Unused Pages

**GET** `/api/filtered-faxes/unused-pages/:originalFaxId`

Get list of pages from original fax that haven't been used in any filtered fax yet.

**Parameters:**
- `originalFaxId` (path, required): Original fax ID

**Example:**
```
GET /api/filtered-faxes/unused-pages/1
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "total_pages": 10,
    "used_pages": [2, 5, 7, 9],
    "unused_pages": [1, 3, 4, 6, 8, 10],
    "unused_count": 6
  }
}
```

---

### 9. Set Primary Page

**PUT** `/api/filtered-faxes/:id/pages/:pageId/primary`

Mark a specific page as the primary page (for thumbnails/previews).

**Parameters:**
- `id` (path, required): Filtered fax ID
- `pageId` (path, required): Page ID to set as primary

**Example:**
```
PUT /api/filtered-faxes/1/pages/2/primary
```

**Response (200 OK):**
```json
{
  "success": true,
  "message": "Primary page set successfully"
}
```

**Error Response:**
```json
{
  "success": false,
  "error": "Page does not belong to this filtered fax"
}
```

---

### 10. Get Statistics

**GET** `/api/filtered-faxes/:id/statistics`

Get comprehensive statistics for a filtered fax.

**Parameters:**
- `id` (path, required): Filtered fax ID

**Example:**
```
GET /api/filtered-faxes/1/statistics
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "name": "Important Pages",
    "note": "Main content",
    "original_fax_id": 1,
    "uploaded_at": "2024-01-15T10:00:00Z",
    "page_count": 3,
    "pages": [
      {
        "id": 1,
        "source_page_number": 2,
        "page_order": 1,
        "is_primary": false
      },
      {
        "id": 2,
        "source_page_number": 5,
        "page_order": 2,
        "is_primary": false
      },
      {
        "id": 3,
        "source_page_number": 7,
        "page_order": 3,
        "is_primary": true
      }
    ],
    "has_reply": true,
    "reply": {
      "id": 5,
      "name": "Reply to Important Pages",
      "status": "draft"
    },
    "file": {
      "id": 10,
      "name": "Important Pages.pdf",
      "stored_path": "C:\\...\\files\\2024\\01\\abc123.pdf",
      "size_bytes": 125000,
      "is_pinned": false,
      "pin_order": null
    },
    "created_at": "2024-01-15T10:30:00Z",
    "updated_at": "2024-01-15T10:30:00Z"
  }
}
```

---

### 11. Check Dependencies

**GET** `/api/filtered-faxes/:id/dependencies`

Check if filtered fax has a reply (determines if it can be deleted).

**Parameters:**
- `id` (path, required): Filtered fax ID

**Example:**
```
GET /api/filtered-faxes/1/dependencies
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "has_reply": true,
    "reply": {
      "id": 5,
      "name": "Reply to Important Pages",
      "status": "draft"
    },
    "can_delete": false
  }
}
```

---

### 12. Get File Details

**GET** `/api/filtered-faxes/:id/file`

Get file metadata for filtered fax PDF.

**Parameters:**
- `id` (path, required): Filtered fax ID

**Example:**
```
GET /api/filtered-faxes/1/file
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "id": 10,
    "name": "Important Pages.pdf",
    "stored_path": "C:\\...\\files\\2024\\01\\abc123.pdf",
    "extension": ".pdf",
    "mime_type": "application/pdf",
    "size_bytes": 125000,
    "folder_id": null,
    "source_file_id": 5,
    "is_pinned": 0,
    "pin_order": null,
    "created_at": "2024-01-15T10:30:00Z",
    "updated_at": "2024-01-15T10:30:00Z"
  }
}
```

---

### 13. Read File

**GET** `/api/filtered-faxes/:id/file-read`

Download filtered fax PDF file.

**Parameters:**
- `id` (path, required): Filtered fax ID

**Example:**
```
GET /api/filtered-faxes/1/file-read
```

**Response (200 OK):**
- **Content-Type:** `application/pdf`
- **Content-Disposition:** `inline; filename="Important Pages.pdf"`
- **Body:** PDF file buffer

---

### 14. Open File

**GET** `/api/filtered-faxes/:id/file-open`

Open file in default application (Electron only).

**Response (501 Not Implemented):**
```json
{
  "success": false,
  "error": "File opening only available in Electron mode"
}
```

---

## IPC API (Electron Mode)

Access via `window.api.filteredFaxes.*`

### Methods

```javascript
// Create filtered fax
window.api.filteredFaxes.create({
  original_fax_id: 1,
  name: "Important Pages",
  page_numbers: [2, 5, 7],
  note: "Main content"
})

// Get all
window.api.filteredFaxes.getAll()

// Get by ID
window.api.filteredFaxes.getById(1)

// Get by original fax
window.api.filteredFaxes.getByOriginalFax(1)

// Update
window.api.filteredFaxes.update(1, { name: "New Name", note: "New note" })

// Delete
window.api.filteredFaxes.delete(1)

// Get pages
window.api.filteredFaxes.getPages(1)

// Get unused pages
window.api.filteredFaxes.getUnusedPages(1)

// Set primary page
window.api.filteredFaxes.setPrimaryPage(1, 2)

// Get statistics
window.api.filteredFaxes.getStatistics(1)

// Check dependencies
window.api.filteredFaxes.checkDependencies(1)

// Get file
window.api.filteredFaxes.getFile(1)

// Read file
window.api.filteredFaxes.readFile(1)

// Open file
window.api.filteredFaxes.openFile(1)
```

---

## Key Features

### 1. Page Extraction
- Extracts specific pages from original fax PDF
- Creates new PDF with selected pages only
- Maintains page quality and formatting

### 2. Page Uniqueness
- Each page can only be used in one filtered fax
- Database constraint prevents duplicate usage
- Clear error messages when page is already used

### 3. Page Ordering
- Pages ordered by `page_order` field
- Can be different from source page numbers
- Example: Extract pages [5, 2, 8] → Order [1, 2, 3]

### 4. Primary Page
- Exactly one primary page per filtered fax
- Used for thumbnails and previews
- Last page is primary by default
- Can be changed anytime

### 5. Date Inheritance
- `uploaded_at` comes from original fax
- Used for Dashboard filtering
- Maintains chronological context

### 6. Reply Relationship
- One-to-one with replies table
- Cannot delete if has reply
- Dependency check before deletion

### 7. File Management
- Physical PDF file stored like other files
- Can be pinned/unpinned via files API
- Can be moved to folders via files API
- Links to source original fax file

---

## Common Workflows

### Workflow 1: Create Filtered Fax

```javascript
// Step 1: Check unused pages
const unused = await fetch(
  'http://localhost:3001/api/filtered-faxes/unused-pages/1'
).then(r => r.json());

console.log(unused.data.unused_pages); // [1, 3, 4, 6, 8, 10]

// Step 2: Select pages and create filtered fax
const result = await fetch('http://localhost:3001/api/filtered-faxes', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    original_fax_id: 1,
    name: "Important Pages",
    page_numbers: [3, 4, 6],
    note: "Selected pages for reply"
  })
}).then(r => r.json());

console.log(result.data); // Created filtered fax with 3 pages
```

### Workflow 2: Check Before Delete

```javascript
// Check dependencies
const deps = await fetch(
  'http://localhost:3001/api/filtered-faxes/1/dependencies'
).then(r => r.json());

if (deps.data.can_delete) {
  // Safe to delete
  await fetch('http://localhost:3001/api/filtered-faxes/1', {
    method: 'DELETE'
  });
} else {
  alert(`Cannot delete: has reply "${deps.data.reply.name}"`);
}
```

### Workflow 3: Change Primary Page

```javascript
// Get current pages
const pages = await fetch(
  'http://localhost:3001/api/filtered-faxes/1/pages'
).then(r => r.json());

// Find first page
const firstPage = pages.data.find(p => p.page_order === 1);

// Set as primary
await fetch(
  `http://localhost:3001/api/filtered-faxes/1/pages/${firstPage.id}/primary`,
  { method: 'PUT' }
);
```

---

## Error Handling

### Common Errors

**Page Already Used:**
```json
{
  "success": false,
  "error": "Page 5 is already used in \"Other Filtered Fax\"",
  "usedInFilteredFax": { "id": 2, "name": "Other Filtered Fax" }
}
```
**Solution:** Choose different pages or delete the other filtered fax first.

**Invalid Page Numbers:**
```json
{
  "success": false,
  "error": "Invalid page numbers: 15, 20. PDF has 10 pages."
}
```
**Solution:** Use valid page numbers (1 to total pages).

**Cannot Delete (Has Reply):**
```json
{
  "success": false,
  "error": "Cannot delete filtered fax that has a reply",
  "hasReply": true,
  "reply": { "id": 5, "name": "Reply Name", "status": "draft" }
}
```
**Solution:** Delete the reply first, then delete the filtered fax.

---

## Testing

### cURL Examples

```bash
# Create filtered fax
curl -X POST http://localhost:3001/api/filtered-faxes \
  -H "Content-Type: application/json" \
  -d '{"original_fax_id":1,"name":"Test Fax","page_numbers":[2,5,7]}'

# Get all filtered faxes
curl http://localhost:3001/api/filtered-faxes

# Get unused pages
curl http://localhost:3001/api/filtered-faxes/unused-pages/1

# Get statistics
curl http://localhost:3001/api/filtered-faxes/1/statistics

# Set primary page
curl -X PUT http://localhost:3001/api/filtered-faxes/1/pages/2/primary

# Delete filtered fax
curl -X DELETE http://localhost:3001/api/filtered-faxes/1
```

---

## Next Steps

After Filtered Faxes, the following modules will be implemented:
1. **Replies Management** - One-to-one with filtered faxes
2. **Templates Management** - For reply templates
3. **Lists Management** - Custom lists for organization
4. **Reminders Management** - Linked to faxes
5. **Tasks Management** - Independent task tracking

---

**Status:** ✅ Complete and Ready for Testing  
**Last Updated:** 2024
