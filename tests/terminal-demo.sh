#!/bin/bash
# Run after starting both checkers and installing the test dependencies.
set -euo pipefail
cd "$(dirname "$0")/.."
export RESULTS_DIR="${RESULTS_DIR:-$PWD/rerun-results}"
mkdir -p "$RESULTS_DIR"
date '+SIS 06   %Y-%m-%d %H:%M:%S %Z'
echo '$ node --test code/tests/*.test.mjs'
node --test code/tests/*.test.mjs | tee "$RESULTS_DIR/unit.tap" | awk '/^# (tests|pass|fail) /'
echo '$ node tests/browser-check.mjs'
node tests/browser-check.mjs | tee "$RESULTS_DIR/shared.txt" | awk '/^(Code-based|Node-RED|Total:)/'
echo '$ node tests/review-check.mjs'
node tests/review-check.mjs | tee "$RESULTS_DIR/review.txt" | awk '/^R[0-9]/ { sub(/ \{.*/, ""); sub(/ \[.*/, ""); print }'
