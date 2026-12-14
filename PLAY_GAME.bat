@echo off
setlocal
title Zone 6: ATL Trenches

powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0launcher\launch.ps1"
if errorlevel 1 (
    echo.
    echo Failed to start Zone 6: ATL Trenches.
    echo Make sure you extracted the full ZIP file before double-clicking PLAY_GAME.bat.
    echo.
    pause
)
endlocal
