use crate::models::{PersistedData, ProjectInfo};
use std::collections::HashSet;
use std::fs;
use std::path::Path;
use std::process::Command;

#[cfg(windows)]
use std::os::windows::process::CommandExt;

#[cfg(windows)]
const CREATE_NO_WINDOW: u32 = 0x08000000;

fn run_git(path: &Path, args: &[&str]) -> Option<String> {
    let mut cmd = Command::new("git");
    cmd.args(args).current_dir(path);
    #[cfg(windows)]
    cmd.creation_flags(CREATE_NO_WINDOW);

    let output = cmd.output().ok()?;
    if !output.status.success() {
        return None;
    }
    let text = String::from_utf8_lossy(&output.stdout).trim().to_string();
    if text.is_empty() {
        None
    } else {
        Some(text)
    }
}

fn push_stack(stacks: &mut Vec<String>, seen: &mut HashSet<&'static str>, label: &'static str) {
    if seen.insert(label) {
        stacks.push(label.to_string());
    }
}

fn detect_stacks_and_command(dir: &Path) -> (Vec<String>, Option<String>) {
    let mut stacks: Vec<String> = Vec::new();
    let mut seen: HashSet<&'static str> = HashSet::new();
    let mut dev_cmd: Option<String> = None;

    let has_file = |name: &str| dir.join(name).exists();

    if has_file("src-tauri") {
        push_stack(&mut stacks, &mut seen, "Tauri");
        push_stack(&mut stacks, &mut seen, "Rust");
        dev_cmd = Some(if has_file("pnpm-lock.yaml") {
            "pnpm tauri dev".to_string()
        } else {
            "npm run tauri dev".to_string()
        });
    }

    if has_file("Cargo.toml") {
        push_stack(&mut stacks, &mut seen, "Rust");
        if dev_cmd.is_none() {
            dev_cmd = Some("cargo run".to_string());
        }
    }

    if has_file("pubspec.yaml") {
        push_stack(&mut stacks, &mut seen, "Flutter");
        if dev_cmd.is_none() {
            dev_cmd = Some("flutter run".to_string());
        }
    }

    if has_file("artisan") || has_file("composer.json") {
        push_stack(&mut stacks, &mut seen, "Laravel");
        if dev_cmd.is_none() {
            dev_cmd = Some("php artisan serve".to_string());
        }
    }

    if has_file("package.json") {
        let pkg_raw = fs::read_to_string(dir.join("package.json")).unwrap_or_default();
        if pkg_raw.contains("\"next\"") {
            push_stack(&mut stacks, &mut seen, "Next.js");
        } else if pkg_raw.contains("\"@nestjs/core\"") {
            push_stack(&mut stacks, &mut seen, "NestJS");
        } else if pkg_raw.contains("\"vite\"") {
            push_stack(&mut stacks, &mut seen, "Vite");
        } else if pkg_raw.contains("\"react\"") {
            push_stack(&mut stacks, &mut seen, "React");
        } else {
            push_stack(&mut stacks, &mut seen, "Node.js");
        }

        if dev_cmd.is_none() && pkg_raw.contains("\"dev\"") {
            dev_cmd = Some(if has_file("pnpm-lock.yaml") {
                "pnpm dev".to_string()
            } else {
                "npm run dev".to_string()
            });
        }
    }

    if has_file("requirements.txt") || has_file("pyproject.toml") {
        push_stack(&mut stacks, &mut seen, "Python");
    }

    // Check 1 level deeper for nested apps/monorepos or notebooks
    if let Ok(entries) = fs::read_dir(dir) {
        for entry in entries.flatten() {
            let p = entry.path();
            let name = entry.file_name().to_string_lossy().to_string();
            if name.starts_with('.') || name == "node_modules" || name == "target" || name == "build" {
                continue;
            }
            if p.is_file() && name.ends_with(".ipynb") {
                push_stack(&mut stacks, &mut seen, "Python / AI");
            } else if p.is_dir() {
                if p.join("pubspec.yaml").exists() {
                    push_stack(&mut stacks, &mut seen, "Flutter");
                }
                if p.join("Cargo.toml").exists() {
                    push_stack(&mut stacks, &mut seen, "Rust");
                }
                if p.join("artisan").exists() {
                    push_stack(&mut stacks, &mut seen, "Laravel");
                }
                if p.join("package.json").exists()
                    && !seen.contains("Next.js")
                    && !seen.contains("React")
                {
                    push_stack(&mut stacks, &mut seen, "Web / JS");
                }
            }
        }
    }

    if stacks.is_empty() {
        stacks.push("Workspace".to_string());
    }

    (stacks, dev_cmd)
}

fn build_project_entry(
    path: &Path,
    data: &PersistedData,
    running_paths: &HashSet<String>,
    is_pinned: bool,
) -> ProjectInfo {
    let path_str = path.to_string_lossy().to_string();
    let name = path
        .file_name()
        .map(|n| n.to_string_lossy().to_string())
        .filter(|n| !n.is_empty())
        .unwrap_or_else(|| path_str.clone());

    let (stacks, detected_cmd) = detect_stacks_and_command(path);
    let default_dev_command = data
        .custom_dev_commands
        .get(&path_str)
        .cloned()
        .or(detected_cmd);

    let is_git = path.join(".git").exists();
    let (git_branch, git_dirty_count, last_commit) = if is_git {
        let branch = run_git(path, &["rev-parse", "--abbrev-ref", "HEAD"]);
        let dirty = run_git(path, &["status", "--porcelain"])
            .map(|s| s.lines().count())
            .unwrap_or(0);
        let commit = run_git(path, &["log", "-1", "--pretty=%s"]);
        (branch, dirty, commit)
    } else {
        (None, 0, None)
    };

    let note = data
        .project_notes
        .get(&path_str)
        .cloned()
        .unwrap_or_default();

    let is_running = running_paths.contains(&path_str);

    ProjectInfo {
        name,
        path: path_str,
        stacks,
        git_branch,
        git_dirty_count,
        last_commit,
        default_dev_command,
        note,
        is_running,
        is_pinned,
    }
}

pub fn scan_workspace_projects(
    data: &PersistedData,
    running_paths: &HashSet<String>,
) -> Vec<ProjectInfo> {
    let mut projects = Vec::new();
    let mut visited = HashSet::new();

    // 1. Pinned / favorite standalone folders from anywhere on PC
    for pinned_str in &data.pinned_folders {
        let path = Path::new(pinned_str);
        if !path.exists() || !path.is_dir() {
            continue;
        }
        let key = path.to_string_lossy().to_lowercase();
        if visited.insert(key) {
            projects.push(build_project_entry(path, data, running_paths, true));
        }
    }

    // 2. Scan all workspace root directories
    for root_str in &data.workspace_roots {
        let root = Path::new(root_str);
        if !root.exists() || !root.is_dir() {
            continue;
        }
        let Ok(entries) = fs::read_dir(root) else {
            continue;
        };

        for entry in entries.flatten() {
            let path = entry.path();
            if !path.is_dir() {
                continue;
            }
            let name = entry.file_name().to_string_lossy().to_string();
            if name.starts_with('.') || name == "node_modules" {
                continue;
            }

            let key = path.to_string_lossy().to_lowercase();
            if !visited.insert(key) {
                continue;
            }

            projects.push(build_project_entry(&path, data, running_paths, false));
        }
    }

    projects.sort_by(|a, b| {
        b.is_running
            .cmp(&a.is_running)
            .then_with(|| b.is_pinned.cmp(&a.is_pinned))
            .then_with(|| a.name.to_lowercase().cmp(&b.name.to_lowercase()))
    });

    projects
}
