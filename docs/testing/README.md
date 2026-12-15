# Testing

This folder holds the results, plans and tools for every test the ASU EPICS team ran on the Cardiac Simulator. Each test has its own folder or file with the research question, method, raw data and conclusion.

| Test | Date | Question | Result | Details |
| --- | --- | --- | --- | --- |
| Load test, Python | 3/6/2026 | Can the site handle 200 users at once? | ~170-200 ms average latency at 200 users | [load-test/](load-test/README.md) |
| Load test, k6 | 3/26/2026 | Same, confirmed with a standard tool after animations were added | **Passed.** 30,249/30,249 requests OK, 0% failures, 43 ms average, 59 ms p95 | [load-test/](load-test/README.md) |
| Load test, k6 local re-run | 12/14/2026 | Same, with the repository script against a local build (not comparable to a real host) | **Passed.** 105,245/105,245 checks OK, 0 failed virtual-user requests, 2.91 ms average, 8.35 ms p95 | [load-test/](load-test/README.md) |
| Page weight audit | 10/2026, 12/2026 | How large is the built site, and which files are unused? | Current build: 35.38 MB (video 30.86 MB, images 3.83 MB, code 0.12 MB, other 0.56 MB); 22 unused files total 17.87 MB, mostly old videos; no required file missing | [network-and-page-weight/](network-and-page-weight/README.md) |
| Slow 4G network test | 10/2026, 12/2026 | How much does each page download, and how long on a slow connection? | Current build: text pages 0.13 MB / ~2.6 s; rhythm video pages 1.2-2.5 MB / 9-16 s; Case Studies 2.4 MB / 16 s (was 6.4 MB / 39 s in October) | [network-and-page-weight/](network-and-page-weight/README.md) |
| Usability study | Kit written 10/2026 | Can new learners find and use each section? | **Not yet run** | [usability/](usability/README.md) |

## Tools in this repository

| Command | Needs | Output |
| --- | --- | --- |
| `npm run audit:weight` | `npm run build` first | Size report printed to the terminal |
| `npm run test:network` | `npm run build`, `npm run preview` running, Google Chrome installed | New files in `network-and-page-weight/runs/` |
| `npm run test:load` (`k6 run scripts/loadtest.js`) | k6 installed, `npm run build`, `npm run preview` running | Summary printed to the terminal; add `--summary-export` to save to `load-test/runs/` |

The original Python and k6 scripts from Spring 2026 were run from a team member's computer and are not available. [load-test/](load-test/README.md) explains how to run `scripts/loadtest.js` locally or, with IT permission, against a real host.

## Adding a new test

1. Make a folder here named for the test (for example `cpu-performance/`).
2. Add a `README.md` with the research question, method, conditions, results and conclusion, following the existing ones.
3. Put raw output (CSV, JSON, screenshots) in that folder, and any script in `scripts/`.
4. Add a row to the table above.
