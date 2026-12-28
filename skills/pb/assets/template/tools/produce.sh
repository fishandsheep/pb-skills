#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
exec python3 tools/produce.py "${1:-out/film.mp4}"
