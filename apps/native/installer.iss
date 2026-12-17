; Nowly Host Installer
; Inno Setup script

#define MyAppName "Nowly Host"
#define MyAppPublisher "Nowly"
#define MyAppURL "https://nowly.me"
#define MyAppExeName "nowly-host.exe"
#ifndef APP_VERSION
  #define APP_VERSION "0.0.0"
#endif

#define HostName "nowly.client"
#define InstallFolder "NowlyClient"

[Setup]
AppId={{A1B2C3D4-E5F6-7890-ABCD-EF1234567890}
AppName={#MyAppName}
AppVersion={#APP_VERSION}
AppPublisher={#MyAppPublisher}
AppPublisherURL={#MyAppURL}
DefaultDirName={localappdata}\{#InstallFolder}
DisableDirPage=no
DefaultGroupName={#MyAppName}
DisableProgramGroupPage=yes
OutputDir=dist
OutputBaseFilename=NowlySetup
SetupIconFile=installer.ico
WizardStyle=modern
WizardImageFile=assets\banner.png
WizardSmallImageFile=assets\icon.png
DisableWelcomePage=no
UninstallDisplayIcon={app}\installer.ico
Compression=lzma2/max
SolidCompression=yes
PrivilegesRequired=none
ArchitecturesInstallIn64BitMode=x64compatible
MinVersion=10.0

[Languages]
Name: "en"; MessagesFile: "compiler:Default.isl"
Name: "fr"; MessagesFile: "compiler:Languages\French.isl"
Name: "de"; MessagesFile: "compiler:Languages\German.isl"
Name: "es"; MessagesFile: "compiler:Languages\Spanish.isl"
Name: "ja"; MessagesFile: "compiler:Languages\Japanese.isl"
Name: "ko"; MessagesFile: "compiler:Languages\Korean.isl"
Name: "pl"; MessagesFile: "compiler:Languages\Polish.isl"
Name: "ptbr"; MessagesFile: "compiler:Languages\BrazilianPortuguese.isl"
Name: "tr"; MessagesFile: "compiler:Languages\Turkish.isl"
; Unofficial translations (jrsoftware/issrc, Files/Languages/Unofficial), not shipped with Inno Setup
Name: "el"; MessagesFile: "languages\Greek.isl"
Name: "ms"; MessagesFile: "languages\Malaysian.isl"

[Files]
Source: "dist\nowly-host.exe"; DestDir: "{app}"; Flags: ignoreversion
Source: "installer.ico"; DestDir: "{app}"; Flags: ignoreversion

[Registry]
Root: HKCU; Subkey: "Software\Google\Chrome\NativeMessagingHosts\{#HostName}"; ValueType: string; ValueData: "{app}\{#HostName}.json"; Flags: uninsdeletekey
Root: HKCU; Subkey: "Software\Microsoft\Edge\NativeMessagingHosts\{#HostName}"; ValueType: string; ValueData: "{app}\{#HostName}.json"; Flags: uninsdeletekey
Root: HKCU; Subkey: "Software\BraveSoftware\Brave-Browser\NativeMessagingHosts\{#HostName}"; ValueType: string; ValueData: "{app}\{#HostName}.json"; Flags: uninsdeletekey
; Opera and Opera GX do not read the Chrome key: each reads its own browser-specific key
Root: HKCU; Subkey: "Software\Opera Software\NativeMessagingHosts\{#HostName}"; ValueType: string; ValueData: "{app}\{#HostName}.json"; Flags: uninsdeletekey
Root: HKCU; Subkey: "Software\Opera Software\Opera Stable\NativeMessagingHosts\{#HostName}"; ValueType: string; ValueData: "{app}\{#HostName}.json"; Flags: uninsdeletekey
Root: HKCU; Subkey: "Software\Opera Software\Opera GX Stable\NativeMessagingHosts\{#HostName}"; ValueType: string; ValueData: "{app}\{#HostName}.json"; Flags: uninsdeletekey
; Firefox uses a separate registry key and a manifest with allowed_extensions instead of allowed_origins
Root: HKCU; Subkey: "Software\Mozilla\NativeMessagingHosts\{#HostName}"; ValueType: string; ValueData: "{app}\{#HostName}-firefox.json"; Flags: uninsdeletekey

; The manifests are written by [Code], so the uninstaller does not track them
[UninstallDelete]
Type: files; Name: "{app}\{#HostName}.json"
Type: files; Name: "{app}\{#HostName}-firefox.json"

[UninstallRun]
Filename: "taskkill.exe"; Parameters: "/f /im nowly-host.exe"; Flags: runhidden
; Cleans up the exclusion that installers up to 1.6.0 added
Filename: "powershell.exe"; Parameters: "-Command ""Remove-MpPreference -ExclusionPath '{app}' -ErrorAction SilentlyContinue"""; Flags: runhidden

[Code]

// Removes a previous install living in another folder, so only one host stays active
procedure RemoveOldInstall(OldDir: string);
var
  ResultCode: Integer;
  Name: string;
  Names: array of string;
  I: Integer;
begin
  OldDir := RemoveBackslash(OldDir);
  if (OldDir = '') or (CompareText(OldDir, RemoveBackslash(ExpandConstant('{app}'))) = 0) then
    Exit;
  if not FileExists(OldDir + '\{#MyAppExeName}') then
    Exit;

  Exec('taskkill.exe', '/f /im {#MyAppExeName}', '', SW_HIDE, ewWaitUntilTerminated, ResultCode);
  Sleep(500);

  SetArrayLength(Names, 7);
  Names[0] := '{#MyAppExeName}';
  Names[1] := 'installer.ico';
  Names[2] := '{#HostName}.json';
  Names[3] := '{#HostName}-firefox.json';
  Names[4] := 'unins000.exe';
  Names[5] := 'unins000.dat';
  Names[6] := 'unins000.msg';
  for I := 0 to GetArrayLength(Names) - 1 do
  begin
    Name := OldDir + '\' + Names[I];
    if FileExists(Name) then
      DeleteFile(Name);
  end;
  // Only succeeds when empty: never wipes a folder holding other files
  RemoveDir(OldDir);
end;

procedure CleanPreviousInstalls;
var
  OldDir: string;
  Key: string;
begin
  Key := 'Software\Microsoft\Windows\CurrentVersion\Uninstall\{A1B2C3D4-E5F6-7890-ABCD-EF1234567890}_is1';
  if RegQueryStringValue(HKCU, Key, 'Inno Setup: App Path', OldDir) then
    RemoveOldInstall(OldDir);
  if RegQueryStringValue(HKLM, Key, 'Inno Setup: App Path', OldDir) then
    RemoveOldInstall(OldDir);
  // Default folder of installers before the folder could be chosen
  RemoveOldInstall(ExpandConstant('{localappdata}\{#InstallFolder}'));
end;

procedure CurStepChanged(CurStep: TSetupStep);
var
  ManifestPath: string;
  HostPath: string;
  Manifest: string;
  FirefoxManifestPath: string;
  FirefoxManifest: string;
begin
  if CurStep = ssInstall then
    CleanPreviousInstalls;

  if CurStep = ssPostInstall then
  begin
    ManifestPath := ExpandConstant('{app}\{#HostName}.json');
    HostPath := ExpandConstant('{app}\{#MyAppExeName}');
    StringChange(HostPath, '\', '\\');

    Manifest :=
      '{' + #13#10 +
      '  "name": "{#HostName}",' + #13#10 +
      '  "description": "Nowly Native Messaging Host",' + #13#10 +
      '  "path": "' + HostPath + '",' + #13#10 +
      '  "type": "stdio",' + #13#10 +
      '  "allowed_origins": [' + #13#10 +
      '    "chrome-extension://kmnlnfldimgneaopdihplkebobckcjpf/",' + #13#10 +
      '    "chrome-extension://abbegmindbabanjcabnmcjmamaoffbam/"' + #13#10 +
      '  ]' + #13#10 +
      '}';

    SaveStringsToUTF8FileWithoutBOM(ManifestPath, [Manifest], False);

    // Firefox manifest — uses allowed_extensions instead of allowed_origins.
    // Dev UUID is derived from the Chrome dev ID; prod ID is the AMO gecko.id.
    FirefoxManifestPath := ExpandConstant('{app}\{#HostName}-firefox.json');
    FirefoxManifest :=
      '{' + #13#10 +
      '  "name": "{#HostName}",' + #13#10 +
      '  "description": "Nowly Native Messaging Host",' + #13#10 +
      '  "path": "' + HostPath + '",' + #13#10 +
      '  "type": "stdio",' + #13#10 +
      '  "allowed_extensions": [' + #13#10 +
      '    "{01146c8d-3101-0d92-01dc-29c0c0e5510c}",' + #13#10 +
      '    "nowly@nowly.me"' + #13#10 +
      '  ]' + #13#10 +
      '}';

    SaveStringsToUTF8FileWithoutBOM(FirefoxManifestPath, [FirefoxManifest], False);
  end;
end;
