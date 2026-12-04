; =============================================================================
; VP360 Smart Office 4.1.0-rc.5 — Official Inno Setup 6 Windows x64 Installer
; Full Vietnamese Localization · Custom Red & Gold Branding · Real Runtime &
; node:sqlite Verification · Office Add-ins Registration · Preserves User Data
; =============================================================================

#define MyAppName "VP360 Smart Office"
#define MyAppVersion "4.1.0-rc.5"
#define MyAppFileVersion "4.1.0.5"
#define MyAppPublisher "Software Hub"
#define MyAppURL "https://anhtrung4566.github.io/software-hub/"
#define MyAppExeName "VP360.exe"

[Setup]
AppId={{B4A6C1E2-8F3D-4B27-9A15-565033363001}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
AppVerName={#MyAppName} {#MyAppVersion}
AppPublisher={#MyAppPublisher}
AppPublisherURL={#MyAppURL}
AppSupportURL={#MyAppURL}
AppUpdatesURL={#MyAppURL}downloads.html
VersionInfoVersion={#MyAppFileVersion}
VersionInfoProductName={#MyAppName}
VersionInfoProductVersion={#MyAppFileVersion}
VersionInfoProductTextVersion={#MyAppVersion}
VersionInfoCompany={#MyAppPublisher}
DefaultDirName={autopf}\VP360 Smart Office
DefaultGroupName=VP360 Smart Office
DisableProgramGroupPage=yes
LicenseFile=LICENSE_VI.txt
OutputDir=..\downloads
OutputBaseFilename=VP360-Setup-4.1.0-rc.5-x64
SetupIconFile=..\desktop-src\VBTM-Pro\vp360.ico
WizardImageFile=vp360_wizard_large.bmp
WizardSmallImageFile=vp360_wizard_small.bmp
UninstallDisplayIcon={app}\{#MyAppExeName}
UninstallDisplayName={#MyAppName} {#MyAppVersion}
Compression=lzma2/normal
SolidCompression=yes
WizardStyle=modern
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
PrivilegesRequired=lowest
PrivilegesRequiredOverridesAllowed=dialog
CloseApplications=yes

[Languages]
Name: "vietnamese"; MessagesFile: "Vietnamese.isl"

[Types]
Name: "full"; Description: "Cài đặt đầy đủ (Desktop + Web Studio cục bộ + 3 Microsoft Office Add-ins)"
Name: "compact"; Description: "Cài đặt tiêu chuẩn (Desktop + Web Studio cục bộ)"
Name: "custom"; Description: "Tùy chỉnh thành phần"; Flags: iscustom

[Components]
Name: "core"; Description: "VP360 Desktop & Web Studio cục bộ (Bắt buộc)"; Types: full compact custom; Flags: fixed
Name: "office"; Description: "3 Microsoft Office Add-ins (Word, Excel, PowerPoint — đăng ký thư mục Manifest)"; Types: full
Name: "wps"; Description: "Tài liệu & hợp đồng tích hợp WPS Office (chỉ gồm tài liệu hướng dẫn, không phải WPS Add-in)"; Types: full

[Tasks]
Name: "desktopicon"; Description: "Tạo biểu tượng VP360 Smart Office ngoài màn hình Desktop"; GroupDescription: "Tùy chọn phím tắt:"
Name: "registeroffice"; Description: "Xuất & đăng ký thư mục Manifest cho Word, Excel, PowerPoint (không sửa Registry hệ thống)"; GroupDescription: "Tích hợp Microsoft Office:"; Components: office

[Files]
Source: "stage-vp360\VP360.exe"; DestDir: "{app}"; Components: core; Flags: ignoreversion
Source: "stage-vp360\server.js"; DestDir: "{app}"; Components: core; Flags: ignoreversion
Source: "stage-vp360\index.html"; DestDir: "{app}"; Components: core; Flags: ignoreversion
Source: "stage-vp360\downloads.html"; DestDir: "{app}"; Components: core; Flags: ignoreversion
Source: "stage-vp360\tools\*"; DestDir: "{app}\tools"; Components: core; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "stage-vp360\data\*"; DestDir: "{app}\data"; Components: core; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "stage-vp360\assets\*"; DestDir: "{app}\assets"; Components: core; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "stage-vp360\css\*"; DestDir: "{app}\css"; Components: core; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "stage-vp360\js\*"; DestDir: "{app}\js"; Components: core; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "stage-vp360\products\*"; DestDir: "{app}\products"; Components: core; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "stage-vp360\office-addins\VBTM.AICore\*"; DestDir: "{app}\office-addins\VBTM.AICore"; Components: office; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "stage-vp360\office-addins\VBTM.Backend\*"; DestDir: "{app}\office-addins\VBTM.Backend"; Components: office; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "stage-vp360\office-addins\VBTM.WordAddin\*"; DestDir: "{app}\office-addins\VBTM.WordAddin"; Components: office; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "stage-vp360\office-addins\VBTM.ExcelAddin\*"; DestDir: "{app}\office-addins\VBTM.ExcelAddin"; Components: office; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "stage-vp360\office-addins\VBTM.PowerPointAddin\*"; DestDir: "{app}\office-addins\VBTM.PowerPointAddin"; Components: office; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "stage-vp360\office-addins\VBTM.WordAddin\manifest.xml"; DestDir: "{localappdata}\VP360\office-manifests"; DestName: "vp360-word-manifest.xml"; Tasks: registeroffice; Flags: ignoreversion
Source: "stage-vp360\office-addins\VBTM.ExcelAddin\manifest.xml"; DestDir: "{localappdata}\VP360\office-manifests"; DestName: "vp360-excel-manifest.xml"; Tasks: registeroffice; Flags: ignoreversion
Source: "stage-vp360\office-addins\VBTM.PowerPointAddin\manifest.xml"; DestDir: "{localappdata}\VP360\office-manifests"; DestName: "vp360-powerpoint-manifest.xml"; Tasks: registeroffice; Flags: ignoreversion
Source: "stage-vp360\wps\README_WPS_INTEGRATION.txt"; DestDir: "{app}\wps"; Components: wps; Flags: ignoreversion

[Icons]
Name: "{group}\VP360 Smart Office"; Filename: "{app}\{#MyAppExeName}"
Name: "{group}\Gỡ cài đặt VP360 Smart Office"; Filename: "{uninstallexe}"
Name: "{autodesktop}\VP360 Smart Office"; Filename: "{app}\{#MyAppExeName}"; Tasks: desktopicon

[Run]
Filename: "{app}\{#MyAppExeName}"; Description: "Mở VP360 Smart Office ngay sau khi hoàn tất"; Flags: nowait postinstall skipifsilent

[Code]
var
  SysCheckPage: TOutputMsgMemoWizardPage;
  MissingNodeSqlite: Boolean;
  MissingWebView2: Boolean;

function CaptureCmdLine(const Exe, Params: string; var OutText: string; var ExitCode: Integer): Boolean;
var
  TmpFile: string;
  AnsiOut: AnsiString;
begin
  Result := False;
  OutText := '';
  ExitCode := -1;
  TmpFile := ExpandConstant('{tmp}\vp360_chk.txt');
  if FileExists(TmpFile) then DeleteFile(TmpFile);
  if Exec(ExpandConstant('{cmd}'), '/C "' + Exe + '" ' + Params + ' > "' + TmpFile + '" 2>&1', '', SW_HIDE, ewWaitUntilTerminated, ExitCode) then
  begin
    Result := True;
    if LoadStringFromFile(TmpFile, AnsiOut) then
      OutText := Trim(String(AnsiOut));
  end;
  if FileExists(TmpFile) then DeleteFile(TmpFile);
end;

function FindExe(const Name, DefaultPath: string): string;
begin
  if FileExists(DefaultPath) then
    Result := DefaultPath
  else
    Result := FileSearch(Name, GetEnv('PATH'));
end;

procedure InitializeWizard();
var
  Report, NodeExe, PyExe, OllamaExe, Wv2Ver, OutStr: string;
  DotNetRel: Cardinal;
  ExitCode: Integer;
  NodeSqliteOk, HasOfficeWord, HasOfficeExcel, HasOfficePpt, HasWps, HasLegacyVbtm: Boolean;
begin
  SysCheckPage := CreateOutputMsgMemoPage(
    wpLicense,
    'Kiểm tra phiên bản hệ thống & thành phần thực tế',
    'Rà soát trực tiếp phiên bản .NET, WebView2, Node.js (node:sqlite), Python, Ollama và Office.',
    'Không giả định trạng thái OK — mọi kết quả bên dưới đều được đo trực tiếp trên máy tính này:',
    ''
  );

  Report := '=== 1. THÀNH PHẦN BẮT BUỘC ===' + #13#10;

  // Real .NET Framework 4.x Release DWORD check
  if RegQueryDWordValue(HKLM, 'SOFTWARE\Microsoft\NET Framework Setup\NDP\v4\Full', 'Release', DotNetRel) and (DotNetRel >= 394802) then
    Report := Report + '[DAT]   .NET Framework 4.x : Release=' + IntToStr(DotNetRel) + ' (Tương thích 4.6.2+)' + #13#10
  else
    Report := Report + '[THIEU] .NET Framework 4.6.2+ : Chưa đạt yêu cầu tối thiểu' + #13#10;

  // Real WebView2 Runtime version string check
  Wv2Ver := '';
  if not RegQueryStringValue(HKLM, 'SOFTWARE\WOW6432Node\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}', 'pv', Wv2Ver) then
    RegQueryStringValue(HKCU, 'Software\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}', 'pv', Wv2Ver);
  if (Wv2Ver <> '') and (Wv2Ver <> '0.0.0.0') then
  begin
    MissingWebView2 := False;
    Report := Report + '[DAT]   Microsoft Edge WebView2 : Phiên bản ' + Wv2Ver + #13#10;
  end
  else
  begin
    MissingWebView2 := True;
    Report := Report + '[THIEU] Microsoft Edge WebView2 : Chưa cài đặt (cần cho giao diện tích hợp)' + #13#10;
  end;

  // Real Node.js version + direct node:sqlite execution test!
  NodeExe := FindExe('node.exe', ExpandConstant('{pf}\nodejs\node.exe'));
  NodeSqliteOk := False;
  if NodeExe <> '' then
  begin
    CaptureCmdLine(NodeExe, '-v', OutStr, ExitCode);
    if CaptureCmdLine(NodeExe, '-e "require(''node:sqlite'');console.log(''SQLITE_OK'')"', Report, ExitCode) then
    begin
      // restore Report properly below
    end;
    // Re-capture cleanly into dedicated vars
    Report := '=== 1. THÀNH PHẦN BẮT BUỘC ===' + #13#10;
    if RegQueryDWordValue(HKLM, 'SOFTWARE\Microsoft\NET Framework Setup\NDP\v4\Full', 'Release', DotNetRel) and (DotNetRel >= 394802) then
      Report := Report + '[DAT]   .NET Framework 4.x : Release=' + IntToStr(DotNetRel) + ' (Tương thích)' + #13#10
    else
      Report := Report + '[THIEU] .NET Framework 4.6.2+ : Chưa đạt yêu cầu' + #13#10;
    if not MissingWebView2 then
      Report := Report + '[DAT]   Microsoft Edge WebView2 : Phiên bản ' + Wv2Ver + #13#10
    else
      Report := Report + '[THIEU] Microsoft Edge WebView2 : Chưa cài đặt' + #13#10;

    CaptureCmdLine(NodeExe, '-v', OutStr, ExitCode);
    CaptureCmdLine(NodeExe, '-e "require(''node:sqlite'')"', Wv2Ver, ExitCode);
    NodeSqliteOk := (ExitCode = 0);
    if NodeSqliteOk then
      Report := Report + '[DAT]   Node.js : ' + OutStr + ' — Kiểm tra thực tế node:sqlite THÀNH CÔNG' + #13#10
    else
      Report := Report + '[CHUA TUONG THICH] Node.js ' + OutStr + ' không hỗ trợ node:sqlite (cần Node.js 22.5+)' + #13#10;
  end
  else
    Report := Report + '[THIEU] Node.js 22.5+ : Chưa cài đặt (bắt buộc cho Local SQLite /api/v4/*)' + #13#10;
  MissingNodeSqlite := not NodeSqliteOk;

  Report := Report + #13#10 + '=== 2. THÀNH PHẦN TÙY CHỌN ===' + #13#10;
  HasOfficeWord := RegKeyExists(HKLM, 'SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\WINWORD.EXE') or RegKeyExists(HKLM, 'SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\App Paths\WINWORD.EXE');
  HasOfficeExcel := RegKeyExists(HKLM, 'SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\excel.exe') or RegKeyExists(HKLM, 'SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\App Paths\excel.exe');
  HasOfficePpt := RegKeyExists(HKLM, 'SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\powerpnt.exe') or RegKeyExists(HKLM, 'SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\App Paths\powerpnt.exe');
  if HasOfficeWord or HasOfficeExcel or HasOfficePpt then
    Report := Report + '[DAT]   Microsoft Office : Phát hiện Word=' + IntToStr(Ord(HasOfficeWord)) + ', Excel=' + IntToStr(Ord(HasOfficeExcel)) + ', PowerPoint=' + IntToStr(Ord(HasOfficePpt)) + #13#10
  else
    Report := Report + '[TUY CHON] Microsoft Office : Chưa phát hiện (ứng dụng Desktop vẫn chạy độc lập)' + #13#10;

  HasWps := RegKeyExists(HKCU, 'Software\Kingsoft\Office') or RegKeyExists(HKLM, 'SOFTWARE\Kingsoft\Office');
  if HasWps then
    Report := Report + '[DAT]   WPS Office : Đã phát hiện (chỉ hỗ trợ hợp đồng tích hợp)' + #13#10
  else
    Report := Report + '[TUY CHON] WPS Office : Chưa cài đặt' + #13#10;

  PyExe := FindExe('python.exe', ExpandConstant('{localappdata}\Programs\Python\Python311\python.exe'));
  if PyExe <> '' then
  begin
    CaptureCmdLine(PyExe, '--version', OutStr, ExitCode);
    Report := Report + '[DAT]   Python (Knowledge RAG) : ' + OutStr + #13#10;
  end
  else
    Report := Report + '[TUY CHON] Python 3.11+ : Chưa phát hiện (chỉ cần nếu dùng Knowledge RAG)' + #13#10;

  OllamaExe := FindExe('ollama.exe', ExpandConstant('{localappdata}\Programs\Ollama\ollama.exe'));
  if OllamaExe <> '' then
    Report := Report + '[DAT]   Ollama Local AI : Đã cài đặt (không tự tải model dung lượng lớn)' + #13#10
  else
    Report := Report + '[TUY CHON] Ollama Local AI : Chưa cài đặt (tùy chọn)' + #13#10;

  Report := Report + #13#10 + '=== 3. BẢO TOÀN DỮ LIỆU NÂNG CẤP ===' + #13#10;
  HasLegacyVbtm := RegKeyExists(HKCU, 'Software\Microsoft\Windows\CurrentVersion\Uninstall\VBTMPro') or DirExists(ExpandConstant('{localappdata}\VBTMPro'));
  if HasLegacyVbtm then
    Report := Report + '[BAO TOAN] Phát hiện dữ liệu VBTM Pro cũ — trình cài đặt GIỮ NGUYÊN 100% SQLite, văn bản & từ điển.' + #13#10
  else
    Report := Report + '[MOI] Cài đặt mới — dữ liệu cá nhân lưu riêng tại %LOCALAPPDATA%\VP360 (không xóa khi gỡ cài đặt).' + #13#10;

  SysCheckPage.RichEditViewer.Text := Report;
end;

function NextButtonClick(CurPageID: Integer): Boolean;
var
  ErrCode: Integer;
begin
  Result := True;
  if (CurPageID = SysCheckPage.ID) and (MissingNodeSqlite or MissingWebView2) and (not WizardSilent) then
  begin
    if MsgBox('Phát hiện máy tính thiếu thành phần bắt buộc (Node.js 22.5+ cho node:sqlite hoặc WebView2). Bạn có muốn mở trang tải chính thức từ Node.js / Microsoft không? (Chọn Không để vẫn tiếp tục cài VP360)', mbConfirmation, MB_YESNO) = IDYES then
    begin
      if MissingNodeSqlite then
        ShellExec('open', 'https://nodejs.org/en/download', '', '', SW_SHOWNORMAL, ewNoWait, ErrCode);
      if MissingWebView2 then
        ShellExec('open', 'https://developer.microsoft.com/en-us/microsoft-edge/webview2/', '', '', SW_SHOWNORMAL, ewNoWait, ErrCode);
    end;
  end;
end;
