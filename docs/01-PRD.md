# 01 — Product Requirements Document (PRD)

**Produk**: Oddinson  
**Versi**: 1.0 (Fase 1 — MVP)  
**Pemilik**: Nuril Anwar  
**Platform**: Windows 10 / 11 Desktop  

---

## 1. Latar Belakang & Masalah

Sebagai Full-Stack Engineer (Next.js/React, NestJS, Laravel, Rust), Mobile Developer (Flutter), Applied AI Engineer (Python/RAG), dan mahasiswa Informatika, pekerjaan harian tersebar di banyak folder proyek (`E:\Coding`) dengan tech stack berbeda-beda.

Friksi yang paling sering terjadi setiap hari:
1. **Context switching lambat**: Tiap pindah proyek harus membuka File Explorer, mencari folder, membuka VS Code, lalu mengecek terminal untuk tahu branch Git dan perintah dev server-nya (`pnpm dev`, `flutter run`, `php artisan serve`, `uvicorn`).
2. **Copy-paste berulang hilang**: Potongan kode, perintah terminal, link referensi, dan prompt AI yang baru saja disalin sering tertimpa clipboard baru.
3. **Aset & dokumen tersebar**: Di tahap lanjut, referensi gambar, PDF riset, dan PRD perlu wadah staging (*drop shelf*) serta cara cepat mengemas konteks untuk kerja bersama AI.

---

## 2. Visi Produk

**Oddinson** adalah *Personal Command Center* ringan di Windows yang selalu siaga di System Tray dan muncul instan lewat keyboard shortcut (`Alt + Space`), menggabungkan:
- **Fase 1 (MVP)**: Command Palette + Project Launcher (`E:\Coding`) + Git Status + Dev Server Runner + Clipboard History + Prompt/Code Snippets.
- **Fase 2**: Floating Drop Shelf (`Alt + Q`) untuk drag-and-drop file/gambar, quick preview, convert gambar/PDF, extract color palette, dan OCR lokal.
- **Fase 3**: Project Context Card + AI Context Packer + Background Folder Watcher + Auto Git Progress Log.

---

## 3. Cakupan Fase 1 (MVP — Dikerjakan Sekarang)

### 3.1 Global Shortcut & System Tray
- **FR-01**: Aplikasi berjalan di background dengan ikon di Windows System Tray (menu: *Open Oddinson*, *Quit*).
- **FR-02**: Menekan **`Alt + Space`** dari aplikasi mana saja akan menampilkan/menyembunyikan jendela Command Palette di tengah layar (*always-on-top*, frameless).
- **FR-03**: Menekan **`Esc`** atau klik di luar jendela menyembunyikan Command Palette (tidak menutup aplikasi).

### 3.2 Tab `Projects` — Workspace Scanner & Dev Runner
- **FR-04**: Otomatis memindai root workspace (default: `E:\Coding`, dapat diubah di Settings) dan mendeteksi proyek di dalamnya.
- **FR-05**: Mendeteksi stack proyek secara otomatis berdasarkan file penanda:
  - `pubspec.yaml` → **Flutter**
  - `package.json` → **Node / Next.js / React / Vite** (cek `pnpm-lock.yaml` vs `package-lock.json`)
  - `Cargo.toml` → **Rust**
  - `composer.json` / `artisan` → **Laravel / PHP**
  - `requirements.txt` / `*.ipynb` / `pyproject.toml` → **Python / AI**
- **FR-06**: Menampilkan status Git tiap proyek (nama branch, jumlah file berubah/dirty, pesan commit terakhir).
- **FR-07**: Aksi cepat per proyek:
  - **Open in VS Code** (`code <path>`)
  - **Open in Explorer**
  - **Open Terminal** (PowerShell di folder proyek)
  - **Run / Stop Dev Server** (menjalankan perintah yang terdeteksi atau kustom, menampilkan status *Running* + log terbaru langsung di panel bawah)
  - **Quick Note**: catatan singkat 1–2 baris *"terakhir sampai mana"* per proyek yang tersimpan lokal.

### 3.3 Tab `Clipboard` — Riwayat Clipboard Otomatis
- **FR-08**: Background watcher di Rust memantau perubahan clipboard teks setiap ~700ms dan menyimpannya ke riwayat (maksimal 100 item terbaru, otomatis deduplikasi).
- **FR-09**: Pencarian instan di riwayat clipboard, tombol **Copy (`Enter`)**, **Pin**, **Save as Snippet**, dan **Delete**.

### 3.4 Tab `Snippets` — Prompt & Code Snippets
- **FR-10**: Menyimpan potongan teks yang sering dipakai (prompt AI, perintah `git`/`flutter`/`pnpm`, template markdown/PRD) dengan judul, kategori/tag, dan isi.
- **FR-11**: Tambah, edit, hapus, cari, dan 1-klik copy ke clipboard (`Enter`).

### 3.5 Pengaturan Ringan (`Settings`)
- **FR-12**: Mengubah daftar folder root workspace (default `["E:\\Coding"]`) dan memicu scan ulang.

---

## 4. Non-Functional Requirements
- **Kecepatan**: Command Palette muncul < 100ms setelah `Alt + Space`; filter pencarian terasa instan (< 16ms).
- **Ringan**: Penggunaan RAM idle < 80 MB (keunggulan utama Tauri v2 dibanding Electron).
- **Offline-First**: 100% berjalan lokal tanpa internet dan tanpa akun.
- **Keamanan**: Tidak mengirim data clipboard atau isi proyek ke server mana pun.

---

## 5. Kriteria Selesai (Definition of Done — Fase 1)
1. `pnpm build` (TypeScript + Vite) dan `cargo check` / `cargo build` lulus tanpa error.
2. `Alt + Space` membuka/menutup Command Palette dengan mulus di Windows.
3. Semua proyek di `E:\Coding` terdeteksi lengkap dengan badge stack & status Git.
4. Membuka VS Code, Explorer, Terminal, serta Start/Stop dev server berjalan nyata.
5. Clipboard history otomatis menangkap teks baru dan Snippets tersimpan persisten setelah aplikasi ditutup dan dibuka ulang.
