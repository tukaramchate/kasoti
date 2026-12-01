# ============================================================
# Run backend (Spring Boot) tests.
# Uses an in-memory H2 database - PostgreSQL is NOT required.
#
# Usage:  .\scripts\test-backend.ps1 [-Dtest=ClassName]
# Report: backend\target\surefire-reports\
# ============================================================
$ErrorActionPreference = 'Stop'

Push-Location (Join-Path $PSScriptRoot '..\backend')
try {
    Write-Host '==> Backend tests (Maven)' -ForegroundColor Cyan
    & .\mvnw.cmd -B test @args
    if ($LASTEXITCODE -ne 0) {
        Write-Host '==> Backend tests FAILED' -ForegroundColor Red
        exit $LASTEXITCODE
    }
    Write-Host '==> Backend tests passed. Reports: backend\target\surefire-reports\' -ForegroundColor Green
}
finally {
    Pop-Location
}
