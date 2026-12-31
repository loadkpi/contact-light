# Day 7 rough cut

[Run locally](../README.md#run-locally), open [the integrated replay](http://localhost:8000/?marker=0&replay=integrated) and click **Start replay with radio**. Keep the tab visible. Leave Space alone for the full approach. V switches cameras. The replay has no benchmark overlay. Keep M untouched. The capture URL hides the Armstrong marker and range panel in both views. The final comparison map keeps its landing symbols. Use headphones to check the calls against [the recording notes](../SOURCES.md#recorded-radio).

## Shot list

Times are seconds. Replay zero is the start of the approach. Ranges exclude their end. Only the edit compresses time. The replay still flies the entire route.

| Rough cut | Replay | Camera and action |
|---|---|---|
| 0–7.5 | 41.5–49 | Dark cockpit over West Crater. Opening line for 2.9 s. P66 starts at 5.5 s. |
| 7.5–13.3 | 52–57.8 | V to chase. Watch Eagle clear the rim. |
| 13.3–17.8 | 146–150.5 | Chase. Watch the moving shadow during the recorded fuel warning. |
| 17.8–23.3 | 174–179.5 | V to cockpit. Dust obscures the ground beneath the shadow. |
| 23.3–30.3 | 179.5–186.5 | V to chase. The blue lamp comes on at about 26.43 s. Watch the dust clear and listen for contact. |
| 30.3–35.3 | Landed | V to cockpit for the start of the crew report. |
| 35.3–40.6 | Results | Hold the comparison and orbital map under the end of the report. Leave one second of silence. |

## Local master

The ignored master is `data/raw/contact-light-rough.mp4`. Its source frames are in `data/checks/074/frames/`. From the project root run `sh scripts/rough.sh` with FFmpeg 6.1 and Liberation Sans Bold installed. The command refuses to overwrite an existing master. Keep raw footage and exports outside Git.

For another capture, record the browser with tab audio at 1920 × 1080 and 30 fps. Use the table above to trim the shots. The original used headless Chrome with the replay clock stepped by 1/30 s and the Web Audio schedule logged. For the encoder, number the selected full-size JPEG frames from 0000 through 0908 in order, then save the settled cockpit at replay second 201.5 as 0909 and the loaded map at 211 as 0910. The final two shots are static. The encoder reads the same mono recording used in the browser, follows the captured contact edit, and carries the final radio call over the map. Only use these offsets for this replay.
