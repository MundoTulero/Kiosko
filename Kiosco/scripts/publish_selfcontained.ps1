param(
  [string]$Runtime = "win-x64",
  [string]$Configuration = "Release"
)

$project = "c:\Proyects\BeTime\Kiosco\src\BeLauncher.UI\BeLauncher.UI.csproj"
$outDir = "c:\Proyects\BeTime\Kiosco\artifacts\publish\$Runtime"

Write-Host "Publicando self-contained ($Runtime) en $outDir..."
dotnet publish $project -c $Configuration -r $Runtime --self-contained true `
  /p:PublishSingleFile=true `
  /p:IncludeNativeLibrariesForSelfExtract=true `
  /p:DebugType=none `
  -o $outDir

if ($LASTEXITCODE -ne 0) {
  Write-Error "Falló la publicación."
  exit $LASTEXITCODE
}

Write-Host "Publicación completada: $outDir"


