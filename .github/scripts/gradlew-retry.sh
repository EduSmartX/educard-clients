#!/usr/bin/env bash
# Run ./gradlew from the current directory, retrying only when the failure was a
# transient repository/network error (e.g. Maven Central answering HTTP 429 to the
# shared GitHub runner IPs). Compile errors and other real failures exit at once.
#
# Every run also loads maven-central-mirror.init.gradle, which points mavenCentral() at
# Google's Maven Central mirror, so the 429s are avoided rather than only retried.
#
# Usage (from apps/mobile/android):
#   bash "$GITHUB_WORKSPACE/.github/scripts/gradlew-retry.sh" clean assembleRelease
set -uo pipefail

INIT_SCRIPT="$(cd "$(dirname "$0")" && pwd)/maven-central-mirror.init.gradle"
MAX_ATTEMPTS="${GRADLE_MAX_ATTEMPTS:-3}"
WAIT_SECONDS="${GRADLE_RETRY_WAIT_SECONDS:-45}"
TRANSIENT_PATTERN='Received status code (429|5[0-9][0-9])|Read timed out|Connect timed out|Connection reset|Connection refused|Remote host terminated the handshake|Could not GET .* (timed out|reset)'

LOG_FILE="$(mktemp)"
trap 'rm -f "$LOG_FILE"' EXIT

for attempt in $(seq 1 "$MAX_ATTEMPTS"); do
  ./gradlew --init-script "$INIT_SCRIPT" "$@" 2>&1 | tee "$LOG_FILE"
  status=${PIPESTATUS[0]}
  if [ "$status" -eq 0 ]; then
    exit 0
  fi

  if [ "$attempt" -lt "$MAX_ATTEMPTS" ] && grep -Eq "$TRANSIENT_PATTERN" "$LOG_FILE"; then
    wait=$((WAIT_SECONDS * attempt))
    echo "::warning::Gradle failed on a transient repository error (attempt ${attempt}/${MAX_ATTEMPTS}); retrying in ${wait}s."
    sleep "$wait"
    continue
  fi

  exit "$status"
done
