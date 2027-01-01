# 06 — Development Roadmap & Task Breakdown

Oddinson dibangun secara **modular dalam 3 fase** agar versi pertama langsung bisa digunakan setiap hari tanpa menunggu seluruh fitur selesai.

---

## Fase 1 — Core Command Center (MVP) `[AKTIF]`
Target: 1 shortcut (`Alt + Space`) untuk mengelola semua proyek di `E:\Coding`, clipboard, dan snippets.

- [x] Cek environment (Node v24, pnpm 10, Rust 1.100, Visual Studio 2022)
- [x] Dokumentasi lengkap (PRD, Architecture, Tech Stack, IPC Spec, Design System, Roadmap)
- [x] Scaffold Tauri v2 + React + TypeScript + Tailwind v4 di `E:\Coding\Oddinson`
- [x] Backend Rust:
  - [x] System Tray + Global Hotkey `Alt + Space` + frameless window toggle
  - [x] Workspace Scanner (`E:\Coding`) + deteksi stack + status Git
  - [x] Quick Actions (Open VS Code, Explorer, Terminal) + Quick Note persisten
  - [x] Dev Server Runner (Start/Stop + streaming log real-time)
  - [x] Background Clipboard Watcher + Pin/Delete/Copy
  - [x] Prompt & Code Snippets CRUD persisten
- [x] Frontend React:
  - [x] Master-detail Command Palette keyboard-first
  - [x] Tab `Projects` + panel log dev server + quick note
  - [x] Tab `Clipboard` + search + pin + save as snippet
  - [x] Tab `Snippets` + modal tambah/edit + filter kategori
  - [x] Settings workspace roots
- [x] Verifikasi `pnpm build` dan `cargo check` lulus tanpa error

---

## Fase 2 — Floating Drop Shelf (`Alt + Q`) `[SELESAI]`
Target: Wadah staging visual untuk drag-and-drop aset lintas aplikasi (Figma, VS Code, Browser).

- [x] Jendela kedua (*Floating Shelf*) yang bisa muncul di tepi layar via `Alt + Q`, System Tray, atau tombol `Shelf` di Command Palette
- [x] Drag file/gambar masuk, Paste gambar/screenshot (`Ctrl+V`), multi-select, & Copy multi-file (`Ctrl+C` / `CF_HDROP`) untuk paste langsung ke Figma/Explorer/Notion
- [x] Quick Preview (`Space`) untuk gambar (dengan resolusi & ukuran) dan file teks/kode
- [x] Utilitas lokal offline:
  - [x] Convert gambar (`PNG` / `JPG` / `WebP` / `PDF`) secara lokal (hasil otomatis masuk ke Shelf)
  - [x] Extract Color Palette (6 warna dominan `HEX` + `RGB` + token Tailwind terdekat)
  - [x] Windows native OCR (`Windows.Media.Ocr`) untuk menyalin teks dari screenshot secara offline

---

## Fase 3 — AI Context & Smart Automation `[SELESAI]`
Target: Mengurangi kerja berulang lintas proyek dan riset.

- [x] **Context Packer**: pilih file/docs/modified Git di satu proyek → 1 klik gabungkan menjadi paket konteks Markdown (lengkap dengan estimasi token) dan otomatis salin ke clipboard
- [x] **Auto Git Progress Log**: rangkum commit harian/mingguan/bulanan (1 proyek atau seluruh workspace) menjadi laporan progres Markdown siap copy
- [x] **Folder Watcher (Opt-in)**: pantau folder tertentu di background (mis. `foto referensi`) untuk otomatis masuk ke Floating Drop Shelf dan opsional otomatis membuat versi `.webp` ringan, lengkap dengan live activity log
- [ ] *(Opsional v1.0)* Migrasi penyimpanan ke SQLite + Full-Text Search (FTS5) jika koleksi dokumen & catatan sudah sangat besar
