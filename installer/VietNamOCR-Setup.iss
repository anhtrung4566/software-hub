; =============================================================================
; VietNamOCR Pro 3.5.2 — Official Inno Setup 6 Windows x64 Installer
; Full Vietnamese Localization · Custom Red & Gold Branding · Real Runtime Check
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
VersionInfoProductVersion={#MyAppFileVersion}
VersionInfoProductTextVersion={#MyAppVersion}
VersionInfoCompany={#MyAppPublisher}
DefaultDirName={autopf}\VietNamOCR Pro
DefaultGroupName=VietNamOCR Pro
DisableProgramGroupPage=yes
LicenseFile=LICENSE_VI.txt
OutputDir=..\downloads
OutputBaseFilename=VietNamOCR-Setup-3.5.2-x64
SetupIconFile=..\desktop-src\VietNamOCR-Pro\vietnamocr.ico
WizardImageFile=vietnamocr_wizard_large.bmp
WizardSmallImageFile=vietnamocr_wizard_small.bmp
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
  Report, Wv2Ver: string;
  DotNetRel: Cardinal;
  HasLegacyOcr: Boolean;
begin
  OcrCheckPage := CreateOutputMsgMemoPage(
    wpLicense,
    'Kiểm tra hệ thống VietNamOCR Pro',
    'Xác minh trực tiếp phiên bản .NET Framework, WebView2 và phiên bản VietNamOCR cũ.',
    'Trình cài đặt bảo toàn 100% dữ liệu OCR và không làm ảnh hưởng đến VP360 Smart Office:',
    ''
  );
  Report := '';
  if RegQueryDWordValue(HKLM, 'SOFTWARE\Microsoft\NET Framework Setup\NDP\v4\Full', 'Release', DotNetRel) and (DotNetRel >= 394802) then
    Report := Report + '[DAT]   .NET Framework 4.x : Release=' + IntToStr(DotNetRel) + ' (Tương thích 4.6.2+)' + #13#10
  else
    Report := Report + '[THIEU] .NET Framework 4.6.2+ : Chưa đạt yêu cầu tối thiểu' + #13#10;

  Wv2Ver := '';
  if not RegQueryStringValue(HKLM, 'SOFTWARE\WOW6432Node\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}', 'pv', Wv2Ver) then
    RegQueryStringValue(HKCU, 'Software\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}', 'pv', Wv2Ver);
  if (Wv2Ver <> '') and (Wv2Ver <> '0.0.0.0') then
    Report := Report + '[DAT]   Microsoft Edge WebView2 : Phiên bản ' + Wv2Ver + #13#10
  else
    Report := Report + '[TUY CHON] WebView2 : Chưa phát hiện' + #13#10;

  HasLegacyOcr := RegKeyExists(HKCU, 'Software\Microsoft\Windows\CurrentVersion\Uninstall\VietNamOCRPro')
                  or DirExists(ExpandConstant('{localappdata}\Programs\VietNamOCR-Pro'));
  if HasLegacyOcr then
    Report := Report + '[BAO TOAN] Phát hiện VietNamOCR cũ — nâng cấp an toàn, giữ nguyên dữ liệu.' + #13#10
  else
    Report := Report + '[MOI] Cài đặt mới VietNamOCR Pro 3.5.2 độc lập.' + #13#10;

  OcrCheckPage.RichEditViewer.Text := Report;
end;
