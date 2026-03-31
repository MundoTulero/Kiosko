; Inno Setup script para instalar BeLauncher Agent
#define MyAppName "BeLauncher Agent"
#define MyAppVersion "1.0.6"
#define MyAppPublisher "Empresa"
#define MyAppExeName "BeLauncher.UI.exe"

; Ruta de archivos publicados (ajustar si cambia)
#define PublishDir "c:\Proyects\BeTime\Kiosco\artifacts\publish\win-x64"

[Setup]
AppId={{E2D7C4CF-5C1A-4C78-A3B6-4E3C2B9B9D11}}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
AppPublisher={#MyAppPublisher}
DefaultDirName={commonpf}\BeLauncherAgent
DefaultGroupName=BeLauncher Agent
DisableDirPage=yes
DisableProgramGroupPage=yes
OutputBaseFilename=BeLauncherAgentSetup
Compression=lzma
SolidCompression=yes
SetupLogging=yes
PrivilegesRequired=admin
ChangesEnvironment=yes
SetupIconFile=c:\Proyects\BeTime\Kiosco\src\BeLauncher.UI\belauncher.ico

[Languages]
Name: "spanish"; MessagesFile: "compiler:Languages\Spanish.isl"

[Files]
Source: "{#PublishDir}\*"; DestDir: "{app}"; Flags: recursesubdirs ignoreversion

[Icons]
Name: "{group}\BeLauncher Agent"; Filename: "{app}\{#MyAppExeName}"
Name: "{commondesktop}\BeLauncher Agent"; Filename: "{app}\{#MyAppExeName}"; Tasks: desktopicon

[Tasks]
Name: "desktopicon"; Description: "Crear acceso directo en el escritorio"; GroupDescription: "Accesos directos:"
Name: "autostart"; Description: "Iniciar con Windows (Run)"; GroupDescription: "Inicio automático:"

[Run]
Filename: "{app}\{#MyAppExeName}"; Description: "Iniciar BeLauncher Agent"; Flags: nowait postinstall skipifsilent

[Registry]
; Autostart opcional en HKCU Run
Root: HKCU; Subkey: "Software\Microsoft\Windows\CurrentVersion\Run"; ValueType: string; ValueName: "BeLauncherAgent"; ValueData: """{app}\{#MyAppExeName}"""; Tasks: autostart; Flags: uninsdeletevalue

[UninstallDelete]
Type: filesandordirs; Name: "{app}"

[Code]
var
  Page: TInputQueryWizardPage;
  DBHost: String;
  DBPort: String;
  DBName: String;
  DBUser: String;
  DBPassword: String;

procedure InitializeWizard;
begin
  Page := CreateInputQueryPage(wpSelectDir,
    'Configuración de Base de Datos', 'Por favor ingrese los datos de conexión a MariaDB',
    'Estos datos se guardarán en la configuración local de la aplicación.');

  Page.Add('Host (IP o Nombre):', False);
  Page.Add('Puerto:', False);
  Page.Add('Base de Datos:', False);
  Page.Add('Usuario:', False);
  Page.Add('Contraseña:', True); // True = password mask
  Page.Add('Servidor de Monitoreo (URL):', False);

  DBHost := GetEnv('BeLauncher_DB_HOST');
  DBPort := GetEnv('BeLauncher_DB_PORT');
  DBName := GetEnv('BeLauncher_DB_NAME');
  DBUser := GetEnv('BeLauncher_DB_USER');
  DBPassword := GetEnv('BeLauncher_DB_PASSWORD');

  if DBHost = '' then DBHost := '10.0.99.5';
  if DBPort = '' then DBPort := '3307';
  if DBName = '' then DBName := 'BeLauncher_control';
  if DBUser = '' then DBUser := 'root';

  Page.Values[0] := DBHost;
  Page.Values[1] := DBPort;
  Page.Values[2] := DBName;
  Page.Values[3] := DBUser;
  Page.Values[4] := DBPassword;
  Page.Values[5] := 'http://10.0.99.5:4001';
end;

procedure CurStepChanged(CurStep: TSetupStep);
var
  JsonContent: String;
  FileName: String;
begin
  if CurStep = ssPostInstall then
  begin
    FileName := ExpandConstant('{app}\appsettings.json');
    
    // Construir JSON manualmente con los valores ingresados
    JsonContent := '{' + #13#10 +
      '  "Database": {' + #13#10 +
      '    "Host": "' + Page.Values[0] + '",' + #13#10 +
      '    "Port": ' + Page.Values[1] + ',' + #13#10 +
      '    "Name": "' + Page.Values[2] + '",' + #13#10 +
      '    "SslMode": "Preferred",' + #13#10 +
      '    "User": "' + Page.Values[3] + '",' + #13#10 +
      '    "Password": "' + Page.Values[4] + '"' + #13#10 +
      '  },' + #13#10 +
      '  "Heartbeat": {' + #13#10 +
      '    "IntervalMinutes": 5' + #13#10 +
      '  },' + #13#10 +
      '  "Monitoring": {' + #13#10 +
      '    "ServerUrl": "' + Page.Values[5] + '"' + #13#10 +
      '  }' + #13#10 +
      '}';

    SaveStringToFile(FileName, JsonContent, False);
  end;
end;


