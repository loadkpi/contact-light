# Day 2 • 2026-12-26

Static landing site ready for Day 3. Run per README. Five views and crop comparison, four stitched LROC/LOLA levels, historical solar direction, corrected flight images, untouched result PNG and 13 slope candidates. Historical left-channel radio unchanged. 9.85 MB public/ including result. No dynamics, collision, replay or FPS test yet.

Checks passed for downloads, deterministic rebuild, audio correlation, six Node tests including edge topology and 25 camera rays. Software EGL rendered the five poses with the terrain shaders. Sandbox prevents HTTP and Chromium. Host WebGL, visual review of rims, shadows, crop masks and seams, Iris Xe and Mac Safari pending. See SOURCES.md for label conflict, registration and uncertainties. No confirmed tape ID.

Next Day 3 per docs/PLAN.md. Derive and check trajectory, takeover, physics and fixed replay. Inspection poses are illustrative. Mission report in docs/, TN and Eppler in data/raw/. Download missing LM manual and audio catalog to data/raw/references/ per plan.

## Git handoff

Owner initialized main. This sandbox can read .git but staging fails on read-only .git/index.lock. The initial commits are in data/contact-light.bundle (ignored). No remote or deployment. If main already has commits, skip initial import and inspect git log. Otherwise, on the host with unborn main and empty index, import without changing working files.

    git status -sb
    git bundle verify data/contact-light.bundle
    git fetch ./data/contact-light.bundle main
    git update-ref refs/heads/main FETCH_HEAD 0000000000000000000000000000000000000000 && git read-tree HEAD
    git status -sb
    git log --oneline -3

Review public prompt history for Plus usage details and author email before publishing. With verified origin run `git push -u origin main`. If creating a new public GitHub repository use `gh repo create contact-light --public --source=. --remote=origin --push`. Set Pages source to GitHub Actions and check `gh run list --workflow pages.yml`.
