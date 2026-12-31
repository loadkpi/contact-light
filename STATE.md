# Day 8 · First attempts

Local release candidate b482975 on main. The drift gauge shows combined speed, the strip reports its trend and the first drift or tilt crash illustrates braking on the relevant axis. Space retries immediately. Input timing changed at handover and retry. Flight rates and scoring are unchanged.

96 tests and seven asset hashes passed. Fixed landing at tick 8137. Headless Chrome checked the lesson with a stub renderer. [Evidence](SOURCES.md#day-8--first-attempts). No volunteer attempt counts. Difficulty unvalidated. Plus balance unavailable. Approved [rough cut visuals](docs/DAY-7.md) retained.

Next Day 9. Verify foreground Iris Xe, real Mac Safari, cold load, radio by ear and phone playback. Finish mobile video and release materials. Tape ID provisional, probes and settling omitted, comparable usable fuel and top grade unresolved.

No remote, push or deployment. Plus mentions approved. Await explicit approval to publish the repository and enable Pages. Confirm the destination before adding its in-game link. For a new repository under the current account after approval, run from the repository root

    gh repo create loadkpi/contact-light --public --source=. --remote=origin
    git push -u origin main
    gh api --method POST repos/loadkpi/contact-light/pages -f build_type=workflow
    gh workflow run pages.yml --ref main

If a repository already exists, use `git remote add origin '<verified-repository-URL>'` instead of creation. Check history before pushing. Skip Pages setup if enabled. Verify the Actions run and live URL.
