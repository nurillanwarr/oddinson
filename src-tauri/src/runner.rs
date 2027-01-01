use crate::models::{ServerLogPayload, ServerStatusPayload};
use std::collections::{HashMap, HashSet};
use std::io::{BufRead, BufReader};
use std::process::{Command, Stdio};
use std::sync::{Arc, Mutex};
use std::thread;
use tauri::{AppHandle, Emitter};

#[cfg(windows)]
use std::os::windows::process::CommandExt;

#[cfg(windows)]
const CREATE_NO_WINDOW: u32 = 0x08000000;

const MAX_LOG_LINES: usize = 150;

pub struct RunningServer {
    pub pid: u32,
    pub logs: Arc<Mutex<Vec<String>>>,
}

#[derive(Default)]
pub struct ServerManager {
    servers: HashMap<String, RunningServer>,
}

impl ServerManager {
    pub fn running_paths(&self) -> HashSet<String> {
        self.servers.keys().cloned().collect()
    }

    pub fn get_logs(&self, path: &str) -> Vec<String> {
        self.servers
            .get(path)
            .and_then(|s| s.logs.lock().ok().map(|l| l.clone()))
            .unwrap_or_default()
    }
}

fn push_log(logs: &Arc<Mutex<Vec<String>>>, app: &AppHandle, path: &str, line: String) {
    if let Ok(mut guard) = logs.lock() {
        guard.push(line.clone());
        if guard.len() > MAX_LOG_LINES {
            let excess = guard.len() - MAX_LOG_LINES;
            guard.drain(0..excess);
        }
    }
    let _ = app.emit(
        "server-log",
        ServerLogPayload {
            path: path.to_string(),
            line,
        },
    );
}

pub fn start_dev_server(
    app: AppHandle,
    manager: Arc<Mutex<ServerManager>>,
    path: String,
    command: String,
) -> Result<(), String> {
    {
        let guard = manager.lock().map_err(|_| "Lock poisoned".to_string())?;
        if guard.servers.contains_key(&path) {
            return Err("Dev server is already running for this project.".to_string());
        }
    }

    let mut cmd = Command::new("cmd");
    cmd.args(["/C", &command])
        .current_dir(&path)
        .stdout(Stdio::piped())
        .stderr(Stdio::piped());

    #[cfg(windows)]
    cmd.creation_flags(CREATE_NO_WINDOW);

    let mut child = cmd
        .spawn()
        .map_err(|e| format!("Failed to start command '{command}': {e}"))?;

    let pid = child.id();
    let logs = Arc::new(Mutex::new(vec![format!("$ {command}")]));

    {
        let mut guard = manager.lock().map_err(|_| "Lock poisoned".to_string())?;
        guard.servers.insert(
            path.clone(),
            RunningServer {
                pid,
                logs: Arc::clone(&logs),
            },
        );
    }

    let _ = app.emit(
        "server-status",
        ServerStatusPayload {
            path: path.clone(),
            running: true,
        },
    );

    if let Some(stdout) = child.stdout.take() {
        let app_clone = app.clone();
        let path_clone = path.clone();
        let logs_clone = Arc::clone(&logs);
        thread::spawn(move || {
            let reader = BufReader::new(stdout);
            for line in reader.lines().map_while(Result::ok) {
                push_log(&logs_clone, &app_clone, &path_clone, line);
            }
        });
    }

    if let Some(stderr) = child.stderr.take() {
        let app_clone = app.clone();
        let path_clone = path.clone();
        let logs_clone = Arc::clone(&logs);
        thread::spawn(move || {
            let reader = BufReader::new(stderr);
            for line in reader.lines().map_while(Result::ok) {
                push_log(&logs_clone, &app_clone, &path_clone, line);
            }
        });
    }

    let app_clone = app.clone();
    let path_clone = path.clone();
    let manager_clone = Arc::clone(&manager);
    let logs_clone = Arc::clone(&logs);
    thread::spawn(move || {
        let status = child.wait();
        let exit_msg = match status {
            Ok(s) => format!("[process exited with status: {s}]"),
            Err(e) => format!("[process wait error: {e}]"),
        };
        push_log(&logs_clone, &app_clone, &path_clone, exit_msg);

        if let Ok(mut guard) = manager_clone.lock() {
            guard.servers.remove(&path_clone);
        }
        let _ = app_clone.emit(
            "server-status",
            ServerStatusPayload {
                path: path_clone,
                running: false,
            },
        );
    });

    Ok(())
}

pub fn stop_dev_server(
    app: &AppHandle,
    manager: &Arc<Mutex<ServerManager>>,
    path: &str,
) -> Result<(), String> {
    let pid = {
        let mut guard = manager.lock().map_err(|_| "Lock poisoned".to_string())?;
        guard.servers.remove(path).map(|s| s.pid)
    };

    let Some(pid) = pid else {
        return Ok(());
    };

    let mut kill = Command::new("taskkill");
    kill.args(["/PID", &pid.to_string(), "/T", "/F"]);
    #[cfg(windows)]
    kill.creation_flags(CREATE_NO_WINDOW);
    let _ = kill.status();

    let _ = app.emit(
        "server-status",
        ServerStatusPayload {
            path: path.to_string(),
            running: false,
        },
    );

    Ok(())
}
