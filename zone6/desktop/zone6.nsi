; One exe: the first run unpacks the game to the user's own app folder, later runs start it straight away.
Target amd64-unicode
!ifndef FAST
SetCompressor /SOLID lzma
SetCompressorDictSize 64
!endif
!define NAME "Zone 6 ATL Trenches"
!define KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\Zone6ATL"
Name "${NAME}"
Caption "Zone 6: ATL Trenches"
OutFile "${OUT}"
Icon "icon.ico"
UninstallIcon "icon.ico"
RequestExecutionLevel user
InstallDir "$LOCALAPPDATA\Zone6ATL"
AutoCloseWindow true
ShowInstDetails nevershow
BrandingText " "
SubCaption 3 " - getting the game ready (first run only)"
VIProductVersion "${VER}.0"
VIAddVersionKey "ProductName" "${NAME}"
VIAddVersionKey "FileDescription" "${NAME}"
VIAddVersionKey "FileVersion" "${VER}"
VIAddVersionKey "LegalCopyright" " "
Page instfiles
UninstPage uninstConfirm
UninstPage instfiles

!macro Voices
  IfFileExists "$EXEDIR\zone6-voices.mp3" 0 +3
  CreateDirectory "$INSTDIR\voices"
  CopyFiles /SILENT "$EXEDIR\zone6-voices.mp3" "$INSTDIR\voices\zone6-voices.mp3"
!macroend

Function .onInit
  StrCpy $INSTDIR "$LOCALAPPDATA\Zone6ATL"
  ClearErrors
  FileOpen $0 "$INSTDIR\build.txt" r
  IfErrors done
  FileRead $0 $1
  FileClose $0
  StrCmp $1 "${BUILD}" 0 done
  IfFileExists "$INSTDIR\game\${NAME}.exe" 0 done
  !insertmacro Voices
  Exec '"$INSTDIR\game\${NAME}.exe"'
  Quit
done:
FunctionEnd

Section
  Delete "$INSTDIR\build.txt"
  RMDir /r "$INSTDIR\game"
  SetOutPath "$INSTDIR\game"
  File /r "${SRC}/*"
  WriteUninstaller "$INSTDIR\uninstall.exe"
  WriteRegStr HKCU "${KEY}" "DisplayName" "${NAME}"
  WriteRegStr HKCU "${KEY}" "DisplayIcon" "$INSTDIR\game\${NAME}.exe"
  WriteRegStr HKCU "${KEY}" "UninstallString" '"$INSTDIR\uninstall.exe"'
  WriteRegDWORD HKCU "${KEY}" "NoModify" 1
  WriteRegDWORD HKCU "${KEY}" "NoRepair" 1
  FileOpen $0 "$INSTDIR\build.txt" w
  FileWrite $0 "${BUILD}"
  FileClose $0
  !insertmacro Voices
  Exec '"$INSTDIR\game\${NAME}.exe"'
SectionEnd

Section "Uninstall"
  Delete "$INSTDIR\build.txt"
  RMDir /r "$INSTDIR\game"
  RMDir /r "$INSTDIR\voices"
  Delete "$INSTDIR\uninstall.exe"
  SetOutPath "$TEMP"
  RMDir "$INSTDIR"
  DeleteRegKey HKCU "${KEY}"
SectionEnd
