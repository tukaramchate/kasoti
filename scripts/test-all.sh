#!/usr/bin/env bash
# ============================================================
# Run backend AND frontend tests, then print a summary.
# Both suites always run; exit code is non-zero if either fails.
#
# Usage:  bash scripts/test-all.sh
# ============================================================
set -uo pipefail

DIR="$(cd "$(dirname "$0")" && pwd)"

backend_status=0
frontend_status=0

bash "$DIR/test-backend.sh"  || backend_status=$?
echo
bash "$DIR/test-frontend.sh" || frontend_status=$?

result() { [[ $1 -eq 0 ]] && echo "PASSED" || echo "FAILED"; }

echo
echo "============================================"
echo " Test summary"
echo "   Backend  : $(result $backend_status)"
echo "   Frontend : $(result $frontend_status)"
echo "============================================"

[[ $backend_status -eq 0 && $frontend_status -eq 0 ]]
