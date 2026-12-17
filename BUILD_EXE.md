# Zone 6: ATL Trenches — Native Rust `.exe` & Windows Play Guide

The game's core simulation, weapons/ballistics (including the **AR-P Binary Trigger**), Atlanta Zone 6 world/hideouts (including the **Grape Street Recording Studio** & turf hangout seats), realistic **APD Police & Fulton County Jail**, **driveable vehicles**, **NPC hangout AI**, and **Black Market economy** have been rewritten in **Rust** inside the `rust-game/` Cargo workspace and packaged into a standalone native Windows `.exe` (~6 MB, zero Electron bloat).

---

## Option 1 — Build the Native Rust `.exe` Locally (Recommended)

1. Extract the ZIP folder to your PC.
2. Double-click **`BUILD_RUST_EXE.bat`**.
   - If Rust is not installed yet, the script offers to install Rust (`rustup`) automatically via Windows `winget`.
   - No Node.js installation is required — the pre-built GPU assets in `offline-game/` are embedded directly inside the Rust binary via `rust-embed`.
3. The script runs `zone6-core` unit tests and compiles:
   ```
   release\Zone6-ATL-Trenches-Rust.exe
   ```
4. Copy that single `.exe` anywhere and double-click to play! Native saves persist in `%LOCALAPPDATA%\Zone6ATLTrenches\rust_save.json`. Press **F11** in-game for borderless fullscreen.

*(Manual Cargo commands if you already have Rust installed:)*
```bash
cargo test --manifest-path rust-game/Cargo.toml -p zone6-core
cargo build --release --manifest-path rust-game/Cargo.toml
```

---

## Option 2 — Download a Prebuilt Rust `.exe` via GitHub Actions (No Local Tools)

1. Push this project to GitHub.
2. Open the **Actions** tab and run **Build Windows Portable EXE** (runs on `windows-latest` with Rust stable).
3. Download **`Zone6-ATL-Trenches-Rust-Windows-EXE`** from the finished workflow run to get `Zone6-ATL-Trenches-Rust.exe`.

---

## Option 3 — Instant Play Without Compiling Anything

Double-click **`PLAY_GAME.bat`** to launch immediately offline using built-in Windows Edge/Chrome WebView with no installs.

---

## Rust Workspace Architecture (`rust-game/`)

- `rust-game/crates/zone6-core`: Pure Rust game simulation (`types.rs`, `weapons.rs`, `world.rs`, `economy.rs`, `police_prison.rs`, `vehicles.rs`, `npcs.rs`, `engine.rs`).
- `rust-game/crates/zone6-desktop`: Native Win32 `.exe` host (`tao` + `wry` + `rust-embed`) embedding `offline-game/` over a custom `zone6://` protocol with live JSON IPC bridging into `Zone6Engine`.
