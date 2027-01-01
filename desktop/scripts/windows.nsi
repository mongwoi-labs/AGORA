Unicode true
!include "MUI2.nsh"
!include "x64.nsh"
Name "AGORA 2.5 Desktop"
OutFile "..\out\AGORA-2.5.0-Windows-x64-Setup.exe"
RequestExecutionLevel user
InstallDir "$LOCALAPPDATA\Programs\Mongwoi Labs\AGORA"
SetCompressor /SOLID zlib
ManifestDPIAware true
VIProductVersion "2.5.0.0"
VIAddVersionKey "ProductName" "AGORA"
VIAddVersionKey "CompanyName" "Mongwoi Labs"
VIAddVersionKey "FileDescription" "AGORA Desktop Setup"
VIAddVersionKey "FileVersion" "2.5.0.0"
VIAddVersionKey "ProductVersion" "2.5.0.0"
VIAddVersionKey "LegalCopyright" "Copyright 2026 Mongwoi Labs"
!define MUI_ICON "..\artwork\agora.ico"
!define MUI_UNICON "..\artwork\agora.ico"
!define MUI_ABORTWARNING
!define MUI_WELCOMEPAGE_TITLE "Install AGORA Desktop"
!define MUI_WELCOMEPAGE_TEXT "AGORA brings your local workspace and AI providers into one window.$\r$\n$\r$\nThis app includes its own runtime and installs for your Windows account. Close any existing AGORA window before continuing.$\r$\n$\r$\nModel files are optional and separate. External AI services use their own accounts."
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_RUN "$INSTDIR\AGORA.exe"
!define MUI_FINISHPAGE_RUN_TEXT "Open AGORA"
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"
Function .onInit
  ${IfNot} ${RunningX64}
    MessageBox MB_ICONSTOP "AGORA requires a 64-bit version of Windows."
    Abort
  ${EndIf}
FunctionEnd
Section "Install AGORA"
  SetShellVarContext current
  SetRegView 64
  SetOutPath "$INSTDIR"
  IfFileExists "$INSTDIR\AGORA.exe" 0 continueInstall
  checkExisting:
  ClearErrors
  FileOpen $0 "$INSTDIR\AGORA.exe" a
  IfErrors appLocked
  FileClose $0
  Goto continueInstall
  appLocked:
  MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "AGORA may still be open. Close all AGORA windows before updating, then choose Retry." /SD IDCANCEL IDRETRY checkExisting
  Abort
  continueInstall:
  SetOverwrite on
  File /r "..\out\AGORA-win32-x64\*"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateShortcut "$SMPROGRAMS\AGORA.lnk" "$INSTDIR\AGORA.exe"
  CreateShortcut "$SMPROGRAMS\AGORA (compatibility mode).lnk" "$INSTDIR\AGORA.exe" "--agora-compatibility"
  CreateShortcut "$DESKTOP\AGORA.lnk" "$INSTDIR\AGORA.exe"
  !define KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\MongwoiLabs.AGORA"
  WriteRegStr HKCU "${KEY}" "DisplayName" "AGORA Desktop"
  WriteRegStr HKCU "${KEY}" "Publisher" "Mongwoi Labs"
  WriteRegStr HKCU "${KEY}" "DisplayVersion" "2.5.0"
  WriteRegStr HKCU "${KEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${KEY}" "DisplayIcon" "$INSTDIR\AGORA.exe"
  WriteRegStr HKCU "${KEY}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegDWORD HKCU "${KEY}" "NoModify" 1
  WriteRegDWORD HKCU "${KEY}" "NoRepair" 1
SectionEnd
Section "Uninstall"
  SetShellVarContext current
  SetRegView 64
  Delete "$SMPROGRAMS\AGORA.lnk"
  Delete "$SMPROGRAMS\AGORA (compatibility mode).lnk"
  Delete "$DESKTOP\AGORA.lnk"
  !include "uninstall.nsh"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
  DeleteRegKey HKCU "${KEY}"
SectionEnd
