#!/usr/bin/env bash
# Render one node of a .pen file to PNG with the local pen.dev CLI.
# The headless CLI writes the PNG and then sometimes fails to exit, so we poll
# for the output file, wait until its size is stable, and stop the process.
# Usage: render.sh <file.pen> <nodeId> <out.png> [scale]
set -u
PEN="${PEN:-$(command -v pen || ls "$HOME"/.npm/_npx/*/node_modules/.bin/pen 2>/dev/null | head -n 1)}"
if [ -z "$PEN" ]; then echo "FAIL: pen CLI not found (set PEN=/path/to/pen)" >&2; exit 1; fi
in="$1"; node_id="$2"; out="$3"; scale="${4:-1}"
tmp_log=$(mktemp)
trap 'rm -f "$tmp_log"' EXIT
render_once() {
  rm -f "$out"
  node "$PEN" --in "$in" --export "$out" --export-node "$node_id" --export-type png --export-scale "$scale" >"$tmp_log" 2>&1 &
  pid=$!
  last=-1
  for _ in $(seq 1 240); do
    sleep 1
    if [ -s "$out" ]; then
      size=$(stat -c %s "$out")
      if [ "$size" = "$last" ]; then break; fi
      last=$size
    elif ! kill -0 "$pid" 2>/dev/null; then
      break
    fi
  done
  kill "$pid" 2>/dev/null; sleep 0.3; kill -9 "$pid" 2>/dev/null
  wait "$pid" 2>/dev/null
  [ -s "$out" ]
}
for attempt in 1 2 3 4; do render_once && break; echo "retry $attempt for $out" >&2; sleep 2; done
if [ -s "$out" ]; then echo "OK $out ($(stat -c %s "$out") bytes)"; else echo "FAIL $out"; tail -5 "$tmp_log"; exit 1; fi
