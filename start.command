#!/usr/bin/env bash
# Double-click this file on macOS to run Sticker Print Studio locally.
cd "$(dirname "$0")" || exit 1

PORT="${PORT:-8080}"
URL="http://localhost:${PORT}"

echo "Starting Sticker Print Studio at ${URL}"
echo "Press Ctrl+C to stop."

# Open the browser shortly after the server starts.
(sleep 1; open "${URL}") &

python3 -m http.server "${PORT}"
