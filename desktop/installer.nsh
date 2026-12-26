; Finish page: PLAyForge does not open by itself. The user chooses.
!macro customFinishPage
  Function StartApp
    ${if} ${isUpdated}
      StrCpy $1 "--updated"
    ${else}
      StrCpy $1 ""
    ${endif}
    ${StdUtils.ExecShellAsUser} $0 "$launchLink" "open" "$1"
  FunctionEnd
  !define MUI_FINISHPAGE_TITLE "PLAyForge is installed"
  !define MUI_FINISHPAGE_TEXT "The first start takes a little longer while PLAyForge sets itself up. Wait for its loading window before using it.$\r$\n$\r$\nClick Close to finish."
  !define MUI_FINISHPAGE_RUN
  !define MUI_FINISHPAGE_RUN_TEXT "Start PLAyForge when I close the installer"
  !define MUI_FINISHPAGE_RUN_FUNCTION "StartApp"
  !insertmacro MUI_PAGE_FINISH
!macroend
