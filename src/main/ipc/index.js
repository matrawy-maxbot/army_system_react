/**
 * IPC Handlers Registry
 * 
 * Central registration point for all IPC handlers.
 * Import and register all module handlers here.
 */

import { registerSettingsHandlers, unregisterSettingsHandlers } from "./settingsIpc.js";
import { registerFilesHandlers, unregisterFilesHandlers } from "./filesIpc.js";
import { registerOriginalFaxesHandlers, unregisterOriginalFaxesHandlers } from "./originalFaxesIpc.js";
import { registerFilteredFaxesHandlers } from "./filteredFaxesIpc.js";
import { registerRepliesHandlers } from "./repliesIpc.js";
import { registerTemplatesHandlers } from "./templatesIpc.js";
import { registerListsHandlers } from "./listsIpc.js";
import { registerRemindersHandlers } from "./remindersIpc.js";
import { registerTasksHandlers } from "./tasksIpc.js";
import { registerArchiveHandlers } from "./archiveIpc.js";

/**
 * Register all IPC handlers
 */
export function registerAllHandlers(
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
) {
  console.log("📡 Registering IPC handlers...");
  
  // Settings
  if (settingsController) registerSettingsHandlers(settingsController);
  
  // Files
  if (filesController) registerFilesHandlers(filesController);
  
  // Original Faxes
  if (originalFaxesController) registerOriginalFaxesHandlers(originalFaxesController);
  
  // Filtered Faxes
  if (filteredFaxesController) registerFilteredFaxesHandlers(filteredFaxesController);
  
  // Replies
  if (repliesController) registerRepliesHandlers(repliesController);
  
  // Templates
  if (templatesController) registerTemplatesHandlers(templatesController);
  
  // Lists
  if (listsController) registerListsHandlers(listsController);
  
  // Reminders
  if (remindersController) registerRemindersHandlers(remindersController);
  
  // Tasks
  if (tasksController) registerTasksHandlers(tasksController);
  
  // Archive
  if (archiveController) registerArchiveHandlers(archiveController);
  
  console.log("✅ All IPC handlers registered successfully");
}

/**
 * Unregister all IPC handlers
 * (useful for cleanup or hot reload)
 */
export function unregisterAllHandlers() {
  console.log("📡 Unregistering IPC handlers...");
  
  unregisterSettingsHandlers();
  unregisterFilesHandlers();
  unregisterOriginalFaxesHandlers();
  
  // TODO: Add more unregisters
  
  console.log("✅ All IPC handlers unregistered");
}
