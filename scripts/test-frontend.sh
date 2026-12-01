#!/usr/bin/env bash
# ============================================================
# Run frontend (React / Jest) tests once, with coverage.
#
# Usage:  bash scripts/test-frontend.sh [jest args, e.g. RouteGuards]
# Report: frontend/coverage/lcov-report/index.html
# ============================================================
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT/frontend"

if [[ ! -d node_modules ]]; then
  echo "==> Installing frontend dependencies"
  npm ci
fi

echo "==> Frontend tests (Jest)"
CI=true npm run test:ci -- "$@"

echo "==> Frontend tests passed. Coverage: frontend/coverage/lcov-report/index.html"
