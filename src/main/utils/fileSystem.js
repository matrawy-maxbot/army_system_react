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
import { pdf } from 'pdf-to-img';

/**
 * Generate a unique stored path for a file
 * Format: <basePath>/<year>/<month>/<uniqueId>.<extension> (old format - kept for backward compatibility)
 * Or custom path based on file type
 */
export function generateStoredPath(basePath, originalPath, date = new Date(), options = {}) {
  const extension = path.extname(originalPath);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  
  // If custom path is provided, use it
  if (options.customPath) {
    const directory = path.join(basePath, options.customPath);
    
    // Get original filename without extension
    const originalName = path.basename(originalPath, extension);
    const filename = generateUniqueFilenameSync(directory, originalName, extension);
    
    return {
      directory,
      filename,
      fullPath: path.join(directory, filename)
    };
  }
  
  // Legacy format for backward compatibility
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
 * Generate path for archive files
 * Format: storage/archive/[category]/[folder]/[filename]
 */
export function generateArchivePath(basePath, categoryName, folderName, originalPath) {
  const extension = path.extname(originalPath);
  const originalName = path.basename(originalPath, extension);
  
  const directory = path.join(basePath, 'archive', categoryName, folderName);
  const filename = generateUniqueFilenameSync(directory, originalName, extension);
  
  return {
    directory,
    filename,
    fullPath: path.join(directory, filename)
  };
}

/**
 * Generate path for template files
 * Format: storage/templates/[filename]
 */
export function generateTemplatePath(basePath, originalPath) {
  const extension = path.extname(originalPath);
  const originalName = path.basename(originalPath, extension);
  
  const directory = path.join(basePath, 'templates');
  const filename = generateUniqueFilenameSync(directory, originalName, extension);
  
  return {
    directory,
    filename,
    fullPath: path.join(directory, filename)
  };
}

/**
 * Generate path for copied files
 * Format: storage/copies/[year]/[month]/[day]/[filename]
 */
export function generateCopyPath(basePath, originalPath, date = new Date()) {
  const extension = path.extname(originalPath);
  const originalName = path.basename(originalPath, extension);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  
  const directory = path.join(basePath, 'copies', String(year), month, day);
  const filename = generateUniqueFilenameSync(directory, originalName, extension);
  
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
 * Get replies folder path
 * Format: storage/replies/
 */
export function getRepliesFolder() {
  // This will be called with the storage base path
  // For now, we return relative path and it will be joined with basePath by caller
  return 'storage/replies';
}

/**
 * Generate path for reply files
 * Format: storage/replies/[filename]
 */
export function generateReplyPath(basePath, originalName) {
  const directory = path.join(basePath, 'replies');
  const extension = '.docx';
  const filename = generateUniqueFilenameSync(directory, originalName, extension);
  
  return {
    directory,
    filename,
    fullPath: path.join(directory, filename)
  };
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
 * Convert image to PDF
 * @param {string} imagePath - Path to image file
 * @param {string} outputPath - Path for output PDF
 * @returns {Promise<{success: boolean, path?: string, error?: string}>}
 */
export async function convertImageToPdf(imagePath, outputPath) {
  try {
    console.log('[FileSystem] Converting image to PDF:', imagePath);
    
    const imageBuffer = await fs.promises.readFile(imagePath);
    const pdfDoc = await PDFDocument.create();
    
    // Detect image type and embed
    let image;
    const ext = path.extname(imagePath).toLowerCase();
    
    if (ext === '.png') {
      console.log('[FileSystem] Embedding PNG image...');
      image = await pdfDoc.embedPng(imageBuffer);
    } else if (ext === '.jpg' || ext === '.jpeg') {
      console.log('[FileSystem] Embedding JPG image...');
      image = await pdfDoc.embedJpg(imageBuffer);
    } else {
      // For other formats, we need to convert first (not supported directly by pdf-lib)
      const errorMsg = `Unsupported image format: ${ext}. Only JPG and PNG are supported. Please convert your images first.`;
      console.error('[FileSystem]', errorMsg);
      throw new Error(errorMsg);
    }
    
    console.log('[FileSystem] Image dimensions:', { width: image.width, height: image.height });
    
    // Create page with image dimensions
    const page = pdfDoc.addPage([image.width, image.height]);
    page.drawImage(image, {
      x: 0,
      y: 0,
      width: image.width,
      height: image.height,
    });
    
    console.log('[FileSystem] Saving PDF...');
    
    // Save PDF
    const pdfBytes = await pdfDoc.save();
    
    // Ensure output directory exists
    const outputDir = path.dirname(outputPath);
    await ensureDirectory(outputDir);
    
    await fs.promises.writeFile(outputPath, pdfBytes);
    
    console.log('[FileSystem] Image converted to PDF successfully:', outputPath);
    
    return {
      success: true,
      path: outputPath
    };
  } catch (error) {
    console.error('[FileSystem] Failed to convert image to PDF:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Merge multiple PDFs into one
 * @param {Array<string>} pdfPaths - Array of PDF file paths to merge (in order)
 * @param {string} outputPath - Path for merged PDF
 * @returns {Promise<{success: boolean, path?: string, pageCount?: number, error?: string}>}
 */
export async function mergePdfs(pdfPaths, outputPath) {
  try {
    console.log('[FileSystem] Merging PDFs:', { count: pdfPaths.length, paths: pdfPaths });
    
    const mergedPdf = await PDFDocument.create();
    let totalPages = 0;
    
    for (const pdfPath of pdfPaths) {
      console.log('[FileSystem] Loading PDF:', pdfPath);
      const pdfBuffer = await fs.promises.readFile(pdfPath);
      const pdf = await PDFDocument.load(pdfBuffer);
      const pageCount = pdf.getPageCount();
      
      console.log('[FileSystem] Copying', pageCount, 'pages from', pdfPath);
      
      // Copy all pages
      const pages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
      pages.forEach(page => mergedPdf.addPage(page));
      
      totalPages += pageCount;
    }
    
    // Save merged PDF
    const pdfBytes = await mergedPdf.save();
    
    // Ensure output directory exists
    const outputDir = path.dirname(outputPath);
    await ensureDirectory(outputDir);
    
    await fs.promises.writeFile(outputPath, pdfBytes);
    
    console.log('[FileSystem] PDFs merged successfully:', { output: outputPath, totalPages });
    
    return {
      success: true,
      path: outputPath,
      pageCount: totalPages
    };
  } catch (error) {
    console.error('[FileSystem] Failed to merge PDFs:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Get PDF page count
 */
export async function getPdfPageCount(filePath) {
  try {
    const buffer = await fs.promises.readFile(filePath);
    const pdf = await PDFDocument.load(buffer);
    const pageCount = pdf.getPageCount();
    return {
      success: true,
      pageCount
    };
  } catch (error) {
    return {
      success: false,
      error: `Failed to get PDF page count: ${error.message}`
    };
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
 * Checks file system instead of array for more reliable results
 */
export function generateUniqueFilenameSync(directory, baseName, extension) {
  let filename = `${baseName}${extension}`;
  let counter = 1;
  
  // Create directory if it doesn't exist (synchronous)
  if (!fs.existsSync(directory)) {
    fs.mkdirSync(directory, { recursive: true });
  }
  
  // Check if file exists in the directory
  while (fs.existsSync(path.join(directory, filename))) {
    filename = `${baseName} (${counter})${extension}`;
    counter++;
  }
  
  return filename;
}

/**
 * Generate a unique filename to avoid conflicts (array-based)
 * Legacy function kept for backward compatibility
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

/**
 * Extract page thumbnails from PDF and save as files
 * @param {string} pdfPath - Path to PDF file
 * @param {string} outputDir - Directory to save thumbnails
 * @param {Object} options - Options for image generation
 * @returns {Promise<{success: boolean, thumbnails?: Array<{page: number, path: string}>, error?: string}>}
 */
export async function extractAndSavePdfThumbnails(pdfPath, outputDir, options = {}) {
  try {
    console.log('[FileSystem] Extracting and saving thumbnails from:', pdfPath);
    console.log('[FileSystem] Output directory:', outputDir);
    
    await ensureDirectory(outputDir);
    
    const scale = options.scale || 2;
    const document = await pdf(pdfPath, { scale });
    
    const thumbnails = [];
    let pageIndex = 1;
    
    for await (const image of document) {
      // Generate filename
      const filename = `page-${pageIndex}.png`;
      const fullPath = path.join(outputDir, filename);
      
      // Save image to disk
      await fs.promises.writeFile(fullPath, image);
      
      thumbnails.push({
        page: pageIndex,
        path: fullPath,
        filename: filename
      });
      
      pageIndex++;
    }
    
    console.log('[FileSystem] Saved', thumbnails.length, 'thumbnails');
    
    return {
      success: true,
      thumbnails
    };
  } catch (error) {
    console.error('[FileSystem] Failed to extract and save thumbnails:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Extract page thumbnails from PDF as base64 images
 * @param {string} pdfPath - Path to PDF file
 * @param {number[]} pageNumbers - Array of page numbers to extract (1-based), or empty for all pages
 * @param {Object} options - Options for image generation
 * @returns {Promise<{success: boolean, images?: Array<{page: number, base64: string}>, error?: string}>}
 */
export async function extractPdfPageImages(pdfPath, pageNumbers = [], options = {}) {
  try {
    console.log('[FileSystem] Extracting page images from:', pdfPath);
    console.log('[FileSystem] Page numbers:', pageNumbers);
    
    const scale = options.scale || 2; // Higher scale = better quality
    const document = await pdf(pdfPath, { scale });
    
    const images = [];
    let pageIndex = 1;
    
    for await (const image of document) {
      // If specific pages requested, check if current page is in the list
      if (pageNumbers.length > 0 && !pageNumbers.includes(pageIndex)) {
        pageIndex++;
        continue;
      }
      
      // Convert buffer to base64
      const base64 = image.toString('base64');
      images.push({
        page: pageIndex,
        base64: `data:image/png;base64,${base64}`
      });
      
      pageIndex++;
      
      // If we have all requested pages, stop
      if (pageNumbers.length > 0 && images.length === pageNumbers.length) {
        break;
      }
    }
    
    console.log('[FileSystem] Extracted', images.length, 'page images');
    
    return {
      success: true,
      images
    };
  } catch (error) {
    console.error('[FileSystem] Failed to extract page images:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Extract a single page image from PDF
 * @param {string} pdfPath - Path to PDF file
 * @param {number} pageNumber - Page number (1-based)
 * @param {Object} options - Options for image generation
 * @returns {Promise<{success: boolean, base64?: string, error?: string}>}
 */
export async function extractSinglePageImage(pdfPath, pageNumber, options = {}) {
  try {
    const result = await extractPdfPageImages(pdfPath, [pageNumber], options);
    
    if (!result.success || !result.images || result.images.length === 0) {
      throw new Error('Failed to extract page image');
    }
    
    return {
      success: true,
      base64: result.images[0].base64
    };
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

export default {
  generateStoredPath,
  generateArchivePath,
  generateTemplatePath,
  generateCopyPath,
  ensureDirectory,
  getMimeType,
  validateFile,
  copyFile,
  deleteFile,
  extractPdfPages,
  getPdfPageCount,
  getFileInfo,
  generateUniqueFilename,
  generateUniqueFilenameSync,
  formatFileSize,
  isSupportedFileType,
  getFileCategory,
  convertImageToPdf,
  mergePdfs,
  extractPdfPageImages,
  extractSinglePageImage,
  extractAndSavePdfThumbnails
};
