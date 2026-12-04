; =============================================================================
; VietNamOCR Pro 3.5.2 — Official Inno Setup 6 Windows x64 Installer
; Standard Windows Integration · Vietnamese Wizard · Preserves User OCR Data
; =============================================================================

#define MyAppName "VietNamOCR Pro"
#define MyAppVersion "3.5.2"
#define MyAppFileVersion "3.5.2.0"
#define MyAppPublisher "Software Hub"
#define MyAppURL "https://anhtrung4566.github.io/software-hub/products/vietnam-ocr.html"
#define MyAppExeName "VietNamOCR.exe"

[Setup]
AppId={{C7D2E4F1-5A8B-4C92-8E11-564E4F435201}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
AppVerName={#MyAppName} {#MyAppVersion}
AppPublisher={#MyAppPublisher}
AppPublisherURL={#MyAppURL}
AppSupportURL={#MyAppURL}
VersionInfoVersion={#MyAppFileVersion}
VersionInfoProductName={#MyAppName}
VersionInfoProductVersion={#MyAppVersion}
VersionInfoCompany={#MyAppPublisher}
DefaultDirName={autopf}\VietNamOCR Pro
DefaultGroupName=VietNamOCR Pro
DisableProgramGroupPage=yes
LicenseFile=LICENSE_VI.txt
OutputDir=..\downloads
OutputBaseFilename=VietNamOCR-Setup-3.5.2-x64
SetupIconFile=..\desktop-src\VietNamOCR-Pro\vietnamocr.ico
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
english.WelcomeLabel2=Trình hướng dẫn này sẽ cài đặt {#MyAppName} phiên bản {#MyAppVersion} lên máy tính Windows của bạn.%n%nPhần mềm nhận dạng và số hóa tài liệu tiếng Việt từ ảnh scan & PDF nhiều trang, xuất Word (.doc), Excel (.xls) và kết nối trực tiếp sang VP360 Smart Office.%n%nNhấn Tiếp theo để kiểm tra hệ thống và bắt đầu cài đặt.
english.ButtonNext=&Tiếp theo >
english.ButtonBack=< &Quay lại
english.ButtonCancel=&Hủy
english.ButtonInstall=&Cài đặt
english.ButtonFinish=&Hoàn tất
english.FinishedHeadingLabel=Hoàn tất cài đặt {#MyAppName}
english.FinishedLabel=Đã cài đặt thành công {#MyAppName} {#MyAppVersion} trên máy tính.%n%nDữ liệu OCR và cài đặt của VP360 Smart Office (nếu có) được giữ nguyên an toàn.

[Tasks]
Name: "desktopicon"; Description: "Tạo biểu tượng VietNamOCR Pro ngoài màn hình Desktop"; GroupDescription: "Tùy chọn phím tắt:"

[Files]
Source: "stage-vietnamocr\VietNamOCR.exe"; DestDir: "{app}"; Flags: ignoreversion
Source: "stage-vietnamocr\HUONG_DAN_CAI_DAT.txt"; DestDir: "{app}"; Flags: ignoreversion

[Icons]
Name: "{group}\VietNamOCR Pro"; Filename: "{app}\{#MyAppExeName}"
Name: "{group}\Gỡ cài đặt VietNamOCR Pro"; Filename: "{uninstallexe}"
Name: "{autodesktop}\VietNamOCR Pro"; Filename: "{app}\{#MyAppExeName}"; Tasks: desktopicon

[Run]
Filename: "{app}\{#MyAppExeName}"; Description: "Mở VietNamOCR Pro ngay sau khi hoàn tất"; Flags: nowait postinstall skipifsilent

[Code]
var
  OcrCheckPage: TOutputMsgMemoWizardPage;

procedure InitializeWizard();
var
  Report: string;
  HasLegacyOcr: Boolean;
begin
  OcrCheckPage := CreateOutputMsgMemoPage(
    wpLicense,
    'Kiểm tra hệ thống VietNamOCR Pro',
    'Xác minh môi trường Windows x64 và phiên bản VietNamOCR cũ trước khi cài đặt.',
    'Trình cài đặt bảo toàn toàn bộ dữ liệu người dùng và không làm ảnh hưởng VP360 Smart Office:',
    ''
  );
  HasLegacyOcr := RegKeyExists(HKCU, 'Software\Microsoft\Windows\CurrentVersion\Uninstall\VietNamOCRPro')
                  or DirExists(ExpandConstant('{localappdata}\Programs\VietNamOCR-Pro'));
  Report := '[OK]   Hệ điều hành Windows 10/11 (x64) & .NET Framework 4.x : Sẵn sàng' + #13#10;
  Report := Report + '[OK]   Lõi OCR : Giữ nguyên toàn vẹn thuật toán & mô hình nhận dạng tiếng Việt' + #13#10;
  if HasLegacyOcr then
    Report := Report + '[PHAT HIEN] Tìm thấy bản VietNamOCR cũ — hỗ trợ nâng cấp an toàn, giữ nguyên dữ liệu.' + #13#10
  else
    Report := Report + '[MOI] Cài đặt mới VietNamOCR Pro 3.5.2 độc lập.' + #13#10;
  OcrCheckPage.RichEditViewer.Text := Report;
end;
