#!/bin/bash
# usage: [CRF=18] [TITLE="..."] tools/encode.sh <frames_dir> <out.mp4> [audio.wav]
set -e
CRF="${CRF:-18}"; FR="${1:-frames}"; OUT="${2:-out/film.mp4}"; AUD="${3:-audio/mix.wav}"
TITLE="${TITLE:-Pelican's Bizarre Ride}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; cd "$ROOT"
mkdir -p "$(dirname "$OUT")"
IN=(-framerate 24 -i "$FR/f%05d.png"); MAP=(-map 0:v); EXTRA=()
if [ -f "$AUD" ]; then IN+=(-i "$AUD"); MAP+=(-map 1:a); EXTRA+=(-c:a aac -b:a 256k -ar 48000 -shortest); fi
ffmpeg -y -v error -stats "${IN[@]}" "${MAP[@]}" \
  -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" -c:v libx264 -preset medium -crf "$CRF" -r 24 \
  -color_primaries bt709 -color_trc bt709 -colorspace bt709 "${EXTRA[@]}" -movflags +faststart \
  -metadata title="$TITLE" "$OUT"
echo "wrote $OUT"
