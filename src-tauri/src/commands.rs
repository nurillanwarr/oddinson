use crate::clipboard::{set_clipboard_text, sort_clipboard};
use crate::context::{
    generate_git_progress_log as ctx_git_progress, list_project_files as ctx_list_files,
    pack_project_context as ctx_pack_context,
};
use crate::models::{
    now_ms, AppSettings, ClipboardItem, ConvertResult, GitProgressReport, PackedContextResult,
    PaletteColor, PersistedData, ProjectFileEntry, ProjectInfo, ShelfItem, ShelfPreview,
    SnippetItem, WatcherActivity, WatcherRule,
};
use crate::runner::{start_dev_server as runner_start, stop_dev_server as runner_stop, ServerManager};
use crate::scanner::scan_workspace_projects;
use crate::shelf::{
    build_file_preview, build_shelf_item, capture_clipboard_to_file, convert_image_file,
    copy_files_to_windows_clipboard, download_image_url_to_file, extract_palette,
    hydrate_shelf_thumbnails, make_convert_result, run_windows_native_ocr,
};
use crate::storage::save_data;
use std::process::Command;
use std::sync::{Arc, Mutex};
use tauri::{AppHandle, Emitter, Manager, State};

#[cfg(windows)]
use std::os::windows::process::CommandExt;

#[cfg(windows)]
const CREATE_NO_WINDOW: u32 = 0x08000000;

pub struct AppState {
    pub data: Arc<Mutex<PersistedData>>,
    pub servers: Arc<Mutex<ServerManager>>,
    pub watcher_activity: Arc<Mutex<Vec<WatcherActivity>>>,
}

#[tauri::command]
pub fn scan_projects(state: State<'_, AppState>) -> Result<Vec<ProjectInfo>, String> {
    let data = state.data.lock().map_err(|_| "Data lock poisoned".to_string())?;
    let servers = state
        .servers
        .lock()
        .map_err(|_| "Server lock poisoned".to_string())?;
    let running = servers.running_paths();
    Ok(scan_workspace_projects(&data, &running))
}

fn validate_existing_dir(path: &str) -> Result<&std::path::Path, String> {
    if path.contains('\0') || path.contains('\n') || path.contains('\r') {
        return Err("Path tidak valid.".to_string());
    }
    let p = std::path::Path::new(path);
    if !p.exists() || !p.is_dir() {
        return Err("Folder tidak ditemukan.".to_string());
    }
    Ok(p)
}

fn validate_existing_file(path: &str) -> Result<&std::path::Path, String> {
    if path.contains('\0') || path.contains('\n') || path.contains('\r') {
        return Err("Path tidak valid.".to_string());
    }
    let p = std::path::Path::new(path);
    if !p.exists() || !p.is_file() {
        return Err("File tidak ditemukan.".to_string());
    }
    Ok(p)
}

#[tauri::command]
pub fn open_in_vscode(path: String) -> Result<(), String> {
    validate_existing_dir(&path)?;
    let mut cmd = Command::new("cmd");
    cmd.args(["/C", "code", &path]);
    #[cfg(windows)]
    cmd.creation_flags(CREATE_NO_WINDOW);
    cmd.spawn()
        .map(|_| ())
        .map_err(|e| format!("Failed to open VS Code: {e}"))
}

#[tauri::command]
pub fn open_in_explorer(path: String) -> Result<(), String> {
    validate_existing_dir(&path)?;
    Command::new("explorer")
        .arg(&path)
        .spawn()
        .map(|_| ())
        .map_err(|e| format!("Failed to open Explorer: {e}"))
}

#[tauri::command]
pub fn open_in_terminal(path: String) -> Result<(), String> {
    validate_existing_dir(&path)?;
    let escaped = path.replace('\'', "''");
    Command::new("cmd")
        .args([
            "/C",
            "start",
            "powershell",
            "-NoExit",
            "-Command",
            &format!("Set-Location '{escaped}'"),
        ])
        .spawn()
        .map(|_| ())
        .map_err(|e| format!("Failed to open Terminal: {e}"))
}

#[tauri::command]
pub fn save_project_note(
    app: AppHandle,
    state: State<'_, AppState>,
    path: String,
    note: String,
) -> Result<(), String> {
    let mut data = state.data.lock().map_err(|_| "Data lock poisoned".to_string())?;
    let trimmed = note.trim().to_string();
    if trimmed.is_empty() {
        data.project_notes.remove(&path);
    } else {
        data.project_notes.insert(path, trimmed);
    }
    save_data(&app, &data)
}

#[tauri::command]
pub fn start_dev_server(
    app: AppHandle,
    state: State<'_, AppState>,
    path: String,
    command: Option<String>,
) -> Result<(), String> {
    let resolved_cmd = {
        let mut data = state.data.lock().map_err(|_| "Data lock poisoned".to_string())?;
        if let Some(cmd_str) = command.filter(|c| !c.trim().is_empty()) {
            let trimmed = cmd_str.trim().to_string();
            data.custom_dev_commands.insert(path.clone(), trimmed.clone());
            let _ = save_data(&app, &data);
            trimmed
        } else if let Some(saved) = data.custom_dev_commands.get(&path) {
            saved.clone()
        } else {
            return Err("No dev command specified for this project.".to_string());
        }
    };

    runner_start(app, Arc::clone(&state.servers), path, resolved_cmd)
}

#[tauri::command]
pub fn stop_dev_server(
    app: AppHandle,
    state: State<'_, AppState>,
    path: String,
) -> Result<(), String> {
    runner_stop(&app, &state.servers, &path)
}

#[tauri::command]
pub fn get_server_logs(state: State<'_, AppState>, path: String) -> Result<Vec<String>, String> {
    let servers = state
        .servers
        .lock()
        .map_err(|_| "Server lock poisoned".to_string())?;
    Ok(servers.get_logs(&path))
}

#[tauri::command]
pub fn get_clipboard_history(state: State<'_, AppState>) -> Result<Vec<ClipboardItem>, String> {
    let data = state.data.lock().map_err(|_| "Data lock poisoned".to_string())?;
    Ok(data.clipboard_history.clone())
}

#[tauri::command]
pub fn copy_to_clipboard(content: String) -> Result<(), String> {
    set_clipboard_text(&content)
}

#[tauri::command]
pub fn toggle_pin_clipboard(
    app: AppHandle,
    state: State<'_, AppState>,
    id: String,
) -> Result<Vec<ClipboardItem>, String> {
    let mut data = state.data.lock().map_err(|_| "Data lock poisoned".to_string())?;
    if let Some(item) = data.clipboard_history.iter_mut().find(|i| i.id == id) {
        item.pinned = !item.pinned;
    }
    sort_clipboard(&mut data.clipboard_history);
    save_data(&app, &data)?;
    Ok(data.clipboard_history.clone())
}

#[tauri::command]
pub fn delete_clipboard_item(
    app: AppHandle,
    state: State<'_, AppState>,
    id: String,
) -> Result<Vec<ClipboardItem>, String> {
    let mut data = state.data.lock().map_err(|_| "Data lock poisoned".to_string())?;
    data.clipboard_history.retain(|i| i.id != id);
    save_data(&app, &data)?;
    Ok(data.clipboard_history.clone())
}

#[tauri::command]
pub fn clear_unpinned_clipboard(
    app: AppHandle,
    state: State<'_, AppState>,
) -> Result<Vec<ClipboardItem>, String> {
    let mut data = state.data.lock().map_err(|_| "Data lock poisoned".to_string())?;
    data.clipboard_history.retain(|i| i.pinned);
    save_data(&app, &data)?;
    Ok(data.clipboard_history.clone())
}

#[tauri::command]
pub fn get_snippets(state: State<'_, AppState>) -> Result<Vec<SnippetItem>, String> {
    let data = state.data.lock().map_err(|_| "Data lock poisoned".to_string())?;
    Ok(data.snippets.clone())
}

#[tauri::command]
pub fn upsert_snippet(
    app: AppHandle,
    state: State<'_, AppState>,
    id: Option<String>,
    title: String,
    category: String,
    content: String,
) -> Result<Vec<SnippetItem>, String> {
    let mut data = state.data.lock().map_err(|_| "Data lock poisoned".to_string())?;
    let ts = now_ms();
    let clean_title = title.trim().to_string();
    let clean_cat = if category.trim().is_empty() {
        "general".to_string()
    } else {
        category.trim().to_lowercase()
    };

    if clean_title.is_empty() || content.trim().is_empty() {
        return Err("Title and content cannot be empty.".to_string());
    }

    if let Some(existing_id) = id {
        if let Some(item) = data.snippets.iter_mut().find(|s| s.id == existing_id) {
            item.title = clean_title;
            item.category = clean_cat;
            item.content = content;
            item.updated_at = ts;
        }
    } else {
        data.snippets.insert(
            0,
            SnippetItem {
                id: format!("snip-{ts}"),
                title: clean_title,
                category: clean_cat,
                content,
                updated_at: ts,
            },
        );
    }

    save_data(&app, &data)?;
    Ok(data.snippets.clone())
}

#[tauri::command]
pub fn delete_snippet(
    app: AppHandle,
    state: State<'_, AppState>,
    id: String,
) -> Result<Vec<SnippetItem>, String> {
    let mut data = state.data.lock().map_err(|_| "Data lock poisoned".to_string())?;
    data.snippets.retain(|s| s.id != id);
    save_data(&app, &data)?;
    Ok(data.snippets.clone())
}

#[tauri::command]
pub fn get_settings(state: State<'_, AppState>) -> Result<AppSettings, String> {
    let data = state.data.lock().map_err(|_| "Data lock poisoned".to_string())?;
    Ok(AppSettings {
        workspace_roots: data.workspace_roots.clone(),
        pinned_folders: data.pinned_folders.clone(),
    })
}

#[tauri::command]
pub fn save_workspace_roots(
    app: AppHandle,
    state: State<'_, AppState>,
    roots: Vec<String>,
) -> Result<AppSettings, String> {
    let mut data = state.data.lock().map_err(|_| "Data lock poisoned".to_string())?;
    let cleaned: Vec<String> = roots
        .into_iter()
        .map(|r| r.trim().to_string())
        .filter(|r| !r.is_empty())
        .collect();
    data.workspace_roots = if cleaned.is_empty() {
        vec!["E:\\Coding".to_string()]
    } else {
        cleaned
    };
    persist_shelf_without_thumbnails(&app, &data)?;
    Ok(AppSettings {
        workspace_roots: data.workspace_roots.clone(),
        pinned_folders: data.pinned_folders.clone(),
    })
}

#[tauri::command]
pub fn add_pinned_folder(
    app: AppHandle,
    state: State<'_, AppState>,
    path: String,
) -> Result<AppSettings, String> {
    let trimmed = path.trim().to_string();
    if trimmed.is_empty() {
        return Err("Path folder tidak boleh kosong.".to_string());
    }
    let mut data = state.data.lock().map_err(|_| "Data lock poisoned".to_string())?;
    if !data
        .pinned_folders
        .iter()
        .any(|p| p.eq_ignore_ascii_case(&trimmed))
    {
        data.pinned_folders.insert(0, trimmed);
        persist_shelf_without_thumbnails(&app, &data)?;
    }
    Ok(AppSettings {
        workspace_roots: data.workspace_roots.clone(),
        pinned_folders: data.pinned_folders.clone(),
    })
}

#[tauri::command]
pub fn remove_pinned_folder(
    app: AppHandle,
    state: State<'_, AppState>,
    path: String,
) -> Result<AppSettings, String> {
    let mut data = state.data.lock().map_err(|_| "Data lock poisoned".to_string())?;
    data.pinned_folders
        .retain(|p| !p.eq_ignore_ascii_case(&path));
    persist_shelf_without_thumbnails(&app, &data)?;
    Ok(AppSettings {
        workspace_roots: data.workspace_roots.clone(),
        pinned_folders: data.pinned_folders.clone(),
    })
}

#[tauri::command]
pub async fn pick_folder_dialog(app: AppHandle) -> Result<Option<String>, String> {
    if let Some(win) = app.get_webview_window("main") {
        let _ = win.set_always_on_top(false);
    }

    let picked = tauri::async_runtime::spawn_blocking(|| {
        rfd::FileDialog::new()
            .set_title("Pilih folder untuk Oddinson")
            .pick_folder()
            .map(|p| p.to_string_lossy().to_string())
    })
    .await
    .map_err(|e| format!("Dialog task gagal: {e}"))?;

    if let Some(win) = app.get_webview_window("main") {
        let _ = win.set_always_on_top(true);
        let _ = win.set_focus();
    }

    Ok(picked)
}

#[tauri::command]
pub fn hide_window(app: AppHandle) {
    if let Some(win) = app.get_webview_window("main") {
        let _ = win.hide();
    }
}

#[tauri::command]
pub fn toggle_main_window(app: AppHandle) {
    if let Some(win) = app.get_webview_window("main") {
        let visible = win.is_visible().unwrap_or(false);
        if visible {
            let _ = win.hide();
        } else {
            let _ = win.show();
            let _ = win.center();
            let _ = win.set_focus();
        }
    }
}

#[tauri::command]
pub fn toggle_shelf_window(app: AppHandle) {
    if let Some(win) = app.get_webview_window("shelf") {
        let visible = win.is_visible().unwrap_or(false);
        if visible {
            let _ = win.hide();
        } else {
            let _ = win.show();
            let _ = win.set_focus();
        }
    }
}

#[tauri::command]
pub fn hide_shelf_window(app: AppHandle) {
    if let Some(win) = app.get_webview_window("shelf") {
        let _ = win.hide();
    }
}

#[tauri::command]
pub fn toggle_pet_window(app: AppHandle) -> bool {
    if let Some(win) = app.get_webview_window("pet") {
        let visible = win.is_visible().unwrap_or(false);
        if visible {
            let _ = win.hide();
            return false;
        } else {
            let _ = win.show();
            return true;
        }
    }
    false
}

#[tauri::command]
pub fn get_autostart_enabled() -> bool {
    let mut cmd = Command::new("reg");
    cmd.args([
        "query",
        r"HKCU\Software\Microsoft\Windows\CurrentVersion\Run",
        "/v",
        "Oddinson",
    ]);
    #[cfg(windows)]
    cmd.creation_flags(CREATE_NO_WINDOW);
    cmd.status().map(|s| s.success()).unwrap_or(false)
}

#[tauri::command]
pub fn set_autostart_enabled(enabled: bool) -> Result<bool, String> {
    if enabled {
        let exe = std::env::current_exe()
            .map_err(|e| format!("Gagal membaca lokasi exe: {e}"))?
            .to_string_lossy()
            .to_string();
        let value = format!("\"{exe}\"");
        let mut cmd = Command::new("reg");
        cmd.args([
            "add",
            r"HKCU\Software\Microsoft\Windows\CurrentVersion\Run",
            "/v",
            "Oddinson",
            "/t",
            "REG_SZ",
            "/d",
            &value,
            "/f",
        ]);
        #[cfg(windows)]
        cmd.creation_flags(CREATE_NO_WINDOW);
        let status = cmd
            .status()
            .map_err(|e| format!("Gagal mengatur Auto-start: {e}"))?;
        if !status.success() {
            return Err("Gagal menulis registry Auto-start.".to_string());
        }
        Ok(true)
    } else {
        let mut cmd = Command::new("reg");
        cmd.args([
            "delete",
            r"HKCU\Software\Microsoft\Windows\CurrentVersion\Run",
            "/v",
            "Oddinson",
            "/f",
        ]);
        #[cfg(windows)]
        cmd.creation_flags(CREATE_NO_WINDOW);
        let _ = cmd.status();
        Ok(false)
    }
}

fn persist_shelf_without_thumbnails(app: &AppHandle, data: &PersistedData) -> Result<(), String> {
    let mut clone = data.clone();
    for item in &mut clone.shelf_items {
        item.thumbnail_data_url = None;
    }
    save_data(app, &clone)
}

#[tauri::command]
pub fn get_shelf_items(state: State<'_, AppState>) -> Result<Vec<ShelfItem>, String> {
    let mut data = state.data.lock().map_err(|_| "Data lock poisoned".to_string())?;
    hydrate_shelf_thumbnails(&mut data.shelf_items);
    Ok(data.shelf_items.clone())
}

#[tauri::command]
pub fn add_shelf_files(
    app: AppHandle,
    state: State<'_, AppState>,
    paths: Vec<String>,
) -> Result<Vec<ShelfItem>, String> {
    let mut data = state.data.lock().map_err(|_| "Data lock poisoned".to_string())?;
    for path in paths {
        if data.shelf_items.iter().any(|i| i.path.eq_ignore_ascii_case(&path)) {
            continue;
        }
        if let Some(item) = build_shelf_item(&path) {
            data.shelf_items.insert(0, item);
        }
    }
    persist_shelf_without_thumbnails(&app, &data)?;
    let list = data.shelf_items.clone();
    let _ = app.emit("shelf-updated", &list);
    Ok(list)
}

#[tauri::command]
pub async fn add_shelf_image_url(
    app: AppHandle,
    state: State<'_, AppState>,
    url: String,
) -> Result<Vec<ShelfItem>, String> {
    let app_clone = app.clone();
    let saved_path = tauri::async_runtime::spawn_blocking(move || {
        download_image_url_to_file(&app_clone, &url)
    })
    .await
    .map_err(|e| format!("Download task failed: {e}"))??;

    let mut data = state.data.lock().map_err(|_| "Data lock poisoned".to_string())?;
    if !data
        .shelf_items
        .iter()
        .any(|i| i.path.eq_ignore_ascii_case(&saved_path))
    {
        if let Some(item) = build_shelf_item(&saved_path) {
            data.shelf_items.insert(0, item);
        }
    }
    persist_shelf_without_thumbnails(&app, &data)?;
    let list = data.shelf_items.clone();
    let _ = app.emit("shelf-updated", &list);
    Ok(list)
}

#[tauri::command]
pub fn paste_to_shelf(
    app: AppHandle,
    state: State<'_, AppState>,
) -> Result<Vec<ShelfItem>, String> {
    let captured_path = capture_clipboard_to_file(&app)?;
    let mut data = state.data.lock().map_err(|_| "Data lock poisoned".to_string())?;
    if !data
        .shelf_items
        .iter()
        .any(|i| i.path.eq_ignore_ascii_case(&captured_path))
    {
        if let Some(item) = build_shelf_item(&captured_path) {
            data.shelf_items.insert(0, item);
        }
    }
    persist_shelf_without_thumbnails(&app, &data)?;
    let list = data.shelf_items.clone();
    let _ = app.emit("shelf-updated", &list);
    Ok(list)
}

#[tauri::command]
pub async fn add_shelf_image_url(
    app: AppHandle,
    state: State<'_, AppState>,
    url: String,
) -> Result<Vec<ShelfItem>, String> {
    let app_clone = app.clone();
    let saved_path = tauri::async_runtime::spawn_blocking(move || {
        download_image_url_to_file(&app_clone, &url)
    })
    .await
    .map_err(|e| format!("Download task failed: {e}"))??;

    let mut data = state.data.lock().map_err(|_| "Data lock poisoned".to_string())?;
    if !data
        .shelf_items
        .iter()
        .any(|i| i.path.eq_ignore_ascii_case(&saved_path))
    {
        if let Some(item) = build_shelf_item(&saved_path) {
            data.shelf_items.insert(0, item);
        }
    }
    persist_shelf_without_thumbnails(&app, &data)?;
    let list = data.shelf_items.clone();
    let _ = app.emit("shelf-updated", &list);
    Ok(list)
}

#[tauri::command]
pub fn remove_shelf_items(
    app: AppHandle,
    state: State<'_, AppState>,
    ids: Vec<String>,
) -> Result<Vec<ShelfItem>, String> {
    let mut data = state.data.lock().map_err(|_| "Data lock poisoned".to_string())?;
    data.shelf_items.retain(|i| !ids.contains(&i.id));
    persist_shelf_without_thumbnails(&app, &data)?;
    let list = data.shelf_items.clone();
    let _ = app.emit("shelf-updated", &list);
    Ok(list)
}

#[tauri::command]
pub async fn add_shelf_image_url(
    app: AppHandle,
    state: State<'_, AppState>,
    url: String,
) -> Result<Vec<ShelfItem>, String> {
    let app_clone = app.clone();
    let saved_path = tauri::async_runtime::spawn_blocking(move || {
        download_image_url_to_file(&app_clone, &url)
    })
    .await
    .map_err(|e| format!("Download task failed: {e}"))??;

    let mut data = state.data.lock().map_err(|_| "Data lock poisoned".to_string())?;
    if !data
        .shelf_items
        .iter()
        .any(|i| i.path.eq_ignore_ascii_case(&saved_path))
    {
        if let Some(item) = build_shelf_item(&saved_path) {
            data.shelf_items.insert(0, item);
        }
    }
    persist_shelf_without_thumbnails(&app, &data)?;
    let list = data.shelf_items.clone();
    let _ = app.emit("shelf-updated", &list);
    Ok(list)
}

#[tauri::command]
pub fn clear_shelf(
    app: AppHandle,
    state: State<'_, AppState>,
) -> Result<Vec<ShelfItem>, String> {
    let mut data = state.data.lock().map_err(|_| "Data lock poisoned".to_string())?;
    data.shelf_items.clear();
    persist_shelf_without_thumbnails(&app, &data)?;
    let list = data.shelf_items.clone();
    let _ = app.emit("shelf-updated", &list);
    Ok(list)
}

#[tauri::command]
pub async fn add_shelf_image_url(
    app: AppHandle,
    state: State<'_, AppState>,
    url: String,
) -> Result<Vec<ShelfItem>, String> {
    let app_clone = app.clone();
    let saved_path = tauri::async_runtime::spawn_blocking(move || {
        download_image_url_to_file(&app_clone, &url)
    })
    .await
    .map_err(|e| format!("Download task failed: {e}"))??;

    let mut data = state.data.lock().map_err(|_| "Data lock poisoned".to_string())?;
    if !data
        .shelf_items
        .iter()
        .any(|i| i.path.eq_ignore_ascii_case(&saved_path))
    {
        if let Some(item) = build_shelf_item(&saved_path) {
            data.shelf_items.insert(0, item);
        }
    }
    persist_shelf_without_thumbnails(&app, &data)?;
    let list = data.shelf_items.clone();
    let _ = app.emit("shelf-updated", &list);
    Ok(list)
}

#[tauri::command]
pub fn copy_shelf_files_to_clipboard(paths: Vec<String>) -> Result<(), String> {
    copy_files_to_windows_clipboard(&paths)
}

#[tauri::command]
pub fn open_file_default(path: String) -> Result<(), String> {
    validate_existing_file(&path)?;
    let mut cmd = Command::new("cmd");
    cmd.args(["/C", "start", "", &path]);
    #[cfg(windows)]
    cmd.creation_flags(CREATE_NO_WINDOW);
    cmd.spawn()
        .map(|_| ())
        .map_err(|e| format!("Gagal membuka file: {e}"))
}

#[tauri::command]
pub fn reveal_in_explorer(path: String) -> Result<(), String> {
    validate_existing_file(&path)?;
    Command::new("explorer")
        .arg(format!("/select,{path}"))
        .spawn()
        .map(|_| ())
        .map_err(|e| format!("Gagal membuka Explorer: {e}"))
}

#[tauri::command]
pub fn get_shelf_preview(path: String) -> Result<ShelfPreview, String> {
    build_file_preview(&path)
}

#[tauri::command]
pub fn convert_shelf_image(
    app: AppHandle,
    state: State<'_, AppState>,
    path: String,
    target_format: String,
) -> Result<ConvertResult, String> {
    let output_path = convert_image_file(&path, &target_format)?;
    let mut data = state.data.lock().map_err(|_| "Data lock poisoned".to_string())?;
    if let Some(item) = build_shelf_item(&output_path) {
        data.shelf_items.insert(0, item);
    }
    persist_shelf_without_thumbnails(&app, &data)?;
    Ok(make_convert_result(output_path, data.shelf_items.clone()))
}

#[tauri::command]
pub fn extract_image_palette(path: String) -> Result<Vec<PaletteColor>, String> {
    extract_palette(&path)
}

#[tauri::command]
pub fn run_windows_ocr(path: String) -> Result<String, String> {
    run_windows_native_ocr(&path)
}

#[tauri::command]
pub fn list_project_files(project_path: String) -> Result<Vec<ProjectFileEntry>, String> {
    ctx_list_files(&project_path)
}

#[tauri::command]
pub fn pack_project_context(
    project_path: String,
    relative_paths: Vec<String>,
    prompt_note: Option<String>,
) -> Result<PackedContextResult, String> {
    let result = ctx_pack_context(&project_path, &relative_paths, prompt_note.as_deref())?;
    let _ = set_clipboard_text(&result.markdown);
    Ok(result)
}

#[tauri::command]
pub fn generate_git_progress_log(
    state: State<'_, AppState>,
    project_path: Option<String>,
    days: u32,
) -> Result<GitProgressReport, String> {
    let roots = {
        let data = state.data.lock().map_err(|_| "Data lock poisoned".to_string())?;
        data.workspace_roots.clone()
    };
    ctx_git_progress(&roots, project_path.as_deref(), days.clamp(1, 365))
}

#[tauri::command]
pub fn get_watcher_rules(state: State<'_, AppState>) -> Result<Vec<WatcherRule>, String> {
    let data = state.data.lock().map_err(|_| "Data lock poisoned".to_string())?;
    Ok(data.watcher_rules.clone())
}

#[tauri::command]
pub fn upsert_watcher_rule(
    app: AppHandle,
    state: State<'_, AppState>,
    id: Option<String>,
    folder_path: String,
    enabled: bool,
    auto_add_to_shelf: bool,
    auto_convert_webp: bool,
) -> Result<Vec<WatcherRule>, String> {
    let clean_path = folder_path.trim().to_string();
    if clean_path.is_empty() {
        return Err("Path folder tidak boleh kosong.".to_string());
    }
    let mut data = state.data.lock().map_err(|_| "Data lock poisoned".to_string())?;
    if let Some(existing_id) = id {
        if let Some(rule) = data.watcher_rules.iter_mut().find(|r| r.id == existing_id) {
            rule.folder_path = clean_path;
            rule.enabled = enabled;
            rule.auto_add_to_shelf = auto_add_to_shelf;
            rule.auto_convert_webp = auto_convert_webp;
        }
    } else {
        data.watcher_rules.insert(
            0,
            WatcherRule {
                id: format!("watch-{}", now_ms()),
                folder_path: clean_path,
                enabled,
                auto_add_to_shelf,
                auto_convert_webp,
            },
        );
    }
    persist_shelf_without_thumbnails(&app, &data)?;
    Ok(data.watcher_rules.clone())
}

#[tauri::command]
pub fn delete_watcher_rule(
    app: AppHandle,
    state: State<'_, AppState>,
    id: String,
) -> Result<Vec<WatcherRule>, String> {
    let mut data = state.data.lock().map_err(|_| "Data lock poisoned".to_string())?;
    data.watcher_rules.retain(|r| r.id != id);
    persist_shelf_without_thumbnails(&app, &data)?;
    Ok(data.watcher_rules.clone())
}

#[tauri::command]
pub fn get_watcher_activity(state: State<'_, AppState>) -> Result<Vec<WatcherActivity>, String> {
    let log = state
        .watcher_activity
        .lock()
        .map_err(|_| "Activity lock poisoned".to_string())?;
    Ok(log.clone())
}
