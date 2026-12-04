/**
 * index.js
 * نقطة تصدير مركزية لجميع الخدمات
 */

// إعادة تصدير جميع التصديرات المُسماة
export * from './fileService.js';
export * from './thumbnailService.js';
export * from './printService.js';
export * from './dateService.js';
export * from './storageService.js';

// إعادة تصدير electronAPI بشكل صريح
export { 
  electronAPI,
  dataAPI,
  fileAPI,
  settingsAPI,
  printAPI,
  windowAPI,
  getEnvironment,
  showEnvironmentInfo
} from './electronAPI.js';

// التصدير الافتراضي
export { default as fileService } from './fileService.js';
export { default as thumbnailService } from './thumbnailService.js';
export { default as printService } from './printService.js';
export { default as dateService } from './dateService.js';
export { default as storageService } from './storageService.js';

// تصدير الـ APIs الجديدة
export { default as originalFaxesAPI } from './originalFaxesAPI.js';
export { default as filteredFaxesAPI } from './filteredFaxesAPI.js';
export { default as repliesAPI } from './repliesAPI.js';
export { default as templatesAPI } from './templatesAPI.js';
export { default as filesAPI } from './filesAPI.js';
export { default as tasksAPI } from './tasksAPI.js';
export { default as remindersAPI } from './remindersAPI.js';
export { default as archiveAPI } from './archiveAPI.js';
export { default as settingsAPI } from './settingsAPI.js';
export { default as listsAPI } from './listsAPI.js';
