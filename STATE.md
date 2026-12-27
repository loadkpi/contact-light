# Day 3 • Feedback 2026-12-27

Manual P66 at /?flight=1 and 138 s fixed replay at /?flight=replay. R restarts. See README for controls and measurements, SOURCES.md for estimates. Day 2 terrain, lighting, images and independent radio unchanged. Owner accepted West and Rim. Flight silent. Point clearance only, no historical scoring.

17 Node tests pass including terrain, shadows, inputs, mass and identical replay checkpoints across four cadences. Headless Chrome SwiftShader completed at tick 8280 with 353.030836 kg and matched Node. Manual keys and reset smoke passed. Software rendering 0.14 FPS at 960 × 533, unusable for play. Track, lateral sign, attitude, throttle performance and reserve have uncertainty. Tape ID pending.

Owner reported 20 FPS initially. Two separate completed 138 s replays at 1440×781 averaged 33.9 FPS with 368 slow frames (~7.9%) and 43.8 FPS with 753 slow frames (~12.5%). Shares use rounded FPS × 138 s for estimated total frames. Both rank 0–30 s worst by mean frame time. Exact frame counts and device unknown. Sustained 30 FPS unverified. Inspect opening phase first. Iris Xe Chrome and Mac Safari checks pending.

Next Day 4 cockpit and instruments per docs/PLAN.md. No further downloads identified. Check manual handling and phase statistics on hardware first.

## Git handoff

Local main only. No configured remote or deployment. Review public prompt history for Plus usage details and author email before publishing. With verified origin run `git push -u origin main`. If creating a new public GitHub repository use `gh repo create contact-light --public --source=. --remote=origin --push`. Set Pages source to GitHub Actions and check `gh run list --workflow pages.yml`.
