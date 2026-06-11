; NSIS custom installer script for AgentAPI QBD Connector
; Place custom NSIS logic here (optional — electron-builder handles the basics)

!macro customInstall
  ; Register the Windows service after install
  ExecWait '"$INSTDIR\node.exe" "$INSTDIR\resources\app\dist\cli.js" install'
!macroend

!macro customUnInstall
  ; Stop and remove the Windows service before uninstall
  ExecWait '"$INSTDIR\node.exe" "$INSTDIR\resources\app\dist\cli.js" uninstall'
!macroend
