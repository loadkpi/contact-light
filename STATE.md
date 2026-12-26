# Day 2 • 2026-12-26

Static landing site ready for Day 3. Run per README. Five views and crop comparison, four stitched LROC/LOLA levels, historical solar direction, corrected flight images, untouched result PNG and 13 slope candidates. Historical left-channel radio unchanged. 9.85 MB public/ including result. No dynamics, collision, replay or FPS test yet.

Checks passed for downloads, deterministic rebuild, audio correlation, eight Node tests including edge topology, 25 camera rays and West shadow continuity on the far wall and both flanks. Software EGL rendered the five poses with the terrain shaders. West flank lighting filtered locally. Rim centre unchanged in software, sides softened. Check fine detail and added vertex buffer cost on hardware. Original result and heights unchanged. Owner accepted the shadow fix in browser. Crop masks, seams, Iris Xe performance and Mac Safari checks pending. See SOURCES.md for label conflict, registration and uncertainties. No confirmed tape ID.

Local smoke test passed outside the workspace sandbox with system google-chrome --headless --use-angle=swiftshader --enable-unsafe-swiftshader and a temporary profile. Approach canvas reported ready. Use only for trusted local content. Software rendering cannot validate hardware FPS.

Next Day 3 per docs/PLAN.md. Derive and check trajectory, takeover, physics and fixed replay. Inspection poses are illustrative. Mission report in docs/, TN and Eppler in data/raw/. LM manual and audio catalog verified present in data/raw/references/.

## Git handoff

Bundled history restored to main. No remote or deployment. Review public prompt history for Plus usage details and author email before publishing. With verified origin run `git push -u origin main`. If creating a new public GitHub repository use `gh repo create contact-light --public --source=. --remote=origin --push`. Set Pages source to GitHub Actions and check `gh run list --workflow pages.yml`.
