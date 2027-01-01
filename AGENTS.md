# AGENTS.md — Oddinson

Panduan kerja untuk AI coding agent dan developer saat mengembangkan **Oddinson**.

## Ringkasan Proyek
- **Nama**: Oddinson
- **Jenis**: Aplikasi desktop Windows (always-on-top Command Palette + System Tray)
- **Stack**: Tauri v2 (Rust) + React 19 + TypeScript + Vite + Tailwind CSS v4
- **Target OS**: Windows 10/11

## Aturan Arsitektur
1. **Pemisahan Tanggung Jawab**:
   - **Rust (`src-tauri/src/`)**: Semua operasi sistem — scan direktori workspace, eksekusi Git, spawn/kill dev server, baca/tulis clipboard, penyimpanan data lokal, global shortcut, dan system tray.
   - **React (`src/`)**: Pure UI, state tampilan, keyboard navigation, filter/search instan, dan pemanggilan `invoke(...)` ke Rust.
2. **Offline-First & Local-First**:
   - Tidak ada ketergantungan server eksternal di Fase 1. Semua data tersimpan di `%APPDATA%/Oddinson/` (via Tauri `app_data_dir`).
3. **Keyboard-First UX**:
   - Semua aksi inti di Command Palette harus bisa dioperasikan penuh dengan keyboard (`Alt+Space`, `↑`/`↓`, `Enter`, `Tab`, `Esc`, `Ctrl+1..3`).
4. **Sederhana & Langsung Pakai**:
   - Jangan menambahkan abstraksi berlebihan atau fitur di luar fase aktif. Ikuti kontrak di `docs/04-DATA-AND-IPC-SPEC.md`.

## Verifikasi Wajib Sebelum Selesai
- Frontend: `pnpm build` (TypeScript check + Vite bundle) harus lulus tanpa error.
- Backend: `cargo check --manifest-path src-tauri/Cargo.toml` harus lulus tanpa error.
