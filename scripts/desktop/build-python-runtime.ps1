<#
.SYNOPSIS
    Builds the standalone embedded Python runtime for Quant Desktop on Windows x64.
.DESCRIPTION
    1. Downloads official Python embeddable zip (3.12.x or 3.10.x).
    2. Extracts to target runtime output directory.
    3. Configures ._pth file to enable site-packages without polluting system environment.
    4. Bootstraps pip via get-pip.py.
    5. Installs pinned requirements from runtime/python/requirements.txt.
    6. Copies engine scripts and generates manifest.json with SHA-256 hashes.
#>
param (
    [string]$PythonVersion = "3.10.11",
    [string]$OutputDir = "$PSScriptRoot/../../runtime/python/win-x64",
    [switch]$SkipDownload
)

$ErrorActionPreference = "Stop"

Write-Host "==> Building Windows x64 Embedded Python Runtime ($PythonVersion)..." -ForegroundColor Cyan

$zipUrl = "https://www.python.org/ftp/python/$PythonVersion/python-$PythonVersion-embed-amd64.zip"
$tempZip = "$env:TEMP/python-$PythonVersion-embed-amd64.zip"

if (-not (Test-Path $OutputDir)) {
    New-Item -ItemType Directory -Path $OutputDir -Force | Out-Null
}

if (-not $SkipDownload) {
    Write-Host "==> Downloading Python embeddable package from $zipUrl..."
    Invoke-WebRequest -Uri $zipUrl -OutFile $tempZip
    Write-Host "==> Extracting to $OutputDir..."
    Expand-Archive -Path $tempZip -DestinationPath $OutputDir -Force
}

# 3. Enable site-packages in ._pth file
$pthFile = Get-ChildItem -Path $OutputDir -Filter "*._pth" | Select-Object -First 1
if ($pthFile) {
    Write-Host "==> Configuring $($pthFile.Name) for site-packages..."
    $content = Get-Content -Path $pthFile.FullName
    $newContent = $content | ForEach-Object {
        if ($_ -match "^#import site") { "import site" } else { $_ }
    }
    if ($newContent -notcontains "import site") {
        $newContent += "import site"
    }
    if ($newContent -notcontains "Lib/site-packages") {
        $newContent += "Lib/site-packages"
    }
    Set-Content -Path $pthFile.FullName -Value $newContent
}

# 4. Bootstrap pip if not installed
$pythonExe = Join-Path $OutputDir "python.exe"
$getPipScript = "$env:TEMP/get-pip.py"
Write-Host "==> Bootstrapping pip..."
Invoke-WebRequest -Uri "https://bootstrap.pypa.io/get-pip.py" -OutFile $getPipScript
& $pythonExe $getPipScript --no-warn-script-location

# 5. Install pinned dependencies
$reqFile = "$PSScriptRoot/../../runtime/python/requirements.txt"
if (Test-Path $reqFile) {
    Write-Host "==> Installing pinned vn.py dependencies from $reqFile..."
    & $pythonExe -m pip install -r $reqFile --no-warn-script-location
}

# 6. Copy engine source
$engineSource = "$PSScriptRoot/../../runtime/python/engine"
$engineDest = Join-Path $OutputDir "engine"
Write-Host "==> Copying engine sidecar scripts to $engineDest..."
Copy-Item -Path $engineSource -Destination $OutputDir -Recurse -Force

# 7. Generate Manifest
Write-Host "==> Generating runtime manifest.json..."
pnpm tsx "$PSScriptRoot/generate-manifest.ts" $OutputDir

Write-Host "==> Embedded Python Runtime successfully created at: $OutputDir" -ForegroundColor Green
