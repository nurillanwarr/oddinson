<p align="center">
  <img src="src-tauri/icons/128x128.png" alt="Oddinson Icon" width="84" height="84" />
</p>

<h1 align="center">Oddinson</h1>

<p align="center">
  <strong>Personal Command Center, Floating Drop Shelf &amp; Pixel Thor Companion for Windows</strong><br />
  Built with <strong>Tauri v2 (Rust)</strong> + <strong>React 19</strong> + <strong>TypeScript</strong> + <strong>Tailwind CSS v4</strong> · ~3 MB Installer · 100% Offline-First
</p>

<p align="center">
  <img alt="Version" src="https://img.shields.io/badge/version-1.0.0-38BDF8?style=flat-square" />
  <img alt="Platform" src="https://img.shields.io/badge/platform-Windows%2010%2F11-1E1E1E?style=flat-square" />
  <img alt="Stack" src="https://img.shields.io/badge/stack-Tauri%20v2%20%7C%20Rust%20%7C%20React-FACC15?style=flat-square" />
  <img alt="License" src="https://img.shields.io/badge/license-MIT-22C55E?style=flat-square" />
</p>

---

## Overview

**Oddinson** is a lightweight Windows desktop companion (~3 MB installer) that lives in your **System Tray** and removes daily context-switching friction for developers and designers — replacing repetitive `Alt+Tab` trips between File Explorer, VS Code, Terminal, Figma, and AI chat windows.

It combines **three focused surfaces** in a single offline-first app:
1. **Command Palette (`Alt + Space`)** — Multi-folder project launcher, Git status viewer, live dev server runner, clipboard history, snippets, AI Context Packer, Auto Git Progress Log, and Smart Folder Watcher.
2. **Floating Drop Shelf (`Alt + Q`)** — Always-on-top staging tray for files and screenshots with Quick Preview, offline image/PDF conversion, HEX + Tailwind Color Palette extraction, and Windows native OCR.
3. **Pixel Thor &amp; Mjölnir Desktop Pet** — An interactive pixel-art Thor walking across your Windows taskbar that catches dropped files, unleashes lightning strikes, and supports drag-to-lift with gravity *hero landing*.

---

## Features

### 1. Command Palette (`Alt + Space`)
- **Projects &amp; Multi-Folder Workspace (`Ctrl + 1`)**:
  - Scans multiple workspace root folders (default `E:\Coding`; add any directory via the native Windows 11 File Explorer picker).
  - Pin standalone folders from any drive (`+ Tambah Folder`) for 1-click access.
  - Automatic tech stack detection (`Next.js`, `React`, `Vite`, `Flutter`, `Laravel`, `Rust`, `Tauri`, `Python / AI`).
  - Live Git status (`branch`, uncommitted file count, latest commit message).
  - Quick actions: open in **VS Code** (`Enter`), **Explorer**, or **PowerShell Terminal**, save per-project *"where I left off"* notes, and **Run / Stop Dev Servers** with live log streaming.
- **Clipboard History (`Ctrl + 2`)**:
  - Background Rust watcher records text copies (up to 100 unpinned items with automatic deduplication).
  - Search, pin, promote to Snippet, and **automatic secret filtering** (skips common API key and private key prefixes such as `ghp_`, `github_pat_`, `sk-`, `AIza`, `AKIA`, `-----BEGIN `) so credentials are never persisted to disk.
- **Prompt &amp; Code Snippets (`Ctrl + 3`)**:
  - Store reusable AI prompts, terminal commands, and templates organized by category tags.
- **AI &amp; Automation (`Ctrl + 4`)**:
  - **AI Context Packer**: select project files (or use `+ Git Modified` / `+ Docs (.md)` presets), add an optional instruction note, and pack them into a clean Markdown context block with token estimation — automatically copied to your clipboard.
  - **Auto Git Progress Log**: aggregates Git commits (1 day / 7 days / 30 days) across one project or your entire workspace into a ready-to-share Markdown progress report.
  - **Smart Folder Watcher (Opt-in)**: monitors selected folders in the background to auto-add incoming files to the Drop Shelf and optionally generate lightweight `.webp` copies.

### 2. Floating Drop Shelf (`Alt + Q`) — `Files` | `Timer` | `Notes`
- **Files Tab**:
  - **Drag &amp; Drop** local files from Windows Explorer or web images from your browser, or press **`Ctrl + V`** to capture screenshots, copied images, or image URLs straight into the Shelf.
  - **Multi-Select &amp; Multi-File Copy (`Ctrl + C`)**: copies selected files as native Windows `CF_HDROP` so you can paste them all at once (`Ctrl + V`) into Figma, Explorer, Notion, or messaging apps.
  - **Quick Preview (`Space`)**: instant preview for high-res images (with dimensions and file size) and text/code files.
  - **100% Offline Utilities**: local image converter (`PNG`, `JPG`, `WebP`, `PDF`), 6-color `#HEX` + Tailwind Palette Extractor, and Windows Native OCR (`Windows.Media.Ocr`).
- **Timer Tab (`Pomodoro` | `Timer` | `Stopwatch`)**:
  - Circular progress ring with `15m / 25m / 50m` presets, `Round 1 of 4` tracker, custom countdown, and stopwatch.
  - When the Shelf is closed while running, the **live countdown floats above Pixel Thor's head**, and Thor triggers a lightning strike when a focus session finishes.
- **Notes &amp; Desktop Sticky Notes Tab**:
  - Create plain notes or interactive **Checklists** with live completion progress bars, search, pins, and 5 color themes.
  - **Pop-out as Desktop Sticky Notes**: detach any note or checklist into an independent, always-on-top, draggable, live-synced sticky note on your Windows desktop.

### 3. Pixel Thor &amp; Mjölnir Desktop Pet
- **4-Frame Walk Cycle**: patrols edge-to-edge above the Windows taskbar with cape flutter, Mjölnir spin idle animations, and occasional **God of Thunder** lightning strikes.
- **Drag-to-Lift &amp; Hero Landing**: click and hold to lift Thor anywhere on screen, then release for a gravity drop and lightning *hero landing* (`BOOM! ⚡`).
- **Direct Drop Target**: drop files or browser images directly onto Thor to catch them into the Drop Shelf (`⚡ CAUGHT!`).
- **Controls**: left-click toggles **Drop Shelf (`Alt + Q`)**, double-click triggers a **lightning strike**, right-click toggles **Command Palette (`Alt + Space`)**.

### 4. Privacy, Security &amp; Native Windows Integration
- **100% Local &amp; Offline-First**: zero telemetry, zero accounts, and zero external API servers. Local state is stored in `%APPDATA%\com.oddinson.app\oddinson-data.json`.
- **Autostart**: optional *"Start with Windows"* toggle in Settings (runs quietly in System Tray without any terminal window).
- **Hardened by Default**: strict Content Security Policy (CSP), canonicalized path-traversal protection in Context Packer, strict path validation on system commands, and automatic secret filtering in clipboard history.

---

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Alt + Space` | Toggle **Command Palette** from anywhere |
| `Alt + Q` | Toggle **Floating Drop Shelf** from anywhere |
| `Ctrl + 1 / 2 / 3 / 4` | Switch tabs (`Projects` / `Clipboard` / `Snippets` / `AI & Auto`) |
| `↑` / `↓` &amp; `Enter` | Navigate list and trigger primary action (Open VS Code / Copy) |
| `Ctrl + R` | Rescan workspace projects |
| `Space` *(in Shelf)* | Quick Preview selected file |
| `Ctrl + V` *(in Shelf)* | Paste screenshot, image, or image URL into Shelf |
| `Ctrl + C` *(in Shelf)* | Copy selected files to Windows Clipboard (`CF_HDROP`) |
| `Esc` | Close active modal or hide window to System Tray |

---

## Installation (Windows Users)

1. Download the latest **`Oddinson_<version>_x64-setup.exe`** installer from [GitHub Releases](https://github.com/nurillanwarr/oddinson/releases).
2. Double-click the installer and follow the setup wizard.
3. Launch **Oddinson** from the **Start Menu** (no terminal required).
4. *(Optional)* Open **Settings (⚙)** in the top-right corner and enable **Start with Windows**.

---

## Building from Source (Developers)

### Prerequisites
- **Windows 10 / 11** (WebView2 is preinstalled on Windows)
- **Node.js** `>= 20` and **pnpm** `>= 9`
- **Rust &amp; Cargo** (stable toolchain)
- **Visual Studio 2022 / Build Tools** (*Desktop development with C++* + Windows 10/11 SDK for `link.exe` and `rc.exe`)

### Run in Development Mode
```powershell
git clone https://github.com/nurillanwarr/oddinson.git
cd oddinson
pnpm install
pnpm tauri dev
```

### Build Windows Installers (`.exe` &amp; `.msi`)
```powershell
pnpm tauri build
```
Build outputs are generated in:
- NSIS Installer: `src-tauri/target/release/bundle/nsis/Oddinson_<version>_x64-setup.exe`
- MSI Installer: `src-tauri/target/release/bundle/msi/Oddinson_<version>_x64_en-US.msi`
- Standalone Binary: `src-tauri/target/release/oddinson.exe`

---

## Tech Stack

- **Desktop Core**: [Tauri v2](https://v2.tauri.app/) (Rust)
- **Frontend**: React 19, TypeScript, Vite 6, Tailwind CSS v4, Lucide Icons
- **Native Capabilities**: `tauri-plugin-global-shortcut`, `arboard`, `image`, `rfd` (Windows 11 `IFileOpenDialog`), `Windows.Media.Ocr`

---

## License

This project is licensed under the **[MIT License](LICENSE)** — Copyright © 2027 **Nuril Anwar**.  
You are free to use, modify, and distribute this software provided that the original copyright notice and MIT license text crediting **Nuril Anwar** are included.
