@echo off
setlocal EnableExtensions
title Zone 6: ATL Trenches - Portable EXE Builder
cd /d "%~dp0"

echo ==============================================================
echo   ZONE 6: ATL TRENCHES  -  Portable Windows .EXE Builder
echo ==============================================================
echo.

where node >nul 2>&1
if errorlevel 1 (
    echo Node.js is not installed on this PC yet.
    echo.
    echo TIP: To play IMMEDIATELY without installing anything, close this
    echo      window and double-click PLAY_GAME.bat instead!
    echo.
    where winget >nul 2>&1
    if not errorlevel 1 (
        echo To build a standalone single-file .EXE, Node.js LTS is needed once.
        choice /C YN /M "Install Node.js LTS automatically using Windows winget now"
        if errorlevel 2 goto :OPEN_NODE_SITE
        echo.
        echo Installing Node.js LTS via winget...
        winget install --id OpenJS.NodeJS.LTS -e --accept-package-agreements --accept-source-agreements
        if errorlevel 1 (
            echo.
            echo Automatic install did not complete. Opening nodejs.org instead...
            goto :OPEN_NODE_SITE
        )
        set "PATH=%ProgramFiles%\nodejs;%PATH%"
        where node >nul 2>&1
        if errorlevel 1 (
            echo.
            echo Node.js LTS was installed! Please close this window and
            echo double-click BUILD_PORTABLE_EXE.bat one more time to build the .exe.
            echo.
            pause
            exit /b 0
        )
    ) else (
        goto :OPEN_NODE_SITE
    )
)

echo Found Node.js:
node -v
echo.

if not exist "node_modules\.bin\electron-builder.cmd" (
    echo [1/2] Installing dependencies (first run takes 1-2 minutes)...
    call npm install
    if errorlevel 1 (
        echo.
        echo ERROR: npm install failed. Check your internet connection and try again.
        pause
        exit /b 1
    )
) else (
    echo [1/2] Dependencies already installed.
)

echo.
echo [2/2] Building single portable Windows .exe...
call npm run build:exe:portable
if errorlevel 1 (
    echo.
    echo ERROR: Portable EXE build failed. See error details above.
    pause
    exit /b 1
)

echo.
echo ==============================================================
echo   SUCCESS! Your portable .exe is ready in the "release" folder:
echo   %~dp0release\Zone6-ATL-Trenches-Portable-1.0.0.exe
echo ==============================================================
echo.
if exist "%~dp0release" explorer "%~dp0release"
pause
exit /b 0

:OPEN_NODE_SITE
echo.
echo Opening https://nodejs.org/ in your browser.
echo Download and install the "LTS" version, then double-click BUILD_PORTABLE_EXE.bat again.
start "" "https://nodejs.org/"
echo.
pause
exit /b 1
