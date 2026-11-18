# API Testing Guide

## Development Server

The development server provides REST API endpoints for testing the backend before Electron integration.

### Starting the Server

```bash
# Start server only
npm run server

# Start server + Vite dev server
npm run dev:full
```

Server runs on: **http://localhost:3001**

---

## Testing Methods

### 1. Automated Test Script

```bash
# Make sure server is running first
npm run server

# In another terminal
node test-api-endpoints.js
```

### 2. Browser Testing

Open your browser and navigate to:
- Health: http://localhost:3001/health
- Settings: http://localhost:3001/api/settings
- Files: http://localhost:3001/api/files
- Faxes: http://localhost:3001/api/original-faxes

### 3. cURL Testing

```bash
# Health check
curl http://localhost:3001/health

# Get all settings
curl http://localhost:3001/api/settings

# Get specific setting
curl http://localhost:3001/api/settings/storage_path

# Create/update setting
curl -X POST http://localhost:3001/api/settings \
  -H "Content-Type: application/json" \
  -d "{\"key\":\"test_key\",\"value\":\"test_value\"}"

# Get all files
curl http://localhost:3001/api/files

# Get all original faxes
curl http://localhost:3001/api/original-faxes

# Get upload dates
curl http://localhost:3001/api/original-faxes/dates
```

### 4. Postman Collection

Import these requests into Postman:

#### Health Check
```
GET http://localhost:3001/health
```

#### Settings API

```
GET    http://localhost:3001/api/settings
GET    http://localhost:3001/api/settings/:key
POST   http://localhost:3001/api/settings
       Body: { "key": "string", "value": "string" }
PUT    http://localhost:3001/api/settings/:key
       Body: { "value": "string" }
```

#### Files API

```
POST   http://localhost:3001/api/files/upload
       Form-data: file (file upload)
GET    http://localhost:3001/api/files
GET    http://localhost:3001/api/files/by-folder/:folderId
GET    http://localhost:3001/api/files/pinned
GET    http://localhost:3001/api/files/:id
PUT    http://localhost:3001/api/files/:id
       Body: { "name": "string", "folder_id": number }
DELETE http://localhost:3001/api/files/:id
POST   http://localhost:3001/api/files/:id/clone
       Body: { "folder_id": number }
POST   http://localhost:3001/api/files/:id/move
       Body: { "folder_id": number }
POST   http://localhost:3001/api/files/:id/pin
POST   http://localhost:3001/api/files/:id/unpin
GET    http://localhost:3001/api/files/:id/pdf-pages
GET    http://localhost:3001/api/files/:id/read
       Returns: file buffer
GET    http://localhost:3001/api/files/:id/open
       Opens file in default application
```

#### Original Faxes API

```
POST   http://localhost:3001/api/original-faxes/upload
       Form-data: 
         - file (PDF only)
         - uploaded_at (ISO date string)
GET    http://localhost:3001/api/original-faxes
GET    http://localhost:3001/api/original-faxes/dates
GET    http://localhost:3001/api/original-faxes/by-date
       Query: ?date=YYYY-MM-DD
GET    http://localhost:3001/api/original-faxes/:id
PUT    http://localhost:3001/api/original-faxes/:id
       Body: { "uploaded_at": "ISO date" }
DELETE http://localhost:3001/api/original-faxes/:id
POST   http://localhost:3001/api/original-faxes/:id/clone
       Body: { "folder_id": number }
POST   http://localhost:3001/api/original-faxes/:id/move-file
       Body: { "folder_id": number }
POST   http://localhost:3001/api/original-faxes/:id/pin-file
POST   http://localhost:3001/api/original-faxes/:id/unpin-file
GET    http://localhost:3001/api/original-faxes/:id/file
GET    http://localhost:3001/api/original-faxes/:id/file-read
       Returns: file buffer
GET    http://localhost:3001/api/original-faxes/:id/file-open
       Opens file in default application
GET    http://localhost:3001/api/original-faxes/:id/pdf-pages
GET    http://localhost:3001/api/original-faxes/:id/dependencies
GET    http://localhost:3001/api/original-faxes/:id/statistics
GET    http://localhost:3001/api/original-faxes/date/:date/statistics
       Example: /date/2024-01-15/statistics
```

---

## File Upload Testing

### Using cURL (Files)

```bash
curl -X POST http://localhost:3001/api/files/upload \
  -F "file=@C:\path\to\document.pdf"
```

### Using cURL (Original Faxes - PDF only)

```bash
curl -X POST http://localhost:3001/api/original-faxes/upload \
  -F "file=@C:\path\to\fax.pdf" \
  -F "uploaded_at=2024-01-15T10:30:00Z"
```

### Using PowerShell

```powershell
# Upload file
$file = [System.IO.File]::ReadAllBytes("C:\path\to\document.pdf")
$boundary = [System.Guid]::NewGuid().ToString()
$body = @"
--$boundary
Content-Disposition: form-data; name="file"; filename="document.pdf"
Content-Type: application/pdf

$([System.Text.Encoding]::UTF8.GetString($file))
--$boundary--
"@

Invoke-RestMethod -Uri "http://localhost:3001/api/files/upload" `
  -Method POST `
  -ContentType "multipart/form-data; boundary=$boundary" `
  -Body $body
```

---

## Response Formats

### Success Response
```json
{
  "success": true,
  "data": { ... },
  "message": "Operation successful"
}
```

### Error Response
```json
{
  "success": false,
  "error": "Error message"
}
```

### Health Check Response
```json
{
  "status": "ok",
  "database": "connected",
  "path": "C:\\Users\\...\\application.db",
  "size": "40.00 KB"
}
```

---

## Common Testing Scenarios

### 1. Initialize Settings

```bash
# Server automatically initializes default settings on startup
# Verify settings exist
curl http://localhost:3001/api/settings
```

### 2. Upload and Manage Files

```bash
# Upload a file
curl -X POST http://localhost:3001/api/files/upload \
  -F "file=@document.pdf"

# List all files
curl http://localhost:3001/api/files

# Pin a file (use ID from upload response)
curl -X POST http://localhost:3001/api/files/1/pin

# Clone a file
curl -X POST http://localhost:3001/api/files/1/clone \
  -H "Content-Type: application/json" \
  -d "{\"folder_id\":null}"
```

### 3. Upload and Process Original Faxes

```bash
# Upload original fax
curl -X POST http://localhost:3001/api/original-faxes/upload \
  -F "file=@fax.pdf" \
  -F "uploaded_at=2024-01-15T10:00:00Z"

# Get all upload dates
curl http://localhost:3001/api/original-faxes/dates

# Get faxes by date
curl "http://localhost:3001/api/original-faxes/by-date?date=2024-01-15"

# Get page count
curl http://localhost:3001/api/original-faxes/1/pdf-pages

# Get statistics
curl http://localhost:3001/api/original-faxes/1/statistics
```

---

## Database Inspection

### View Database

```bash
# Location
C:\Users\<username>\AppData\Roaming\army-system-electron\database\application.db

# Open with SQLite Browser or
sqlite3 application.db
```

### Useful SQL Queries

```sql
-- View all tables
.tables

-- View settings
SELECT * FROM settings;

-- View files
SELECT * FROM files;

-- View original faxes with file details
SELECT 
  of.id,
  of.uploaded_at,
  f.name,
  f.size_bytes
FROM original_faxes of
JOIN files f ON of.file_id = f.id;

-- Check dependencies before delete
SELECT COUNT(*) FROM filtered_faxes WHERE original_fax_id = 1;
```

---

## Troubleshooting

### Server won't start

```bash
# Check if port 3001 is in use
netstat -ano | findstr :3001

# Kill process using port 3001
taskkill /PID <PID> /F

# Restart server
npm run server
```

### Database locked

```bash
# Close all connections
# Delete .db-shm and .db-wal files
# Restart server
```

### CORS errors in browser

Server already has CORS enabled. If issues persist:
- Check browser console for specific error
- Verify request headers
- Use fetch API with proper options

### File upload fails

- Verify file exists at path
- Check file size (large files may timeout)
- Verify Content-Type is multipart/form-data
- For original faxes, ensure file is PDF
- Check disk space in storage directory

---

## Next Steps

1. ✅ Settings Management API - Complete
2. ✅ Files Management API - Complete  
3. ✅ Original Faxes API - Complete
4. ⏳ Filtered Faxes API - Next
5. ⏳ Replies API
6. ⏳ Templates API
7. ⏳ Lists API
8. ⏳ Reminders API
9. ⏳ Tasks API
10. ⏳ Archive Categories/Folders API

---

## Integration with Frontend

Once APIs are tested and working:

1. Replace mock data in React components with API calls
2. Use `window.api.*` methods in Electron mode
3. Use `fetch()` calls in browser/dev mode
4. Implement loading states and error handling
5. Add optimistic UI updates where appropriate

Example:

```javascript
// In Electron mode
const files = await window.api.files.getAll();

// In browser/dev mode
const response = await fetch('http://localhost:3001/api/files');
const { data } = await response.json();
```
