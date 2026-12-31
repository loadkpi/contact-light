#!/bin/sh
# Encode the approved 074 capture. Keep its edited mission audio untouched.
set -eu
cd "$(dirname "$0")/.."
echo '4111d5d247cd1691cf17f071ee3e193d8c0ab8ffa9d8454cdd6a85474acf5efe  data/raw/contact-light-rough.mp4' | sha256sum -c -
ffmpeg -v error -xerror -n -i data/raw/contact-light-rough.mp4 \
  -map 0:v:0 -map 0:a:0 -vf scale=960:540:flags=lanczos \
  -c:v libx264 -preset slow -threads 4 -crf 23 -pix_fmt yuv420p \
  -c:a copy -movflags +faststart public/assets/descent.mp4
