# Page weight and Slow 4G network test

**Research question:** How much data does each page send to a first-time visitor, and how long does it take to show on a slow connection?

**Design requirement it checks:** The site must serve up to 200 users. Knowing what each visit costs in megabytes tells a host how much bandwidth 200 visitors need, and shows which pages are slow on poor station or mobile connections.

## The two tools

| Script | Command | What it does |
| --- | --- | --- |
| `scripts/page-weight-audit.mjs` | `npm run build`, then `npm run audit:weight` | Reads the built site in `dist/` and reports total size by type, the largest files, files nothing uses, and files the code needs that are missing. Read-only. |
| `scripts/network-test.mjs` | `npm run build`, `npm run preview` (leave running), then in a second terminal `npm run test:network` | Opens the installed Google Chrome with no window, throttles it to Slow 4G, visits every page and several click-through flows with an empty cache, and records every file downloaded. Writes `.md`, `.csv` and `.json` to `runs/`. |

The network test uses `playwright-core` (a dev dependency that drives the Chrome already on the computer; it does not download a browser). Options: `--profile slow4g|fast4g|none`, `--only "Case Studies"`, `--base http://host:port`, `--maxwait 90`. Both scripts are commented line by line.

## Test conditions

| Parameter | Value |
| --- | --- |
| Connection | Slow 4G (Chrome DevTools preset): 1.6 Mbps down, 0.75 Mbps up, 562.5 ms latency |
| Browser | Google Chrome, headless, 1366 x 768 window |
| Cache | Empty at the start of every scenario (a first visit) |
| Server | `npm run preview` on the same computer, so results reflect the files themselves, not a remote host |
| "Finished" means | Nothing downloaded for 700 ms; a step gives up after 90 s |
| Varied | Which page is visited; the sequence of clicks in each flow |

## Runs

| Run | Build | File |
| --- | --- | --- |
| 2026-10-04 | October 2026 build, before the rhythm videos and case-study images were replaced | [`runs/network-slow4g-2026-10-04T19-45-46.md`](runs/network-slow4g-2026-10-04T19-45-46.md) |
| 2026-12-15 | Current `main` (December 2026) | [`runs/network-slow4g-2026-12-15T01-09-30.md`](runs/network-slow4g-2026-12-15T01-09-30.md) |

Each run has a `.md` summary, a `.csv` for spreadsheets and a `.json` with every downloaded file.

`PLAN.md` is the original test plan, written from reading every page's code. It explains what each route loads and why each scenario was chosen.

## Page weight audit results (current build, 2026-12-15)

| Category | Size |
| --- | --- |
| Video | 30.86 MB |
| Images | 3.83 MB |
| Code (JS, CSS, HTML) | 0.12 MB |
| Other (PDFs, icons) | 0.56 MB |
| **Total `dist/`** | **35.38 MB** |

- 45 of 67 files are requested by the app.
- 22 files (17.87 MB) are never requested: the nine previous rhythm videos (`* Old.mp4`, `wolff-parkinsons-white OldVideo.mp4`), eight reference PDFs in `assets/case-studies/`, and five small images.
- No file the code requests is missing from the build.

## Slow 4G network test results (current build, 2026-12-15 run)

| Page | Downloaded | Slow 4G load time |
| --- | --- | --- |
| Home, EKG Waveforms, Reviews, quizzes, Real Time Mode | 0.13 MB | 2.6-3.1 s |
| Rhythms | 1.55 MB | 10.9 s |
| Rhythm video pages (`/sim/...`) | 1.17-2.49 MB | 8.6-16.4 s |
| Case Studies | 2.43 MB | 16.1 s |
| Full first-visit tour (Home, Rhythms, one rhythm, Case Studies, Reviews) | 5.35 MB | about 36 s in total |

### Findings

- **The app code is small.** All JavaScript and CSS is about 0.13 MB compressed. Text-only pages (Home, EKG Waveforms, Reviews, quizzes, Real Time Mode) load in 2.6-3.1 s on Slow 4G.
- **Videos are most of the weight.** Each rhythm page downloads one MP4 of 1.0-2.4 MB, because it autoplays. The heaviest are Atrial Flutter (2.37 MB) and SVT (2.20 MB).
- **Case Studies improved the most.** It still downloads all 18 scenario and treatment images on arrival, but the images were replaced with smaller files after October: 6.36 MB / 39 s then, 2.43 MB / 16 s now. Switching cases afterward downloads nothing. Lazy-loading the images would cut it further.
- **The Rhythms page** is about 1.4-1.5 MB, mostly two large ECG thumbnails (`atrial-fibrillation.jpg`, `normal-sinus.jpg`).
- **In-app navigation downloads only new media.** Moving between pages does not re-download the app code; switching rhythms from the sidebar downloads only the new video.
- **A full first-visit tour** is about 5.4 MB (about 10.3 MB in October). For 200 first-time visitors, that is roughly 1.1 GB of transfer, which is within the capacity of typical static hosts and CDNs.
- **Unused files ship with the build.** About 18 MB of `dist/` is old videos and assets the app never requests. They cost nothing per visitor but double the hosted size. See [EPICS docs section 5](../../EPICS.md#5-reducing-the-hosted-size).

## Limits of this test

- It measures download size and time, not how hard the visitor's computer works. The rhythm and waveform pages redraw an SVG waveform about 60 times a second while playing video, which may stutter on old station computers. A CPU test was planned (`PLAN.md`, Part 2) but not run.
- It ran against a local server. A real host adds its own latency, usually offset by CDN caching and compression.
