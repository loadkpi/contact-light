# Contact Light evidence • Days 1–2

[Input SHA-256](inputs.sha256) identifies local copies. [Output SHA-256](assets.sha256) identifies the committed-format derivatives. Sizes below are bytes. These hashes detect changes from the first local inspection. TODO compare against independent archive checksums if supplied. Rebuild steps and versions are in [README](README.md).

## Measured terrain

NASA/GSFC/Arizona State University. [LROC terms §§1–2](https://www.lroc.im-ldi.com/about/terms) cover public-domain PDS products. The preview uses derived data, with credit in the page footer.

- [NAC_DTM_APOLLO11](https://data.lroc.im-ldi.com/lroc/view_rdr/NAC_DTM_APOLLO11), [PDS GeoTIFF](https://pds.lroc.im-ldi.com/data/LRO-L-LROC-5-RDR-V1.0/LROLRC_2001/DATA/SDP/NAC_DTM/APOLLO11/NAC_DTM_APOLLO11.TIF), 118142727. GDAL band 1, 2111 × 13978, float32, nodata −3.402823e38. Origin (−4748754, 37496) m, steps (+2, −2) m, central meridian 180° E, standard parallel 1° N.
- [NAC_ROI_APOLLO11HIB](https://data.lroc.im-ldi.com/lroc/view_rdr/NAC_ROI_APOLLO11), [2011 high-Sun B browse GeoTIFF](https://pds.lroc.im-ldi.com/data/LRO-L-LROC-5-RDR-V1.0/LROLRC_2001/EXTRAS/BROWSE/NAC_ROI/APOLLO11HIB/NAC_ROI_APOLLO11HIB_E006N0235.TIF), 510767323. Band 1, 6950 × 73407, 8-bit grey, nodata 0. Origin (−1572, 33832) m, steps (+0.4, −0.4) m, central meridian 23.5° E, standard parallel 0.6° N. GDAL reads the full height despite the shorter height reported by file(1).

Both GeoTIFF WKT headers give equirectangular coordinates on a sphere of radius 1737400 m, zero false offsets, east and north positive. Origins are upper left edges. Using radians, x = R (longitude − central meridian) cos(standard parallel), y = R latitude. Near the site, the middle row of a ten-row probe at DTM row 8529 had valid outer columns 37–2088 and HIB row 33485 had 266–6645. These are sample bounds only.

## Day 1 preview reconstruction (superseded)

DTM columns 1562–1946 and rows 8374–8758 inclusive, zero based, sampled at centres. The resulting 768 × 768 m square lies east of the [landing point](https://lroc.im-ldi.com/featured_sites/apollo-11/simple-traverse). Bounds 23.47534735–23.50067822° E and 0.65886519–0.68419221° N are grid calculations, with absolute accuracy unverified. No gaps in either window. DTM values −1957.390 to −1923.624 taken as metres. TODO verify vertical datum, accuracy and landmark registration before combining with LOLA. No exaggeration. height.bin stores north-first rows of 385 little-endian unsigned centimetre offsets above −1958 m, rounding error ≤0.005 m. site.json carries the bounds, base and grid size.

The corners project to HIB edge coordinates (2061.225, 32712.5) and (3981.412, 34632.5). Bilinear sampling gives surface.jpg, 1920 square, quality 93. The preview compresses broad brightness variation and boosts fine contrast. The raw original remains local for the results map. The visible shading combines the photograph's baked light and an illustrative directional light from the east and north with ambient fill. No historical lighting claim. Three.js axes +X east, +Y up, +Z south. The centre of the square at base height is the origin. Camera at (345,330,26) m aims at (102,6,26) m, 35° vertical field reduced on wide screens. These are display choices. No flight simulation yet.

### December 26 visual correction

In the old JPEG, 18.42% of the central sample (columns 900–1499, rows 750–1299) reached byte level 250 or higher before lighting. The preview now uses Gaussian radii 14 and 1 pixels to separate broad shading and fine detail, with a smooth contrast curve centred on 137 (scripts/terrain.py). The rebuilt JPEG range is 51–219 across the tile. Saturated source detail cannot be recovered. The raw HIB remains unchanged. Lambert ambient 1.1 and directional 1.4 give a maximum linear multiplier of 2.5/π even for slopes facing a low sun. Recheck when changing lighting. Anisotropy is capped at 16 where supported. The wider view reduces magnification from about 3.2 to 1.7 screen pixels per central texture sample at 1080p. DTM row 205 has elevations relative to the base of 27.74, 0.61 and 26.10 m at columns 180, 243 and 280 respectively. The approximately 26 m depression is in the source grid. No vertical scaling applied.

## Recorded radio

[NASA via DVIDS 32156, Audio Info and Public Domain](https://www.dvidshub.net/audio/32156/apollo-11), DOD_100738653.mp3, 35362902, July 20, 1969. Public domain. MP3 2210.14 s, 44.1 kHz joint stereo 128 kb/s, decoded in full without FFmpeg errors. Local companion 32156.webvtt (23213) provided rough search positions. 32156.txt (12809) unused. Neither ships. [NASA audio archive catalog p. 13](https://www.nasa.gov/wp-content/uploads/static/history/alsj/NASA-Audio-Archive_Digital-Audio-File_Metadata.pdf#page=13) suggests 550-AAG, Flight Director and air-to-ground. Tape identity is provisional and the catalog does not specify channel order.

Local checks used selected stereo windows and offline faster-whisper medium, English, word timestamps. Left has altitude calls, contact, shutdown, crew report and Houston response. Right has controller coordination around 29:27–29:35 and lacks the contact call. Keep left alone. No soundtrack, right-channel mix, synthetic calls or timing edits. Owner confirmed cue timing by ear on December 26. No speed adjustment. TODO independently confirm channel separation and edit boundaries before final release. Machine recognition can miss or shift words.

[Table IV, NASA 19720018205](https://ntrs.nasa.gov/api/citations/19720018205/downloads/19720018205.pdf#page=31), [ALSJ landing timestamps](https://www.nasa.gov/wp-content/uploads/static/history/alsj/a11/a11.landing.html) and [technical A/G log, day 04 hour 06](https://www.nasa.gov/wp-content/uploads/static/history/alsj/a11/a11transcript_tec.html) supply event times. GET is elapsed since launch. File times below are approximate seconds from decoded start. GET does not identify a sample exactly.

| Event | GET | Original s | Clip s |
|---|---|---:|---:|
| 2000 ft call, pre-roll check | 102:42:31 | 1717.5 | −2.5 |
| Approach cut, near an exchange | 102:42:35 | 1720 | 0 |
| P66 selection, inferred from elapsed time | 102:43:22 | 1767 | 47 |
| 400 ft voice cross-check | 102:43:26 | 1772.3 | 52.3 |
| 60-second call | 102:45:02 | 1867.5 | 147.5 |
| Proposed silent hold boundary | — | 1903 | 183 |
| Contact voice | 102:45:40 | 1905 | 185 |
| Engine stop voice | 102:45:44 | 1909.1 | 189.1 |
| Report, after initial pause | 102:45:59 to 102:46:04 | 1927.1–1930.3 | 207.1–210.3 |
| End cut | 102:46:30 | 1955 | 235 |

Opening and 400 ft anchors lag the contact-based mapping by about 1–1.5 s, the fuel call by 0.5 s. No clear large discontinuity. Preserve pauses including quiet around 1900–1905. The contact and report buttons lead into speech at 183 and 205 s. No runtime hold yet. FFmpeg encodes radio.mp3 mono 22.05 kHz 48 kb/s. At 8 kHz the decoded clip is 1880000 samples. Five consecutive 47 s blocks correlate 0.9960–0.9981 with source left and within ±0.005 with right. This checks extraction continuity, not absolute mission timing.

## Software

Three.js Authors, r180, MIT [notice](public/vendor/three/r180/LICENSE), unmodified local copies of [three.module.js](https://raw.githubusercontent.com/mrdoob/three.js/r180/build/three.module.js) (603113), [three.core.js](https://raw.githubusercontent.com/mrdoob/three.js/r180/build/three.core.js) (1403455), [LICENSE](https://raw.githubusercontent.com/mrdoob/three.js/r180/LICENSE) (1081). Node import reports revision 180.

## December 26 download check

[SHA-256 inventory](downloads.sha256) for additional owner downloads, separate from the Day 1 build. Rerun `sha256sum -c downloads.sha256` from the root. Local fingerprints only. Archive checksums still unverified. No new runtime assets.

- [LROC HIA](https://data.lroc.im-ldi.com/lroc/view_rdr/NAC_ROI_APOLLO11HIA), 891956497 bytes, NASA/GSFC/Arizona State University, same LROC terms above. GDAL GTiff reports 16930 × 52660 pixels at 1.3 m. Equirectangular, 23.4° E central meridian, 1° N standard parallel.
- NASA GSFC/MIT LOLA [PDS tile directory](https://pds-geosciences.wustl.edu/lro/lro-l-lola-3-rdr-v1/lrolol_1xxx/data/lola_gdr/cylindrical/jp2/), product LDEM_512_00N_45N_000_090. JP2OpenJPEG reports 46080 × 23040, 512 pixels/degree from 0° E, 45° N eastward and southward. JP2 size 286135841 bytes matches the 6597-byte PDS label. The 2773-byte AUX.XML parses as PAMDataset. Use its nodata −32768 explicitly since GDAL reported none. Both metadata files give 0.5 m per count. XML offset zero corresponds to relative height, label offset 1737400 m to absolute radius. TODO verify registration and PDS redistribution credit before shipping.
- Using scripts/raster.py with GDAL 3.8.4 and PAM disabled, sampled 32 × 32 windows centred at HIA (11016,33680) and JP2 (12018,22694) and ±100 columns at each row, zero based, near the [provisional site](https://lroc.im-ldi.com/featured_sites/apollo-11/simple-traverse). All six windows decoded without nodata. This does not establish full coverage.
- [NASA reference links and locators](docs/PLAN.md#mission-references-for-offline-work). Checked page counts and title pages for MSC-00171 (11835694 bytes, 359 pages), TN D-6846 (2947375, 50), HLS-PAP-039 Rev A (4432873, 28) and Eppler slides (11146811, 154). Eppler (1) is byte-identical. Reference only, no redistribution.

## Day 2 • Measured inputs and checks

Use [download hashes](downloads.sha256), [Day 1 hashes](inputs.sha256), [products and local names](docs/PLAN.md#before-day-2) and the [offline build](README.md#offline-rebuild). No remote reads at runtime. Previous preview geometry and lighting above are archival.

- [2016 LROC coordinates, Apollo 11 LM, p. 1](https://lroc.im-ldi.com/data/support/downloads/2016_LROC_Coordinates_of_Human_Features.pdf#page=1) give 0.67416° N, 23.47314° E, −1926 m and listed uncertainty 0.3 m. Use the horizontal location as origin. [NASA lunar coordinates §6](https://science.nasa.gov/wp-content/uploads/2024/01/luncoordwhitepaper-10-08.pdf#page=6) and [LOLA SIS p. 18](https://science.nasa.gov/wp-content/uploads/2024/01/lola-rdrsis.pdf#page=18) support planetocentric Mean Earth/polar axis interpretation. Absolute orbit solution differences remain possible. [LROC processing guide p. 4](https://lroc.im-ldi.com/data/support/downloads/LROC_NAC_Processing_Guide.pdf#page=4) uses radius minus 1737400 m for this DTM. [DTM product table](https://data.lroc.im-ldi.com/lroc/view_rdr/NAC_DTM_APOLLO11) reports relative LE 0.77 m, LOLA RMS 1.81 m over seven profiles. The LM coordinate uncertainty does not describe the surface.
- LROC credit **NASA/GSFC/Arizona State University**, rights above. At the site row, valid first/last sample centres span −2983 to +1119 m east in DTM, −651 to +1901 in HIB and −14044 to +7410 in HIA. At ±768 m north/south the DTM eastern limit ranges +1117 to +1123. All requested raster windows including interpolation margins checked for nodata and nonfinite values. HIA upper left (−12104.3,64227.8) m. Site edge coordinates (column,row) are DTM (1529.038,8526.605), HIB (1893.899,33473.025), HIA (11016.779,33680.777). The brightest connected HIB stage core (DN ≥253, 94 pixels) centres 1.74 m east and 0.41 m north of the published LM point. This is a visual proxy subject to saturation, structure and shadow.
- [LOLA GDR V3.0 tile and label](docs/PLAN.md#before-day-2), LRO-L-LOLA-4-GDR-V1.0, LDEM_512_00N_45N_000_090, D. E. Smith / LRO LOLA team, NASA/GSFC/MIT, NASA PDS, [public domain](https://pds-geosciences.wustl.edu/faq.html). Label DESCRIPTION and IMAGE give pixel registration, interpolated gaps and datum. Use the JP2 geotransform, product ID and tile name (0–90° E). Detached label longitude bounds −180 to −90 conflict. Site (12018.248,22694.830) yields regional relief correlation 0.9955 against DTM smoothed with 64 m Gaussian sigma on 8 m grid. This supports local identification. TODO archive clarification. JP2 window (10960,21980), 1360 × 1060, 0.5 m/count relative to sphere, spacing about 59.22 m. Fine craters can be unresolved.
- Before blending, DTM minus LOLA on the overlap sampled every 8 m has median −0.93 m, RMS 2.99 m, absolute p95 5.48 m, max 32.67 m. Transition strips alone give −0.76, 2.22, 4.32 and 18.04 m respectively. These differences include resolution and interpolation effects. No uniform vertical shift applied.
- Registration in scripts/terrain.py correlates band-passed brightness against eastward DTM slope in 256 m squares at 1 m spacing, switching sign for opposite illumination. Below are integer peak offsets in east/south metres before correction. Brightness and slope are imperfect proxies. Leave HIB fixed and sample HIA at (x−2,z+23). Largest residual is 2 m HIB and 1.42 m HIA in these patches. Outside the sampled area registration is less certain.

| Patch centre E,S m | HIB | HIA |
|---|---|---|
| Little West vicinity 60,0 | 0,−1 | −2,23 |
| West 540,100 | 0,−1 | −1,24 |
| 430,−170 | 0,0 | −2,24 |
| −320,−100 | 0,−2 | −1,23 |
| 800,220 | 0,0 | −3,23 |

## Day 2 • Reconstruction and display choices

- Local east x and south z use spherical longitude and latitude differences in radians times 1737400 m, multiplying longitude by cos(site latitude). Grid centre is the DTM sample at (+0.924,−0.210) m. Native projected 2 m spacing becomes 2.000166 m east. Y up relative to −1928 m, subtract (x²+z²)/(2R) for approximate curvature. No relief multiplier. This local approximation is for display, especially at the outer horizon. Use radial heights for geographic comparisons.
- site.json lists nominal west, north, east, south edges and spacing in metres. Nested 2, 8, 64 and 256 m meshes share perimeter vertices. Core 2048 × 1536 m, intermediate 6144 × 4096 m, regional 32768 m square and horizon from −61440 to +16384 east and −40960 to +19456 south. The north-only LOLA source limits southern extension. DTM contribution fades smoothly to LOLA from +920 to +1080 m east, −2560 to −2880 west and |z| 1536–2048. 8 m grid subsamples the DTM. No stretching. The test corridor 0–9144 m east and ±1000 m crossrange covers the 30000 ft range axis of [NASA TN D-6846 PDF p. 31 figs. 21–22](https://ntrs.nasa.gov/api/citations/19720018205/downloads/19720018205.pdf#page=31) with chosen lateral margin. Camera poses in public/site.js are illustrative, 35° vertical FOV narrowed on wide screens. TODO verify actual trajectory on Day 3.
- height.pack and light.pack use gzip. Row-major north first per level, horizontal signed little-endian int16 differences reset each row above −2000 m, centimetres for 2/8 m grids and decimetres beyond (rounding ≤0.005/0.05 m). Light is unsigned 0–255 visibility. Reconstructed stage correction fits a plane to the 6–10 m annulus around (2,1) m. Full replacement within 4 m tapering to zero by 6 m, maximum cut 1.51 m, fitted origin −1927.88 m. The raised feature could include terrain or stereo error. Ground under the stage is unknown.
- result.png retains original HIB bytes, zero-based window (1254,32833), 2560 × 1280, verified by decoding. Flight only uses bilinear WebP quality 80 at 0.4 m from (−512,−409.6) m, 4096 × 2048, and HIA resampled at 1.6 m from (−3072,−2048), 4096 × 2560. Suppress broad baked light, reverse HIA fine contrast and fade outer 8%. Mask union in E,S metres uses circle (1,0) radius 11 and capsules (0,9)–(62,9) radius 6, (1,6)–(1,36) radius 7 and (−20,−5)–(1,−5) radius 6. Feather another 7 m, donor 144 m north. Approximate equipment and trail extents inferred from HIB. Some natural texture replaced. Source saturation and baked shadows cannot be fully undone.
- NASA [HLS-PAP-039 Rev A p. 11 table 3.6-1](https://ntrs.nasa.gov/api/citations/20230014980/downloads/HLS-PAP-039%20HLS%20White%20Paper%20Non-Design.pdf#page=11), Apollo 11 landing row, elevation 10.7°, azimuth 88.8° clockwise from north. Fixed direction toward Sun (+0.982397,+0.185667,−0.020578). Reference only. Static east-to-west occlusion scan along sheared rows on the two fine grids, approximate at edges. Rendering choices for the West and Rim correction follow. Local normals handle the immediate slope. Start the projected horizon two samples sunward to retain signed clearance. Gaussian filter blocker excess height (σ 2.4 m), fade visibility from full at −0.35 m to zero at +1.1 m and filter visibility (σ 1.6 m) before quantizing. This softens narrow shadows and may miss nearby blockers. On core rows 414–458 the maximum absolute second difference of the interpolated half-light crossing fell from 0.93 to 0.17 grid cells. Flight HIB only, estimate clipping from DN ≥250 with Gaussian σ 14 pixels. Fade contrast around 138 by up to 94% as clipped fraction rises from 20% to 60%. This can suppress genuine detail too. In detail.webp pixel window [2470,2530) × [1210,1350) on the bright wall, decoded grayscale standard deviation fell from 11.48 to 0.63 DN (build guard below 3). Distant grids use slope lighting alone. Display brightness rolls off below 0.88, with warm tint and shadow fill. Deterministic triplanar grain and chip marks use seed 19690720, tile periods 1.53, 6.7, 23.1 and 64.7 m. Surface decoration only.
- [NASA TN D-6846, Apollo 11 approach discussion before fig. 21](https://ntrs.nasa.gov/api/citations/19720018205/downloads/19720018205.pdf#page=30) describes a rock field beyond West. [Candidate list](docs/candidates.json) holds 13 reconstructed local slope peaks [east m, south m, slope degrees] above 5° over 11 × 11 sample neighbourhoods in a chosen ellipse centred (410,100) m with radii 62 and 85 m. No individual rock identification, placement or damage claim. TODO Day 5 visibility, warning, dust and pad checks.
- [Output checksums](assets.sha256). Shipped bytes for detail 1567846, region 1246236, result 2442267, height 1127360, light 30379, metadata 554, radio 1410682. Entire public/ 9848617 bytes, 8203145 with individual gzip level 9 including the optional result crop. Local estimate only.

### West flank lighting correction

Display choice based on the same core DTM and solar direction above. At mesh construction, combine visibility and incidence using the shader response d/(d+0.18) for positive normal–Sun dot product d. Apply grayscale closing (20 m disk) and Gaussian smoothing (σ 3.2 m, ±10 m support per axis) locally. This fills narrow projections of shade, potentially including genuine small relief shadows. Blend at nominal grid offsets from (550 m east, 104 m south), rising over absolute south offsets 26–48 m and fading at 82–108 m, with east taper from 58 to 98 m. Reduce orbital contrast there by up to 44%. Filtered light and weight occupy two normalized bytes per vertex (3,036,352 bytes per buffer). Camera independent. No elevation, source image or Sun edits.

Regression sample on the 2 m grid, columns 774–808, stepping north and south from row 436 to direct response 0.22. Maximum adjacent boundary jump fell from 8 cells on each flank to 1 north and 2 south. At 960 × 540 in software EGL the centre 160 columns of Rim were identical with filtering on and off. Outer slopes in Rim also receive the correction.

### Local reference inventory

NASA reference PDFs, local research only. Page counts and titles checked, SHA-256 in downloads.sha256. No redistribution or assumption of rights to embedded third-party material.

- [Apollo Operations Handbook LMA790-3-LM §2.1](https://www.nasa.gov/wp-content/uploads/static/history/alsj/LMA790-3-LM-2.1.pdf), 5049065 bytes, 81 pages. TODO check §2.1.3.5.1 for Day 3.
- [NASA Historical Audio Archive metadata](https://www.nasa.gov/wp-content/uploads/static/history/alsj/NASA-Audio-Archive_Digital-Audio-File_Metadata.pdf), 3181265 bytes, 79 pages. TODO compare p. 13 with recording before attributing a tape ID.
