$env:BeLauncher_DB_HOST = $null
$env:BeLauncher_DB_PORT = $null
$env:BeLauncher_DB_NAME = $null
$env:BeLauncher_DB_USER = $null
$env:BeLauncher_DB_PASSWORD = $null

$envFile = "c:\Proyects\BeTime\server\.env"
if (Test-Path $envFile) {
  Get-Content $envFile | ForEach-Object {
    if ($_ -match '^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$') {
      $k = $matches[1]
      $v = $matches[2].Trim('"').Trim("'")
      switch ($k) {
        'DB_HOST' { $env:BeLauncher_DB_HOST = $v }
        'DB_PORT' { $env:BeLauncher_DB_PORT = $v }
        'DB_NAME' { $env:BeLauncher_DB_NAME = $v }
        'DB_USER' { $env:BeLauncher_DB_USER = $v }
        'DB_PASSWORD' { $env:BeLauncher_DB_PASSWORD = $v }
      }
    }
  }
}

if (-not $env:BeLauncher_DB_HOST) { $env:BeLauncher_DB_HOST = '10.0.99.5' }
if (-not $env:BeLauncher_DB_PORT) { $env:BeLauncher_DB_PORT = '3307' }
if (-not $env:BeLauncher_DB_NAME) { $env:BeLauncher_DB_NAME = 'BeLauncher_control' }
if (-not $env:BeLauncher_DB_USER) { $env:BeLauncher_DB_USER = 'root' }

& "C:\Users\1094975206\AppData\Local\Programs\Inno Setup 6\ISCC.exe" "c:\Proyects\BeTime\Kiosco\installer\BeLauncher_agent.iss"



