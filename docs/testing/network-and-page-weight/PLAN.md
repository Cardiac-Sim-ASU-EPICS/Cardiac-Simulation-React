# Load test plan

This plan was built from `src/App.jsx`, every file in `src/pages/`, and the components those pages use. At the time of writing, the whole app was a single 118 kB JavaScript file (no code splitting), so after the first load, moving between pages downloads only that page's media.

Sizes in this plan describe the October 2026 build. Current measurements are in `runs/`.

## What each route shows and loads

| Route | What it displays | Downloads on arrival (cache off) | Browser workload |
|---|---|---|---|
| `/` Home | Title and 4 icon tiles | App JS (118 kB), CSS, 6 small SVGs. Measured: 131 kB, 3.26 s on Slow 4G | Light |
| `/rhythms` | Grid of 9 cards: ECG thumbnail JPG, name, description | 9 JPGs from `assets/ecg/` (8 distinct; ectopic reuses normal-sinus). About 1.45 MB, 86% of it two files (afib 793 kB, normal-sinus 490 kB) | Light |
| `/sim/:id` (9 rhythms) | Rhythm name; autoplaying looping MP4 with speed picker; live ECG waveform with play/pause/speed; education tabs (text) | One MP4: 1.2 to 2.6 MB (VTach 1.20 smallest, VFib 2.56 largest). Autoplay downloads the whole video at once | Heaviest page for the visitor's computer: video decoding plus a 60-per-second React redraw of the SVG waveform |
| `/ekg-waveforms` | Rhythm picker, one large live ECG waveform, speed and flutter controls, explanatory text | No media; the waveform is drawn in code | 60-per-second waveform redraw |
| `/case-studies` | 9 cases. Scenario view is text; Treatment view is a PNG | All 9 treatment PNGs and 9 scenario PNGs download up front in hidden tags: about 6.4 MB (browsers load hidden images). Switching cases afterward downloads nothing new | Light |
| `/reviews` | 3 category tiles and a "Real Time Mode" tile | A few SVG icons | Light |
| `/reviews/:category` (3) | Multiple-choice quiz, text only | Nothing new | Light |
| `/real-time-mode` | Timed scenario with countdown, choices, one live ECG waveform | Nothing new (103 scenario entries are in the JS) | 1 s timer plus 60-per-second waveform redraw |
| anything else | "Page not found" | Nothing | Light |

`/real-time-mode` is not linked from the top bar; it is reached from the Reviews page.

## Part 1: Network test (Slow 4G, cache disabled)

Each scenario records requests, megabytes transferred and finish time. The manual DevTools checklist below was replaced by the automated script `scripts/network-test.mjs`; results are in `runs/`.

| # | Page | Purpose |
|---|---|---|
| 1 | Home | Baseline cost of arriving |
| 2 | Rhythms | Largest images; usually the first page after Home |
| 3 | Sim, largest video (`/sim/ventricular-fibrillation` at the time) | Worst case download |
| 4 | Sim, smallest video (`/sim/ventricular-tachycardia` at the time) | Best case; shows the range |
| 5 | Sim, switching rhythms from the sidebar | Whether switching re-downloads |
| 6 | EKG Waveforms | Expected to be small; confirms no hidden media |
| 7 | Case Studies | Expected to be the largest single page |
| 8 | Case Studies, clicking through all 9 cases | Confirms no further downloads |
| 9 | Reviews, one quiz, Real Time Mode | Expected to be small; confirms |
| 10 | Hard reload on a deep link, e.g. `/sim/wpw` | Cost of opening a shared link (all JS plus video) |

## Part 2: Visitor-computer test (not a server test)

React redraws the waveform about 60 times per second, and the Sim page also decodes video. Older station computers may struggle even when the server performs well.

| # | Test | Method | Recorded |
|---|---|---|---|
| 11 | One Sim page, 2 minutes | Task Manager, Chrome tab process | CPU %, memory |
| 12 | EKG Waveforms, 2 minutes | Same | CPU %, memory |
| 13 | Many tabs | 10, then 20 tabs on `/sim/atrial-fibrillation` | CPU %, memory, stutter |
| 14 | CPU throttling | DevTools > Performance > CPU 4x slowdown on Sim | Video or waveform stutter |

Status: not run. The network test was judged sufficient for the hosting decision.

## Part 3: Server load test (k6)

A realistic first visit (empty cache) covers Home, Rhythms, one Sim page and Case Studies. The k6 script requests those files in that order, first against `localhost:4173` as a baseline, then against the production host with IT's permission.

Status: the team's 200-user load tests are documented in [`../load-test/README.md`](../load-test/README.md).
