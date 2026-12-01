# ============================================================
# Run frontend (React / Jest) tests once, with coverage.
#
# Usage:  .\scripts\test-frontend.ps1 [jest args, e.g. RouteGuards]
# Report: frontend\coverage\lcov-report\index.html
# ============================================================
$ErrorActionPreference = 'Stop'

Push-Location (Join-Path $PSScriptRoot '..\frontend')
try {
    if (-not (Test-Path node_modules)) {
        Write-Host '==> Installing frontend dependencies' -ForegroundColor Cyan
        npm ci
        if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    }

    Write-Host '==> Frontend tests (Jest)' -ForegroundColor Cyan
    $env:CI = 'true'
    npm run test:ci -- @args
    if ($LASTEXITCODE -ne 0) {
        Write-Host '==> Frontend tests FAILED' -ForegroundColor Red
        exit $LASTEXITCODE
    }
    Write-Host '==> Frontend tests passed. Coverage: frontend\coverage\lcov-report\index.html' -ForegroundColor Green
}
finally {
    Remove-Item Env:CI -ErrorAction SilentlyContinue
    Pop-Location
}
