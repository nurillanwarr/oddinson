use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::time::{SystemTime, UNIX_EPOCH};

pub fn now_ms() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0)
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ProjectInfo {
    pub name: String,
    pub path: String,
    pub stacks: Vec<String>,
    pub git_branch: Option<String>,
    pub git_dirty_count: usize,
    pub last_commit: Option<String>,
    pub default_dev_command: Option<String>,
    pub note: String,
    pub is_running: bool,
    #[serde(default)]
    pub is_pinned: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ClipboardItem {
    pub id: String,
    pub content: String,
    pub created_at: u64,
    pub pinned: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SnippetItem {
    pub id: String,
    pub title: String,
    pub category: String,
    pub content: String,
    pub updated_at: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AppSettings {
    pub workspace_roots: Vec<String>,
    #[serde(default)]
    pub pinned_folders: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ShelfItem {
    pub id: String,
    pub name: String,
    pub path: String,
    pub extension: String,
    pub kind: String,
    pub size_bytes: u64,
    pub width: Option<u32>,
    pub height: Option<u32>,
    pub added_at: u64,
    #[serde(skip_serializing_if = "Option::is_none", default)]
    pub thumbnail_data_url: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
pub struct ShelfPreview {
    pub name: String,
    pub path: String,
    pub kind: String,
    pub size_bytes: u64,
    pub width: Option<u32>,
    pub height: Option<u32>,
    pub image_data_url: Option<String>,
    pub text_content: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
pub struct PaletteColor {
    pub hex: String,
    pub rgb: String,
    pub tailwind: String,
}

#[derive(Debug, Clone, Serialize)]
pub struct ConvertResult {
    pub output_path: String,
    pub items: Vec<ShelfItem>,
}

#[derive(Debug, Clone, Serialize)]
pub struct ProjectFileEntry {
    pub relative_path: String,
    pub size_bytes: u64,
    pub is_modified: bool,
    pub is_doc: bool,
}

#[derive(Debug, Clone, Serialize)]
pub struct PackedContextResult {
    pub markdown: String,
    pub file_count: usize,
    pub char_count: usize,
    pub estimated_tokens: usize,
}

#[derive(Debug, Clone, Serialize)]
pub struct GitProgressReport {
    pub markdown: String,
    pub total_commits: usize,
    pub project_count: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WatcherRule {
    pub id: String,
    pub folder_path: String,
    pub enabled: bool,
    pub auto_add_to_shelf: bool,
    pub auto_convert_webp: bool,
}

#[derive(Debug, Clone, Serialize)]
pub struct WatcherActivity {
    pub timestamp: u64,
    pub folder_path: String,
    pub file_name: String,
    pub action: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NoteChecklistItem {
    pub id: String,
    pub text: String,
    pub done: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NoteItem {
    pub id: String,
    pub title: String,
    pub is_checklist: bool,
    pub content: String,
    pub items: Vec<NoteChecklistItem>,
    pub color: String,
    pub pinned: bool,
    pub updated_at: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TimerStatusPayload {
    pub running: bool,
    pub mode: String,
    pub display: String,
    pub label: String,
    pub finished: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PetPrefs {
    pub paused: bool,
    pub skin: String,
    pub low_animation: bool,
}

impl Default for PetPrefs {
    fn default() -> Self {
        Self {
            paused: false,
            skin: "classic".to_string(),
            low_animation: false,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PersistedData {
    pub workspace_roots: Vec<String>,
    #[serde(default)]
    pub pinned_folders: Vec<String>,
    pub project_notes: HashMap<String, String>,
    pub custom_dev_commands: HashMap<String, String>,
    pub clipboard_history: Vec<ClipboardItem>,
    pub snippets: Vec<SnippetItem>,
    #[serde(default)]
    pub shelf_items: Vec<ShelfItem>,
    #[serde(default)]
    pub watcher_rules: Vec<WatcherRule>,
    #[serde(default)]
    pub notes: Vec<NoteItem>,
    #[serde(default)]
    pub pet_prefs: PetPrefs,
}

impl Default for PersistedData {
    fn default() -> Self {
        let now = now_ms();
        Self {
            workspace_roots: vec!["E:\\Coding".to_string()],
            pinned_folders: Vec::new(),
            project_notes: HashMap::new(),
            custom_dev_commands: HashMap::new(),
            clipboard_history: Vec::new(),
            shelf_items: Vec::new(),
            watcher_rules: Vec::new(),
            pet_prefs: PetPrefs::default(),
            notes: vec![NoteItem {
                id: "note-welcome".to_string(),
                title: "Daily Focus Checklist".to_string(),
                is_checklist: true,
                content: String::new(),
                items: vec![
                    NoteChecklistItem {
                        id: "chk-1".to_string(),
                        text: "Review active projects (Alt+Space)".to_string(),
                        done: true,
                    },
                    NoteChecklistItem {
                        id: "chk-2".to_string(),
                        text: "Start 25m Pomodoro focus round".to_string(),
                        done: false,
                    },
                    NoteChecklistItem {
                        id: "chk-3".to_string(),
                        text: "Pop out this checklist as a sticky note".to_string(),
                        done: false,
                    },
                ],
                color: "emerald".to_string(),
                pinned: true,
                updated_at: now,
            }],
            snippets: vec![
                SnippetItem {
                    id: "snip-git-commit".to_string(),
                    title: "Git Stage & Commit".to_string(),
                    category: "git".to_string(),
                    content: "git add . && git commit -m \"feat: \"".to_string(),
                    updated_at: now,
                },
                SnippetItem {
                    id: "snip-flutter-clean".to_string(),
                    title: "Flutter Clean & Pub Get".to_string(),
                    category: "flutter".to_string(),
                    content: "flutter clean; flutter pub get; flutter run".to_string(),
                    updated_at: now,
                },
                SnippetItem {
                    id: "snip-ai-review".to_string(),
                    title: "Prompt Code Review Ringkas".to_string(),
                    category: "prompt".to_string(),
                    content: "Review perubahan kode berikut: fokus pada bug, edge cases, performa, dan keamanan. Berikan perbaikan langsung tanpa basa-basi.".to_string(),
                    updated_at: now,
                },
            ],
        }
    }
}

#[derive(Debug, Clone, Serialize)]
pub struct ServerLogPayload {
    pub path: String,
    pub line: String,
}

#[derive(Debug, Clone, Serialize)]
pub struct ServerStatusPayload {
    pub path: String,
    pub running: bool,
}
