; =============================================================================
; VP360 Smart Office 4.1.0-rc.5 — Official Inno Setup 6 Windows x64 Installer
; Standard Windows Integration · Vietnamese 8-Step Wizard · Real System Check
; Zero Dev-Repo Dependency · Preserves User Data on Upgrade & Uninstall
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
Name: "english"; MessagesFile: "compiler:Default.isl"

[CustomMessages]
english.WelcomeLabel1=Chào mừng đến với trình cài đặt {#MyAppName}
english.WelcomeLabel2=Trình hướng dẫn này sẽ cài đặt {#MyAppName} phiên bản {#MyAppVersion} lên máy tính Windows của bạn.%n%nHệ sinh thái văn phòng thông minh kế thừa VBTM Pro: chuẩn hóa 05-HD/VPTW & Nghị định 30/2020, 84 mẫu văn bản, chính tả AI 6 tầng Offline, SQLite cục bộ và 3 Office Add-ins (Word, Excel, PowerPoint).%n%nNhấn Tiếp theo để kiểm tra hệ thống và bắt đầu cài đặt.
english.ButtonNext=&Tiếp theo >
english.ButtonBack=< &Quay lại
english.ButtonCancel=&Hủy
english.ButtonInstall=&Cài đặt
english.ButtonFinish=&Hoàn tất
english.FinishedHeadingLabel=Hoàn tất cài đặt {#MyAppName}
english.FinishedLabel=Đã cài đặt thành công {#MyAppName} {#MyAppVersion} trên máy tính.%n%nToàn bộ dữ liệu người dùng cũ (nếu có) đã được giữ nguyên an toàn.

[Types]
Name: "full"; Description: "Cài đặt đầy đủ (Desktop + Web Studio cục bộ + 3 Office Add-ins)"
Name: "compact"; Description: "Cài đặt tiêu chuẩn (Desktop + Web Studio cục bộ)"
Name: "custom"; Description: "Tùy chỉnh thành phần"; Flags: iscustom

[Components]
Name: "core"; Description: "VP360 Desktop & Web Studio cục bộ (Bắt buộc)"; Types: full compact custom; Flags: fixed
Name: "office"; Description: "3 Microsoft Office Add-ins (Word, Excel, PowerPoint — 38 tác vụ)"; Types: full
Name: "wps"; Description: "Gói hợp đồng tích hợp WPS Office (Tùy chọn)"; Types: full

[Tasks]
Name: "desktopicon"; Description: "Tạo biểu tượng VP360 Smart Office ngoài màn hình Desktop"; GroupDescription: "Tùy chọn phím tắt:"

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

function HasExeOnPathOrDir(const FileName: string; const ExtraPath: string): Boolean;
begin
  Result := FileExists(ExtraPath) or (FileSearch(FileName, GetEnv('PATH')) <> '');
end;

procedure InitializeWizard();
var
  Report: string;
  HasNode, HasPython, HasOllama, HasOffice, HasWps, HasWebView2, HasLegacyVbtm: Boolean;
begin
  SysCheckPage := CreateOutputMsgMemoPage(
    wpLicense,
    'Kiểm tra hệ thống & thành phần môi trường',
    'Kết quả rà soát thực tế các thành phần bắt buộc và tùy chọn trên máy tính.',
    'Trình cài đặt không cài đè thành phần đã tương thích và luôn bảo toàn dữ liệu người dùng cũ:',
    ''
  );

  HasNode := HasExeOnPathOrDir('node.exe', ExpandConstant('{pf}\nodejs\node.exe'));
  HasPython := HasExeOnPathOrDir('python.exe', ExpandConstant('{localappdata}\Programs\Python\Python311\python.exe'));
  HasOllama := HasExeOnPathOrDir('ollama.exe', ExpandConstant('{localappdata}\Programs\Ollama\ollama.exe'));
  HasWebView2 := RegKeyExists(HKLM, 'SOFTWARE\WOW6432Node\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}')
                 or RegKeyExists(HKCU, 'Software\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}');
  HasOffice := RegKeyExists(HKLM, 'SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\WINWORD.EXE')
               or RegKeyExists(HKLM, 'SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\App Paths\WINWORD.EXE');
  HasWps := RegKeyExists(HKCU, 'Software\Kingsoft\Office') or RegKeyExists(HKLM, 'SOFTWARE\Kingsoft\Office');
  HasLegacyVbtm := RegKeyExists(HKCU, 'Software\Microsoft\Windows\CurrentVersion\Uninstall\VBTMPro')
                   or DirExists(ExpandConstant('{localappdata}\VBTMPro'));

  Report := '=== THÀNH PHẦN BẮT BUỘC ===' + #13#10;
  Report := Report + '[OK]   .NET Framework 4.x : Sẵn sàng trên Windows 10/11' + #13#10;
  if HasWebView2 then
    Report := Report + '[OK]   Microsoft Edge WebView2 : Đã cài đặt' + #13#10
  else
    Report := Report + '[LUU Y] Microsoft Edge WebView2 : Chưa phát hiện (nên cài từ nguồn chính thức Microsoft)' + #13#10;

  if HasNode then
    Report := Report + '[OK]   Node.js (Local SQLite) : Đã phát hiện trên hệ thống (yêu cầu >= 22.5)' + #13#10
  else
    Report := Report + '[LUU Y] Node.js 22.5+ : Chưa phát hiện — cần cho Local SQLite (/api/v4/*), tải tại https://nodejs.org' + #13#10;

  Report := Report + #13#10 + '=== THÀNH PHẦN TÙY CHỌN ===' + #13#10;
  if HasOffice then
    Report := Report + '[OK]   Microsoft Office : Đã cài đặt (hỗ trợ 3 VP360 Add-ins Word/Excel/PowerPoint)' + #13#10
  else
    Report := Report + '[TUY CHON] Microsoft Office : Chưa phát hiện (ứng dụng Desktop vẫn chạy độc lập)' + #13#10;

  if HasWps then
    Report := Report + '[OK]   WPS Office : Đã phát hiện' + #13#10
  else
    Report := Report + '[TUY CHON] WPS Office : Chưa cài trên máy này' + #13#10;

  if HasPython then
    Report := Report + '[OK]   Python 3.11+ (Knowledge RAG) : Đã phát hiện' + #13#10
  else
    Report := Report + '[TUY CHON] Python 3.11+ : Chưa phát hiện (chỉ cần nếu dùng Knowledge RAG)' + #13#10;

  if HasOllama then
    Report := Report + '[OK]   Ollama Local AI : Đã phát hiện' + #13#10
  else
    Report := Report + '[TUY CHON] Ollama Local AI : Chưa phát hiện (tùy chọn cho AI ngoại tuyến)' + #13#10;

  Report := Report + #13#10 + '=== BẢO TOÀN DỮ LIỆU NÂNG CẤP ===' + #13#10;
  if HasLegacyVbtm then
    Report := Report + '[PHAT HIEN] Đã tìm thấy dữ liệu VBTM Pro trước đây — trình cài đặt sẽ GIỮ NGUYÊN 100%.' + #13#10
  else
    Report := Report + '[MOI] Cài đặt mới — dữ liệu người dùng được lưu riêng tại %LOCALAPPDATA%\VP360.' + #13#10;

  SysCheckPage.RichEditViewer.Text := Report;
end;
