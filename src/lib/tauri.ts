import { invoke } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import type {
  AppSettings,
  ClipboardItem,
  ConvertResult,
  GitProgressReport,
  NoteChecklistItem,
  NoteItem,
  PackedContextResult,
  PaletteColor,
  PetPrefs,
  ProjectFileEntry,
  ProjectInfo,
  ServerLogPayload,
  ServerStatusPayload,
  ShelfItem,
  ShelfPreview,
  SnippetItem,
  TimerStatusPayload,
  WatcherActivity,
  WatcherRule,
} from "../types/oddinson";

export const api = {
  scanProjects: () => invoke<ProjectInfo[]>("scan_projects"),
  openInVsCode: (path: string) => invoke<void>("open_in_vscode", { path }),
  openInExplorer: (path: string) => invoke<void>("open_in_explorer", { path }),
  openInTerminal: (path: string) => invoke<void>("open_in_terminal", { path }),
  saveProjectNote: (path: string, note: string) =>
    invoke<void>("save_project_note", { path, note }),
  startDevServer: (path: string, command?: string) =>
    invoke<void>("start_dev_server", { path, command }),
  stopDevServer: (path: string) => invoke<void>("stop_dev_server", { path }),
  getServerLogs: (path: string) => invoke<string[]>("get_server_logs", { path }),

  getClipboardHistory: () => invoke<ClipboardItem[]>("get_clipboard_history"),
  copyToClipboard: (content: string) =>
    invoke<void>("copy_to_clipboard", { content }),
  togglePinClipboard: (id: string) =>
    invoke<ClipboardItem[]>("toggle_pin_clipboard", { id }),
  deleteClipboardItem: (id: string) =>
    invoke<ClipboardItem[]>("delete_clipboard_item", { id }),
  clearUnpinnedClipboard: () =>
    invoke<ClipboardItem[]>("clear_unpinned_clipboard"),

  getSnippets: () => invoke<SnippetItem[]>("get_snippets"),
  upsertSnippet: (payload: {
    id?: string;
    title: string;
    category: string;
    content: string;
  }) => invoke<SnippetItem[]>("upsert_snippet", payload),
  deleteSnippet: (id: string) => invoke<SnippetItem[]>("delete_snippet", { id }),

  getSettings: () => invoke<AppSettings>("get_settings"),
  saveWorkspaceRoots: (roots: string[]) =>
    invoke<AppSettings>("save_workspace_roots", { roots }),
  addPinnedFolder: (path: string) =>
    invoke<AppSettings>("add_pinned_folder", { path }),
  removePinnedFolder: (path: string) =>
    invoke<AppSettings>("remove_pinned_folder", { path }),
  pickFolderDialog: () => invoke<string | null>("pick_folder_dialog"),
  hideWindow: () => invoke<void>("hide_window"),
  toggleMainWindow: () => invoke<void>("toggle_main_window"),
  toggleShelfWindow: () => invoke<void>("toggle_shelf_window"),
  hideShelfWindow: () => invoke<void>("hide_shelf_window"),
  togglePetWindow: () => invoke<boolean>("toggle_pet_window"),
  getAutostartEnabled: () => invoke<boolean>("get_autostart_enabled"),
  setAutostartEnabled: (enabled: boolean) =>
    invoke<boolean>("set_autostart_enabled", { enabled }),

  // Phase 2: Floating Drop Shelf
  getShelfItems: () => invoke<ShelfItem[]>("get_shelf_items"),
  addShelfFiles: (paths: string[]) =>
    invoke<ShelfItem[]>("add_shelf_files", { paths }),
  addShelfImageUrl: (url: string) =>
    invoke<ShelfItem[]>("add_shelf_image_url", { url }),
  pasteToShelf: () => invoke<ShelfItem[]>("paste_to_shelf"),
  removeShelfItems: (ids: string[]) =>
    invoke<ShelfItem[]>("remove_shelf_items", { ids }),
  clearShelf: () => invoke<ShelfItem[]>("clear_shelf"),
  copyShelfFilesToClipboard: (paths: string[]) =>
    invoke<void>("copy_shelf_files_to_clipboard", { paths }),
  openFileDefault: (path: string) =>
    invoke<void>("open_file_default", { path }),
  revealInExplorer: (path: string) =>
    invoke<void>("reveal_in_explorer", { path }),
  getShelfPreview: (path: string) =>
    invoke<ShelfPreview>("get_shelf_preview", { path }),
  convertShelfImage: (path: string, targetFormat: "png" | "jpg" | "webp" | "pdf") =>
    invoke<ConvertResult>("convert_shelf_image", { path, targetFormat }),
  extractImagePalette: (path: string) =>
    invoke<PaletteColor[]>("extract_image_palette", { path }),
  runWindowsOcr: (path: string) =>
    invoke<string>("run_windows_ocr", { path }),

  // Phase 3: AI Context Packer, Git Progress & Folder Watcher
  listProjectFiles: (projectPath: string) =>
    invoke<ProjectFileEntry[]>("list_project_files", { projectPath }),
  packProjectContext: (payload: {
    projectPath: string;
    relativePaths: string[];
    promptNote?: string;
  }) => invoke<PackedContextResult>("pack_project_context", payload),
  generateGitProgressLog: (payload: { projectPath?: string; days: number }) =>
    invoke<GitProgressReport>("generate_git_progress_log", payload),
  getWatcherRules: () => invoke<WatcherRule[]>("get_watcher_rules"),
  upsertWatcherRule: (payload: {
    id?: string;
    folderPath: string;
    enabled: boolean;
    autoAddToShelf: boolean;
    autoConvertWebp: boolean;
  }) => invoke<WatcherRule[]>("upsert_watcher_rule", payload),
  deleteWatcherRule: (id: string) =>
    invoke<WatcherRule[]>("delete_watcher_rule", { id }),
  getWatcherActivity: () => invoke<WatcherActivity[]>("get_watcher_activity"),

  // v1.0.0: Notes, Desktop Sticky Notes & Timer Broadcast
  getNotes: () => invoke<NoteItem[]>("get_notes"),
  upsertNote: (payload: {
    id?: string;
    title: string;
    isChecklist: boolean;
    content: string;
    items: NoteChecklistItem[];
    color: string;
    pinned: boolean;
  }) => invoke<NoteItem[]>("upsert_note", payload),
  deleteNote: (id: string) => invoke<NoteItem[]>("delete_note", { id }),
  openStickyNote: (noteId: string) =>
    invoke<void>("open_sticky_note", { noteId }),
  closeStickyNote: (noteId: string) =>
    invoke<void>("close_sticky_note", { noteId }),
  broadcastTimerStatus: (payload: TimerStatusPayload) =>
    invoke<void>("broadcast_timer_status", { payload }),
  getPetPrefs: () => invoke<PetPrefs>("get_pet_prefs"),
  updatePetPrefs: (payload: {
    paused: boolean;
    skin: string;
    lowAnimation: boolean;
  }) => invoke<PetPrefs>("update_pet_prefs", payload),
  openShelfAbovePet: () => invoke<void>("open_shelf_above_pet"),
  openPetMenu: () => invoke<void>("open_pet_menu"),
  hidePetMenu: () => invoke<void>("hide_pet_menu"),
  quitApp: () => invoke<void>("quit_app"),
};

export const events = {
  onClipboardUpdated: (cb: (items: ClipboardItem[]) => void): Promise<UnlistenFn> =>
    listen<ClipboardItem[]>("clipboard-updated", (e) => cb(e.payload)),
  onServerLog: (cb: (payload: ServerLogPayload) => void): Promise<UnlistenFn> =>
    listen<ServerLogPayload>("server-log", (e) => cb(e.payload)),
  onServerStatus: (cb: (payload: ServerStatusPayload) => void): Promise<UnlistenFn> =>
    listen<ServerStatusPayload>("server-status", (e) => cb(e.payload)),
  onShelfUpdated: (cb: (items: ShelfItem[]) => void): Promise<UnlistenFn> =>
    listen<ShelfItem[]>("shelf-updated", (e) => cb(e.payload)),
  onWatcherActivity: (cb: (items: WatcherActivity[]) => void): Promise<UnlistenFn> =>
    listen<WatcherActivity[]>("watcher-activity", (e) => cb(e.payload)),
  onNotesUpdated: (cb: (items: NoteItem[]) => void): Promise<UnlistenFn> =>
    listen<NoteItem[]>("notes-updated", (e) => cb(e.payload)),
  onTimerStatus: (cb: (payload: TimerStatusPayload) => void): Promise<UnlistenFn> =>
    listen<TimerStatusPayload>("timer-status", (e) => cb(e.payload)),
  onPetPrefsUpdated: (cb: (prefs: PetPrefs) => void): Promise<UnlistenFn> =>
    listen<PetPrefs>("pet-prefs-updated", (e) => cb(e.payload)),
  onShelfAnimateIn: (cb: () => void): Promise<UnlistenFn> =>
    listen<void>("shelf-animate-in", () => cb()),
  onShelfAnimateOut: (cb: () => void): Promise<UnlistenFn> =>
    listen<void>("shelf-animate-out", () => cb()),
  onShelfVisibility: (cb: (visible: boolean) => void): Promise<UnlistenFn> =>
    listen<boolean>("shelf-visibility", (e) => cb(e.payload)),
  onPetMenuOpened: (cb: () => void): Promise<UnlistenFn> =>
    listen<void>("pet-menu-opened", () => cb()),
};
