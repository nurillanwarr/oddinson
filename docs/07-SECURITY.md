# 07 — Security Audit & Hardening Report

**Produk**: Oddinson  
**Tanggal Audit**: 2 Januari 2027  
**Cakupan**: Tauri v2 Config (`tauri.conf.json`, `capabilities/default.json`), Backend Rust (`src-tauri/src/*.rs`), Frontend React (`src/*.tsx`).

---

## 1. Ringkasan Postur Keamanan
Oddinson dirancang **100% offline & local-first**:
- Tidak ada panggilan API eksternal, tidak ada telemetri, tidak ada pengiriman clipboard atau isi proyek ke internet.
- Semua data lokal hanya disimpan di `%APPDATA%\com.oddinson.app\oddinson-data.json`.

---

## 2. Temuan Audit & Perbaikan yang Diterapkan

| No | Severity | Temuan | Lokasi | Status & Perbaikan |
|----|----------|--------|--------|--------------------|
| 1 | **High** | Content Security Policy (`csp`) masih `null` (nonaktif) | `src-tauri/tauri.conf.json` | **Diperbaiki**: Diterapkan strict CSP (`default-src 'self'; script-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; connect-src ipc: http://ipc.localhost`). |
| 2 | **Medium** | Potensi *path traversal* (`..`) saat `pack_project_context` menggabungkan `root.join(rel)` | `src-tauri/src/context.rs` | **Diperbaiki**: Canonicalize path proyek & target, wajib lolos cek `full_canon.starts_with(&root_canon)`. |
| 3 | **Medium** | Validasi path sebelum eksekusi perintah sistem (`open_in_vscode`, `open_in_explorer`, `open_in_terminal`, `open_file_default`, `reveal_in_explorer`, `start_dev_server`) | `src-tauri/src/commands.rs`, `src-tauri/src/shelf.rs` | **Diperbaiki**: Ditambahkan validasi path harus ada (`exists()`), tipe sesuai (`is_dir()` / `is_file()`), dan menolak karakter kontrol (`\0`, `\r`, `\n`). |
| 4 | **Medium** | Clipboard watcher berpotensi menyimpan API key / private key yang tidak sengaja disalin ke `oddinson-data.json` | `src-tauri/src/clipboard.rs` | **Diperbaiki**: Ditambahkan filter deteksi secret (`-----BEGIN`, `ghp_`, `github_pat_`, `sk-`, `AIza`, `AKIA`, `Bearer `) agar tidak otomatis tercatat di riwayat clipboard persisten. |
| 5 | **Low** | Kejelasan hak cipta & atribusi kode sumber | `LICENSE` | **Diperbarui**: Menggunakan **MIT License** (`Copyright (c) 2027 Nuril Anwar`) — boleh dipakai/dimodifikasi dengan syarat wajib mencantumkan nama pemilik hak cipta. |

---

## 3. Rekomendasi Operasional untuk Pemilik
1. **Repository GitHub**: Jika di-push ke GitHub, wajib gunakan **Private Repository** agar kode sumber tidak bisa dilihat atau di-clone publik.
2. **Distribusi**: Jika ingin membagikan aplikasi ke orang lain tanpa membuka kode sumber, bagikan hanya file installer (`Oddinson_*_x64-setup.exe`), bukan folder source code.
3. **Akses Tauri Capabilities**: `src-tauri/capabilities/default.json` hanya membuka permission minimal yang dibutuhkan (`window` & `global-shortcut`), tanpa `shell:allow-execute` terbuka dari frontend.
