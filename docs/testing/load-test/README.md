# Load test: can the site handle 200 users at once?

**Research question:** Can the cardiac simulator website support up to 200 simultaneous users without significant latency or connection failures?

**Design requirement it checks:** The site must be shareable across 200 people (about one full class or shift at once).

**Result:** Passed. Under 200 simulated users on Vercel, 30,249 of 30,249 requests succeeded, with 43 ms average and 59 ms 95th percentile response time. A local re-run with the repository script (12/14/2026) also passed: 105,245 of 105,245 checks succeeded, 2.91 ms average and 8.35 ms 95th percentile.

Three tests were run. The first used a Python script; the second repeated it with k6, a standard load testing tool, after the animations were added. The third re-ran the k6 test against a local build using the script now stored at [`scripts/loadtest.js`](../../../scripts/loadtest.js).

> The results of Tests 1 and 2 are copied from the team's Spring 2026 prototyping report. The Python and k6 scripts used for those tests were run from a team member's computer and are not available. Test 3 and any later run use `scripts/loadtest.js`; see [Running the test](#running-the-test).

---

## Test 1: Python load test (3/6/2026)

| Item | Value |
| --- | --- |
| Hosting | GitHub Pages |
| Tool | Python load testing script, one testing computer |
| Varied | Number of simulated users: 10, 50, 100, 200 |
| Held constant | Website version, site content, hosting, test script |
| Safety measures | Request timeouts and a controlled request rate |
| Measured | Response time, failed connections, buffering time |

**Procedure:** Start with 10 simultaneous users and record response time and errors. Increase to 50, 100 and 200 users. Repeat in different browsers and look for trends and bottlenecks.

**Results:**

| Simultaneous users | Average latency |
| --- | --- |
| 10 | ~76 ms |
| 50 | ~113 ms |
| 100 | ~170 ms |
| 200 | ~170-200 ms |

An extra run at 500 users averaged 404.98 ms.

**Conclusion:** Latency rises as users increase, as expected from network and processing contention. Caching and network variance cause some fluctuation between runs. It stays well under a second at 200 users.

---

## Test 2: k6 load test (3/26/2026)

This confirmed Test 1 with a standard tool, on the version of the site with the rhythm animations.

| Item | Value |
| --- | --- |
| Hosting | Vercel |
| Tool | k6 (`k6 run loadtest.js`), Windows testing computer |
| Varied | Number of simulated users, ramped up in stages to 200 |
| Held constant | Site content, simulator code, hosting, test script, internet connection |
| Safety measures | Gradual ramp-up instead of all users at once; 1-second pause between each user's requests |
| Measured | Response time (ms), failed request rate (%), total HTTP requests, successful page load checks |

**Pass criteria (set before the test):**

- Failure rate under 1%
- Status check success rate close to 100%
- 95th percentile response time under 2 seconds
- No connection failures at 200 users

**Results:**

| Metric | Value |
| --- | --- |
| Maximum simulated users | 200 |
| Total requests | 30,249 |
| Successful checks | 30,249 / 30,249 |
| Failed checks | 0 / 30,249 |
| Failure rate | 0.00% |
| Average response time | 43.16 ms |
| Median response time | 40.53 ms |
| 90th percentile | 51.75 ms |
| 95th percentile | 58.89 ms |
| Maximum response time | 531.85 ms |
| Data received | 21 MB |
| Data sent | 1.6 MB |

**Conclusion:** Every pass criterion was met. The 95th percentile (58.89 ms) is far below the 2-second limit, and no request failed.

---

## Test 3: k6 local re-run (12/14/2026)

This repeated Test 2 with the script now stored in the repository, against a production build served on the testing computer. Each virtual user requested five pages and the main JavaScript and CSS bundles, rather than only the home page.

> A local run measures the build and the testing computer, not a real host. There is no internet connection, CDN or shared server between k6 and the site, so response times are much lower than on Vercel or GitHub Pages. These numbers are **not directly comparable** to Test 2. They show that the current build serves every page and bundle correctly under a 200-user ramp, and they give a baseline for later local runs.

| Item | Value |
| --- | --- |
| Hosting | Local: `npm run build`, then `npm run preview` (Vite 7.3.1 preview server, port 4173, Node.js 22.19.0) |
| Tool | k6 v2.4.0 (`scripts/loadtest.js`) |
| Testing computer | Windows 11 Home, Intel Core 9 270H (20 logical processors), 32 GB RAM; k6 and the server ran on the same computer |
| Requests per iteration | `/`, `/rhythms`, `/sim/normal-sinus`, `/case-studies`, `/reviews`, main JS bundle (409 kB), main CSS bundle (46 kB) |
| Varied | Number of virtual users: 0 → 10 (30 s) → 50 (30 s) → 100 (30 s) → 200 (1 min) → 0 (30 s); 3 minutes total |
| Held constant | Build (`index-BVkRnbCL.js`, `index-B1R3wP4S.css`), request list, 1-second pause per iteration, testing computer |
| Measured | Response time (ms), failed request rate (%), total HTTP requests, status checks, data received and sent |

**Pass criteria (the same as Test 2, enforced as k6 thresholds):**

- Failure rate under 1% (`http_req_failed: rate<0.01`)
- Status check success rate close to 100%
- 95th percentile response time under 2 seconds (`http_req_duration: p(95)<2000`)

**Results:**

| Metric | Value |
| --- | --- |
| Maximum simulated users | 200 (199 active at the peak sample) |
| Iterations completed | 15,035 |
| Total requests | 105,248 |
| Successful checks | 105,245 / 105,245 |
| Failed checks | 0 / 105,245 |
| Failure rate | 0.00% (2 of 105,248; see note) |
| Average response time | 2.91 ms |
| Median response time | 2.00 ms |
| 90th percentile | 6.26 ms |
| 95th percentile | 8.35 ms |
| Maximum response time | 41.45 ms |
| Data received | 6.9 GB |
| Data sent | 8.3 MB |

Note: the 2 failed requests and the 3 requests without a check are the setup step, which runs once before the test. On this computer the preview server listened only on IPv6 (`[::1]`), so the script's first two attempts, `localhost` and `127.0.0.1`, were refused before `[::1]` answered. No request made by a virtual user failed. In the JSON export, `"rate<0.01": false` and `"p(95)<2000": false` mean the thresholds were **not** crossed (both passed).

Data received is large because every iteration downloads the full JavaScript bundle without caching or compression (about 459 kB per iteration × 15,035 iterations).

**Conclusion:** Every pass criterion was met. All five routes and both bundles returned HTTP 200 for every request at up to 200 virtual users, and the 95th percentile response time (8.35 ms) is far below the 2-second limit. This confirms the current build and route setup work under load; it does not replace a test on the real host.

---

## What this does and does not show

- Tests 1 and 2 show that a static host (GitHub Pages, Vercel) answers 200 simultaneous users quickly and without errors.
- Test 3 shows that the current build serves every main route and bundle correctly under the same load. It does not measure a real host.
- The tests requested the site's pages (and, in Test 3, the main code bundles). They did not have each virtual user download every video and image, and they did not run the page in a browser, so they measure server responsiveness rather than total bandwidth or page rendering time. For bandwidth per visitor, see the [network and page weight test](../network-and-page-weight/README.md).
- None of the tests were run against Scottsdale's own servers. If the site moves to a city host, repeat the test there **with IT's permission** (a load test can look like an attack to a firewall or CDN).

## Running the test

The script is [`scripts/loadtest.js`](../../../scripts/loadtest.js). It ramps from 10 to 200 virtual users and back down, requests five pages and the main JavaScript and CSS bundles in each iteration, checks every response for HTTP 200, and pauses 1 second between iterations. The bundle file names are read from the home page at the start, so the script works with any build.

1. Install k6: <https://grafana.com/docs/k6/latest/set-up/install-k6/> (Windows: `winget install k6 --source winget`).
2. Against a local build, using two terminal windows:

   ```
   npm run build
   npm run preview
   ```

   ```
   npm run test:load
   ```

   `npm run test:load` runs `k6 run scripts/loadtest.js`. The script defaults to `http://localhost:4173` and falls back to `127.0.0.1` and `[::1]` if `localhost` does not answer.
3. To save the results, name the files with the date:

   ```
   k6 run --summary-export docs/testing/load-test/runs/k6-local-YYYY-MM-DD.json scripts/loadtest.js > docs/testing/load-test/runs/k6-local-YYYY-MM-DD.txt 2>&1
   ```

4. Against a real host, **only with permission from whoever runs it** (for a city host, Scottsdale IT):

   ```
   k6 run -e BASE_URL=https://your-host scripts/loadtest.js
   ```

5. Compare the summary against the pass criteria above. k6 marks each threshold with ✓ or ✗ and exits with a non-zero code if one fails.

Per-request CSV output (`--out csv=...`) was tried for Test 3 and produced a 116 MB file, so it was not kept. The console output still names that CSV file in its header.

## Runs

| File | Contents |
| --- | --- |
| [`runs/k6-local-2026-12-14.txt`](runs/k6-local-2026-12-14.txt) | Test 3: full k6 console output, including progress lines and the final summary |
| [`runs/k6-local-2026-12-14.json`](runs/k6-local-2026-12-14.json) | Test 3: k6 summary export (all metrics, threshold results and per-group check counts) |

Tests 1 and 2 have no raw output in the repository; their results come from the Spring 2026 report.
