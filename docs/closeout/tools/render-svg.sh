#!/bin/bash
# Renders each SVG given as an argument to a PNG beside it, at twice the SVG's
# size, using a headless Chromium. Set CHROME to the browser binary; by default
# it uses the headless shell that Playwright installs (`npx playwright install
# chromium-headless-shell` in ripple-ui/).
#
#   docs/closeout/tools/render-svg.sh docs/closeout/diagrams/*.svg
set -euo pipefail
CHROME="${CHROME:-$(ls -d "$HOME"/Library/Caches/ms-playwright/chromium_headless_shell-*/chrome-headless-shell-*/chrome-headless-shell 2>/dev/null | tail -1)}"
[ -x "$CHROME" ] || { echo "No Chromium found; set CHROME=/path/to/chrome" >&2; exit 1; }
for svg in "$@"; do
  abs="$(cd "$(dirname "$svg")" && pwd)/$(basename "$svg")"
  vb=$(grep -o 'viewBox="[^"]*"' "$abs" | head -1 | tr -d '"' | cut -d= -f2)
  w=$(echo "$vb" | awk '{print $3}'); h=$(echo "$vb" | awk '{print $4}')
  png="${abs%.svg}.png"
  "$CHROME" --headless --disable-gpu --hide-scrollbars --force-device-scale-factor=2 \
    --window-size="$w,$h" --default-background-color=ffffffff --screenshot="$png" "file://$abs" >/dev/null 2>&1
  echo "$png (${w} x ${h})"
done
