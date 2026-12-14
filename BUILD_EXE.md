# Zone 6: ATL Trenches — Windows Play & Portable `.exe` Guide

You have **three ways** to run or package **Zone 6: ATL Trenches** on Windows after extracting the ZIP file:

---

## Option 1 — Instant Play (Zero Install, No Node.js Needed)

1. Extract the entire ZIP file to a folder on your PC.
2. Double-click **`PLAY_GAME.bat`**.
3. The game launches immediately in a standalone desktop app window using built-in Windows PowerShell + Microsoft Edge/Chrome and the pre-compiled files in `offline-game/`.

- Works completely offline with no Node.js or extra software required.
- Settings and controls save automatically in `%LOCALAPPDATA%\Zone6ATLTrenches\AppProfile`.
- Press **F11** in-game for fullscreen. When you close the game window, the local launcher closes automatically.

---

## Option 2 — Build a Single Portable `.exe` Locally

1. Extract the entire ZIP file.
2. Double-click **`BUILD_PORTABLE_EXE.bat`**.
   - If Node.js is not installed on your PC yet, the script offers to install **Node.js LTS** automatically via Windows `winget` (or opens `https://nodejs.org/`).
3. Once Node.js is ready, the script installs packages and compiles a standalone single-file executable:
   ```
   release\Zone6-ATL-Trenches-Portable-1.0.0.exe
   ```
4. The `release\` folder opens automatically in File Explorer. You can copy that single `.exe` anywhere and run it with no installation.

*(Optional manual commands if you already have Node.js:)*
```bash
npm install
npm run build:exe:portable
```

---

## Option 3 — Download a Prebuilt Portable `.exe` via GitHub Actions (No Local Tools)

1. Push this project to a GitHub repository.
2. Open the **Actions** tab and run **Build Windows Portable EXE** (or push to `main` / `master` — it runs automatically on Microsoft's `windows-latest` runner).
3. Download the **`Zone6-ATL-Trenches-Portable-Windows-EXE`** artifact from the finished workflow run and extract the portable `.exe`.
4. Pushing a version tag like `v1.0.0` automatically publishes a GitHub Release with the `.exe` attached.

---

## Updating `offline-game/` After Code Changes

If you edit the game's source code and want `PLAY_GAME.bat` to include your latest changes:
```bash
npm run build:offline
```
