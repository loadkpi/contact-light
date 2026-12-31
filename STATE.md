# Day 9 · Local release candidate

Main build 8df2922. [Release measurements](README.md#release-measurements) · [X and YC drafts](docs/RELEASE.md) · [Fuel evidence](SOURCES.md#cutoff-inventory).

100 tests and 8 asset hashes passed in a fresh clone. Integrated replay SAFE LANDING at tick 8137. Iris Xe Chrome at 1080p averaged 58.29 FPS excluding pauses. With focus emulated, 56.39 FPS and lowest rolling 5 s 43.6. Desktop through results 8,231,326 encoded bytes locally. Phone clip 2,935,537 bytes. Wider HIB retained. No new difficulty observations. Plus balance unavailable.

Hold release. Matched burnable fuel and speed uncertainty unresolved, top achievement disabled. Tape ID provisional, probes and settling omitted. Pending uninterrupted foreground timing, radio by ear, real Safari and phone checks. Day 10 after approval · verify live links and transfer, then owner posts and submits by January 4.

No remote, push or deployment. Plus mentions approved. Await explicit approval to publish the repository and enable Pages. Confirm the destination before adding its in-game link. For a new repository under the current account after approval, run from the repository root

    gh repo create loadkpi/contact-light --public --source=. --remote=origin
    git push -u origin main
    gh api --method POST repos/loadkpi/contact-light/pages -f build_type=workflow
    gh workflow run pages.yml --ref main

If a repository already exists, use `git remote add origin '<verified-repository-URL>'` instead of creation. Check history before pushing. Skip Pages setup if enabled. Verify the Actions run and live URL.
