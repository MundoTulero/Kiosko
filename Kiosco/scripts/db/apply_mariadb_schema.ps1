param(
    [string]$DbHost="127.0.0.1",
    [int]$Port=3306,
    [string]$DbName="BeLauncher_control",
    [string]$User="root",
    [string]$Password=""
)

$scriptPath = Join-Path $PSScriptRoot "create_BeLauncher_control.sql"
$updateScriptPath = Join-Path $PSScriptRoot "update_roles_and_permissions.sql"
$mysql = Get-Command "mysql" -ErrorAction SilentlyContinue

if (-not $mysql) {
    Write-Error "No se encontró el comando 'mysql'. Asegúrese de tener MariaDB/MySQL Client en el PATH."
    exit 1
}

# Aplicar esquema base
Write-Host "Aplicando esquema base en $DbHost..." -ForegroundColor Cyan
if (Test-Path $scriptPath) {
    $cmdContent = Get-Content -Path $scriptPath -Raw
    $cmdContent | & $mysql.Path --host=$DbHost --port=$Port --user=$User --password=$Password
} else {
    Write-Error "No se encontró $scriptPath"
}

# Aplicar actualización de roles
Write-Host "Aplicando actualización de roles y permisos en $DbHost..." -ForegroundColor Cyan
if (Test-Path $updateScriptPath) {
    $cmdContent = Get-Content -Path $updateScriptPath -Raw
    $cmdContent | & $mysql.Path --host=$DbHost --port=$Port --user=$User --password=$Password $DbName
} else {
    Write-Error "No se encontró $updateScriptPath"
}

if ($LASTEXITCODE -eq 0) {
    Write-Host "¡Scripts aplicados correctamente!" -ForegroundColor Green
} else {
    Write-Host "Error al aplicar scripts. Código: $LASTEXITCODE" -ForegroundColor Red
}

