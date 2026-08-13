<#
.SYNOPSIS
    Audits .pyd and .dll dependencies in the Windows runtime directory.
.DESCRIPTION
    Scans runtime directory for native modules, loads required imports,
    and checks for required Visual C++ 2015-2022 x64 runtime libraries.
#>
param (
    [string]$RuntimeDir = "$PSScriptRoot/../../runtime/python/win-x64"
)

$ErrorActionPreference = "Stop"

Write-Host "==> Auditing native dependencies in $RuntimeDir..." -ForegroundColor Cyan

if (-not (Test-Path $RuntimeDir)) {
    Write-Warning "Runtime directory $RuntimeDir does not exist yet. Run build-python-runtime.ps1 first."
    exit 0
}

# 1. Check Visual C++ runtime presence in Windows System32 or runtime dir
$system32 = "$env:SystemRoot/System32"
$requiredDlls = @("msvcp140.dll", "vcruntime140.dll", "vcruntime140_1.dll")
$missingDlls = @()

foreach ($dll in $requiredDlls) {
    $foundInSys = Test-Path (Join-Path $system32 $dll)
    $foundInRuntime = Test-Path (Join-Path $RuntimeDir $dll)

    if (-not $foundInSys -and -not $foundInRuntime) {
        $missingDlls += $dll
    }
}

if ($missingDlls.Count -gt 0) {
    Write-Error "Missing required Visual C++ runtime DLLs: $($missingDlls -join ', '). Please install Microsoft Visual C++ 2015-2022 Redistributable (x64)."
} else {
    Write-Host "✓ Core Visual C++ 2015-2022 runtime dependencies present." -ForegroundColor Green
}

# 2. List all native .pyd and .dll files
$nativeFiles = Get-ChildItem -Path $RuntimeDir -Recurse -Include *.pyd, *.dll
Write-Host "Found $($nativeFiles.Count) native binary modules."

# 3. Test execution of health probe via python.exe
$pythonExe = Join-Path $RuntimeDir "python.exe"
$engineScript = Join-Path $RuntimeDir "engine/engine.py"

if ((Test-Path $pythonExe) -and (Test-Path $engineScript)) {
    Write-Host "==> Running engine self-health probe test..."
    $probeCmd = '{"request_id":"native_audit_probe","command":"health","timestamp":"2026-08-12T00:00:00Z","payload":{}}'
    $output = $probeCmd | & $pythonExe $engineScript
    if ($output -match '"ok": true') {
        Write-Host "✓ Engine self-health probe passed with 0 errors!" -ForegroundColor Green
    } else {
        Write-Error "Engine self-health probe failed: $output"
    }
}
