export type ActiveTab = "projects" | "clipboard" | "snippets" | "automation";

export interface ProjectInfo {
  name: string;
  path: string;
  stacks: string[];
  git_branch: string | null;
  git_dirty_count: number;
  last_commit: string | null;
  default_dev_command: string | null;
  note: string;
  is_running: boolean;
  is_pinned: boolean;
}

export interface ClipboardItem {
  id: string;
  content: string;
  created_at: number;
  pinned: boolean;
}

export interface SnippetItem {
  id: string;
  title: string;
  category: string;
  content: string;
  updated_at: number;
}

export interface AppSettings {
  workspace_roots: string[];
  pinned_folders: string[];
}

export interface ServerLogPayload {
  path: string;
  line: string;
}

export interface ServerStatusPayload {
  path: string;
  running: boolean;
}

export interface ShelfItem {
  id: string;
  name: string;
  path: string;
  extension: string;
  kind: "image" | "pdf" | "doc" | "video" | "archive" | "code" | "other" | string;
  size_bytes: number;
  width: number | null;
  height: number | null;
  added_at: number;
  thumbnail_data_url?: string | null;
}

export interface ShelfPreview {
  name: string;
  path: string;
  kind: string;
  size_bytes: number;
  width: number | null;
  height: number | null;
  image_data_url: string | null;
  text_content: string | null;
}

export interface PaletteColor {
  hex: string;
  rgb: string;
  tailwind: string;
}

export interface ConvertResult {
  output_path: string;
  items: ShelfItem[];
}

export interface ProjectFileEntry {
  relative_path: string;
  size_bytes: number;
  is_modified: boolean;
  is_doc: boolean;
}

export interface PackedContextResult {
  markdown: string;
  file_count: number;
  char_count: number;
  estimated_tokens: number;
}

export interface GitProgressReport {
  markdown: string;
  total_commits: number;
  project_count: number;
}

export interface WatcherRule {
  id: string;
  folder_path: string;
  enabled: boolean;
  auto_add_to_shelf: boolean;
  auto_convert_webp: boolean;
}

export interface WatcherActivity {
  timestamp: number;
  folder_path: string;
  file_name: string;
  action: string;
}

export interface NoteChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

export interface NoteItem {
  id: string;
  title: string;
  is_checklist: boolean;
  content: string;
  items: NoteChecklistItem[];
  color: "slate" | "emerald" | "amber" | "sky" | "rose" | string;
  pinned: boolean;
  updated_at: number;
}

export interface TimerStatusPayload {
  running: boolean;
  mode: "pomodoro" | "timer" | "stopwatch" | string;
  display: string;
  label: string;
  finished: boolean;
}

export type ThorSkin = "classic" | "stormbreaker" | "awakened";

export interface PetPrefs {
  paused: boolean;
  skin: ThorSkin | string;
  low_animation: boolean;
}
