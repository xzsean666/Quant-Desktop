<#
.SYNOPSIS
    Full production release packaging workflow for Quant Desktop Windows x64.
.DESCRIPTION
    1. Installs pnpm packages.
    2. Builds Next.js web application with standalone output.
    3. Builds desktop-runtime and desktop TypeScript packages.
    4. Builds embedded Python runtime and generates manifest.json.
    5. Audits native dependencies.
    6. Executes electron-builder to produce standalone NSIS setup executable.
#>
param (
    [switch]$SkipPythonBuild
)

$ErrorActionPreference = "Stop"

Write-Host "========================================================" -ForegroundColor Cyan
Write-Host "  Quant Desktop Windows x64 Build & Packaging Pipeline  " -ForegroundColor Cyan
Write-Host "========================================================" -ForegroundColor Cyan

# 1. Monorepo Build
Write-Host "==> Building Web, Desktop Runtime and Host..." -ForegroundColor Yellow
pnpm --filter @quant/shared build
pnpm --filter @quant/desktop-runtime build
pnpm --filter @quant/trading build
pnpm --filter @quant/web build
node scripts/desktop/prepare-web-runtime.mjs
pnpm --filter @quant/desktop build

# 2. Python Embedded Runtime
if (-not $SkipPythonBuild) {
    Write-Host "==> Building embedded Python runtime..." -ForegroundColor Yellow
    & "$PSScriptRoot/build-python-runtime.ps1"
    & "$PSScriptRoot/verify-native-deps.ps1"
}

# 3. Package with Electron Builder
Write-Host "==> Packaging NSIS Windows Installer via electron-builder..." -ForegroundColor Yellow
pnpm --filter @quant/desktop run dist:win

Write-Host "==> Windows Release Packaging completed successfully!" -ForegroundColor Green
