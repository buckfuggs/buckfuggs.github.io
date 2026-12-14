#!/bin/sh
# Take a picture of the game with headless Chrome (software rendering: allow up to a minute).
#   tools/shot.sh out.png '?play&all&at=300,0,215&look=-60,8' [width,height] [page.html]
# Useful address options (DEV.md lists them all): play, all, noe, god, at=x,y,z, look=yaw,pitch, mode=, level=, t=seconds
out="$1"; q="$2"; size="${3:-960,540}"; page="${4:-index.html}"
dir="$(cd "$(dirname "$0")/.." && pwd)"
prof="$(mktemp -d)"
# --disable-features=WebGamepad: a game controller left switched on would otherwise steer the view (headless Chrome reads it too)
timeout 150 google-chrome --headless=new --no-sandbox --enable-unsafe-swiftshader --disable-features=WebGamepad --hide-scrollbars --user-data-dir="$prof" \
  --window-size="$size" --virtual-time-budget="${SHOT_MS:-3000}" --screenshot="$out" "file://$dir/$page$q" >/dev/null 2>&1
case "$prof" in /tmp/tmp.*) rm -rf "$prof" ;; esac      # the throwaway Chrome profile (about 3 MB a picture)
ls -la "$out" 2>/dev/null | awk '{print $5, $9}'
