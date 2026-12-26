# Day 3 • 2026-12-26

Manual P66 at /?flight=1 and 138 s fixed replay at /?flight=replay. R restarts. See README for controls and measurements, SOURCES.md for estimates. Day 2 terrain, lighting, images and independent radio unchanged. Owner accepted West and Rim. Flight silent. Point clearance only, no historical scoring.

16 Node tests pass including terrain, shadows, inputs, mass and identical replay checkpoints across four cadences. Headless Chrome SwiftShader completed at tick 8280 with 353.030836 kg and matched Node. Manual keys and reset smoke passed. Software rendering 0.14 FPS at 960 × 533, unusable for play. Need accelerated Iris Xe Chrome and Mac Safari timing. Track, lateral sign, attitude, throttle performance and reserve have uncertainty. Tape ID pending.

Next Day 4 cockpit and instruments per docs/PLAN.md. No further downloads identified. Check manual handling and phase statistics on hardware first.

## Git handoff

Local main only. No configured remote or deployment. Review public prompt history for Plus usage details and author email before publishing. With verified origin run `git push -u origin main`. If creating a new public GitHub repository use `gh repo create contact-light --public --source=. --remote=origin --push`. Set Pages source to GitHub Actions and check `gh run list --workflow pages.yml`.
