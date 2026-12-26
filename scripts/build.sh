#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
grep -v "data/raw/32156." inputs.sha256 | sha256sum -c -
grep -E "TIF$|JP2$|LBL$|XML$" downloads.sha256 | sha256sum -c -
mkdir -p public/assets
python3 scripts/terrain.py
ffmpeg -v error -y -xerror -ss 1720 -i data/raw/DOD_100738653.mp3 -t 235 \
  -af 'pan=mono|c0=c0' -ar 22050 -b:a 48k public/assets/radio.mp3
