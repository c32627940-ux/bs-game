@echo off
setlocal EnableExtensions
title Zone 6: ATL Trenches - Native Rust .EXE Builder
cd /d "%~dp0"

echo ==============================================================
echo   ZONE 6: ATL TRENCHES  -  Native Rust Windows .EXE Builder
echo ==============================================================
echo.

where cargo >nul 2>&1
if errorlevel 1 (
    echo Rust (cargo) is not installed on this PC yet.
    echo.
    where winget >nul 2>&1
    if not errorlevel 1 (
        echo To compile the native Rust .EXE (~6 MB standalone), Rustup is needed once.
        choice /C YN /M "Install Rust toolchain automatically via winget now"
        if errorlevel 2 goto :OPEN_RUST_SITE
        echo.
        echo Installing Rustup via winget...
        winget install --id Rustlang.Rustup -e --accept-package-agreements --accept-source-agreements
        if errorlevel 1 goto :OPEN_RUST_SITE
        set "PATH=%USERPROFILE%\.cargo\bin;%PATH%"
        where cargo >nul 2>&1
        if errorlevel 1 (
            echo.
            echo Rust installed! Close this window and double-click BUILD_RUST_EXE.bat again.
            pause
            exit /b 0
        )
    ) else (
        goto :OPEN_RUST_SITE
    )
)

echo Found Rust toolchain:
cargo --version
echo.

where node >nul 2>&1
if not errorlevel 1 (
    if exist "node_modules" (
        echo [1/3] Syncing latest offline-game assets before embedding into Rust .exe...
        call npm run build:offline
        if errorlevel 1 (
            echo WARNING: npm run build:offline returned an error; using existing offline-game/ bundle.
        )
    ) else (
        echo [1/3] Using pre-compiled offline-game/ bundle (no Node install required!).
    )
) else (
    echo [1/3] Using pre-compiled offline-game/ bundle (Node.js not required!).
)

echo.
echo [2/3] Running zone6-core Rust unit tests...
cargo test --manifest-path rust-game\Cargo.toml -p zone6-core
if errorlevel 1 (
    echo ERROR: Rust core tests failed.
    pause
    exit /b 1
)

echo.
echo [3/3] Compiling optimized native Windows release .exe...
cargo build --release --manifest-path rust-game\Cargo.toml
if errorlevel 1 (
    echo.
    echo ERROR: Rust release build failed. Make sure Visual Studio C++ Build Tools are installed.
    pause
    exit /b 1
)

if not exist "release" mkdir "release"
copy /Y "rust-game\target\release\Zone6-ATL-Trenches.exe" "release\Zone6-ATL-Trenches-Rust.exe" >nul

echo.
echo ==============================================================
echo   SUCCESS! Your native Rust .exe is ready:
echo   %~dp0release\Zone6-ATL-Trenches-Rust.exe
echo ==============================================================
echo.
if exist "%~dp0release" explorer "%~dp0release"
pause
exit /b 0

:OPEN_RUST_SITE
echo.
echo Opening https://rustup.rs/ in your browser.
echo Install Rust, then double-click BUILD_RUST_EXE.bat again.
start "" "https://rustup.rs/"
echo.
pause
exit /b 1
