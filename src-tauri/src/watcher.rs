use crate::models::{now_ms, PersistedData, WatcherActivity};
use crate::shelf::{build_shelf_item, convert_image_file};
use crate::storage::save_data;
use std::collections::{HashMap, HashSet};
use std::fs;
use std::path::Path;
use std::sync::{Arc, Mutex};
use std::thread;
use std::time::Duration;
use tauri::{AppHandle, Emitter};

const MAX_ACTIVITY_LOGS: usize = 50;

fn list_files_in_dir(dir: &Path) -> HashSet<String> {
    let mut set = HashSet::new();
    let Ok(entries) = fs::read_dir(dir) else {
        return set;
    };
    for entry in entries.flatten() {
        let p = entry.path();
        if p.is_file() {
            set.insert(p.to_string_lossy().to_string());
        }
    }
    set
}

fn is_convertible_image(path: &Path) -> bool {
    let ext = path
        .extension()
        .map(|e| e.to_string_lossy().to_lowercase())
        .unwrap_or_default();
    matches!(ext.as_str(), "png" | "jpg" | "jpeg" | "bmp")
}

pub fn start_folder_watcher(
    app: AppHandle,
    data: Arc<Mutex<PersistedData>>,
    activity_log: Arc<Mutex<Vec<WatcherActivity>>>,
) {
    thread::spawn(move || {
        let mut known_by_folder: HashMap<String, HashSet<String>> = HashMap::new();

        loop {
            thread::sleep(Duration::from_secs(2));

            let rules = {
                let Ok(guard) = data.lock() else {
                    continue;
                };
                guard
                    .watcher_rules
                    .iter()
                    .filter(|r| r.enabled)
                    .cloned()
                    .collect::<Vec<_>>()
            };

            for rule in rules {
                let folder = Path::new(&rule.folder_path);
                if !folder.exists() || !folder.is_dir() {
                    continue;
                }

                let current_files = list_files_in_dir(folder);
                let Some(prev_files) = known_by_folder.get_mut(&rule.folder_path) else {
                    // First snapshot: record baseline so existing files aren't re-processed
                    known_by_folder.insert(rule.folder_path.clone(), current_files);
                    continue;
                };

                let new_files: Vec<String> = current_files
                    .difference(prev_files)
                    .cloned()
                    .collect();

                *prev_files = current_files;

                for new_file in new_files {
                    let p = Path::new(&new_file);
                    let file_name = p
                        .file_name()
                        .map(|n| n.to_string_lossy().to_string())
                        .unwrap_or_else(|| new_file.clone());

                    let mut actions_taken: Vec<String> = Vec::new();
                    let mut final_path = new_file.clone();

                    if rule.auto_convert_webp && is_convertible_image(p) {
                        if let Ok(webp_path) = convert_image_file(&new_file, "webp") {
                            prev_files.insert(webp_path.clone());
                            final_path = webp_path;
                            actions_taken.push("Auto-WebP".to_string());
                        }
                    }

                    if rule.auto_add_to_shelf {
                        if let Some(item) = build_shelf_item(&final_path) {
                            let updated_shelf = {
                                let Ok(mut guard) = data.lock() else {
                                    continue;
                                };
                                if !guard
                                    .shelf_items
                                    .iter()
                                    .any(|i| i.path.eq_ignore_ascii_case(&final_path))
                                {
                                    guard.shelf_items.insert(0, item);
                                    let mut persist_clone = guard.clone();
                                    for s in &mut persist_clone.shelf_items {
                                        s.thumbnail_data_url = None;
                                    }
                                    let _ = save_data(&app, &persist_clone);
                                }
                                guard.shelf_items.clone()
                            };
                            let _ = app.emit("shelf-updated", updated_shelf);
                            actions_taken.push("Masuk Shelf".to_string());
                        }
                    }

                    if !actions_taken.is_empty() {
                        let entry = WatcherActivity {
                            timestamp: now_ms(),
                            folder_path: rule.folder_path.clone(),
                            file_name,
                            action: actions_taken.join(" + "),
                        };
                        let snapshot = {
                            let Ok(mut log_guard) = activity_log.lock() else {
                                continue;
                            };
                            log_guard.insert(0, entry);
                            if log_guard.len() > MAX_ACTIVITY_LOGS {
                                log_guard.truncate(MAX_ACTIVITY_LOGS);
                            }
                            log_guard.clone()
                        };
                        let _ = app.emit("watcher-activity", snapshot);
                    }
                }
            }
        }
    });
}
