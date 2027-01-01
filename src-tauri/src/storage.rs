use crate::models::PersistedData;
use std::fs;
use std::path::PathBuf;
use tauri::{AppHandle, Manager};

fn data_file_path(app: &AppHandle) -> Result<PathBuf, String> {
    let dir = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("Failed to resolve app data dir: {e}"))?;
    fs::create_dir_all(&dir).map_err(|e| format!("Failed to create app data dir: {e}"))?;
    Ok(dir.join("oddinson-data.json"))
}

pub fn load_data(app: &AppHandle) -> PersistedData {
    let Ok(path) = data_file_path(app) else {
        return PersistedData::default();
    };
    if !path.exists() {
        let default = PersistedData::default();
        let _ = save_data(app, &default);
        return default;
    }
    match fs::read_to_string(&path) {
        Ok(raw) => serde_json::from_str::<PersistedData>(&raw).unwrap_or_default(),
        Err(_) => PersistedData::default(),
    }
}

pub fn save_data(app: &AppHandle, data: &PersistedData) -> Result<(), String> {
    let path = data_file_path(app)?;
    let serialized = serde_json::to_string_pretty(data)
        .map_err(|e| format!("Failed to serialize data: {e}"))?;
    fs::write(path, serialized).map_err(|e| format!("Failed to write data file: {e}"))
}
