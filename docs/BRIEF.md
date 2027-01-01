# Contact Light
## Apollo 11 — The Final Descent

Fly the last three minutes of Eagle's descent from Neil Armstrong's seat. Can you steer past West Crater, arrest your drift and land before fuel runs out? The terrain comes from lunar orbit. The voices come from the mission. Your flight diverges at takeover.

Build one English-language, keyboard-controlled desktop browser game for the YC and OpenAI 12 Days of Astra contest. Priorities are technical achievement, a compelling first glimpse on X, and a public, reproducible record of the code and prompts. Complete the core and capture a rough clip by **January 1, 2027**. Release when ready and submit by **January 4**. See [daily plan and source manifest](PLAN.md).

### Four features stay in every release

1. Real landing-site terrain from LROC elevation and imagery.
2. Real NASA mission audio containing air-to-ground communications synchronized to the descent.
3. Near-surface engine dust spreading in shallow radial sheets until ground references disappear.
4. A result comparing the player's landing position, speeds and fuel with Apollo 11.

### Historical contract

Identify **measured** data (mission events, orbital products, recorded voices and documented specifications), **reconstruction** (trajectory between observations, cockpit, local detail, illumination and corrections) and **simulation** (player motion, guidance approximations, collisions, dust, damage and grades). Explain limitations publicly. Source every physical value in SOURCES.md. Use TODO for missing evidence and indicate uncertainty. Keep game rules distinct from historical limits.

| Ground elapsed time | Experience |
|---|---|
| 102:42:35 | Start the reconstructed automatic approach with concise control guidance. Indicate the hazardous intended landing area. |
| 102:42:43 and 102:42:58 | Historical 1202 alarms. Use the recorded exchange where present. No synthesized alarm. |
| 102:43:13 | Historical attitude hold selection. Reconstruct the crew's actions up to handover. |
| 102:43:22 | P66 takeover after 47 seconds. Use the same state on every restart. |
| 102:44:28 | Historical low propellant indication. The player's live fuel state can differ. |
| 102:45:40 | Historical landing reference, 138 seconds after takeover. Player timing is free. |

Derive position, attitude, altitude, velocities and fuel from the mission record. The original 900 m and 150 m estimates are provisional. Document any necessary coverage adjustment. The optional [practice marker](../SOURCES.md#feedback-058--armstrong-landing-marker) shows the mapped touchdown point by default. Toggling it has no effect on scoring.

### Cockpit and controls

Start with the opening scene frozen, title, premise, controls, radio explanation, Start descent, credits, repository link and “Not affiliated with NASA.” A click enables audio. Keep flight keyboard-only. Reconstruct the commander's window, structural framing, landing-point markings, contact light and selected instruments from code. Start in the dark cockpit. In [chase view](../README.md#how-to-fly), drag to look around without steering. Use legible engineering typography, subdued amber and off-white on dark panels.

| Input | Effect |
|---|---|
| W / ↑ and S / ↓ | Command forward and backward pitch rates |
| A / ← and D / → | Command left and right roll rates |
| Q / E | Reduce / increase commanded descent by 1 ft/s per pulse, with controlled key repeat |
| Space | Skip approach, dismiss a safe landing, skip impact after three seconds or retry when the prompt appears one second after results open |
| R | Restart at takeover in manual play or restart the current replay |
| V / M | Switch cockpit and chase views / toggle the practice marker outside the impact sequence |
| Esc | Pause or resume simulation and audio together |
| G / Back to game | Leave the replay and start a fresh manual attempt at takeover, even while paused |

Release a tilt key to stop rotation and hold the new attitude. Tilt against motion to brake, then level out to stop horizontal acceleration. Show this during approach and retain a compact key reminder. Fixed heading simplifies yaw. P66-style guidance throttles within engine limits to achieve commanded vertical rate, compensating for tilt and changing mass. Allow hover and climb within physical limits. No hidden leveling, horizontal braking or adaptive physics.

Always show terrain clearance, actual and commanded vertical rates, a horizontal velocity dot relative to zero, attitude and estimated usable flight time. Use feet and ft/s in flight, SI internally, both systems in results. Compute propellant from thrust and consumption. Distinguish remaining mass, operational reserves and estimated time. Live instruments follow the player throughout. At displayed zero to reserve, show the red warning and an estimate of remaining level-hover seconds to depletion.

### Radio and end of control

Use DVIDS first. Isolate the air-to-ground channel if cleanly separable. If Flight Director and air-to-ground are inseparably mixed, retain and disclose the original mix. Preserve pauses, exchanges and historical 60/30-second calls where present. Explain that recorded calls describe Apollo 11 and can disagree with live instruments. Seek to the correct historical point on skip or retry. No event-driven retiming in v1.

The single narrative edit is at landing. On early success advance to the contact/report segment. On late flight loop recorded line noise from the same channel until success, then start the original contact and report exchange. See [feedback 093](../SOURCES.md#feedback-093--radio-and-reserve). Stop on failure. Never play a successful report over a crash. Verify boundaries by ear. Allow optional key-line subtitles independently transcribed from the audio. No music, added effects, synthesized voices, onboard recorder, broadcast, documentary or video-site audio.

Implement basic contact and automatic engine cutoff first. Late in development, distinguish probe contact, the blue light, automatic shutdown and subsequent settling onto the pads. Document automated cutoff as a gameplay simplification. Clearly indicate when input ends. On success allow a few skippable seconds to see dust settle and hear the report. On damage or crash stop the radio and show the cause during the [exterior impact sequence](../SOURCES.md#feedback-087--unsuccessful-landings). Allow Space to skip after three seconds. Keep the scored state fixed and show the corrective hint and retry on results. Boundary exits go straight to results. Only on the first crash due to drift or excessive tilt, show a short noninteractive 2D animation with key presses, thrust and velocity arrows through acceleration, hold, braking and leveling. Keep retry available.

### Terrain and visibility

- Use the LROC archive's 2 m DTM, high-Sun HIB detail (0.40 m pixels) and HIA surroundings (1.30 m). Extend with NASA LOLA relief over roughly 30 × 30 km and as needed for the horizon. Keep true horizontal and vertical scale. The detailed strip extends only about 1.1 km east of touchdown. Verify actual valid coverage. Align landmarks and coordinate frames before blending.
- Preserve the original 2011 HIB image for the result map. For flight only, remove visible hardware, tracks and their shadows with local samples. Flatten a descent-stage artifact if present in elevation, preserving real terrain. Prefer naturally short shadows. Reduce residual baked shading where needed to prevent double shadows.
- Reconstruct touchdown sunlight at 10.7° elevation, azimuth 88.8° clockwise from north. Neutral to slightly warm soil, dark readable shadows with detail, black starless sky, no atmospheric haze or lens effects. Keep instruments clear. A code-built exterior casts a recognizable moving shadow, including gear and both stages.
- Deterministic fine regolith and decorative stones add detail below orbital resolution. Reconstruct damaging boulders only in evidenced fields. During preprocessing calculate cockpit sight lines, occlusion, projected size and usable warning time against approach speed and braking capability. Include window edges, terrain and expected dust onset. Exclude or clarify hazards that cannot be seen early enough to avoid. Collision geometry must agree with the visible surface.
- Dust responds to height and thrust. Verify onset from mission evidence. Use inexpensive ground-hugging motion with progressive obscuration, leaving instruments readable.

### Outcome and difficulty

Test each pad against terrain and boulders. Distinguish hard vertical impact, tipping from lateral speed or tilt, unsafe footpad support from rock or slope, and fuel exhaustion. If the descent closes the drift limit enough to make less than 2 ft/s of drift the leading crash cause, explain the [hard vertical impact](../SOURCES.md#feedback-102--hard-vertical-impact) and coach Q. Warn before leaving supported geography or climbing to 2,000 ft of local terrain clearance. Either limit ends the attempt with “Outside landing area” separately from physical failures.

Grades are **crash**, **damaged landing**, **safe landing** and **better than Armstrong**. Under [feedback 085](../SOURCES.md#feedback-085--time-to-reserve), the highest grade is a game achievement requiring a safe landing in the dashed zone beyond West Crater, vertical speed ≤1.7 ft/s, horizontal speed ≤2.1 ft/s and more than 30 s to reserve. Score unrounded values with no added speed tolerance. Never score distance to Armstrong's exact spot. Do not award an unsupported historical comparison.

Show player and historical locations, horizontal and vertical speeds, remaining fuel and elapsed flight time over comparable intervals. Use an unretouched 2011 orbital crop showing the actual descent stage with separate markers and the dashed zone overlay. Preserve the underlying pixels and keep the stage visible. Label estimates and missing comparisons honestly.

One difficulty. Aim for most players to crash first and succeed on attempts three to five. Observe 3–5 newcomers without coaching. Tune control response, instrument readability and hints before revisiting any physical assumptions.

### Engineering and release

- Three.js r180, WebGL 2, native JavaScript modules, HTML/CSS, Node tests, Python offline processing. Static public/ deployed by GitHub Actions to GitHub Pages on main with relative URLs. MIT for original code. Preserve separate third-party rights and notices.
- Target 60 FPS and sustained minimum 30 FPS on Iris Xe at 1920 × 1080 in Chrome. Test Safari on a real Mac separately. Allow lower internal 3D resolution and capped device pixel ratio while keeping instruments sharp. Use one minimal developer-only fixed-input replay and fixed physics steps. Report average FPS, slow frames and worst phase. This is separate from any historical ghost. Identify the automatic landing examples with a persistent REPLAY badge in either camera and label their results as replay data.
- Aim for a couple of seconds to start and ≤10 MB cold compressed transfer for everything needed to play, including audio, fonts if any and result assets. Preserve visible quality first. Publish measured totals. Exclude raw inputs, development tools, source maps and mobile-only video. Explain in README that desktop players never fetch that video. No analytics, cookies, tracking or backend.
- Phones get a short gameplay video and desktop invitation. The owner aims to capture 30–45 seconds for mobile and X. Open with a strong flight frame and “Real lunar terrain. Real Apollo 11 voices. Can you land it?” in the first 2–3 seconds. Show takeover, crater, fuel call, dust, contact, report and comparison.
- External creative material must come from NASA or verified official mission-partner products. Credit every source in SOURCES.md and in game. No NASA logo, patch, astronaut likenesses or figures, or implication of endorsement. Use Lunar Surface Journal timestamps as facts only. Never copy transcript or commentary.

### Original scope review plan

The release includes the [chase camera](../README.md#how-to-fly) and [practice marker](../SOURCES.md#feedback-058--armstrong-landing-marker). The following was the original priority order.

On December 31 discuss progress and budget with the owner. Ghost trajectory, external camera and guidance computer display stay out unless the core is complete by then and additions are agreed. Event-triggered radio may be reconsidered after that review. Cut in order from ghost, external camera, guidance display, key-line subtitles, then automatic approach. If needed, begin at takeover with matched radio. Protect the four essentials and January 1 recording.
