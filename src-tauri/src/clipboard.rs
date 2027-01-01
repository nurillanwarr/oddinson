use crate::models::{now_ms, ClipboardItem, PersistedData};
use crate::storage::save_data;
use arboard::Clipboard;
use std::sync::{Arc, Mutex};
use std::thread;
use std::time::Duration;
use tauri::{AppHandle, Emitter};

const MAX_CLIPBOARD_ITEMS: usize = 100;

fn looks_like_secret(text: &str) -> bool {
    let trimmed = text.trim();
    const SECRET_PREFIXES: &[&str] = &[
        "-----BEGIN ",
        "ghp_",
        "gho_",
        "github_pat_",
        "sk-",
        "AIza",
        "AKIA",
        "xoxb-",
        "xoxp-",
        "Bearer ",
    ];
    SECRET_PREFIXES.iter().any(|p| trimmed.starts_with(p))
}

pub fn set_clipboard_text(text: &str) -> Result<(), String> {
    let mut clipboard = Clipboard::new().map_err(|e| format!("Clipboard unavailable: {e}"))?;
    clipboard
        .set_text(text.to_string())
        .map_err(|e| format!("Failed to set clipboard: {e}"))
}

pub fn sort_clipboard(items: &mut [ClipboardItem]) {
    items.sort_by(|a, b| {
        b.pinned
            .cmp(&a.pinned)
            .then_with(|| b.created_at.cmp(&a.created_at))
    });
}

pub fn start_clipboard_watcher(app: AppHandle, data: Arc<Mutex<PersistedData>>) {
    thread::spawn(move || {
        let mut last_seen = String::new();

        if let Ok(mut cb) = Clipboard::new() {
            if let Ok(initial) = cb.get_text() {
                last_seen = initial;
            }
        }

        loop {
            thread::sleep(Duration::from_millis(700));

            let Ok(mut cb) = Clipboard::new() else {
                continue;
            };
            let Ok(text) = cb.get_text() else {
                continue;
            };

            let trimmed = text.trim();
            if trimmed.is_empty() || text == last_seen {
                continue;
            }

            last_seen = text.clone();

            // Skip obvious API keys / private keys so they are never persisted to disk
            if looks_like_secret(trimmed) {
                continue;
            }

            let updated_list = {
                let Ok(mut guard) = data.lock() else {
                    continue;
                };

                let was_pinned = guard
                    .clipboard_history
                    .iter()
                    .find(|i| i.content == text)
                    .map(|i| i.pinned)
                    .unwrap_or(false);

                guard.clipboard_history.retain(|i| i.content != text);

                let ts = now_ms();
                guard.clipboard_history.insert(
                    0,
                    ClipboardItem {
                        id: format!("clip-{ts}"),
                        content: text,
                        created_at: ts,
                        pinned: was_pinned,
                    },
                );

                sort_clipboard(&mut guard.clipboard_history);

                // Keep all pinned items and trim oldest unpinned beyond limit
                let mut kept = Vec::with_capacity(guard.clipboard_history.len());
                let mut unpinned_count = 0usize;
                for item in guard.clipboard_history.drain(..) {
                    if item.pinned {
                        kept.push(item);
                    } else if unpinned_count < MAX_CLIPBOARD_ITEMS {
                        unpinned_count += 1;
                        kept.push(item);
                    }
                }
                guard.clipboard_history = kept;

                let _ = save_data(&app, &guard);
                guard.clipboard_history.clone()
            };

            let _ = app.emit("clipboard-updated", updated_list);
        }
    });
}
