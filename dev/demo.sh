#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

role=${1-student}
if (( $# > 1 )) || [[ ! $role =~ ^(student|parent|teacher)$ ]]; then
  echo "Usage: ./dev/demo.sh [student|parent|teacher]" >&2
  exit 2
fi

work=$(mktemp -d)
trap 'rm -rf -- "$work"' EXIT
node dev/demo.mjs "$role" "$work"
echo "Demo ($role): fictional data only. Writes stay in the temporary demo folder."
export BAKA_FIXTURE_LOG="$work/writes.log"
cargo run --locked --manifest-path core/Cargo.toml --features dev --bin baka-dev -- \
  serve --fixtures "$work" --data "$work/data" --assets "$PWD/assets" --port 8795 &
server=$!
trap 'kill "$server" 2>/dev/null || true' INT TERM HUP
wait "$server"
