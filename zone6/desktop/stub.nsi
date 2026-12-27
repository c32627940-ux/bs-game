; Small launcher for sending the game in pieces: joins data\game-N.bin back into the full exe the first time.
Target amd64-unicode
!define NAME "Zone 6 ATL Trenches"
Name "${NAME}"
Caption "Zone 6: ATL Trenches"
OutFile "${OUT}"
Icon "icon.ico"
RequestExecutionLevel user
SilentInstall silent
VIProductVersion "${VER}.0"
VIAddVersionKey "ProductName" "${NAME}"
VIAddVersionKey "FileDescription" "${NAME}"
VIAddVersionKey "FileVersion" "${VER}"
VIAddVersionKey "LegalCopyright" " "

Section
  StrCpy $INSTDIR "$LOCALAPPDATA\Zone6ATL"
  CreateDirectory "$INSTDIR\voices"
  IfFileExists "$EXEDIR\..\zone6-voices.mp3" 0 +2
  CopyFiles /SILENT "$EXEDIR\..\zone6-voices.mp3" "$INSTDIR\voices\zone6-voices.mp3"
  IfFileExists "$EXEDIR\zone6-voices.mp3" 0 +2
  CopyFiles /SILENT "$EXEDIR\zone6-voices.mp3" "$INSTDIR\voices\zone6-voices.mp3"
  ClearErrors
  FileOpen $0 "$INSTDIR\build.txt" r
  IfErrors join
  FileRead $0 $1
  FileClose $0
  StrCmp $1 "${BUILD}" 0 join
  IfFileExists "$INSTDIR\game\${NAME}.exe" 0 join
  Exec '"$INSTDIR\game\${NAME}.exe"'
  Quit
join:
  InitPluginsDir
  StrCpy $2 "$PLUGINSDIR\full.exe"
  nsExec::Exec 'cmd /c copy /b /y ${PARTS} "$2"'
  Pop $3
  StrCpy $4 0
  ClearErrors
  FileOpen $0 $2 r
  IfErrors bad
  FileSeek $0 0 END $4
  FileClose $0
  IntCmp $4 ${SIZE} good
bad:
  MessageBox MB_OK|MB_ICONEXCLAMATION "Some of the game's files are missing. Keep this file together with its data folder and try again."
  Quit
good:
  ExecWait '"$2"'
SectionEnd
