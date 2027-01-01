# 03 — Tech Stack & Environment Setup

## 1. Tech Stack Fase 1

| Layer | Teknologi | Alasan Dipilih |
|-------|-----------|----------------|
| **Desktop Shell** | Tauri v2 | Menggunakan WebView2 bawaan Windows, binary kecil, RAM rendah |
| **Backend** | Rust (Edition 2021) | Cepat untuk scan folder, manajemen proses dev server, dan clipboard watcher |
| **Frontend** | React 19 + TypeScript 5 | Familiar, type-safe, ekosistem UI matang |
| **Bundler** | Vite 6 | HMR instan saat development |
| **Styling** | Tailwind CSS v4 + `lucide-react` | Cepat membangun UI dark minimal yang presisi |
| **Global Hotkey** | `tauri-plugin-global-shortcut` | Menangkap `Alt + Space` secara global di Windows |
| **Clipboard** | `arboard` (Rust crate) | Akses clipboard native Windows yang stabil & ringan |
| **Persistence** | JSON Lokal (`serde_json`) | Sederhana, mudah dibaca/backup, nol setup database di Fase 1 (siap migrasi ke SQLite di Fase 3 jika data riset/index membesar) |

---

## 2. Prasyarat Environment (Sudah Terverifikasi di PC Ini)

Hasil pengecekan environment lokal:
- **OS**: Windows
- **Node.js**: `v24.18.0`
- **pnpm**: `10.33.0`
- **Rust (`rustc`)**: `1.100.1`
- **Cargo**: `1.100.1`
- **Visual Studio Community 2022**: Terpasang (menyediakan MSVC linker untuk Rust di Windows)
- **WebView2**: Sudah bawaan Windows 10/11

---

## 3. Cara Menjalankan di Mode Development

1. Masuk ke folder proyek:
   ```powershell
   cd e:\Coding\Oddinson
   ```
2. Install dependensi frontend (jika belum):
   ```powershell
   pnpm install
   ```
3. Jalankan aplikasi desktop (frontend Vite + backend Rust otomatis jalan bersamaan):
   ```powershell
   pnpm tauri dev
   ```
   > **Catatan**: Kompilasi Rust pertama kali butuh ~1–3 menit karena Cargo mengunduh dan mengompilasi crate. Setelah itu, rebuild berikutnya hanya beberapa detik.

---

## 4. Cara Build Aplikasi Standalone (`.exe` / `.msi`)

```powershell
pnpm tauri build
```

Hasil installer akan muncul di:
- `src-tauri/target/release/bundle/msi/`
- `src-tauri/target/release/bundle/nsis/`
- Binary langsung: `src-tauri/target/release/oddinson.exe`

---

## 5. Troubleshooting Umum

- **`Alt + Space` bentrok dengan PowerToys Run / Windows menu**:
  - Jika PowerToys Run aktif di `Alt + Space`, ubah shortcut PowerToys atau ubah shortcut Oddinson di `src-tauri/src/lib.rs` (mis. ke `Ctrl + Alt + Space` atau `Alt + Q`).
- **Perintah `code` tidak ditemukan saat klik Open in VS Code**:
  - Pastikan VS Code sudah ditambahkan ke Windows `PATH` (di VS Code: `Ctrl+Shift+P` → *Shell Command: Install 'code' command in PATH*).
