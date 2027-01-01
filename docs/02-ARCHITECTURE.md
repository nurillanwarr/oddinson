# 02 — System Architecture

Dokumen ini menjelaskan bagaimana **Oddinson** bekerja di balik layar, termasuk alasan mengapa kita memakai **Tauri v2 (Rust)** dan **bukan C++**.

---

## 1. Kenapa Pakai Rust (Tauri v2), Bukan C++?

Pertanyaan umum saat membangun aplikasi Windows: *"Apakah kita tidak pakai C++?"*

| Aspek | Tauri v2 (Rust + React) | C++ (Qt / Win32 / ImGui) |
|-------|-------------------------|--------------------------|
| **Kecepatan Pengembangan UI** | Sangat cepat (pakai React + Tailwind yang sudah kamu kuasai) | Lambat, styling UI modern jauh lebih rumit |
| **Performa & RAM** | Native binary kecil (~10–15 MB), RAM sangat irit (pakai WebView2 bawaan Windows) | Native & ringan, tapi build system (CMake/vcpkg) lebih kompleks |
| **Keamanan Memori** | Dijamin saat compile oleh Rust (tidak ada *segfault* / *memory leak* klasik) | Manual, rawan bug pointer & memory leak |
| **Ekosistem Windows** | Punya plugin resmi untuk Global Shortcut, Tray, Clipboard, FS, dan Win32 API (`windows-rs`) | Akses langsung ke Win32 API |

**Lalu di mana peran C++?**  
Di Windows, Rust tetap memanfaatkan **MSVC C++ Build Tools** (dari Visual Studio) di belakang layar sebagai *linker* untuk menghasilkan file `.exe` native Windows. Jadi kita **tidak perlu menulis satu baris pun kode C++**, tetapi tetap mendapatkan binary native Windows yang cepat dan ringan.

---

## 2. Diagram Arsitektur High-Level

```mermaid
flowchart LR
    User["User (Keyboard Alt+Space / Tray)"] --> Window["Tauri WebView2 Window"]
    subgraph Frontend["Frontend (React + TypeScript + Tailwind)"]
        UI["Command Palette UI"]
        Tabs["Projects | Clipboard | Snippets | Settings"]
        API["src/lib/tauri.ts (invoke wrapper)"]
    end
    subgraph Backend["Backend (Rust — src-tauri/src/)"]
        IPC["commands.rs (Tauri IPC Handlers)"]
        Scanner["scanner.rs (Scan E:\\Coding & Git)"]
        Runner["runner.rs (Spawn/Stop Dev Servers + Logs)"]
        Clip["clipboard.rs (Background Clipboard Watcher)"]
        Store["storage.rs (JSON Persistence in AppData)"]
        Tray["lib.rs (System Tray & Global Hotkey)"]
    end
    Window --> UI --> Tabs --> API
    API <-->|"Tauri IPC (JSON)"| IPC
    IPC --> Scanner
    IPC --> Runner
    IPC --> Clip
    IPC --> Store
    Tray --> Window
```

---

## 3. Alur Kerja Utama

### A. Startup & Lifecycle
1. Aplikasi dimulai (`src-tauri/src/main.rs` → `lib.rs`).
2. Rust memuat data persisten dari `%APPDATA%\com.oddinson.app\oddinson-data.json` (workspace roots, snippets, project notes, clipboard history).
3. Rust mendaftarkan **System Tray Icon** + menu (*Open Oddinson*, *Quit*).
4. Rust mendaftarkan **Global Shortcut `Alt + Space`** untuk toggle tampil/sembunyi jendela utama.
5. Rust menyalakan **Clipboard Watcher Thread** di background (polling aman setiap 700ms menggunakan crate `arboard`).
6. Saat user menekan `X` atau `Esc`, jendela hanya di-`hide()`, **bukan ditutup**, agar aplikasi tetap siaga instan.

### B. Komunikasi Frontend ↔ Backend (IPC)
Frontend **tidak pernah** mengakses filesystem atau menjalankan shell secara langsung. Semua operasi sistem dipanggil lewat `invoke("nama_command", { ... })` yang ditangani fungsi Rust `#[tauri::command]`.
- Untuk log dev server real-time, Rust mengirim event (`app.emit("server-log", payload)`) yang didengarkan React via `listen("server-log", ...)`.
- Untuk clipboard baru, Rust mengirim event (`app.emit("clipboard-updated", item)`) sehingga UI langsung ter-update tanpa perlu refresh manual.

---

## 4. Struktur Folder Kode

```text
Oddinson/
├── docs/                     # Dokumentasi lengkap (PRD -> Roadmap)
├── src/                      # Frontend React + TypeScript
│   ├── main.tsx
│   ├── App.tsx               # Shell utama Command Palette + keyboard navigation
│   ├── index.css             # Tailwind v4 + custom theme variables
│   ├── types/
│   │   └── oddinson.ts       # Semua interface TypeScript (sinkron dengan struct Rust)
│   ├── lib/
│   │   └── tauri.ts          # Wrapper typed untuk Tauri invoke & event listener
│   └── components/
│       ├── SearchHeader.tsx  # Input pencarian + tab switcher + status indicator
│       ├── ProjectsTab.tsx   # Daftar proyek, Git badge, Quick Note, Dev Server controls & logs
│       ├── ClipboardTab.tsx  # Daftar riwayat clipboard + pin/copy/convert-to-snippet
│       ├── SnippetsTab.tsx   # Daftar & form tambah/edit Prompt & Code Snippets
│       └── SettingsModal.tsx # Pengaturan folder workspace & shortcut info
└── src-tauri/                # Backend Rust + konfigurasi Tauri v2
    ├── Cargo.toml            # Dependensi Rust
    ├── tauri.conf.json       # Konfigurasi window (frameless, centered, transparent, tray)
    ├── capabilities/
    │   └── default.json      # Izin keamanan Tauri v2
    └── src/
        ├── main.rs           # Entry point Windows
        ├── lib.rs            # Setup Tauri, Tray, Global Hotkey, AppState
        ├── models.rs         # Struct data Rust (Serialize/Deserialize)
        ├── storage.rs        # Baca/tulis oddinson-data.json
        ├── scanner.rs        # Deteksi proyek, tech stack, dan git status
        ├── runner.rs         # Manajemen child process dev server + streaming log
        ├── clipboard.rs      # Background watcher + set clipboard
        └── commands.rs       # Semua #[tauri::command] untuk frontend
```
