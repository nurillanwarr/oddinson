# 04 — Data Schema & Tauri IPC Specification

Dokumen ini menjadi kontrak tunggal antara **Backend Rust (`src-tauri/src/models.rs`, `commands.rs`)** dan **Frontend TypeScript (`src/types/oddinson.ts`, `src/lib/tauri.ts`)**.

---

## 1. Skema Penyimpanan Lokal

File disimpan di: `%APPDATA%\com.oddinson.app\oddinson-data.json`

```json
{
  "workspace_roots": ["E:\\Coding"],
  "project_notes": {
    "E:\\Coding\\SmartWealthAI": "Lanjut integrasi Supabase auth & screen dashboard"
  },
  "custom_dev_commands": {
    "E:\\Coding\\Photobox": "pnpm dev"
  },
  "clipboard_history": [
    {
      "id": "1735722000000",
      "content": "pnpm tauri dev",
      "created_at": 1735722000000,
      "pinned": false
    }
  ],
  "snippets": [
    {
      "id": "snip-1",
      "title": "Git Quick Commit",
      "category": "git",
      "content": "git add . && git commit -m \"feat: \"",
      "updated_at": 1735722000000
    }
  ]
}
```

---

## 2. Daftar Tauri IPC Commands (Frontend → Rust)

### A. Projects & Workspace
| Command | Parameter | Return | Fungsi |
|---------|-----------|--------|--------|
| `scan_projects` | — | `ProjectInfo[]` | Memindai semua `workspace_roots`, mendeteksi stack, status Git, dev command default, catatan proyek, dan status running |
| `open_in_vscode` | `{ path: string }` | `void` | Membuka folder proyek di VS Code (`code <path>`) |
| `open_in_explorer` | `{ path: string }` | `void` | Membuka folder proyek di Windows File Explorer |
| `open_in_terminal` | `{ path: string }` | `void` | Membuka PowerShell baru pada direktori proyek |
| `save_project_note` | `{ path: string, note: string }` | `void` | Menyimpan catatan *"terakhir sampai mana"* untuk proyek tertentu |
| `start_dev_server` | `{ path: string, command?: string }` | `void` | Menjalankan dev server proyek di child process dan streaming outputnya |
| `stop_dev_server` | `{ path: string }` | `void` | Menghentikan dev server yang sedang berjalan untuk proyek tersebut |
| `get_server_logs` | `{ path: string }` | `string[]` | Mengambil buffer log terakhir (maks 150 baris) untuk proyek tertentu |

### B. Clipboard
| Command | Parameter | Return | Fungsi |
|---------|-----------|--------|--------|
| `get_clipboard_history` | — | `ClipboardItem[]` | Mengambil seluruh riwayat clipboard (pinned di atas, lalu terbaru) |
| `copy_to_clipboard` | `{ content: string }` | `void` | Menyalin teks ke clipboard Windows |
| `toggle_pin_clipboard` | `{ id: string }` | `ClipboardItem[]` | Pin / unpin item clipboard agar tidak terhapus oleh batas 100 item |
| `delete_clipboard_item` | `{ id: string }` | `ClipboardItem[]` | Menghapus satu item dari riwayat |
| `clear_unpinned_clipboard` | — | `ClipboardItem[]` | Menghapus semua riwayat kecuali yang di-pin |

### C. Snippets
| Command | Parameter | Return | Fungsi |
|---------|-----------|--------|--------|
| `get_snippets` | — | `SnippetItem[]` | Mengambil semua snippet |
| `upsert_snippet` | `{ id?: string, title: string, category: string, content: string }` | `SnippetItem[]` | Menambah snippet baru atau memperbarui yang sudah ada |
| `delete_snippet` | `{ id: string }` | `SnippetItem[]` | Menghapus snippet |

### D. Settings & Window
| Command | Parameter | Return | Fungsi |
|---------|-----------|--------|--------|
| `get_settings` | — | `AppSettings` | Mengambil `workspace_roots` |
| `save_workspace_roots` | `{ roots: string[] }` | `AppSettings` | Menyimpan daftar folder workspace |
| `hide_window` | — | `void` | Menyembunyikan jendela Command Palette |
| `toggle_shelf_window` | — | `void` | Menampilkan / menyembunyikan jendela Floating Drop Shelf (`Alt + Q`) |
| `hide_shelf_window` | — | `void` | Menyembunyikan jendela Floating Drop Shelf |

### E. Floating Drop Shelf (Fase 2)
| Command | Parameter | Return | Fungsi |
|---------|-----------|--------|--------|
| `get_shelf_items` | — | `ShelfItem[]` | Mengambil daftar file yang sedang ditampung di Drop Shelf |
| `add_shelf_files` | `{ paths: string[] }` | `ShelfItem[]` | Menambahkan satu atau banyak file lokal ke Drop Shelf (otomatis ekstrak ukuran, ekstensi, resolusi gambar) |
| `paste_to_shelf` | — | `ShelfItem[]` | Mengambil gambar/screenshot atau path file dari clipboard Windows dan menyimpannya ke Drop Shelf |
| `remove_shelf_items` | `{ ids: string[] }` | `ShelfItem[]` | Menghapus item terpilih dari Drop Shelf (tidak menghapus file asli di disk) |
| `clear_shelf` | — | `ShelfItem[]` | Mengosongkan seluruh Drop Shelf |
| `copy_shelf_files_to_clipboard` | `{ paths: string[] }` | `void` | Menyalin daftar file ke Windows Clipboard sebagai file list (`CF_HDROP`) agar bisa langsung `Ctrl+V` ke Figma/Explorer/WhatsApp/Notion |
| `open_file_default` | `{ path: string }` | `void` | Membuka file dengan aplikasi default Windows |
| `reveal_in_explorer` | `{ path: string }` | `void` | Membuka Explorer dan menyorot file (`explorer /select,<path>`) |
| `get_shelf_preview` | `{ path: string }` | `ShelfPreview` | Menghasilkan preview gambar (base64 data URL) atau teks (maks 64 KB) untuk Quick Preview (`Space`) |
| `convert_shelf_image` | `{ path: string, targetFormat: "png" \| "jpg" \| "webp" \| "pdf" }` | `ConvertResult` | Mengonversi gambar secara lokal offline (hasil disimpan di sebelah file asli dan otomatis ditambahkan ke Shelf) |
| `extract_image_palette` | `{ path: string }` | `PaletteColor[]` | Mengekstrak 6 warna dominan (`HEX`, `RGB`, token Tailwind terdekat) dari gambar |
| `run_windows_ocr` | `{ path: string }` | `string` | Mengekstrak teks dari gambar/screenshot menggunakan Windows native OCR (`Windows.Media.Ocr`) secara offline |

### F. AI Context Packer, Git Progress & Folder Watcher (Fase 3)
| Command | Parameter | Return | Fungsi |
|---------|-----------|--------|--------|
| `list_project_files` | `{ projectPath: string }` | `ProjectFileEntry[]` | Mengambil daftar file teks/kode/docs di proyek (skip `node_modules`, `.git`, `target`, `dist`, `build`) lengkap dengan status Git modified |
| `pack_project_context` | `{ projectPath: string, relativePaths: string[], promptNote?: string }` | `PackedContextResult` | Menggabungkan file terpilih menjadi satu paket Markdown siap tempel ke AI lengkap dengan estimasi token dan otomatis menyalin ke clipboard |
| `generate_git_progress_log` | `{ projectPath?: string, days: number }` | `GitProgressReport` | Mengumpulkan commit Git (1 proyek atau seluruh workspace) selama `N` hari terakhir dan memformatnya menjadi laporan progres Markdown |
| `get_watcher_rules` | — | `WatcherRule[]` | Mengambil daftar folder yang dipantau background watcher |
| `upsert_watcher_rule` | `{ id?: string, folderPath: string, enabled: boolean, autoAddToShelf: boolean, autoConvertWebp: boolean }` | `WatcherRule[]` | Menambah atau mengubah aturan Folder Watcher |
| `delete_watcher_rule` | `{ id: string }` | `WatcherRule[]` | Menghapus aturan Folder Watcher |
| `get_watcher_activity` | — | `WatcherActivity[]` | Mengambil log aktivitas terbaru dari Folder Watcher |

---

## 3. Tauri Events (Rust → Frontend)

| Event Name | Payload | Kapan Dikirim |
|------------|---------|---------------|
| `clipboard-updated` | `ClipboardItem[]` | Saat background watcher mendeteksi teks baru di clipboard Windows |
| `server-log` | `{ path: string, line: string }` | Setiap kali dev server menulis baris baru ke stdout/stderr |
| `server-status` | `{ path: string, running: boolean }` | Saat dev server mulai berjalan atau berhenti/exit |
