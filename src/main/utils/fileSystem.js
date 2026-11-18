/**
 * File System Utilities
 * 
 * Utilities for managing physical files on disk.
 * Used by Files Controller for file operations.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { PDFDocument } from 'pdf-lib';
import mime from 'mime-types';

/**
 * Generate a unique stored path for a file
 * Format: <basePath>/<year>/<month>/<uniqueId>.<extension>
 */
export function generateStoredPath(basePath, originalPath, date = new Date()) {
  const extension = path.extname(originalPath);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const uniqueId = crypto.randomBytes(16).toString('hex');
  
  const directory = path.join(basePath, String(year), month);
  const filename = `${uniqueId}${extension}`;
  
  return {
    directory,
    filename,
    fullPath: path.join(directory, filename)
  };
}

/**
 * Ensure directory exists, create if needed
 */
export async function ensureDirectory(directory) {
  try {
    await fs.promises.mkdir(directory, { recursive: true });
    return { success: true, directory };
  } catch (error) {
    throw new Error(`Failed to create directory: ${error.message}`);
  }
}

/**
 * Get MIME type from file extension
 */
export function getMimeType(extension) {
  // Remove leading dot if present
  const ext = extension.startsWith('.') ? extension.slice(1) : extension;
  return mime.lookup(ext) || 'application/octet-stream';
}

/**
 * Validate file exists and is accessible
 */
export async function validateFile(filePath) {
  try {
    const stats = await fs.promises.stat(filePath);
    
    if (!stats.isFile()) {
      return {
        valid: false,
        error: 'Path is not a file'
      };
    }
    
    return {
      valid: true,
      stats: {
        size: stats.size,
        created: stats.birthtime,
        modified: stats.mtime
      }
    };
  } catch (error) {
    return {
      valid: false,
      error: error.code === 'ENOENT' 
        ? 'File not found' 
        : `File access error: ${error.message}`
    };
  }
}

/**
 * Copy file from source to destination
 */
export async function copyFile(source, destination) {
  try {
    // Ensure destination directory exists
    const destinationDir = path.dirname(destination);
    await ensureDirectory(destinationDir);
    
    // Copy file
    await fs.promises.copyFile(source, destination);
    
    return { success: true, destination };
  } catch (error) {
    throw new Error(`Failed to copy file: ${error.message}`);
  }
}

/**
 * Delete file from disk
 */
export async function deleteFile(filePath) {
  try {
    // Check if file exists
    const exists = await fs.promises.access(filePath, fs.constants.F_OK)
      .then(() => true)
      .catch(() => false);
    
    if (!exists) {
      return { success: true, existed: false };
    }
    
    // Delete file
    await fs.promises.unlink(filePath);
    
    return { success: true, existed: true };
  } catch (error) {
    throw new Error(`Failed to delete file: ${error.message}`);
  }
}

/**
 * Extract specific pages from a PDF and create a new PDF
 * 
 * @param {string} sourcePath - Path to source PDF
 * @param {number[]} pageNumbers - Array of page numbers to extract (1-based)
 * @param {string} destinationPath - Path for new PDF
 * @returns {Promise<{success: boolean, destination: string, pageCount: number}>}
 */
export async function extractPdfPages(sourcePath, pageNumbers, destinationPath) {
  try {
    // Read source PDF
    const sourceBuffer = await fs.promises.readFile(sourcePath);
    const sourcePdf = await PDFDocument.load(sourceBuffer);
    
    // Validate page numbers
    const totalPages = sourcePdf.getPageCount();
    const invalidPages = pageNumbers.filter(num => num < 1 || num > totalPages);
    
    if (invalidPages.length > 0) {
      throw new Error(
        `Invalid page numbers: ${invalidPages.join(', ')}. PDF has ${totalPages} pages.`
      );
    }
    
    // Create new PDF
    const newPdf = await PDFDocument.create();
    
    // Copy pages (convert 1-based to 0-based index)
    for (const pageNumber of pageNumbers) {
      const [copiedPage] = await newPdf.copyPages(sourcePdf, [pageNumber - 1]);
      newPdf.addPage(copiedPage);
    }
    
    // Save new PDF
    const pdfBytes = await newPdf.save();
    
    // Ensure destination directory exists
    const destinationDir = path.dirname(destinationPath);
    await ensureDirectory(destinationDir);
    
    // Write to disk
    await fs.promises.writeFile(destinationPath, pdfBytes);
    
    return {
      success: true,
      destination: destinationPath,
      pageCount: pageNumbers.length,
      originalPageCount: totalPages
    };
  } catch (error) {
    throw new Error(`Failed to extract PDF pages: ${error.message}`);
  }
}

/**
 * Get PDF page count
 */
export async function getPdfPageCount(filePath) {
  try {
    const buffer = await fs.promises.readFile(filePath);
    const pdf = await PDFDocument.load(buffer);
    return pdf.getPageCount();
  } catch (error) {
    throw new Error(`Failed to get PDF page count: ${error.message}`);
  }
}

/**
 * Get file info (size, extension, mime type)
 */
export async function getFileInfo(filePath) {
  try {
    const stats = await fs.promises.stat(filePath);
    const extension = path.extname(filePath);
    const name = path.basename(filePath, extension);
    const mimeType = getMimeType(extension);
    
    return {
      success: true,
      info: {
        name,
        extension,
        mimeType,
        size: stats.size,
        created: stats.birthtime,
        modified: stats.mtime
      }
    };
  } catch (error) {
    throw new Error(`Failed to get file info: ${error.message}`);
  }
}

/**
 * Generate a unique filename to avoid conflicts
 */
export function generateUniqueFilename(baseName, extension, existingFiles = []) {
  let filename = `${baseName}${extension}`;
  let counter = 1;
  
  while (existingFiles.includes(filename)) {
    filename = `${baseName} (${counter})${extension}`;
    counter++;
  }
  
  return filename;
}

/**
 * Format file size to human readable string
 */
export function formatFileSize(bytes) {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
}

/**
 * Check if file extension is supported
 */
export function isSupportedFileType(extension) {
  const supportedExtensions = [
    // Documents
    '.pdf', '.doc', '.docx', '.txt', '.rtf',
    // Images
    '.jpg', '.jpeg', '.png', '.gif', '.bmp', '.svg',
    // Spreadsheets
    '.xls', '.xlsx', '.csv',
    // Presentations
    '.ppt', '.pptx',
    // Archives
    '.zip', '.rar', '.7z'
  ];
  
  const ext = extension.toLowerCase();
  return supportedExtensions.includes(ext);
}

/**
 * Get file type category
 */
export function getFileCategory(extension) {
  const ext = extension.toLowerCase();
  
  const categories = {
    document: ['.pdf', '.doc', '.docx', '.txt', '.rtf'],
    image: ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.svg'],
    spreadsheet: ['.xls', '.xlsx', '.csv'],
    presentation: ['.ppt', '.pptx'],
    archive: ['.zip', '.rar', '.7z']
  };
  
  for (const [category, extensions] of Object.entries(categories)) {
    if (extensions.includes(ext)) {
      return category;
    }
  }
  
  return 'other';
}

export default {
  generateStoredPath,
  ensureDirectory,
  getMimeType,
  validateFile,
  copyFile,
  deleteFile,
  extractPdfPages,
  getPdfPageCount,
  getFileInfo,
  generateUniqueFilename,
  formatFileSize,
  isSupportedFileType,
  getFileCategory
};
