# Contact Light

Apollo 11 — The Final Descent. Day 3 adds developer flight and fixed replay. Five inspection views and the independent radio player remain available. Not affiliated with NASA.

## Run locally

From the repository root, use a current desktop browser with WebGL 2 and DecompressionStream.

    python3 -m http.server 8000 --directory public

Open [localhost](http://localhost:8000/). Use [Approach](http://localhost:8000/#approach), [West Crater](http://localhost:8000/#west), [Rim](http://localhost:8000/#rim), [Little West](http://localhost:8000/#close) and [Soil](http://localhost:8000/#soil) to inspect the site. [Compare crops](http://localhost:8000/#compare) places 2011 HIB next to corrected flight imagery. The LM is near the centre of the original. Views are inspection poses, independent of mission timing.

Playback starts on user action. The buttons play from approach, estimated P66, just before contact and just before the report. The terrain stays still. Recorded calls describe Apollo 11. The preview needs only public/ and makes no external requests. No video ships today. Desktop players will never fetch the planned mobile-only video.

Run `node --test` with Node 24.22.0 to check assets, vendor imports, relief, orientation and camera coverage. GitHub Actions tests main and publishes only public/ to Pages. Current file sum is 9,858,094 bytes, or 8,210,421 bytes with each file individually gzip compressed (local estimate, not measured network traffic).

## Developer flight

Open [manual takeover](http://localhost:8000/?flight=1) or [fixed replay](http://localhost:8000/?flight=replay). Use a foreground desktop tab. Flight starts immediately once loaded, without audio, pause, cockpit or scoring. Use R for a fresh attempt. Surface crossing or exiting the detailed core freezes the point simulation. The eye is above the point and angled down to see the terrain. There is no gear test. Background time counts.

- W/S or ↑/↓ lean forward/back. A/D or ←/→ lean left/right. Release holds the angle. At takeover Eagle already leans back about 6°, slowing its 50 ft/s forward drift. One second of W brings forward tilt near zero. Continue through zero to accelerate. To brake, hold S to negative tilt, release, then return to zero before reversing drift.
- Q reduces commanded descent by 1 ft/s per press. E increases it. Hold to repeat after 0.4 s, then every 0.15 s. Ten Q pulses command vertical hover from takeover. Negative DOWN means climb. Expect a lag and changing clearance above slopes even at zero vertical speed.
- PROP includes trapped mass and reserve. HOVER estimates seconds of level hover before reserve. Large tilt costs extra. Positive FWD and RIGHT point west and north. Tilt is in degrees, speeds in ft/s, clearance in ft.

### Compare flight rendering costs

Compare the regular replay with [75% replay](http://localhost:8000/?flight=replay&scale=0.75) in the same window and browser. The HUD shows running average FPS and actual drawing buffer size. [75% manual flight](http://localhost:8000/?flight=1&scale=0.75) uses the same setting. This optional mode draws 43.75% fewer pixels at 1920 × 1080 while keeping text at browser resolution. Geometry, camera, physics and inspection views stay unchanged. Look for softer detail near crater rims. Similar FPS at both settings would suggest investigating costs such as vertex processing next.

### Reproduce and profile

Replay uses scripted key edges at 60 ticks/s in public/flight.js. It exercises braking, cross-track input and changes of descent rate. It ends in flight after 138 s. Keep the tab visible, then use the developer console.

    console.table(flight.events)
    console.table(flight.checkpoints)
    console.table(flight.stats.phases)
    flight.stats.worst

Events are [tick, key code, pressed] before integration. Checkpoints every 30 s plus final include east/up/south position, velocity, radians, total DPS kg and thrust N. At tick 8280 expect (13.037939, −0.241576, 36.974657) m, (−0.677586, −0.304800, −0.615557) m/s and 353.030836 kg. Compare the same tick across runs. Node requires exact equality within one runtime at 30/60/144 Hz and irregular intervals, plus 0.000001 m or kg tolerance against rounded checkpoints. This precision is for regression only.

FPS uses animation-frame intervals excluding load, grouped by the simulation time at interval start. Slow means over 33⅓ ms. Worst means highest mean interval. A stalled last frame can overshoot 138 s in wall time. Report browser, GPU, canvas size and phase table for two runs.

One Linux headless Chrome SwiftShader run at 960 × 533 yielded 0.14 FPS, 19 slow intervals of 20, worst single interval 16,266 ms. Rough software timing only, with concurrent testing and very few samples. Manual flight needs hardware acceleration. Iris Xe 1080p Chrome and real Mac Safari remain unmeasured.

| Replay seconds | Intervals | Mean ms | Slow |
|---|---:|---:|---:|
| 0–30 | 6 | 5714 | 5 |
| 30–90 | 7 | 8490 | 7 |
| 90–end | 7 | 6985 | 7 |

## Offline rebuild

Use the [Day 1 downloads](docs/PLAN.md#before-day-1) and [Day 2 rasters](docs/PLAN.md#before-day-2) under data/raw/ and keep the original filenames. Three.js is already vendored. Optional caption sidecars are excluded from build requirements. Tested on Linux with Python 3.12.3, NumPy 1.26.4, SciPy 1.11.4, Pillow 10.2.0 with WebP, shared GDAL 3.8.4 (libgdal.so.34), FFmpeg 6.1.1 with libmp3lame and GNU sha256sum. The Python packages have no other required Python dependencies here. The window reader uses ctypes with system GDAL. Rasterio is unnecessary for this build. Native codec versions can affect output checksums.

    sh scripts/build.sh
    python3 scripts/check_audio.py
    sha256sum -c assets.sha256
    node --test

[Sources, uncertainty and credits](SOURCES.md) · [Prompt history](docs/PROMPTS.md) · [Build state](STATE.md)

[MIT](LICENSE) covers original code. Three.js retains its [MIT notice](public/vendor/three/r180/LICENSE). NASA radio, LROC and LOLA products have separate public-domain provenance documented in SOURCES.md.
