# 05 — UI/UX Design System

## 1. Filosofi Desain Oddinson

Oddinson dipakai puluhan kali sehari di tengah kerja fokus, sehingga UI-nya harus:
- **Zero Friction**: Muncul cepat, input pencarian langsung terfokus (*autofocus*), semua aksi utama bisa dilakukan tanpa menyentuh mouse.
- **Nordic Obsidian Aesthetic**: Gelap, tenang, kontras teks tajam, tanpa gradien generik atau dekorasi berlebihan. Fokus penuh pada informasi proyek, kode, dan teks.
- **Information Density yang Nyaman**: Dalam satu jendela `780 × 540 px`, user langsung melihat daftar proyek/clipboard/snippet di kiri dan detail + aksi cepat di kanan (*master-detail layout*).

---

## 2. Token Warna

| Token | Hex | Penggunaan |
|-------|-----|------------|
| `--bg-canvas` | `#0C0E12` | Latar utama jendela Command Palette |
| `--bg-surface` | `#13161D` | Panel detail kanan, card, input |
| `--bg-elevated` | `#1B202A` | Item aktif / hover / tombol sekunder |
| `--border-subtle` | `#232936` | Garis pemisah antar panel & item |
| `--text-primary` | `#ECEFF4` | Judul, nama proyek, isi utama |
| `--text-secondary` | `#94A0B4` | Path, metadata, timestamp |
| `--text-muted` | `#5F6B80` | Shortcut hint, placeholder |
| `--accent` | `#D97706` / `#F59E0B` | Aksen amber-emas (identitas *Oddinson*), status aktif & fokus |
| `--status-running` | `#22C55E` | Indikator dev server berjalan |
| `--status-dirty` | `#EAB308` | Indikator Git ada perubahan belum di-commit |
| `--status-danger` | `#EF4444` | Tombol Stop / Delete |

---

## 3. Tipografi
- **UI Sans**: `Inter`, `Segoe UI`, system-ui — bersih dan sangat terbaca di layar Windows.
- **Monospace**: `JetBrains Mono`, `Cascadia Code`, `Consolas` — untuk nama branch Git, path folder, perintah dev server, log terminal, dan isi snippet/clipboard.

---

## 4. Peta Shortcut Keyboard (Fase 1)

| Shortcut | Aksi |
|----------|------|
| `Alt + Space` | Toggle tampil/sembunyi jendela Oddinson dari mana saja |
| `Esc` | Tutup modal/form jika terbuka, atau sembunyikan Oddinson |
| `Ctrl + 1` / `2` / `3` | Pindah cepat ke tab `Projects`, `Clipboard`, atau `Snippets` |
| `↑` / `↓` | Pindah pilihan item di daftar |
| `Enter` | Aksi utama item terpilih (Buka VS Code untuk proyek, Copy untuk Clipboard/Snippet) |
| `Ctrl + R` | Refresh / scan ulang daftar proyek |
