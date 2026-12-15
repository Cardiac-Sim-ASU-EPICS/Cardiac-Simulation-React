// =============================================================================
// LOAD TEST (k6)
// =============================================================================
//
// THE QUESTION THIS ANSWERS
//   "Can the website serve up to 200 people at the same time without slowing
//    down or failing?"
//
// This is the repository copy of the 200-user k6 test described in
// docs/testing/load-test/README.md. The Spring 2026 team ran a similar script
// from a team member's computer; that original was never saved here.
//
// HOW IT WORKS
//   k6 starts "virtual users" (VUs). Each virtual user acts like one visitor:
//   it requests a set of pages and the website's code files, checks that every
//   answer is "200 OK", waits 1 second, and starts again. The number of
//   virtual users grows in stages from 10 up to 200, holds, then drops to 0.
//   At the end k6 prints a summary (response times, failures, data sent).
//
// WHAT IT DOES NOT DO
//   It does not download videos or images, and it does not run the page's
//   JavaScript. It measures how fast the server answers, not how long a page
//   takes to appear in a browser. For download size per page, see
//   docs/testing/network-and-page-weight/.
//
// HOW TO RUN IT (from the project's main folder), using TWO terminal windows:
//   Window 1:   npm run build
//               npm run preview          <- serves the website at localhost:4173
//   Window 2:   k6 run scripts/loadtest.js
//
//   To save the results as files:
//     k6 run --summary-export docs/testing/load-test/runs/k6-local-YYYY-MM-DD.json scripts/loadtest.js
//
// TESTING A REAL HOST
//   k6 run -e BASE_URL=https://example-host scripts/loadtest.js
//   Only do this with permission from whoever runs that host (for Scottsdale,
//   the city's IT department). 200 users hitting a site at once can look like
//   an attack to a firewall or CDN and may get the testing computer blocked.
//
// Install k6: https://grafana.com/docs/k6/latest/set-up/install-k6/
//   (Windows: winget install k6 --source winget)
// =============================================================================


// -----------------------------------------------------------------------------
// PART 1: TOOLS WE BORROW
// -----------------------------------------------------------------------------

// "http" sends web requests. "check" records whether a response looks right.
// "sleep" pauses a virtual user. "group" labels requests in the summary.
import http from "k6/http";
import { check, group, sleep } from "k6";


// -----------------------------------------------------------------------------
// PART 2: SETTINGS
// -----------------------------------------------------------------------------

// The website address. __ENV holds values passed with -e on the command line.
// Without -e BASE_URL=..., the test uses the local preview server.
const BASE = (__ENV.BASE_URL || "http://localhost:4173").replace(/\/$/, "");

// The pages each virtual user visits, in order. These are the main sections
// of the site plus one rhythm simulator page. The site is a single-page app,
// so the server answers each of these with the same index.html; the browser
// then draws the right page. Requesting several still matters, because a
// misconfigured host can answer "/" correctly and return 404 for the others.
const PAGES = [
  "/",
  "/rhythms",
  "/sim/normal-sinus",
  "/case-studies",
  "/reviews",
];

// k6 options. "stages" is the ramp: each line says "over this much time, move
// to this many virtual users". "thresholds" are the pass criteria. If one is
// missed, k6 marks it with a cross in the summary and exits with an error code.
export const options = {
  stages: [
    { duration: "30s", target: 10 },
    { duration: "30s", target: 50 },
    { duration: "30s", target: 100 },
    { duration: "1m", target: 200 },
    { duration: "30s", target: 0 },
  ],
  thresholds: {
    // Fewer than 1% of requests may fail.
    http_req_failed: ["rate<0.01"],
    // 95% of requests must finish in under 2 seconds (2000 ms).
    http_req_duration: ["p(95)<2000"],
  },
};


// -----------------------------------------------------------------------------
// PART 3: FIND THE CODE FILES (runs once, before the test)
// -----------------------------------------------------------------------------

// Each build gives the JavaScript and CSS files a new name, such as
// assets/index-BVkRnbCL.js. Instead of typing the name here, setup() downloads
// the home page once and reads the file names out of it. Whatever setup()
// returns is handed to every virtual user.
//
// It also settles the exact address. On Windows, "npm run preview" may listen
// only on the IPv6 address ::1, while k6 turns "localhost" into the IPv4
// address 127.0.0.1 and gets "connection refused". If the address is
// localhost, setup() tries localhost, then 127.0.0.1, then [::1], and uses the
// first one that answers.
export function setup() {
  const candidates = [BASE];
  if (BASE.includes("//localhost")) {
    candidates.push(BASE.replace("//localhost", "//127.0.0.1"));
    candidates.push(BASE.replace("//localhost", "//[::1]"));
  }

  let base = null;
  let res = null;
  for (const candidate of candidates) {
    res = http.get(`${candidate}/`);
    if (res.status === 200) {
      base = candidate;
      break;
    }
  }
  if (base === null) {
    throw new Error(`Could not load ${BASE}/ (status ${res.status}). Is the server running?`);
  }

  // Find every src="/assets/..." and href="/assets/..." ending in .js or .css.
  const assets = [];
  const pattern = /(?:src|href)="(\/assets\/[^"]+\.(?:js|css))"/g;
  let match;
  while ((match = pattern.exec(res.body)) !== null) {
    assets.push(match[1]);
  }

  if (assets.length === 0) {
    throw new Error("No JavaScript or CSS files found in index.html.");
  }
  console.log(`Address: ${base}`);
  console.log(`Pages: ${PAGES.join(", ")}`);
  console.log(`Code files: ${assets.join(", ")}`);
  return { base, assets };
}


// -----------------------------------------------------------------------------
// PART 4: WHAT ONE VIRTUAL USER DOES (repeats until the test ends)
// -----------------------------------------------------------------------------

export default function (data) {
  // Visit every page, then download the code files, the way a browser would
  // on a first visit. Each response is checked for status 200.
  group("pages", () => {
    for (const path of PAGES) {
      const res = http.get(`${data.base}${path}`, { tags: { name: path } });
      check(res, { "status is 200": (r) => r.status === 200 });
    }
  });

  group("code files", () => {
    for (const path of data.assets) {
      // Tag by file type rather than hashed name, so runs from different
      // builds can be compared.
      const name = path.endsWith(".css") ? "main CSS bundle" : "main JS bundle";
      const res = http.get(`${data.base}${path}`, { tags: { name } });
      check(res, { "status is 200": (r) => r.status === 200 });
    }
  });

  // Pause 1 second before starting again, like a person reading the page.
  sleep(1);
}
