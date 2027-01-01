# Contact Light delivery plan

**December 26, 2026 – January 4, 2027 · Europe/Athens**  
One autonomous task per date. Nine build and release sessions plus a deadline reserve. **January 1 requires all four essentials together and a rough clip.** Release as soon as ready. The owner submits by January 4.

Start a fresh session with the day's quoted prompt and one message of feedback. [AGENTS.md](../AGENTS.md) applies every day. Read [the brief](BRIEF.md) for product decisions. Spend about 10–15 minutes reviewing each build within the owner's one-hour daily window. Start long downloads early. Use remaining time for feedback, device testing, capture or release.

At planning time 94% of the weekly allowance remained. Seven sessions at about 12 percentage points each leave 10 in reserve. These are planning estimates. Check actual remaining usage daily and on December 31. The reset around January 2 is uncertain. Avoid dependence on it.

## Owner preparation and exact downloads

Use the network-enabled host. Save each linked file under its displayed name, preserving case. Keep raw originals local and untouched. The agent records byte lengths and SHA-256 checksums after download and checks file types, raster metadata, valid coverage and actual audio content. Reject HTML login pages saved as binaries. Links and catalog descriptions are planning references. No local files have yet been decoded.

### Before Day 1

Use `data/raw/` for the two LROC archive files and the DVIDS recording. **Both GeoTIFFs were already present on December 26** at the expected approximate sizes. Keep them for Day 1 validation. The DVIDS recording was still missing.

| File | Expected size or duration | Purpose |
|---|---|---|
| [NAC_DTM_APOLLO11.TIF](https://pds.lroc.im-ldi.com/data/LRO-L-LROC-5-RDR-V1.0/LROLRC_2001/DATA/SDP/NAC_DTM/APOLLO11/NAC_DTM_APOLLO11.TIF) | 112.67 MB | 2 m elevation [product](https://data.lroc.im-ldi.com/lroc/view_rdr/NAC_DTM_APOLLO11) |
| [NAC_ROI_APOLLO11HIB_E006N0235.TIF](https://pds.lroc.im-ldi.com/data/LRO-L-LROC-5-RDR-V1.0/LROLRC_2001/EXTRAS/BROWSE/NAC_ROI/APOLLO11HIB/NAC_ROI_APOLLO11HIB_E006N0235.TIF) | 487.11 MB | [2011 high-Sun B](https://data.lroc.im-ldi.com/lroc/view_rdr/NAC_ROI_APOLLO11HIB), 0.40 m detail and original results image |
| [DOD_100738653.mp3](https://www.dvidshub.net/audio/32156/apollo-11) | 36m 50s | NASA public-domain DVIDS item 32156, catalog path 1302/DOD_100738653.mp3. Use the item's Download action, signing in if requested. Save the full original under this basename. |

**Audio interval** — retain GET **102:42:35 through 102:46:30** (3m 55s), with several seconds of handles during preparation. GET means elapsed time since launch. These are mission times, not MP3 offsets. Keep the whole raw file. Day 1 must identify the file offsets by listening to corresponding transmissions near the opening, P66 (102:43:22), contact (about 102:45:40) and postlanding report (about 102:45:58). Check drift, pauses, channel layout and continuity. Record actual cue offsets and the pre-contact hold point. Never borrow offsets from another tape.

The duration suggests tape 550-AAG, described in the [NASA audio catalog, p. 13](https://www.nasa.gov/wp-content/uploads/static/history/alsj/NASA-Audio-Archive_Digital-Audio-File_Metadata.pdf#page=13). Identity and channel separation need verification. Extract a clean A/G channel if available. An inseparable Flight Director plus A/G mix is approved as recorded. If the file lacks the interval, contains excluded material or is inaccessible, report the exact issue immediately. Continue terrain work. No silent substitution.

**Runtime source** — place all three adjacent in `public/vendor/three/r180/` for Git. Use the raw files from the same upstream tag. No CDN or npm installation is required for rendering.

- [three.module.js](https://raw.githubusercontent.com/mrdoob/three.js/r180/build/three.module.js) is the browser entry point.
- [three.core.js](https://raw.githubusercontent.com/mrdoob/three.js/r180/build/three.core.js) is its relative dependency.
- [LICENSE](https://raw.githubusercontent.com/mrdoob/three.js/r180/LICENSE) is the upstream notice.

### Before Day 2

Save all four in `data/raw/`. LROC imagery must come directly from the LROC archive. This selection replaces the 1.9 GB HIB IMG, lower-Sun stereo orthophoto, exaggerated STL and global CGI Moon Kit.

| File | Purpose |
|---|---|
| [NAC_ROI_APOLLO11HIA_E010N0234.TIF](https://pds.lroc.im-ldi.com/data/LRO-L-LROC-5-RDR-V1.0/LROLRC_2001/EXTRAS/BROWSE/NAC_ROI/APOLLO11HIA/NAC_ROI_APOLLO11HIA_E010N0234.TIF) | 850.64 MB [high-Sun A](https://data.lroc.im-ldi.com/lroc/view_rdr/NAC_ROI_APOLLO11HIA), 1.30 m surroundings |
| [LDEM_512_00N_45N_000_090.JP2](https://imbrium.mit.edu/DATA/LOLA_GDR/CYLINDRICAL/JP2/LDEM_512_00N_45N_000_090.JP2) | 286,135,841 bytes, NASA LOLA relief at approximately 59 m grid spacing |
| [LDEM_512_00N_45N_000_090_AUX.XML](https://imbrium.mit.edu/DATA/LOLA_GDR/CYLINDRICAL/JP2/LDEM_512_00N_45N_000_090_AUX.XML) | Companion metadata. [NASA PDS mirror](https://pds-geosciences.wustl.edu/lro/lro-l-lola-3-rdr-v1/lrolol_1xxx/data/lola_gdr/cylindrical/jp2/ldem_512_00n_45n_000_090_aux.xml) · [directory](https://pds-geosciences.wustl.edu/lro/lro-l-lola-3-rdr-v1/lrolol_1xxx/data/lola_gdr/cylindrical/jp2/) lists 2773 bytes. Save with the uppercase name at left. |
| [LDEM_512_00N_45N_000_090_JP2.LBL](https://imbrium.mit.edu/DATA/LOLA_GDR/CYLINDRICAL/JP2/LDEM_512_00N_45N_000_090_JP2.LBL) | PDS label for units, scaling, datum and projection |

### Mission references for offline work

Save these PDFs in `data/raw/references/` before Day 1 for timing and Day 3 for the remaining physics references. Use the local names below. Only open relevant sections. Keep reference documents out of the shipped game.

| Local file and source | Look up |
|---|---|
| [A11_MissionReport.pdf](https://www.nasa.gov/wp-content/uploads/static/apollo50th/pdf/A11_MissionReport.pdf) | §5.1 and table 5-I, P66, trajectory, touchdown and propellant evidence |
| [19720018205.pdf](https://ntrs.nasa.gov/api/citations/19720018205/downloads/19720018205.pdf) | Table IV and figure 22, descent chronology and geometry |
| [LMA790-3-LM-2.1.pdf](https://www.nasa.gov/wp-content/uploads/static/history/alsj/LMA790-3-LM-2.1.pdf) | §2.1.3.5.1, PDF p. 27, proportional rotation command and neutral attitude hold |
| [eppler-slides-apollo-lunar-landing-experience-report-20070-r4.pdf](https://www.nasa.gov/wp-content/uploads/2023/06/eppler-slides-apollo-lunar-landing-experience-report-20070-r4.pdf) | Slide 68, direction of 1 ft/s descent-rate changes |
| [HLS-PAP-039.pdf](https://ntrs.nasa.gov/api/citations/20230014980/downloads/HLS-PAP-039%20HLS%20White%20Paper%20Non-Design.pdf) | Table 3.6-1, historical solar direction. Needed Day 2 |
| [NASA-Audio-Archive_Digital-Audio-File_Metadata.pdf](https://www.nasa.gov/wp-content/uploads/static/history/alsj/NASA-Audio-Archive_Digital-Audio-File_Metadata.pdf) | Tape 550-AAG catalog description, Day 1 |

Additional citation pointers for SOURCES.md include [landing location](https://lroc.im-ldi.com/featured_sites/apollo-11/simple-traverse), [LROC terms and credit](https://www.lroc.im-ldi.com/about/terms), [mapped equipment](https://data.lroc.im-ldi.com/lroc/view_rdr/SHAPEFILE_APOLLO_11) and [radio timestamps](https://www.nasa.gov/wp-content/uploads/static/history/alsj/a11/a11.landing.html). Credit LROC as NASA/GSFC/Arizona State University. Verify terms for each product. No Journal prose or transcript download needed. Resolve missing physics evidence with a narrowly scoped Sol lookup only when it blocks work.

### Host setup

Node 24, Python 3.12, uv, FFmpeg and ffprobe were visible during planning. Python raster bindings and JP2 decoding remain untested. Proposed host environment for Python 3.12 on Linux, run from the project root in a network-enabled terminal before Day 1:

    uv venv --python 3.12 .venv
    uv pip install --python .venv/bin/python numpy==2.2.6 rasterio==1.4.3 Pillow==11.2.1

Reuse a compatible existing environment if present. Day 1 verifies imports and records the working dependency versions including transitive pins. Test GDAL's JP2OpenJPEG driver on Day 2. Keep the environment out of Git. Serve public/ locally with `python3 -m http.server 8000 --directory public` and open `localhost:8000`. The [published game](https://loadkpi.github.io/contact-light/) runs on GitHub Pages. Use Node's built-in test runner.

**Git access** — planning saw an empty read-only .git mount. Inspect the actual host checkout with `git status` and `git remote -v`. Preserve existing history. Only if the host directory is genuinely uninitialized, initialize it there with `git init -b main`. Prepare a public contact-light repository under the owner's GitHub account. If there is no remote or existing GitHub repository, after the first reviewed local commit use `gh repo create contact-light --public --source=. --remote=origin --push`. For an existing configured origin use `git push -u origin main` after verifying the destination. Select GitHub Actions as the Pages source. The agent performs authorized steps where possible and supplies exact pending commands when blocked. Never replace a hidden .git or commit raw data.

## Daily execution

Each day inherits all previous working behavior and uses existing outputs unless listed. Every task includes tests, a working committed build when permitted, updated state and source records, and a short owner handoff per AGENTS.md. Keep feedback and the daily prompt in one message. A fallback keeps work moving and leaves the unmet check visible in STATE.md.

### Day 1 · Saturday, December 26 — Prove the inputs

> Apply my feedback and execute Day 1 of docs/PLAN.md. Deliver a locally playable terrain and audio prototype, check provenance and establish the public project workflow. Follow AGENTS.md.

**Inputs** — Day 1 files, setup and mission timing references above. Create .gitignore before staging anything. Initialize README, MIT LICENSE for original work, STATE.md, SOURCES.md, public/, tests, processing scripts and Pages deployment. Make the first meaningful commits promptly. Verify vendor imports, build a small geographically correct raster crop, display relief from an oblique view and start the trimmed recording only on click. Give the owner short audio samples or seek times to confirm by ear. Omit final cockpit and physics.

**Pass** — actual terrain with documented bounds and orientation renders in WebGL 2, audio identification and channel decision are recorded, and clean checkout serves processed files with no raw directory. If inputs are missing, deliver the working independent portion and exact missing filenames. Never pass placeholder imagery off as lunar data.

**Owner test** — open locally, confirm silence before clicking and clear mission audio afterward. Listen at the supplied approach, contact and report markers. Check the relief looks like depressions rather than raised craters. Verify public repository, prompt history, licensing and raw exclusions.

### Day 2 · Sunday, December 27 — Build the landing site

> Apply my feedback and execute Day 2. Build the reproducible LROC and LOLA terrain pipeline, including separate flight and results imagery. Validate alignment, lighting and coverage.

**Inputs** — all terrain files, sunlight reference and Day 1 renderer. Process windowed reads in Python. Use lunar coordinates and a common height datum. Verify the [published site](https://lroc.im-ldi.com/featured_sites/apollo-11/simple-traverse) near 0.67416° N, 23.47314° E in the applicable frame. Compare recognizable landmarks, actual footprints and elevations across seams. Save a clean unretouched HIB crop before flight corrections. Generate detail levels, deterministic soil detail, light and hazard candidates. Keep fine collision decisions for Day 5.

**Pass** — reproducible assets with recorded scales, landmark residuals, correction masks, compressed sizes and no missing ground on the approach. If JP2 is blocked, retain validated local coverage and explicitly constrain the preview until decoded. Never stretch the DTM to fill gaps.

**Owner test** — compare provided approach and close views. Look for floating shadows, doubled rims, visible seams or blurry ground. Compare the two site crops. The stage must remain identifiable on the original and absent from the flight scene.

### Day 3 · Monday, December 28 — Make flight repeatable

> Apply my feedback and execute Day 3. Implement sourced fixed-step descent dynamics, takeover state and minimal deterministic replay with automated tests.

**Inputs** — reference PDFs and terrain. Derive time-tagged takeover state, coordinate transforms, gravity, mass, thrust bounds, consumption, guidance and fuel reserves. Verify each physical parameter. Integrate translation, rate-command attitude hold, fixed yaw and descent control. Keep the test flight accessible through a developer URL parameter. Record input ticks, state checks and per-phase frame timings. Use a simple flight readout until Day 4.

**Pass** — check thrust direction, coasting, held tilt, braking, hover, climb, saturation, mass loss and 1 ft/s pulses. Different display cadences reproduce the same simulation result within documented numerical tolerance. Distinguish derived estimates from unknowns. Keep unsupported historical scoring disabled.

**Owner test** — tap forward, release and observe held tilt. Brake with opposite tilt, then level out. Change vertical rate with Q/E. Run the same replay twice and compare final state and fuel.

### Day 4 · Tuesday, December 29 — Fly from the commander's seat

> Apply my feedback and execute Day 4. Integrate the fixed cockpit, instruments and all manual controls with the reproducible takeover state. Keep the view readable on both laptops.

**Inputs** — Day 3 flight and Day 2 terrain. Build window, markings, structural frame, six live instruments, compact key guide, start screen, credits, pause and instant restart. Include the repository link and affiliation disclaimer. Record camera geometry for the hazard visibility calculation. Use direct takeover until automatic approach is integrated.

**Pass** — keyboard-only flight after activation, no scrolling or stuck inputs, stable attitude on release, readable velocity direction and units. Pause freezes simulation and audio. On slower hardware simplify decorative geometry first.

**Owner test** — fly without referencing external instructions. Confirm a left drift is distinguishable from a left tilt. Pause, resume, restart and try Safari. Report any obscured terrain or hard-to-read instrument.

### Day 5 · Wednesday, December 30 — Complete the landing loop

> Apply my feedback and execute Day 5. Integrate visible hazards, landing outcomes, fuel, instant retry and historical results with the unmodified orbital image.

**Inputs** — collision surface, camera geometry and sourced touchdown data. Calculate hazard visibility and available avoidance time offline. Check pad contacts, impact velocities, tilt, ground support, fuel and boundary exits. Establish a simple geographically backed clear zone. Implement all grades, one hint per failure and a basic contact/cutoff sequence. Show the real stage on the map with separate overlays. No exact-coordinate bonus.

**Pass** — automated cases cover the four physical failures, boundary warning, damaged and safe results and achievement logic. Verify a successful reproducible replay. No invisible harmful detail. Show unavailable values honestly and flag any missing mandatory comparison as a release blocker.

**Owner test** — attempt a fast descent and a sideways landing, then run the safe replay. Check causes, useful hints, immediate retry, result units and historical marker. Defer friend invitations until closer to the final stage per owner feedback 039.

### Day 6 · Thursday, December 31 — Integrate the historical flight

> Apply my feedback and execute Day 6. Connect historical approach, synchronized radio and thrust-driven dust to the complete landing loop. Report the scope review before adding optional work.

**Inputs** — verified cues, trajectory and successful replay. Add 47-second intro, hazard indication, hold tutorial, handover and skip. Implement the single landing audio exception, failure silence and skippable end state. Add radial dust, moving code-built lander shadow and preserve instrument contrast. Extend replay from approach through touchdown.

**Pass** — test skip, pause, restart, early and late landings, crash, fuel discrepancy and report gating. No state jump at handover. Review remaining allowance, all four essentials and unresolved risks with the owner. Defer optional features unless explicitly agreed. If necessary cut the approach per BRIEF.md and keep manual radio synchronization.

**Owner test** — play through the approach, skip on another run, crash and retry. Observe dust sliding outwards, shadow and visibility of potential hazards before dust. Listen for accidental reports on crashes. Give the scope decision and budget update in one message.

### Day 7 · Friday, January 1 — Core complete and rough clip

> Apply my feedback and execute Day 7. Close every core blocker, verify an integrated flight and prepare a clean capture run for today's rough 30–45 second clip. Prioritize that milestone over optional work.

**Inputs** — integrated build, recorded controls and confirmed radio cues. Finish contact indication, automatic shutdown, settling and clear end-of-control message. Add distinct probe geometry late if verified. Run successful and failure paths, check all four essentials and resolve the worst defects. Provide a clean replay with benchmark text hidden, shot cue sheet and local encoding instructions. The owner plans to capture. If available, use an owner-provided recording to assemble the rough cut.

**Pass** — complete flight on real terrain with mission voices, obscuring dust and real comparison. A playable rough clip exists and has been watched with sound. If capture is pending, report it explicitly and keep the clean run ready. Do not spend the remaining allowance on stretch features.

**Owner test and capture** — verify normal play and replay. Record a successful flight with browser audio. Select the strongest cockpit frame for the first 2–3 seconds with the one-line hook in BRIEF.md. Cut to takeover, crater avoidance, fuel warning, dust, contact, report and map. Keep 30–45 seconds, watch on a phone and retain the master locally outside Git. Save the rough clip as `data/raw/contact-light-rough.mp4`.

### Day 8 · Saturday, January 2 — Tune the first attempts

> Apply my feedback and execute Day 8. Use observed crashes to improve clarity and control response, finish the contextual animation and polish the release candidate within the actual remaining allowance.

**Inputs** — volunteer observations, benchmark and rough clip. Prioritize missed core checks if the reset is late. Add the short keypress animation only after the first relevant crash. Tune sensitivity, hints and readability. Refine probe timing if supported. Optional independently transcribed key-line subtitles come last. Follow the December 31 decision.

**Pass** — restart remains immediate, learning animation never blocks it or repeats during the session, replay remains stable and physical limits remain sourced. Record observed attempt counts and sample size. If no volunteers are available, report difficulty as unvalidated.

**Owner test** — check first and repeated drift failures, a vertical crash and successful landing. Collect first-success counts from 3–5 uncoached players when available. Identify confusing controls and any hazards they could not see. Check the rough clip's opening without sound.

### Day 9 · Sunday, January 3 — Validate and release

> Apply my feedback and execute Day 9. Verify the release on the fixed replay, optimize cold download and rendering, finish mobile video, public documentation and submission materials. Deploy tested work when permitted.

**Inputs** — release build and owner-approved gameplay capture. Encode a lightweight mobile cut with the same opening hook. Keep it off the desktop request path. Test project-relative URLs, credit links, licenses and fresh-checkout behavior. Publish README with controls, provenance, limitations, prompt link, measured transfer and video exclusion rationale. Prepare X copy and the [YC entry](https://astra-games.ycombinator.com/?submit=1) for the owner. Move release checks earlier if ready.

**Pass** — log actual hardware, browser, viewport, rendering resolution, average FPS, slow frames and worst phase on the same input replay. Target 60 FPS, sustained floor 30 on Iris Xe Chrome at 1080p. Measure cold compressed bytes through results and time to start. Target ≤10 MB. Lower internal 3D resolution before sacrificing readability. Report misses. Verify real Safari separately. A phone receives the video and invitation without desktop assets.

**Owner test** — supply Iris Xe and Mac replay results, try the deployed link from a fresh browser, check audio activation and mobile playback, verify README and prompt history. Once ready, publish the X clip and submit the live game, repository, prompts and X link using your YC account. Save the submission receipt.

### Day 10 · Monday, January 4 — Deadline reserve

> Apply my feedback and execute Day 10. Audit the live submission, fix only release-blocking defects, rerun affected checks and leave the repository and handoff current.

**Inputs** — deployed URLs, latest evidence and owner submission status. If already submitted, verify links and avoid unnecessary changes. Otherwise prioritize a working live game and owner submission immediately. If Pages fails, diagnose deployment permissions and project-relative paths first. No new features.

**Pass** — live URL, public code, prompts, credits and clip work. Record tested revision and distinguish submitted, pending review and listed. Do not infer completion from an available form. If no changes are needed, retain the tested build and log the review.

**Owner test** — open all public links signed out. Start, skip, land via the verified run and retry. Confirm entry and X post linkage before the January 4 project deadline. [YC instructions](https://astra-games.ycombinator.com/llms.txt) describe review. The [announcement mirror](https://community.openai.com/t/12-days-of-astra-build-something-awesome-in-3d-and-compete-for-8-5k-in-openai-api-credits/1448277) reports January 5 with no precise time zone. Keep the earlier deadline.
