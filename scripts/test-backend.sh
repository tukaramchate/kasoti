#!/usr/bin/env bash
# ============================================================
# Run backend (Spring Boot) tests.
# Uses an in-memory H2 database - PostgreSQL is NOT required.
#
# Usage:  bash scripts/test-backend.sh [-Dtest=ClassName]
# Report: backend/target/surefire-reports/
# ============================================================
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT/backend"

echo "==> Backend tests (Maven)"
if [[ -f ./mvnw ]]; then
  MVN="sh ./mvnw"
else
  MVN="mvn"
fi

$MVN -B test "$@"

echo "==> Backend tests passed. Reports: backend/target/surefire-reports/"
