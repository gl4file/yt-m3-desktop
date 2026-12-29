; YT Mod M3 — Material You installer theme (loaded before MUI pages).
; Dark tonal surfaces, accent primary action, flat Material buttons.

!define MUI_BGCOLOR "0C1424"
!define MUI_TEXTCOLOR "C3DAFD"
!define MUI_DIRECTORYPAGE_BGCOLOR "1A2438"
!define MUI_DIRECTORYPAGE_TEXTCOLOR "E6EFFC"
!define MUI_FINISHPAGE_LINK_COLOR "A8C7FA"
!define MUI_BRANDING_TEXTCOLOR "8FAED6"
!define MUI_PAGE_FUNCTION_GUIINIT m3.GUIInit
!define MUI_CUSTOMFUNCTION_GUIINIT m3.GUIInit

!macro customHeader
Var /GLOBAL m3.hwnd
Var /GLOBAL m3.cls
Var /GLOBAL m3.id

Function m3.StyleChild
  ; EnumChildWindows callback: arguments on the stack in reverse order
  Pop $9 ; lParam
  Pop $m3.hwnd ; hWnd
  System::Call 'user32::GetClassName(i $m3.hwnd, t .$m3.cls, i 128)'
  System::Call 'user32::GetDlgCtrlID(i $m3.hwnd) i .$m3.id'

  ${If} $m3.cls == "Button"
    System::Call 'uxtheme::SetWindowTheme(i $m3.hwnd, w "", w "")'
    ${If} $m3.id == 1
      SetCtlColors $m3.hwnd "0D1726" "A8C7FA"
    ${Else}
      SetCtlColors $m3.hwnd "C3DAFD" "1A2438"
    ${EndIf}
  ${ElseIf} $m3.cls == "Edit"
    SetCtlColors $m3.hwnd "E6EFFC" "1A2438"
  ${ElseIf} $m3.cls == "Static"
    SetCtlColors $m3.hwnd "C3DAFD" "0C1424"
  ${EndIf}

  Push 1 ; continue enumeration
FunctionEnd

Function m3.GUIInit
  SetCtlColors $HWNDPARENT "${MUI_TEXTCOLOR}" "${MUI_BGCOLOR}"

  ; Primary (Next/Install/Finish) action in accent, secondary actions tonal
  GetDlgItem $0 $HWNDPARENT 1
  ${If} $0 != 0
    System::Call 'uxtheme::SetWindowTheme(i $0, w "", w "")'
    SetCtlColors $0 "0D1726" "A8C7FA"
  ${EndIf}
  GetDlgItem $0 $HWNDPARENT 2
  ${If} $0 != 0
    System::Call 'uxtheme::SetWindowTheme(i $0, w "", w "")'
    SetCtlColors $0 "C3DAFD" "1A2438"
  ${EndIf}
  GetDlgItem $0 $HWNDPARENT 3
  ${If} $0 != 0
    System::Call 'uxtheme::SetWindowTheme(i $0, w "", w "")'
    SetCtlColors $0 "C3DAFD" "1A2438"
  ${EndIf}

  GetFunctionAddress $0 m3.StyleChild
  System::Call 'user32::EnumChildWindows(i $HWNDPARENT, i $0, i 0)'
FunctionEnd
!macroend
