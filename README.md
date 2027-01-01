<p align="center">
  <img src="src-tauri/icons/128x128.png" alt="Oddinson Icon" width="84" height="84" />
</p>

<h1 align="center">Oddinson</h1>

<p align="center">
  <strong>Personal Command Center, Floating Drop Shelf & Pixel Thor Companion for Windows</strong><br />
  Built with <strong>Tauri v2 (Rust)</strong> + <strong>React 19</strong> + <strong>TypeScript</strong> + <strong>Tailwind CSS v4</strong> · ~3.9 MB Installer · 100% Offline-First
</p>

<p align="center">
  <img alt="Version" src="https://img.shields.io/badge/version-0.5.2-38BDF8?style=flat-square" />
  <img alt="Platform" src="https://img.shields.io/badge/platform-Windows%2010%2F11-1E1E1E?style=flat-square" />
  <img alt="Stack" src="https://img.shields.io/badge/stack-Tauri%20v2%20%7C%20Rust%20%7C%20React-FACC15?style=flat-square" />
  <img alt="License" src="https://img.shields.io/badge/license-MIT-22C55E?style=flat-square" />
</p>

---

## Tentang Oddinson

**Oddinson** adalah aplikasi desktop Windows ringan (~3.9 MB) yang berjalan di **System Tray** dan dirancang untuk menghilangkan friksi harian developer, desainer UI/UX, dan mahasiswa Informatika: bolak-balik Explorer, VS Code, Terminal, Figma, copy-paste referensi, dan merangkum konteks proyek untuk AI.

Oddinson menggabungkan **3 permukaan kerja** dalam 1 aplikasi offline:
1. **Command Palette (`Alt + Space`)** — Launcher multi-folder, status Git, dev server runner, clipboard history, snippets, AI Context Packer, Auto Git Progress Log, dan Smart Folder Watcher.
2. **Floating Drop Shelf (`Alt + Q`)** — Wadah staging drag-and-drop file & screenshot lengkap dengan Quick Preview, konversi gambar/PDF offline, ekstraktor Color Palette (HEX + Tailwind), dan Windows native OCR.
3. **Pixel Thor & Mjölnir Walking Pet** — Karakter pixel-art mini Thor yang berjalan di atas taskbar Windows, bisa menerima drop file langsung, bisa diangkat (*drag-to-lift*) lalu jatuh dengan gravitasi & *hero landing* petir.

---

## Fitur Utama

### 1. Command Palette (`Alt + Space`)
- **Projects & Multi-Folder Manager (`Ctrl + 1`)**:
  - Auto-scan banyak folder root workspace (default `E:\Coding`, tambah folder lain lewat **Windows 11 File Explorer Picker**).
  - Pin folder apa saja dari drive mana pun (`+ Tambah Folder`).
  - Deteksi stack otomatis (`Next.js`, `React`, `Vite`, `Flutter`, `Laravel`, `Rust`, `Tauri`, `Python / AI`).
  - Status Git real-time (`branch`, jumlah file berubah, commit terakhir).
  - 1-klik buka **VS Code** (`Enter`), **Explorer**, **PowerShell Terminal**, simpan catatan *"terakhir sampai mana"*, serta **Run / Stop Dev Server** dengan live log streaming.
- **Clipboard History (`Ctrl + 2`)**:
  - Background watcher otomatis mencatat riwayat teks (maks. 100 item non-pin, deduplikasi otomatis).
  - Pin item penting, cari cepat, ubah menjadi Snippet, serta **filter otomatis secret/API key** (`ghp_`, `sk-`, `AIza`, `-----BEGIN`, dll.) agar tidak tersimpan ke disk.
- **Prompt & Code Snippets (`Ctrl + 3`)**:
  - Simpan prompt AI, perintah `git`/`flutter`/`pnpm`, dan template favorit dengan kategori tag.
- **AI & Automation (`Ctrl + 4`)**:
  - **AI Context Packer**: pilih file proyek (atau preset `+ Git Modified` / `+ Docs (.md)`), tambahkan instruksi opsional, lalu 1-klik gabungkan menjadi 1 dokumen Markdown lengkap dengan estimasi token dan otomatis tersalin ke clipboard.
  - **Auto Git Progress Log**: rangkum commit Git (1 hari / 7 hari / 30 hari) dari 1 proyek atau seluruh workspace menjadi laporan progres Markdown siap copy.
  - **Smart Folder Watcher (Opt-in)**: pantau folder pilihan di background untuk otomatis memasukkan file baru ke Drop Shelf dan opsional membuat versi `.webp` ringan.

### 2. Floating Drop Shelf (`Alt + Q`)
- **Drag & Drop File** dari Windows Explorer atau **Paste (`Ctrl + V`)** screenshot / gambar yang disalin dari browser (Pinterest, Unsplash, dll.).
- **Multi-Select & Copy Multi-File (`Ctrl + C`)**: salin banyak file sekaligus ke clipboard Windows (`CF_HDROP`) lalu tinggal **`Ctrl + V`** ke Figma, Explorer, Notion, atau WhatsApp.
- **Quick Preview (`Space`)**: preview cepat gambar (dengan ukuran & resolusi) atau isi file teks/kode.
- **Offline Local Utilities**:
  - **Image Convert**: ubah gambar ke `PNG`, `JPG`, `WebP`, atau `PDF` (tanpa internet & tanpa aplikasi tambahan).
  - **Color Palette Extractor**: ekstrak 6 warna dominan (`#HEX`, `RGB`, dan token Tailwind terdekat) dengan 1-klik copy.
  - **Windows Native OCR**: ekstrak teks dari gambar/screenshot menggunakan `Windows.Media.Ocr` bawaan Windows 10/11 secara offline.

### 3. Pixel Thor & Mjölnir Desktop Pet
- **4-Frame Walk Cycle** dari ujung kiri ke ujung kanan layar di atas taskbar, lengkap dengan animasi jubah berkibar dan sesekali memutar Mjölnir saat idle.
- **Drag-to-Lift + Gravity Hero Landing**: klik tahan & angkat Thor ke mana saja → lepaskan untuk melihat animasi jatuh gravitasi dan *hero landing* petir (`BOOM! ⚡`).
- **Direct File Drop**: tarik file dari Explorer langsung ke Thor untuk langsung masuk ke Drop Shelf (`⚡ CAUGHT +N!`).
- **Kontrol cepat**: klik kiri → buka/tutup Drop Shelf (`Alt + Q`), klik kanan → buka/tutup Command Palette (`Alt + Space`).

### 4. Native Windows Integration & Security
- **System Tray** + opsi **Auto-start saat Windows menyala** di menu Settings (tanpa perlu membuka terminal).
- **100% Offline & Local-First**: tidak mengirim data apa pun ke server eksternal; semua data disimpan di `%APPDATA%\com.oddinson.app\oddinson-data.json`.
- **Hardened Security**: strict Content Security Policy (CSP), proteksi *path traversal*, validasi path perintah sistem, dan filter otomatis API key pada clipboard watcher.

---

## Pintasan Keyboard (Shortcuts)

| Shortcut | Fungsi |
|----------|--------|
| `Alt + Space` | Buka / sembunyikan **Command Palette** dari aplikasi mana saja |
| `Alt + Q` | Buka / sembunyikan **Floating Drop Shelf** dari aplikasi mana saja |
| `Ctrl + 1 / 2 / 3 / 4` | Pindah tab (`Projects` / `Clipboard` / `Snippets` / `AI & Auto`) |
| `↑` / `↓` & `Enter` | Navigasi daftar & jalankan aksi utama (Buka VS Code / Copy) |
| `Ctrl + R` | Scan ulang seluruh workspace |
| `Space` *(di Shelf)* | Quick Preview file terpilih |
| `Ctrl + V` *(di Shelf)* | Paste screenshot / gambar dari clipboard ke Shelf |
| `Ctrl + C` *(di Shelf)* | Salin file terpilih ke Windows Clipboard (`CF_HDROP`) |
| `Esc` | Tutup modal atau sembunyikan jendela ke System Tray |

---

## Instalasi (Untuk Pengguna Windows)

1. Unduh atau buka file installer **`Oddinson_0.5.2_x64-setup.exe`** (tersedia di hasil build `src-tauri/target/release/bundle/nsis/`).
2. Double-click installer lalu ikuti langkah pemasangan hingga selesai.
3. Jalankan **Oddinson** dari **Start Menu** (tanpa perlu membuka terminal).
4. *(Opsional)* Buka ikon **⚙ Settings** di pojok kanan atas dan aktifkan **`Jalankan otomatis saat Windows menyala`**.

---

## Menjalankan & Build dari Source Code (Developer)

### Prasyarat
- **Windows 10 / 11** (WebView2 sudah bawaan Windows)
- **Node.js** `>= 20` & **pnpm** `>= 9`
- **Rust & Cargo** (stable toolchain)
- **Visual Studio Build Tools / Visual Studio 2022** (komponen *Desktop development with C++* + Windows 10/11 SDK untuk `link.exe` dan `rc.exe`)

### Mode Development
```powershell
git clone <repo-url>
cd Oddinson
pnpm install
pnpm tauri dev
```

### Build Installer Windows (`.exe` & `.msi`)
```powershell
pnpm tauri build
```
Hasil build akan tersimpan di:
- Installer NSIS: `src-tauri/target/release/bundle/nsis/Oddinson_<version>_x64-setup.exe`
- Installer MSI: `src-tauri/target/release/bundle/msi/Oddinson_<version>_x64_en-US.msi`
- Executable standalone: `src-tauri/target/release/oddinson.exe`

---

## Dokumentasi Teknis

| No | Dokumen | Isi Utama |
|----|---------|-----------|
| 1 | [docs/01-PRD.md](docs/01-PRD.md) | Masalah, visi produk, cakupan Fase 1–3, dan kriteria selesai |
| 2 | [docs/02-ARCHITECTURE.md](docs/02-ARCHITECTURE.md) | Arsitektur Tauri v2, alur React ↔ Rust IPC, dan penjelasan Rust vs C++ |
| 3 | [docs/03-TECH-STACK-AND-SETUP.md](docs/03-TECH-STACK-AND-SETUP.md) | Tech stack, prasyarat Windows, cara run & troubleshooting |
| 4 | [docs/04-DATA-AND-IPC-SPEC.md](docs/04-DATA-AND-IPC-SPEC.md) | Skema penyimpanan lokal & daftar lengkap Tauri IPC Commands |
| 5 | [docs/05-UI-UX-DESIGN-SYSTEM.md](docs/05-UI-UX-DESIGN-SYSTEM.md) | Design system, token warna, tipografi, & interaksi keyboard-first |
| 6 | [docs/06-ROADMAP-AND-TASKS.md](docs/06-ROADMAP-AND-TASKS.md) | Status pengembangan Fase 1–3 |
| 7 | [docs/07-SECURITY.md](docs/07-SECURITY.md) | Laporan audit keamanan & hardening |

---

## Lisensi

Proyek ini dilisensikan di bawah **[MIT License](LICENSE)** — Copyright © 2027 **Nuril Anwar**.  
Kamu bebas menggunakan, memodifikasi, dan mendistribusikan proyek ini dengan syarat wajib menyertakan pemberitahuan hak cipta (*copyright notice*) dan teks lisensi MIT atas nama **Nuril Anwar**.
