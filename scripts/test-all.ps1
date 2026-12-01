# ============================================================
# Run backend AND frontend tests, then print a summary.
# Both suites always run; exit code is non-zero if either fails.
#
# Usage:  .\scripts\test-all.ps1
# ============================================================

& (Join-Path $PSScriptRoot 'test-backend.ps1')
$backend = $LASTEXITCODE

Write-Host ''
& (Join-Path $PSScriptRoot 'test-frontend.ps1')
$frontend = $LASTEXITCODE

function Format-Result($code) {
    if ($code -eq 0) { 'PASSED' } else { 'FAILED' }
}

Write-Host ''
Write-Host '============================================'
Write-Host ' Test summary'
Write-Host "   Backend  : $(Format-Result $backend)" -ForegroundColor $(if ($backend -eq 0) { 'Green' } else { 'Red' })
Write-Host "   Frontend : $(Format-Result $frontend)" -ForegroundColor $(if ($frontend -eq 0) { 'Green' } else { 'Red' })
Write-Host '============================================'

if ($backend -ne 0 -or $frontend -ne 0) { exit 1 }
exit 0
