mod clipboard;
mod commands;
mod context;
mod models;
mod runner;
mod scanner;
mod shelf;
mod storage;
mod watcher;

use clipboard::start_clipboard_watcher;
use commands::AppState;
use runner::ServerManager;
use std::sync::{Arc, Mutex};
use storage::load_data;
use watcher::start_folder_watcher;
use tauri::{
    menu::{Menu, MenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, Manager, WindowEvent,
};
use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Modifiers, Shortcut, ShortcutState};

fn toggle_window(app: &AppHandle, label: &str, should_center: bool) {
    if let Some(window) = app.get_webview_window(label) {
        let is_visible = window.is_visible().unwrap_or(false);
        if is_visible {
            let _ = window.hide();
        } else {
            let _ = window.show();
            if should_center {
                let _ = window.center();
            }
            let _ = window.set_focus();
        }
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .setup(|app| {
            let handle = app.handle().clone();
            let initial_data = Arc::new(Mutex::new(load_data(&handle)));
            let servers = Arc::new(Mutex::new(ServerManager::default()));
            let watcher_activity = Arc::new(Mutex::new(Vec::new()));

            start_clipboard_watcher(handle.clone(), Arc::clone(&initial_data));
            start_folder_watcher(
                handle.clone(),
                Arc::clone(&initial_data),
                Arc::clone(&watcher_activity),
            );

            app.manage(AppState {
                data: initial_data,
                servers,
                watcher_activity,
            });

            // System Tray setup
            let open_main = MenuItem::with_id(app, "open_main", "Command Palette (Alt+Space)", true, None::<&str>)?;
            let open_shelf = MenuItem::with_id(app, "open_shelf", "Floating Drop Shelf (Alt+Q)", true, None::<&str>)?;
            let toggle_pet = MenuItem::with_id(app, "toggle_pet", "Toggle Thor Pet", true, None::<&str>)?;
            let quit_item = MenuItem::with_id(app, "quit", "Quit Oddinson", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&open_main, &open_shelf, &toggle_pet, &quit_item])?;

            let mut tray_builder = TrayIconBuilder::new()
                .menu(&menu)
                .tooltip("Oddinson — Alt+Space · Shelf Alt+Q")
                .on_menu_event(|app, event| match event.id.as_ref() {
                    "open_main" => toggle_window(app, "main", true),
                    "open_shelf" => toggle_window(app, "shelf", false),
                    "toggle_pet" => toggle_window(app, "pet", false),
                    "quit" => app.exit(0),
                    _ => {}
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } = event
                    {
                        toggle_window(tray.app_handle(), "main", true);
                    }
                });

            if let Some(icon) = app.default_window_icon() {
                tray_builder = tray_builder.icon(icon.clone());
            }
            tray_builder.build(app)?;

            // Global Hotkey 1: Alt + Space -> Command Palette
            let main_shortcut = Shortcut::new(Some(Modifiers::ALT), Code::Space);
            let _ = app.global_shortcut().on_shortcut(main_shortcut, move |app, _sc, event| {
                if event.state() == ShortcutState::Pressed {
                    toggle_window(app, "main", true);
                }
            });

            // Global Hotkey 2: Alt + Q -> Floating Drop Shelf (pops above Thor)
            let shelf_shortcut = Shortcut::new(Some(Modifiers::ALT), Code::KeyQ);
            let _ = app.global_shortcut().on_shortcut(shelf_shortcut, move |app, _sc, event| {
                if event.state() == ShortcutState::Pressed {
                    commands::open_shelf_above_pet(app.clone());
                }
            });

            // Ensure Thor Pet stays visible and always-on-top on startup
            if let Some(pet_win) = app.get_webview_window("pet") {
                let _ = pet_win.set_always_on_top(true);
                let _ = pet_win.show();
            }

            Ok(())
        })
        .on_window_event(|window, event| {
            if let WindowEvent::CloseRequested { api, .. } = event {
                let label = window.label();
                if label.starts_with("sticky-") {
                    // Allow desktop sticky notes to close cleanly
                    return;
                }
                api.prevent_close();
                // Keep Thor Pet always active; only hide main/shelf on close
                if label != "pet" {
                    let _ = window.hide();
                }
            }
        })
        .invoke_handler(tauri::generate_handler![
            commands::scan_projects,
            commands::open_in_vscode,
            commands::open_in_explorer,
            commands::open_in_terminal,
            commands::save_project_note,
            commands::start_dev_server,
            commands::stop_dev_server,
            commands::get_server_logs,
            commands::get_clipboard_history,
            commands::copy_to_clipboard,
            commands::toggle_pin_clipboard,
            commands::delete_clipboard_item,
            commands::clear_unpinned_clipboard,
            commands::get_snippets,
            commands::upsert_snippet,
            commands::delete_snippet,
            commands::get_settings,
            commands::save_workspace_roots,
            commands::add_pinned_folder,
            commands::remove_pinned_folder,
            commands::pick_folder_dialog,
            commands::hide_window,
            commands::toggle_main_window,
            commands::toggle_shelf_window,
            commands::hide_shelf_window,
            commands::toggle_pet_window,
            commands::get_autostart_enabled,
            commands::set_autostart_enabled,
            commands::get_shelf_items,
            commands::add_shelf_files,
            commands::add_shelf_image_url,
            commands::paste_to_shelf,
            commands::remove_shelf_items,
            commands::clear_shelf,
            commands::copy_shelf_files_to_clipboard,
            commands::open_file_default,
            commands::reveal_in_explorer,
            commands::get_shelf_preview,
            commands::convert_shelf_image,
            commands::extract_image_palette,
            commands::run_windows_ocr,
            commands::list_project_files,
            commands::pack_project_context,
            commands::generate_git_progress_log,
            commands::get_watcher_rules,
            commands::upsert_watcher_rule,
            commands::delete_watcher_rule,
            commands::get_watcher_activity,
            commands::get_notes,
            commands::upsert_note,
            commands::delete_note,
            commands::open_sticky_note,
            commands::close_sticky_note,
            commands::broadcast_timer_status,
            commands::get_pet_prefs,
            commands::update_pet_prefs,
            commands::open_shelf_above_pet,
            commands::open_pet_menu,
            commands::hide_pet_menu,
            commands::quit_app,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Oddinson");
}
