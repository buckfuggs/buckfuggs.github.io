#!/bin/sh
# Run every test file and print each one's last line. Exit code 1 if any failed.
#   tools/test-all.sh          all of tools/test-*.js
#   tools/test-all.sh -v       the same, with every test's own line
dir="$(cd "$(dirname "$0")" && pwd)"
bad=0
for f in "$dir"/test-*.js; do
  out="$(node "$f" 2>&1)"; code=$?
  [ "$1" = "-v" ] && printf '%s\n' "$out"
  printf '%-22s %s\n' "$(basename "$f" .js)" "$(printf '%s\n' "$out" | tail -n 1)"
  [ $code -ne 0 ] && bad=1
done
exit $bad
