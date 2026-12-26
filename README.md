# Contact Light

Apollo 11 — The Final Descent. Day 2 provides five fixed views of the landing site and an independent historical radio player. No flight controls yet. Not affiliated with NASA.

## Run locally

From the repository root, use a current desktop browser with WebGL 2 and DecompressionStream.

    python3 -m http.server 8000 --directory public

Open [localhost](http://localhost:8000/). Use [Approach](http://localhost:8000/#approach), [West Crater](http://localhost:8000/#west), [Rim](http://localhost:8000/#rim), [Little West](http://localhost:8000/#close) and [Soil](http://localhost:8000/#soil) to inspect the site. [Compare crops](http://localhost:8000/#compare) places 2011 HIB next to corrected flight imagery. The LM is near the centre of the original. Views are inspection poses, independent of mission timing.

Playback starts on user action. The buttons play from approach, estimated P66, just before contact and just before the report. The terrain stays still. Recorded calls describe Apollo 11. The preview needs only public/ and makes no external requests. No video ships today. Desktop players will never fetch the planned mobile-only video.

Run `node --test` with Node 24.22.0 to check assets, vendor imports, relief, orientation and camera coverage. GitHub Actions tests main and publishes only public/ to Pages. Current file sum is 9,850,129 bytes, or 8,209,561 bytes with each file individually gzip compressed (local estimate, not measured network traffic).

## Offline rebuild

Use the [Day 1 downloads](docs/PLAN.md#before-day-1) and [Day 2 rasters](docs/PLAN.md#before-day-2) under data/raw/ and keep the original filenames. Three.js is already vendored. Optional caption sidecars are excluded from build requirements. Tested on Linux with Python 3.12.3, NumPy 1.26.4, SciPy 1.11.4, Pillow 10.2.0 with WebP, shared GDAL 3.8.4 (libgdal.so.34), FFmpeg 6.1.1 with libmp3lame and GNU sha256sum. The Python packages have no other required Python dependencies here. The window reader uses ctypes with system GDAL. Rasterio is unnecessary for this build. Native codec versions can affect output checksums.

    sh scripts/build.sh
    python3 scripts/check_audio.py
    sha256sum -c assets.sha256
    node --test

[Sources, uncertainty and credits](SOURCES.md) · [Prompt history](docs/PROMPTS.md) · [Build state](STATE.md)

[MIT](LICENSE) covers original code. Three.js retains its [MIT notice](public/vendor/three/r180/LICENSE). NASA radio, LROC and LOLA products have separate public-domain provenance documented in SOURCES.md.
