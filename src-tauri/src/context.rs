use crate::models::{GitProgressReport, PackedContextResult, ProjectFileEntry};
use std::collections::HashSet;
use std::fs;
use std::path::Path;
use std::process::Command;

#[cfg(windows)]
use std::os::windows::process::CommandExt;

#[cfg(windows)]
const CREATE_NO_WINDOW: u32 = 0x08000000;

const IGNORED_DIRS: &[&str] = &[
    ".git",
    "node_modules",
    "target",
    "dist",
    "build",
    ".next",
    ".dart_tool",
    "vendor",
    "__pycache__",
    ".venv",
    "venv",
    ".idea",
    ".vscode",
    "coverage",
];

const TEXT_EXTENSIONS: &[&str] = &[
    "md", "txt", "ts", "tsx", "js", "jsx", "mjs", "cjs", "rs", "py", "dart", "php", "go",
    "java", "kt", "swift", "css", "scss", "html", "json", "toml", "yaml", "yml", "sql",
    "env.example", "prisma", "sh", "ps1", "dockerfile",
];

const MAX_FILES_LISTED: usize = 350;
const MAX_FILE_READ_BYTES: usize = 120_000;

fn run_git_cmd(dir: &Path, args: &[&str]) -> Option<String> {
    let mut cmd = Command::new("git");
    cmd.args(args).current_dir(dir);
    #[cfg(windows)]
    cmd.creation_flags(CREATE_NO_WINDOW);

    let output = cmd.output().ok()?;
    if !output.status.success() {
        return None;
    }
    Some(String::from_utf8_lossy(&output.stdout).to_string())
}

fn git_modified_set(root: &Path) -> HashSet<String> {
    let mut set = HashSet::new();
    if !root.join(".git").exists() {
        return set;
    }
    if let Some(out) = run_git_cmd(root, &["status", "--porcelain"]) {
        for line in out.lines() {
            if line.len() > 3 {
                let raw = line[3..].trim().trim_matches('"').replace('\\', "/");
                set.insert(raw);
            }
        }
    }
    set
}

fn is_supported_text_file(path: &Path) -> bool {
    let name_lower = path
        .file_name()
        .map(|n| n.to_string_lossy().to_lowercase())
        .unwrap_or_default();
    if matches!(
        name_lower.as_str(),
        "makefile" | "dockerfile" | "readme" | "agents.md" | ".gitignore"
    ) {
        return true;
    }
    let ext = path
        .extension()
        .map(|e| e.to_string_lossy().to_lowercase())
        .unwrap_or_default();
    TEXT_EXTENSIONS.contains(&ext.as_str())
}

fn walk_project(
    root: &Path,
    dir: &Path,
    depth: usize,
    modified: &HashSet<String>,
    out: &mut Vec<ProjectFileEntry>,
) {
    if depth > 4 || out.len() >= MAX_FILES_LISTED {
        return;
    }
    let Ok(entries) = fs::read_dir(dir) else {
        return;
    };
    for entry in entries.flatten() {
        if out.len() >= MAX_FILES_LISTED {
            break;
        }
        let path = entry.path();
        let name = entry.file_name().to_string_lossy().to_string();
        if path.is_dir() {
            if IGNORED_DIRS.contains(&name.as_str()) {
                continue;
            }
            walk_project(root, &path, depth + 1, modified, out);
        } else if path.is_file() && is_supported_text_file(&path) {
            let Ok(meta) = fs::metadata(&path) else {
                continue;
            };
            if meta.len() > 512_000 {
                continue;
            }
            let rel = path
                .strip_prefix(root)
                .unwrap_or(&path)
                .to_string_lossy()
                .replace('\\', "/");
            let ext = path
                .extension()
                .map(|e| e.to_string_lossy().to_lowercase())
                .unwrap_or_default();
            let is_doc = ext == "md" || ext == "txt" || rel.to_lowercase().starts_with("docs/");
            let is_modified = modified.contains(&rel);
            out.push(ProjectFileEntry {
                relative_path: rel,
                size_bytes: meta.len(),
                is_modified,
                is_doc,
            });
        }
    }
}

pub fn list_project_files(project_path: &str) -> Result<Vec<ProjectFileEntry>, String> {
    let root = Path::new(project_path);
    if !root.exists() || !root.is_dir() {
        return Err("Folder proyek tidak ditemukan.".to_string());
    }
    let modified = git_modified_set(root);
    let mut files = Vec::new();
    walk_project(root, root, 0, &modified, &mut files);

    files.sort_by(|a, b| {
        b.is_modified
            .cmp(&a.is_modified)
            .then_with(|| b.is_doc.cmp(&a.is_doc))
            .then_with(|| a.relative_path.cmp(&b.relative_path))
    });

    Ok(files)
}

fn fence_lang(rel_path: &str) -> &str {
    let ext = Path::new(rel_path)
        .extension()
        .map(|e| e.to_string_lossy().to_lowercase())
        .unwrap_or_default();
    match ext.as_str() {
        "ts" | "tsx" => "tsx",
        "js" | "jsx" | "mjs" | "cjs" => "js",
        "rs" => "rust",
        "py" => "python",
        "dart" => "dart",
        "php" => "php",
        "json" => "json",
        "toml" => "toml",
        "yaml" | "yml" => "yaml",
        "sql" => "sql",
        "css" | "scss" => "css",
        "html" => "html",
        "md" => "markdown",
        _ => "",
    }
}

pub fn pack_project_context(
    project_path: &str,
    relative_paths: &[String],
    prompt_note: Option<&str>,
) -> Result<PackedContextResult, String> {
    let root = Path::new(project_path);
    if !root.exists() {
        return Err("Folder proyek tidak ditemukan.".to_string());
    }
    if relative_paths.is_empty() {
        return Err("Pilih minimal satu file untuk dikemas.".to_string());
    }

    let proj_name = root
        .file_name()
        .map(|n| n.to_string_lossy().to_string())
        .unwrap_or_else(|| project_path.to_string());

    let mut md = String::new();
    md.push_str(&format!("# Project Context: {proj_name}\n"));
    md.push_str(&format!("Path: `{project_path}`\n"));
    if let Some(note) = prompt_note.filter(|n| !n.trim().is_empty()) {
        md.push_str(&format!("\n## Catatan / Instruksi\n{}\n", note.trim()));
    }

    md.push_str("\n## Daftar File\n");
    for rel in relative_paths {
        md.push_str(&format!("- `{rel}`\n"));
    }

    let root_canon = fs::canonicalize(root)
        .map_err(|e| format!("Gagal memvalidasi folder proyek: {e}"))?;

    let mut packed_count = 0usize;
    for rel in relative_paths {
        let full = root.join(rel);
        let Ok(full_canon) = fs::canonicalize(&full) else {
            continue;
        };
        if !full_canon.starts_with(&root_canon) || !full_canon.is_file() {
            continue;
        }
        let Ok(bytes) = fs::read(&full_canon) else {
            continue;
        };
        let truncated = bytes.len() > MAX_FILE_READ_BYTES;
        let slice = if truncated {
            &bytes[..MAX_FILE_READ_BYTES]
        } else {
            &bytes[..]
        };
        let content = String::from_utf8_lossy(slice);
        let lang = fence_lang(rel);

        md.push_str(&format!("\n---\n### `{rel}`\n```{lang}\n{content}"));
        if !content.ends_with('\n') {
            md.push('\n');
        }
        if truncated {
            md.push_str("... [truncated at 120KB] ...\n");
        }
        md.push_str("```\n");
        packed_count += 1;
    }

    let char_count = md.len();
    let estimated_tokens = (char_count + 3) / 4;

    Ok(PackedContextResult {
        markdown: md,
        file_count: packed_count,
        char_count,
        estimated_tokens,
    })
}

pub fn generate_git_progress_log(
    workspace_roots: &[String],
    project_path: Option<&str>,
    days: u32,
) -> Result<GitProgressReport, String> {
    let since_arg = format!("--since={days} days ago");
    let mut target_dirs: Vec<(String, std::path::PathBuf)> = Vec::new();

    if let Some(p) = project_path.filter(|s| !s.trim().is_empty()) {
        let pb = Path::new(p).to_path_buf();
        if pb.join(".git").exists() {
            let name = pb
                .file_name()
                .map(|n| n.to_string_lossy().to_string())
                .unwrap_or_else(|| p.to_string());
            target_dirs.push((name, pb));
        }
    } else {
        for root_str in workspace_roots {
            let root = Path::new(root_str);
            if let Ok(entries) = fs::read_dir(root) {
                for entry in entries.flatten() {
                    let p = entry.path();
                    if p.is_dir() && p.join(".git").exists() {
                        let name = entry.file_name().to_string_lossy().to_string();
                        target_dirs.push((name, p));
                    }
                }
            }
        }
    }

    target_dirs.sort_by(|a, b| a.0.to_lowercase().cmp(&b.0.to_lowercase()));

    let mut md = String::new();
    let scope_label = project_path
        .and_then(|p| Path::new(p).file_name().map(|n| n.to_string_lossy().to_string()))
        .unwrap_or_else(|| "Semua Proyek Workspace".to_string());

    md.push_str(&format!(
        "# Progress Log — {scope_label} ({days} Hari Terakhir)\n\n"
    ));

    let mut total_commits = 0usize;
    let mut active_projects = 0usize;

    for (name, dir) in &target_dirs {
        let branch = run_git_cmd(dir, &["rev-parse", "--abbrev-ref", "HEAD"])
            .map(|s| s.trim().to_string())
            .unwrap_or_else(|| "main".to_string());

        let log_out = run_git_cmd(
            dir,
            &[
                "log",
                &since_arg,
                "--no-merges",
                "--pretty=format:%ad | %h | %s",
                "--date=short",
            ],
        )
        .unwrap_or_default();

        let lines: Vec<&str> = log_out.lines().filter(|l| !l.trim().is_empty()).collect();
        if lines.is_empty() {
            continue;
        }

        active_projects += 1;
        total_commits += lines.len();

        md.push_str(&format!("## {name} (`{branch}` · {} commit)\n", lines.len()));
        for line in lines {
            md.push_str(&format!("- {line}\n"));
        }
        md.push('\n');
    }

    if total_commits == 0 {
        md.push_str(&format!(
            "_Belum ada commit Git yang tercatat dalam {days} hari terakhir._\n"
        ));
    }

    Ok(GitProgressReport {
        markdown: md,
        total_commits,
        project_count: active_projects,
    })
}
