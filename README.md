# Contact Light

**Apollo 11 — The Final Descent**

Take control of Eagle at 410 feet. Fly past West Crater, arrest your drift and land as engine dust hides the surface. Compare your touchdown with Apollo 11 on a 2011 orbital image.

[Play on desktop](https://loadkpi.github.io/contact-light/) · [Run locally](#run-locally) · [Watch the fixed landing](#landing-replay) · [Release measurements](#release-measurements) · [Sources](SOURCES.md) · [Prompt history](docs/PROMPTS.md)

The ground comes from LROC elevation and imagery with NASA LOLA relief beyond the site. The voices are NASA air-to-ground radio via DVIDS 32156. The approach, cockpit, lighting and surface corrections are reconstructions. Your flight, dust and landing assessment are simulations. The comparison shows position, speeds, time and total propellant. The [top grade](SOURCES.md#feedback-085--time-to-reserve) uses time to reserve. Not affiliated with NASA.

## Run locally

Start the server from the repository root.

    python3 -m http.server 8000 --directory public

Open `localhost:8000` in a desktop browser with WebGL 2 and DecompressionStream. To try a linked replay or view locally, append its query or fragment to the local address.

## How to fly

The scene is frozen until **Start descent**. The click enables NASA radio and starts the 47-second approach at mission time 102:42:35. The **AUTO** countdown shows how long until you can steer. Press **Space** to take control immediately with the radio at the matching cue. The strip below the instruments shows flying tips in off-white. Amber flags a boundary warning or locked controls. The crew faced a boulder field beyond West Crater. Fly over it and pick level ground. The view and instruments follow a reconstruction up to 102:43:22. At **P66 · You have control**, Eagle is 410 ft above the local surface, moving forward at 50 ft/s and descending at 10 ft/s. Release and press keys again at takeover.

- Press **V** to switch between the default cockpit and the [chase camera](https://loadkpi.github.io/contact-light/?view=chase). Try this on the opening screen, during flight, or while paused. The camera follows from above and behind Eagle's right side. Watch the legs and body tilt against the level horizon when you brake. Exhaust is barely visible at the nozzle. The same gauges read in vehicle axes in a strip below the terrain, with the contact lamp at upper right. The view persists through a retry. Reloading uses the URL setting.
- In chase view, **hold the left or right mouse button and drag over the 3D scene** to look around Eagle. Drag up to raise the camera. Release during flight to ease back to the usual view. With Esc paused, you can turn a full circle and keep the angle until you resume. Steering and the bearing gauge stay relative to Eagle. The browser menu remains available outside the chase scene.
- Find the sky in [chase view](https://loadkpi.github.io/contact-light/?view=chase&replay=landing) during flight or while paused. From the usual angle, drag straight down a quarter of the screen height for **Earth**. Look just right of centre. For the **Sun**, start from the usual angle and drag left a third of the screen width and down a tenth of its height. Switch views twice with V to reset. Both discs use landing-time directions and angular sizes. Earth's clouds and coastlines are illustrative.
- Press **M** outside the impact sequence to toggle Armstrong's landing marker. It starts on and stays set through retries. [Start with the marker hidden](https://loadkpi.github.io/contact-light/?marker=0). The cyan ring stays visible through dust and marks the same spot as the white circle on the result map. In chase view, Eagle hides the parts of the beam and ring behind its body and landing gear. You can still see the ground between the legs. When the marker leaves the view, follow the edge arrow. The instrument readout shows horizontal distance in feet and direction from straight ahead (west). For example, 90° RIGHT means due north. This is a practice aid and has no effect on scoring.
- W/S or ↑/↓ pitch, A/D or ←/→ roll. Release to hold. Tilt against motion to brake and level to coast. Q reduces descent and E increases it, each by 1 ft/s.
- Space skips to P66, dismisses a safe landing sequence, or skips an impact after three seconds. Once results appear, Space is ignored for one second. Press it again when the retry prompt appears to fly from takeover. R restarts immediately at P66 in manual play. Esc pauses or resumes the cockpit, effects and radio. Losing focus or hiding the tab pauses the game. Resume explicitly.
- Clearance reads feet directly below the simulation point. Vertical is actual speed and Command is selected speed in ft/s. The left dot shows motion relative to the centre, forward up, right to the right. Scale expands near zero. The **Drift** number combines both components in ft/s. Read the forward and sideways speeds underneath. After the takeover message the key strip tells you whether total drift is rising, falling or steady. The right ball shows tilt against a fixed amber index. FWD/AFT is pitch, L/R roll. The window ticks show body-relative look angles.
- Est. to reserve gives level-hover seconds before the operating reserve, excluding trapped fuel. Tilt and throttle change consumption. The digits are off-white above 30 and amber from 30 through 1. When the countdown would show zero, **IN RESERVE · LAND NOW.** appears in red. The number switches to the estimated level-hover time left until engine cutoff, including the reserve. Expect about 20 seconds at the reserve boundary. The first clock rounds down, so the warning can come up to one second early and the new estimate can start at ≈21 s. The last second reads **<1 s hover**. Burning the last usable propellant in flight ends the attempt with ENGINE OUT. See [evidence and reconstruction](SOURCES.md).

CMD compares actual with requested vertical speed. MATCH is within 0.5 ft/s. FAST and SLOW refer to the commanded direction. At zero command the label gives UP or DOWN. At 100 ft or below, **Vertical** checks actual speed alone. OK (green) through 4 ft/s, HARD (yellow) through 10 and FAST (red) above. A matching command can still be dangerous.

## Radio, dust and touchdown

The recording is NASA air-to-ground via DVIDS 32156, left channel. Calls describe Apollo 11, including its 60 and 30 second warnings. **Fly the instruments** when the calls disagree. The clock uses [NASA’s postflight estimate](SOURCES.md#feedback-085--time-to-reserve) and the fuel burned on your flight. The radio runs at original speed. Skip and retry use clip second 47. If the device or recording is unavailable a message appears and flight runs silently.

Dust begins faintly below 100 ft. Thrust drives broken bands of dust across the terrain. Tilt shifts the centre and drift leaves dust behind Eagle. Gaps briefly reveal surface detail as you descend. The lander's shadow softens under thicker bands and becomes sharper through gaps. Use the gauges for drift and descent. First pad contact lights the blue lens, ends control and cuts the engine automatically. It can also happen on a crash. The final readings freeze at impact. The powered sheet clears within half a second. Faint patches continue outwards and fade by 3.9 seconds. Separate probe timing and mechanical settling remain open.

Both **SAFE LANDING** and **BETTER THAN ARMSTRONG** unlock the historical contact and report. On early success the game looks for a quiet break to advance to clip second 183. If you are still flying at 183 s, the radio loops three seconds of recorded line noise from the same channel. A successful landing starts the contact and report segment immediately from the original 183 s cue, with the original pauses intact. [Audio and reserve details](SOURCES.md#feedback-093--radio-and-reserve). A safe landing leaves the cockpit visible while dust clears and the exchange plays through 210.8 s, about 28 seconds including the pause before the report. Space shows results immediately. A silent run holds the view for four seconds. All unsuccessful outcomes cut the radio immediately.

A **damaged landing** cuts to a five-second exterior view of Eagle leaning on a bent leg. A **crash** shows the impact and Eagle falling onto its side in a cloud of dust over 5.5 seconds. The gauges freeze at the scored instant. If the engine ran out of fuel in flight, the exterior shot illustrates the last metres above that location. The result still describes the moment of depletion. Leaving the mapped area goes straight to results.

The impact camera takes over temporarily. **Space** opens results after three seconds. **Esc** pauses the shot. **R** can restart immediately. Retry restores your camera and marker settings. [How the impact is drawn](SOURCES.md#feedback-087--unsuccessful-landings).

## Landing rules

- For SAFE LANDING keep vertical speed ≤4 ft/s, horizontal magnitude ≤3 ft/s and combined tilt ≤6°. Look for ground slope ≤6° and a difference between pad clearances ≤0.95 m. Small scattered stones are scenery. The large reconstructed boulders beyond West are solid.
- Exceeding a safe bound means DAMAGED LANDING unless a crash rule applies. CRASH above 10 ft/s vertical, above 4 ft/s drift (limit falls linearly from 4 to zero as vertical rises from 7 to 10), above 12° tilt or slope, above 1.8 m pad gap, on boulder or underbody strike, or when burnable fuel runs out. When several limits fail, the hint usually leads with the [largest proportional breach](SOURCES.md#feedback-088--play-test-feedback) for that grade. If the falling drift limit makes less than 2 ft/s of drift the leading cause of a crash, the report says [Hard vertical impact](SOURCES.md#feedback-102--hard-vertical-impact). Tap Q earlier to slow the descent. These are simulation rules. See [evidence](SOURCES.md#day-5--first-contact-and-comparison).
- A directional boundary warning replaces the key reminder. Brake away from that edge. At **2,000 ft above local terrain**, the flight also ends with **OUTSIDE LANDING AREA**. The altitude warning appears at 1,800 ft or earlier on a fast climb. Release Q and hold E to reduce the upward command. Watch actual vertical speed as Eagle slows.
- The unmodified 2011 image shows Eagle in the white circle and magnified inset. Your position is the amber diamond unless outside the crop. North is up. NASA landing speeds and cutoff inventory are estimates.
- **BETTER THAN ARMSTRONG** is a game rule. Land safely in the **dashed zone** outlined in white on the results map with vertical speed ≤1.7 ft/s, drift ≤2.1 ft/s and **more than 30 seconds** of level hover to reserve at cutoff. The SAFE LANDING screen lists only the goals you still need. The game uses unrounded readings. Landing closer to the marker earns no extra credit. [Sources and alternative estimates](SOURCES.md#feedback-085--time-to-reserve).

## Practice horizontal braking

The first crash from excess drift or tilt shows a six-second example for the dominant axis. Watch the white thrust arrow turn as the keys light up. The amber velocity arrow keeps growing after release, then shrinks under opposite tilt. Start levelling while the arrow is still visible. Press **Space** once the retry prompt appears, even while the lesson plays. With reduced motion enabled, read the four diagrams left to right. One flag in session storage remembers the lesson across reloads in this tab. If storage is blocked it lasts until reload. No flight data is saved or transmitted.

Watch the FWD number on the drift gauge. The dot compresses high speeds so it can look almost stationary while you brake. The attitude gauge tells you which way thrust is accelerating you. Releasing a key holds the tilt. Level flight preserves your current drift.

1. From takeover, hold S for about two seconds until the attitude reads AFT 18°. Release S. Leave Q/E alone for this exercise.
2. Watch FWD fall. When it reaches about 2.5 ft/s, hold W to unwind the tilt. Release as pitch reaches zero, about three seconds later. The remaining tilt continues to brake while you level.
3. Look at FWD again. It should stay near zero. If the motion changes to AFT, a small forward tilt with W will slow it. Level with S. For rightward drift, tilt left with A and level with D. Reverse for leftward drift.

This isolates one axis. R resets the exercise. For an actual landing also manage side drift and reduce descent with Q. The drill can stop you over West Crater, so don't use it as a landing-site recommendation.

## Compare cockpits

[Compare instruments at frozen takeover](https://loadkpi.github.io/contact-light/?compare=1), use Switch faces to change instruments while keeping the same layout, then start with the selected arrangement. The comparison skips the briefing and approach. Start descent takes you directly to P66 with radio. Direct links also work with replay=1 and scale=1.

- [A · Classic](https://loadkpi.github.io/contact-light/?cab=classic) uses crosspointers, attitude ball and moving tapes. [Previous instrument faces](https://loadkpi.github.io/contact-light/?cab=classic&faces=original) retain the updated rate feedback.
- [B · Inboard](https://loadkpi.github.io/contact-light/?cab=inboard) places the commander's instrument panel to the right of a taller window.
- [C · Split](https://loadkpi.github.io/contact-light/?cab=split) extends the window between the two instrument groups.
- [D · Dark](https://loadkpi.github.io/contact-light/?cab=dark) is the default. It opens the sides of A's window and moves the instruments to the chase strip. The eye, landing sight and apparent size of boulders stay the same. [Watch the landing](https://loadkpi.github.io/contact-light/?cab=dark&replay=landing) or [try full resolution](https://loadkpi.github.io/contact-light/?cab=dark&replay=landing&scale=1).
- [E · 3D](https://loadkpi.github.io/contact-light/?cab=3d) uses A's triangular window and instrument layout. A sunlit grey surround, domed rivets and recessed dial housings frame the view. The sight is drawn at display resolution on the moving glass. Watch the sight against the ground as you brake. Tilt and acceleration shift the eye slightly. [Lock the eye](https://loadkpi.github.io/contact-light/?cab=3d&sway=0) to keep it at A's position. Try the same [landing with sway](https://loadkpi.github.io/contact-light/?cab=3d&replay=landing) and [without sway](https://loadkpi.github.io/contact-light/?cab=3d&replay=landing&sway=0).

The cockpit projects a moving Eagle shadow along the reconstructed Sun direction onto actual terrain. Watch the final 30 seconds of the [fixed replay](https://loadkpi.github.io/contact-light/?replay=1). Use the [same replay without the shadow](https://loadkpi.github.io/contact-light/?replay=1&shadow=0) for timing comparison. The silhouette is a visual approximation. No gear collisions are inferred from it.

Cockpit views request multisample antialiasing. Compare [AA off](https://loadkpi.github.io/contact-light/?replay=1&aa=0) against [AA on](https://loadkpi.github.io/contact-light/?replay=1) at the same size and layout. Browser support varies. Check `document.querySelector('canvas').dataset.aa`. Surface flecks and small hollows are stationary visual cues. They cannot damage Eagle.

## Terrain and radio inspection

Use [Approach](https://loadkpi.github.io/contact-light/#approach), [West Crater](https://loadkpi.github.io/contact-light/#west), [Rim](https://loadkpi.github.io/contact-light/#rim), [Little West](https://loadkpi.github.io/contact-light/#close) and [Soil](https://loadkpi.github.io/contact-light/#soil) to inspect the site. [Compare crops](https://loadkpi.github.io/contact-light/#compare) places 2011 HIB next to corrected flight imagery. The LM is near the centre of the original. Views are inspection poses, independent of mission timing.

Inspection has an independent audio player. The buttons play from approach, estimated P66, just before contact and just before the report. The terrain stays still. Recorded calls describe Apollo 11. The preview needs only public/ and makes no external requests.

## Release measurements

Run `node --test` with Node 24 and `sha256sum -c assets.sha256`. No package install, build or source downloads are needed to play. Serve only `public/` over HTTP. The Pages workflow tests main and publishes this directory when configured.

Measured on 8df2922 from a cold load on a local HTTP server under `/contact-light/` in Linux Chrome 159.0.8154.58 with cache disabled. The server precompressed HTML, JS, CSS and JSON with gzip level 9 and served binaries unchanged. Bytes are response bodies from Navigation and Resource Timing, excluding headers. Counts are cumulative. Hosting and connection speed will affect live measurements.

| Stage | Requests | Raw bytes | Transferred bytes |
|---|---:|---:|---:|
| Start enabled | 28 | 6,081,175 | 4,378,377 |
| Radio activated | 29 | 7,491,857 | 5,789,059 |
| Comparison map loaded | 30 | 9,934,124 | 8,231,326 |

For [feedback 102](SOURCES.md#feedback-102--hard-vertical-impact), the desktop files through results total **9,954,220 bytes** raw or **8,241,797 bytes** using the same compression policy. These totals come from local files. The startup and frame measurements below predate the grading and impact updates.

The [integrated replay](https://loadkpi.github.io/contact-light/?replay=integrated) from a fresh checkout took **2.00 s** from navigation until Start was enabled, then **0.64 s** from click to the first observed approach frame with radio. The browser cache was disabled, but the GPU and local server were warm.

Both full flights used Intel Iris Xe ADL GT2 (ANGLE Mesa, OpenGL 4.6), a 1920 × 1080 Chrome DevTools viewport at DPR 1, dark cockpit, default marker, AA on, 1440 × 665 terrain and full-resolution instruments. The browser was windowed. Audio output was muted while the Web Audio clock ran. No frame stepping or simulation speedup.

The pre-085 fresh checkout reached SAFE LANDING at tick 8137 after two resumes following focus loss. The game excludes paused time. A separate uninterrupted run used browser focus emulation before the final phone detection fix (same desktop code path, two extra gzip bytes). Each slow count is the number of animation-frame intervals over 33⅓ ms.

| Flight phase | Fresh FPS | Slow / intervals | Max ms | Focus emulated FPS | Slow / intervals | Max ms |
|---|---:|---:|---:|---:|---:|---:|
| AUTO, first 47 s | 54.86 | 90 / 2,580 | 33.5 | 47.99 | 216 / 2,258 | 50.1 |
| P66, 0–30 s | 59.18 | 7 / 1,775 | 66.8 | 57.57 | 31 / 1,727 | 116.7 |
| P66, 30–90 s | 59.21 | 15 / 3,552 | 33.5 | 59.67 | 10 / 3,580 | 49.9 |
| P66, 90 s to contact | 60.01 | 0 / 2,737 | 16.8 | 59.98 | 1 / 2,736 | 33.4 |
| Full flight | **58.29** | **112 / 10,644** | **66.8** | **56.39** | **258 / 10,301** | **116.7** |

Both runs missed the 60 FPS target. AUTO was slowest. The lowest rolling five-second rate on the uninterrupted run was 43.6 FPS, above the 30 FPS sustained floor. Timing ends at contact. The map loaded after the radio tail. At results inspect `flight.stats.report()`, `flight.stats.worst` and `flight.state.tick` before retrying. An uninterrupted foreground run without focus emulation, real Mac Safari and hosted load time remain open.

On the game URL, the phone entry uses the browser's mobile hint or phone user agent. It presents a keyboard invitation and a [40.6 s gameplay clip](public/assets/descent.mp4) with native controls. Only that branch assigns the MP4 URL. Desktop never requests those 2,935,537 bytes, even in a narrow window. The desktop total excludes the phone clip, developer inspection page, optional license link, offline inputs and tools. The approved capture predates the wider HIB blend and shows the earlier SAFE LANDING result. [Video provenance](SOURCES.md#phone-video).

The cockpit uses versioned URLs to avoid stale imports. For future incompatible changes, refresh the `?v=` values with the first ten hex digits of each target file’s SHA-256. Update `cockpit.js` in `surround.js` and `dust.js` in `rocks.js` first. Refresh `cockpit.js`, `surround.js`, `chase.js`, `dust.js`, `impact.js`, `marker.js` and `report.js` in `pilot.js`, then `pilot.js`, `dust.js`, `sky.js` and `rocks.js` in `site.js`. Refresh `surface.js` in `site.js` as well. Refresh `region.webp` in `site.js` after rebuilding the regional photo. Update `site.js` in both HTML pages. Both HTML pages use an import map for `eagle.js`, `shadow.js`, `flight.js`, `touchdown.js` and `radio.js`. Refresh both maps when any of these files change. The stylesheet version is in `index.html`.

## AUTO chase photography

[Start the approach in chase view](https://loadkpi.github.io/contact-light/?view=chase&marker=0). Watch the distant craters on both sides during the first 20 seconds. The [wider LROC HIA layer](SOURCES.md#feedback-099--far-hia-restored) adds photographic detail there and fades toward the horizon. Higher-resolution HIB covers the landing corridor. Both share one regional texture. The terrain heights and collision surface are unchanged.

The [earlier AUTO trial](SOURCES.md#feedback-096--auto-terrain-trial-and-climb-limit) measured 48.50 FPS with the narrower coverage and 45.35 FPS with the restored coverage on Iris Xe. A single repeat comparing 706cf47 and 653cfbf gave 43.27 and 48.73 FPS respectively. The difference varied across runs.

### Earlier camera checks

Compared a6be489 and e7da774 in Linux headless Chrome 159.0.8154.58 with GPU enabled, ANGLE Mesa Intel Iris Xe ADL GT2, OpenGL 4.6. Viewport 1920 × 1080, terrain 1440 × 665, antialiasing on. Run the integrated replay with silent clock and marker hidden. Hold chase orbit at the yaw offsets below, lift +6° throughout. Advance at native animation-frame cadence for 3.75 seconds starting at each replay time. Count intervals starting at least 0.75 seconds into each window. Run before, after, after, before. Take stills separately. Each cell gives FPS in the two runs for that build.

| Replay seconds | Yaw offset | Before | After |
|---|---:|---:|---:|
| 0 · rear | 162° | 51.05 / 59.67 | 60 / 60 |
| 13 · right (north) | −108° | 43.00 / 54.04 | 54.70 / 53.00 |
| 26 · left (south) | 72° | 60 / 60 | 60 / 60 |
| 40 · rear | 162° | 60 / 60 | 60 / 60 |
| 161 · forward | −18° | 60 / 60 | 60 / 60 |

Pooled 56.78 → 58.77 FPS. Intervals above 33.34 ms fell from 33/1708 to 18/1767. The slowest window was the early north view on both builds. Short samples vary with system load. No measured aggregate regression. All four runs advanced to pad contact at tick 8137 with 362.402693 kg remaining. See [release measurements](#release-measurements) for the full flight.

## Landing replay

After a **CRASH**, choose **Watch a successful landing replay** beside the retry prompt. This opens the example flight in the same tab. A blue **REPLAY** badge stays visible in both views through touchdown. Click **Back to game** or press **G** at any point, including while paused, to start a fresh manual flight at 410 ft. This keeps your current camera and marker settings. Replay results label the flight and map separately from your own attempts.

[Watch with NASA radio in the dark cockpit](https://loadkpi.github.io/contact-light/?replay=integrated) or [start in chase view](https://loadkpi.github.io/contact-light/?replay=integrated&view=chase). Click **Start replay with radio** to enable the recording. Space skips the 47-second approach and seeks to the matching radio cue. The recorded calls follow Apollo 11. There are quiet intervals and no added engine sounds. Esc pauses and V switches cameras. R restarts the full replay.

[Watch the same landing silently](https://loadkpi.github.io/contact-light/?replay=landing&view=chase) or [watch C full size](https://loadkpi.github.io/contact-light/?cab=split&replay=landing&scale=1). This link starts at takeover automatically without activating audio. R repeats from takeover. In both landing modes, Space after safe contact opens results and Space from results starts a manual attempt.

Both modes use ordinary timed flight controls to finish over the mapped site. First pad contact at tick 8137 (135.606 s after P66), 1.00 ft/s down, less than 0.01 ft/s drift, 362.402693 kg remaining. With 33.55 s to reserve the replay earns **BETTER THAN ARMSTRONG**. The marker reads **0 FT · ON SITE**. This demonstrates precision in the simulation. The historical landing position has measurement uncertainty.

[Previous offset replay](https://loadkpi.github.io/contact-light/?replay=offset&view=chase) preserves the earlier 146 ft miss at tick 8346 for comparison with older screenshots and timings. The 138-second benchmark is unchanged. Run `node scripts/visibility.mjs` for offline visibility tables.

## Developer flight

Open [manual takeover](https://loadkpi.github.io/contact-light/?flight=1) or [fixed replay](https://loadkpi.github.io/contact-light/?flight=replay). Use a foreground desktop tab. Flight starts immediately once loaded, without audio, cockpit or scoring. Use R for a fresh attempt. Surface crossing or exiting the detailed core freezes the point simulation. The eye is above the point and angled down to see the terrain. There is no gear test. Esc also pauses this prototype. Tab hiding pauses it, window blur alone releases its keys.

- W/S or ↑/↓ lean forward/back. A/D or ←/→ lean left/right. Release holds the angle. At takeover Eagle already leans back about 6°, slowing its 50 ft/s forward drift. One second of W brings forward tilt near zero. Continue through zero to accelerate. To brake, hold S to negative tilt, release, then return to zero before reversing drift.
- Q reduces commanded descent by 1 ft/s per press. E increases it. Hold to repeat after 0.4 s, then every 0.15 s. Ten Q pulses command vertical hover from takeover. Negative DOWN means climb. Expect a lag and changing clearance above slopes even at zero vertical speed.
- PROP includes trapped mass and reserve. HOVER estimates seconds of level hover before reserve. Large tilt costs extra. Positive FWD and RIGHT point west and north. Tilt is in degrees, speeds in ft/s, clearance in ft.

### Compare flight rendering costs

Run the [cockpit replay at 75%](https://loadkpi.github.io/contact-light/?replay=1) and [full cockpit replay](https://loadkpi.github.io/contact-light/?replay=1&scale=1). Both start automatically. Use [full manual cockpit](https://loadkpi.github.io/contact-light/?scale=1) for detail comparison. The cockpit defaults to scale=0.75. Terrain canvas dimensions depend on cockpit layout. The full setting uses one pixel per CSS pixel. The instruments stay at browser resolution. E's glass markings stay sharp at either scale. Check horizon edges, surface grain, rim shadows and frame pacing especially in the first 30 seconds.

For the Day 3 camera use [full prototype replay](https://loadkpi.github.io/contact-light/?flight=replay), [75% prototype replay](https://loadkpi.github.io/contact-light/?flight=replay&scale=0.75) or [75% prototype manual](https://loadkpi.github.io/contact-light/?flight=1&scale=0.75). Both flight views now share terrain subdivision and filtering. To compare with the original measurements use the same camera, scale and viewport. Inspection links and prototype queries redirect to inspect.html.

### Reproduce and profile

The original 138 s benchmark remains independent of gear assessment. With the new assessment and no extra inputs the same sequence continues to first pad at tick 8357, ahead of the old point crossing at 8371. The 3.0034 ft/s drift is just over the new safe threshold. Replay uses scripted key edges at 60 ticks/s in public/flight.js. It exercises braking, cross-track input and changes of descent rate. It ends in flight after 138 s. Keep the tab visible, then use the developer console.

    console.table(flight.events)
    console.table(flight.checkpoints)
    console.table(flight.stats.report())
    flight.stats.size
    flight.stats.worst

The integrated replay uses negative approach ticks from −2820 and a separate approach timing row. Manual tick zero is always P66. Events are [tick, key code, pressed] before integration. Checkpoints every 30 s plus final include east/up/south position, velocity, radians, total DPS kg and thrust N. For the separate 138 s benchmark at tick 8280 expect (13.037939, −0.241576, 36.974657) m, (−0.677586, −0.304800, −0.615557) m/s and 353.030836 kg. Compare the same tick across runs. Node requires exact equality within one runtime at 30/60/144 Hz and irregular intervals, plus 0.000001 m or kg tolerance against rounded checkpoints. This precision is for regression only.

Each row reports FPS, interval count, slow count and percentage, mean/max and nearest-rank p50/p95/p99 in ms, mean draw calls and submitted triangles. FPS uses animation-frame intervals excluding load and pauses, grouped by the simulation time at interval start. Slow means over 33⅓ ms. Worst means highest mean interval. A stalled last frame can overshoot 138 s in wall time. Report browser, GPU, canvas size and phase table for two runs.

<details>
<summary>Earlier builds and performance experiments</summary>

### Earlier wide 3D cockpit performance

These figures apply to the retired wide E. The classic E introduced in a809c31 needs fresh timing checks.

Compared D before (4cc6d3f) with E after (a24e5d9), sway on. Headless Linux Chrome 159.0.8154.58 on AC, ANGLE Mesa Intel Iris Xe Graphics (ADL GT2), OpenGL 4.6. Both used 1920 × 1080 with antialiasing and 1440 × 665 or 1920 × 886 terrain buffers. Same four silent landing replay windows as the dark cockpit check below. D then E at 75% then full for each, then E followed by D at full then 75% for each. Only the still captures override tilt.

Each sample column shows first / second FPS. Pooled FPS uses total intervals divided by elapsed sample time, about 24 s per row. Slow intervals exceed 33⅓ ms.

| Cabin and scale | 400 ft | Field | 100 ft | 20 ft | Pooled FPS | Slow / intervals | Max ms |
|---|---:|---:|---:|---:|---:|---:|---:|
| D before 75% | 60.0 / 38.2 | 60.0 / 45.4 | 60.0 / 41.8 | 60.0 / 59.0 | 53.05 | 68 / 1281 | 50.1 |
| E after 75% | 58.7 / 60.0 | 60.0 / 60.0 | 60.0 / 60.0 | 60.0 / 60.0 | 59.84 | 4 / 1444 | 33.4 |
| D before full | 30.7 / 44.2 | 30.0 / 59.0 | 49.5 / 48.1 | 60.0 / 59.0 | 47.50 | 123 / 1151 | 50.1 |
| E after full | 46.4 / 48.1 | 57.7 / 59.0 | 60.0 / 60.0 | 60.0 / 60.0 | 56.40 | 31 / 1362 | 33.4 |

E's slowest full-scale sample was near 400 ft in both passes. D varied considerably across runs. These short measurements cannot establish a speedup or a sustained frame rate. Keep 75% as default and check a foreground flight with radio.

### Dark cockpit performance

Compared classic A on 5e091a6 with dark D on 19857c9, on AC power in Linux headless Chrome 159.0.8154.58. ANGLE reported Mesa Intel Iris Xe Graphics (ADL GT2), OpenGL 4.6. Both used a 1920 × 1080 viewport, antialiasing and the same terrain buffers of 1440 × 665 at 75% and 1920 × 886 at full scale.

Use the silent landing replay and the interval protocol below at ticks 58, 1332, 4120 and 7116. Start the first window at zero, the others 2.2 s before the tick. The field sample is at about 285 ft. Count intervals ending after 0.7 s through the first frame at or after 3.7 s. Run A then D, 75% then full, then reverse both orders. The reverse A run was interrupted and restarted. Only complete passes count. Each altitude shows first / second FPS. Pooled FPS uses about 24 s per row. Slow intervals exceed 33⅓ ms.

| Cabin and scale | 400 ft | Field | 100 ft | 20 ft | Pooled FPS | Slow / intervals | Max ms |
|---|---:|---:|---:|---:|---:|---:|---:|
| A before 75% | 25.4 / 37.3 | 30.5 / 41.2 | 34.4 / 57.7 | 56.0 / 60.0 | 42.78 | 160 / 1036 | 50.1 |
| D after 75% | 47.1 / 31.8 | 56.7 / 39.8 | 52.4 / 52.1 | 55.7 / 60.0 | 49.41 | 108 / 1194 | 50.0 |
| A before full | 18.9 / 30.2 | 22.8 / 28.0 | 33.1 / 38.2 | 46.4 / 53.0 | 33.79 | 259 / 821 | 66.7 |
| D after full | 24.3 / 23.0 | 29.0 / 29.5 | 42.2 / 34.5 | 58.4 / 50.4 | 36.35 | 237 / 882 | 66.7 |

D was slowest near 400 ft in both passes. At full scale it missed 30 FPS there and over the field both times. Keep the 75% default. Run-to-run variation is large enough that these short samples cannot establish a speedup or a sustained frame rate.

### Dust and chase strip performance

Compared d9435a3 (before) and c5edefb (after) in Linux headless Chrome 159, ANGLE Mesa Intel Iris Xe ADL GT2, OpenGL 4.6, on AC power. Classic 1920 × 1080 viewport, default antialiasing. Terrain buffers were 1440 × 665 at 75% and 1920 × 886 with `?scale=1`.

Use the silent landing replay. Start at time zero. For each of ticks 4120, 7116 and 7725, jump to 2.2 s before the tick. Drive the game with native animation-frame timestamp offsets for 3.7 s, counting intervals ending after the first 0.7 s. Exclude seeks and screenshots. Test chase then cockpit, 75% then full in each. First pass ran the baseline suite followed by the new build. Second pass paired the new build then baseline for each setting.

Altitude columns give first / second FPS. Pooled FPS uses all counted intervals divided by their total duration, about 18 seconds per row. Slow intervals exceed 33⅓ ms. Results reflect short samples around the indicated clearances.

| Camera and scale | Build | 100 ft | 20 ft | 10 ft | Pooled FPS | Slow / intervals | Max ms |
|---|---|---:|---:|---:|---:|---:|---:|
| Chase 75% | before | 48.4 / 58.7 | 60.0 / 60.0 | 60.0 / 60.0 | 57.85 | 16 / 1047 | 33.4 |
| Chase 75% | after | 60.0 / 59.7 | 60.0 / 60.0 | 60.0 / 60.0 | 59.95 | 0 / 1085 | 33.3 |
| Chase 100% | before | 41.5 / 42.1 | 60.0 / 58.3 | 60.0 / 59.7 | 53.61 | 50 / 972 | 50.0 |
| Chase 100% | after | 52.7 / 41.9 | 60.0 / 60.0 | 60.0 / 58.7 | 55.53 | 28 / 1006 | 33.4 |
| Cockpit 75% | before | 59.0 / 57.4 | 60.0 / 60.0 | 60.0 / 59.3 | 59.29 | 6 / 1075 | 33.4 |
| Cockpit 75% | after | 55.4 / 55.0 | 60.0 / 60.0 | 60.0 / 60.0 | 58.40 | 11 / 1058 | 33.4 |
| Cockpit 100% | before | 46.4 / 43.8 | 60.0 / 59.3 | 60.0 / 60.0 | 54.92 | 38 / 995 | 33.4 |
| Cockpit 100% | after | 36.3 / 59.7 | 51.4 / 60.0 | 49.5 / 60.0 | 52.78 | 48 / 958 | 33.5 |

At 75% both views held about 60 FPS in the new 20 and 10 ft samples. The cockpit ran slower near 100 ft in both passes. At full resolution the first new cockpit run slowed at all three heights and the repeat nearly reached 60 throughout. The samples do not establish a sustained rate or isolate the cost of the new shader. Keep the 75% default and check a continuous foreground flight before drawing a conclusion about frame pacing.

The subsequent dust shadow check used the same setup at 75% only. Both fb78c03 and c814e6e averaged 60.00 FPS in each of the 20 and 10 ft windows in both views. One pass per build, no slow intervals, maximum 16.8 ms. Full scale and sustained performance remain unchecked for the shadow change.

### Chase camera performance check

Feedback 048, Linux headless Chrome 159 on battery, ANGLE Mesa Intel Iris Xe ADL GT2, OpenGL 4.6, classic 1920 × 1080 with the default 1440 × 665 drawing buffer and antialiasing. The integrated chase run with radio measured 42.78 FPS over the full approach (287 slow intervals of 2,010, worst 83.4 ms) and 57.99 over the first 12.9 s of P66 (11 of 748, worst 33.4 ms). The timing connection dropped during approach. The game paused and resumed, then the browser exited during P66. No full-flight FPS figure for this build.

For a separate check, restart the silent landing replay and advance to 0, 67 and 118 s of manual flight. Sample the next 3.6 s at browser frame cadence, cockpit first and chase second for each pair. The table includes stalls immediately after seeking. The first cockpit window had a roughly 800 ms stall. These brief samples cannot establish sustained speed. After the last sample, advancing to 139.1 s in chase produced tick 8346 and 348.702609 kg.

| Start | Cockpit FPS | Chase FPS | Chase slow / intervals | Chase worst ms |
|---|---:|---:|---:|---:|
| Takeover | 36.61 | 57.51 | 2 / 208 | 100.0 |
| 67 s | 59.17 | 59.73 | 0 / 216 | 33.3 |
| 118 s | 57.79 | 58.62 | 1 / 212 | 99.9 |

Check sustained performance and view-switch latency on a visible desktop. The 60 FPS target remains open, especially on approach. The earlier cockpit measurements below used a different session.

### Pre-Day 7 performance check

Integrated replay through contact on Linux headless Chrome 159, ANGLE Mesa Intel Iris Xe ADL GT2, OpenGL 4.6, antialiasing on, classic 1920 × 1080 with a 1440 × 665 terrain canvas. The timing connection dropped during approach and again about 14 s into P66. Focus loss paused the game both times. The same run resumed with the viewport restored. Only active intervals count. The radio clock stayed enabled. Check uninterrupted performance on a visible desktop.

| Phase | FPS | Slow / intervals | p50 / p95 / p99 ms | Mean calls | Mean triangles |
|---|---:|---:|---:|---:|---:|
| Approach | 56.81 | 56 / 2,668 | 16.7 / 33.3 / 33.4 | 132.8 | 2,168,773 |
| P66 0–30 s | 59.70 | 3 / 1,791 | 16.7 / 16.8 / 16.8 | 110.7 | 1,805,967 |
| 30–90 s | 59.84 | 4 / 3,590 | 16.7 / 16.8 / 16.8 | 98.9 | 1,451,979 |
| 90 s to contact | 59.62 | 10 / 2,927 | 16.7 / 16.8 / 16.8 | 96.4 | 1,364,755 |
| Total | 58.99 | 73 / 10,976 | 16.7 / 16.8 / 33.3 | 108.4 | 1,660,716 |

Worst interval 33.5 ms during approach. Manual phases stayed near the 60 FPS target on average. Timing varied across sessions. An earlier run after terrain optimization and before the final dust revision averaged 55.86 FPS with a 44.32 FPS approach. Neither run establishes a sustained minimum or isolates the effect of an individual shader change.

### Day 6 measured workload

One real-time integrated replay in Linux headless system Chrome 159.0.8154.58 with GPU enabled. WebGL reported ANGLE, Mesa Intel Iris Xe Graphics (ADL GT2), OpenGL 4.6 and antialiasing on. Classic at 1920 × 1080 with the default 1440 × 665 terrain canvas. Audio clock active. These are RAF intervals through first contact. The skippable exchange is outside the timing table.

| Phase | FPS | Slow / intervals | p50 / p95 / p99 ms | Mean calls | Mean triangles |
|---|---:|---:|---:|---:|---:|
| Approach | 44.92 | 262 / 2,112 | 16.7 / 33.4 / 33.4 | 135.0 | 2,204,844 |
| P66 0–30 s | 59.77 | 2 / 1,793 | 16.7 / 16.8 / 16.8 | 112.1 | 1,820,924 |
| 30–90 s | 59.50 | 12 / 3,570 | 16.7 / 16.8 / 16.8 | 99.4 | 1,462,285 |
| 90 s to contact | 59.66 | 8 / 2,929 | 16.7 / 16.8 / 16.8 | 96.6 | 1,369,417 |
| Total | 55.90 | 284 / 10,404 | 16.7 / 33.3 / 33.4 | 108.0 | 1,648,686 |

Approach was slowest, with a 50.1 ms worst interval. Its broader view submits more terrain. The final 43 complete one-second samples observed near the end ranged from 53 to 60 FPS. Dust adds shader work on visible surfaces without separate draw calls. The run missed a steady 60 FPS. Confirm sustained 30 FPS on a visible desktop, including approach and full resolution. The separate SwiftShader checks used stepped time for visual inspection.

One Day 3 Linux headless Chrome SwiftShader run at 960 × 533 yielded 0.14 FPS, 19 slow intervals of 20, worst single interval 16,266 ms. Rough software timing only, with concurrent testing and very few samples. Manual flight needs hardware acceleration. Real Mac Safari remains unmeasured.

| Replay seconds | Intervals | Mean ms | Slow |
|---|---:|---:|---:|
| 0–30 | 6 | 5714 | 5 |
| 30–90 | 7 | 8490 | 7 |
| 90–end | 7 | 6985 | 7 |

</details>

## Offline rebuild

Use the [Day 1 downloads](docs/PLAN.md#before-day-1) and [Day 2 rasters](docs/PLAN.md#before-day-2) under data/raw/ and keep the original filenames. Three.js is already vendored. Optional caption sidecars are excluded from build requirements. Tested on Linux with Python 3.12.3, NumPy 1.26.4, SciPy 1.11.4, Pillow 10.2.0 with WebP, shared GDAL 3.8.4 (libgdal.so.34), FFmpeg 6.1.1 with libmp3lame and GNU sha256sum. The Python packages have no other required Python dependencies here. The window reader uses ctypes with system GDAL. Rasterio is unnecessary for this build. Native codec versions can affect output checksums.

    sh scripts/build.sh
    python3 scripts/check_audio.py
    # Optionally regenerate the phone video with sh scripts/mobile.sh
    # from the approved local master if the tracked MP4 is absent.
    sha256sum -c assets.sha256
    node --test

[Sources, uncertainty and credits](SOURCES.md) · [Prompt history](docs/PROMPTS.md) · [Build state](STATE.md)

[MIT](LICENSE) covers original code. Three.js retains its [MIT notice](public/vendor/three/r180/LICENSE). NASA radio, LROC and LOLA products have separate public-domain provenance documented in SOURCES.md.

The [grilling guide](docs/grilling.md) used for project planning comes from [Matt Pocock’s skills repository](https://github.com/mattpocock/skills).
