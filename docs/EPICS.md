# EPICS Docs: Cardiac Simulator

Reference documentation for the Cardiac Simulator, covering project scope, server requirements, build and deployment, test results, and copyright.

For a full description of the features and code layout, see the [README](../README.md).

## 1. Summary

| Question | Answer |
| --- | --- |
| What is it? | A browser-based cardiac rhythm training tool for EMS and fire-service learners: rhythm animations, live ECG waveforms, case studies, 120 quiz questions and timed decision scenarios. |
| What kind of app? | A **static website** (React + Vite). The build output is plain HTML, JavaScript, CSS, images and MP4 videos. |
| Server-side code? | **None.** No backend, database, API, login or server-side scripting. |
| User data collected? | **None.** No accounts, cookies, local storage, analytics or form submissions. Quiz progress lives only in the open browser tab and is lost on refresh. |
| External calls? | **None.** The site loads no third-party scripts, fonts or CDNs. Every file is served from the same host. |
| Secrets or environment variables? | **None.** |
| Build size | About 35 MB, of which about 18 MB is unused old videos that can be removed (see [section 5](#5-reducing-the-hosted-size)). |
| Tested for | 200 simultaneous users (passed), and download size and load time on a slow 4G connection, for every page. |
| Intended use | Education and training only. Not a diagnostic device. |

## 2. What the project includes

| Item | Where |
| --- | --- |
| Source code | GitHub: [Cardiac-Sim-ASU-EPICS/Cardiac-Simulation-React](https://github.com/Cardiac-Sim-ASU-EPICS/Cardiac-Simulation-React), branch `main` |
| Media (videos, images, reference PDFs) | In the repository under `public/` |
| Build and run instructions | [README: Getting Started](../README.md#getting-started) and [section 4](#4-building-and-deploying) below |
| Hosting configuration | `vercel.json` (Vercel); equivalents for other servers in [section 4](#4-building-and-deploying) |
| Testing results and scripts | [`docs/testing/`](testing/README.md) and `scripts/` |
| This document | `docs/EPICS.md` |

## 3. Hosting requirements

Any web server or static hosting service can run the site. It needs:

1. **Serve static files** from the build folder (`dist/`).
2. **Single-page app fallback.** Any URL that is not a real file must return `index.html` with status 200. The app handles routing in the browser, so without this, refreshing a page like `/case-studies` or opening a shared link returns a 404.
3. **Correct MIME types**, especially `video/mp4` for `.mp4` and `application/javascript` for `.js`.
4. **HTTP range requests** for the videos (enabled by default on almost every server). Browsers use them to stream and loop video.
5. **HTTPS** is recommended. Nothing in the app requires it, but it is standard practice.

No database, runtime (Node, PHP, .NET), cron jobs or outbound network access is needed on the server. Node.js is only needed on the machine that **builds** the site.

### Recommended caching

| Files | Cache header |
| --- | --- |
| `/assets/index-*.js`, `/assets/index-*.css` (names include a content hash) | `Cache-Control: public, max-age=31536000, immutable` |
| `/videos/*`, `/assets/**` images | `Cache-Control: public, max-age=604800` (1 week) |
| `index.html` | `Cache-Control: no-cache` (so updates show immediately) |

A first visit through the main sections downloads about 5-6 MB; with these headers, a returning visitor downloads almost nothing.

## 4. Building and deploying

### Build

Requires Node.js (current LTS; built and tested with Node 22) and npm.

```bash
git clone https://github.com/Cardiac-Sim-ASU-EPICS/Cardiac-Simulation-React.git
cd Cardiac-Simulation-React
npm install
npm run build
```

The finished site is in `dist/`. Copy the **contents** of `dist/` to the web root. To check the build locally before deploying, run `npm run preview` and open <http://localhost:4173>.

The app expects to be served from the root of a domain or subdomain (for example `https://cardiacsim.example.gov/`). To serve it from a sub-path such as `/training/cardiac/`, set `base: "/training/cardiac/"` in `vite.config.js` and rebuild.

### Single-page app fallback, by server

**Vercel** (already in the repo, `vercel.json`):

```json
{ "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }
```

**IIS** (`web.config` in the web root; needs the URL Rewrite module):

```xml
<?xml version="1.0" encoding="UTF-8"?>
<configuration>
  <system.webServer>
    <rewrite>
      <rules>
        <rule name="SPA fallback" stopProcessing="true">
          <match url=".*" />
          <conditions logicalGrouping="MatchAll">
            <add input="{REQUEST_FILENAME}" matchType="IsFile" negate="true" />
            <add input="{REQUEST_FILENAME}" matchType="IsDirectory" negate="true" />
          </conditions>
          <action type="Rewrite" url="/index.html" />
        </rule>
      </rules>
    </rewrite>
    <staticContent>
      <remove fileExtension=".mp4" />
      <mimeMap fileExtension=".mp4" mimeType="video/mp4" />
    </staticContent>
  </system.webServer>
</configuration>
```

**Nginx:**

```nginx
location / {
    try_files $uri $uri/ /index.html;
}
```

**Apache** (`.htaccess` in the web root; needs `mod_rewrite`):

```apache
RewriteEngine On
RewriteCond %{REQUEST_FILENAME} !-f
RewriteCond %{REQUEST_FILENAME} !-d
RewriteRule ^ /index.html [L]
```

**Netlify / Cloudflare Pages:** add a `_redirects` file to `public/` containing `/* /index.html 200`, then rebuild.

**Azure Static Web Apps:** add `staticwebapp.config.json` with `"navigationFallback": { "rewrite": "/index.html" }`.

### Smoke test after deploying

1. Open the home page; four tiles appear (Rhythms, EKG Waveforms, Case Studies, Reviews).
2. Open **Rhythms**, then any rhythm card; the animation video plays.
3. On that rhythm page, press **refresh**. The page must reload, not show a 404. (This confirms the fallback rule.)
4. Open a deep link directly in a new tab, for example `/reviews/medication`.
5. Open **Case Studies** and switch between cases; treatment images appear.
6. Open `/this-does-not-exist`; the app's own "Page not found" screen appears.

### Updating the site later

Content lives in `src/data/` (rhythms, quiz questions, scenarios) and `public/` (videos, images). After any change: `npm run build`, then replace the contents of the web root with the new `dist/`. See the [README](../README.md#rhythm-videos-and-assets) for how videos are mapped.

## 5. Reducing the hosted size

`public/videos/` keeps the previous version of each animation (files named `... Old.mp4` and `wolff-parkinsons-white OldVideo.mp4`) for comparison and rollback. The app never requests them, but the build copies them into `dist/`.

| | Size |
| --- | --- |
| Full build | ~35 MB |
| Unused old videos and unused assets | ~18 MB |
| Files the app actually uses | ~17.5 MB |

To leave them out of the hosted copy, delete these files from `dist/videos/` after building (or remove them from `public/videos/` in the repository):

```text
AFib Old.mp4             AtrialFlutter Old.mp4    NSR Old.mp4
STach Old.mp4            SuperTach Old.mp4        VFib Old.mp4
VTach Old.mp4            ectopic_atrial Old.mp4   wolff-parkinsons-white OldVideo.mp4
```

`npm run audit:weight` (after `npm run build`) lists every unused file in `dist/` and confirms no needed file is missing.

## 6. Testing summary

Full details, raw data and the scripts are in [`docs/testing/`](testing/README.md).

| Test | Question | Result |
| --- | --- | --- |
| [Load test, Python](testing/load-test/README.md) (3/6/2026) | Can the site handle 200 users at once? | ~76 ms average latency at 10 users, ~113 ms at 50, ~170 ms at 100, ~170-200 ms at 200. |
| [Load test, k6](testing/load-test/README.md) (3/26/2026) | Same question, confirmed with a standard tool after animations were added | **Passed.** 30,249/30,249 requests succeeded at 200 users; 0% failures, 43.16 ms average, 58.89 ms 95th percentile, 531.85 ms maximum. |
| [Load test, k6 local re-run](testing/load-test/README.md) (12/14/2026) | Same question, re-run with `scripts/loadtest.js` against a local build of five pages plus the JS and CSS bundles | **Passed.** 105,245/105,245 checks succeeded at 200 users; 2.91 ms average, 8.35 ms 95th percentile, 41.45 ms maximum. Measures the build and testing computer, not a real host; not comparable to the Vercel result. |
| [Page weight audit](testing/network-and-page-weight/README.md) (12/2026) | How large is the built site, and which files are unused? | Build is 35.38 MB: video 30.86 MB, images 3.83 MB, code 0.12 MB, other 0.56 MB. 45 of 67 files are used; the 22 unused files total 17.87 MB (mostly old videos). No required file is missing. |
| [Slow 4G network test](testing/network-and-page-weight/README.md) (12/2026) | How much does each page download on a first visit, and how long does it take on Slow 4G? | Text pages (Home, EKG Waveforms, Reviews, quizzes, Real Time Mode): 0.13 MB, 2.6-3.1 s. Rhythms: 1.55 MB, 10.9 s. Rhythm video pages: 1.17-2.49 MB, 8.6-16.4 s. Case Studies: 2.43 MB, 16.1 s. Full first-visit tour: 5.35 MB. |
| [Usability study](testing/usability/README.md) | Can new learners find and use each section? | Kit written (facilitator script, 8 tasks, SUS survey, observer notes, results tracker). Not yet run with participants. |

## 7. Copyright

Copyright (C) 2025 - 2026 EPICS Cardiac Simulator Team

The EPICS Cardiac Simulator Team holds the copyright as a whole. The project is released under the MIT License; see [`LICENSE`](../LICENSE).

Team members:

- Daniela DeMarco
- Shaalin Jaiswal
- Tanisha Kushwah
- Vinay Ramasamy
- Pranathi Yernena
- Thomas Tiebert
- Sakshi Shukla
- Aashmit Taneja
- Staci Hayashi
- Isabela Baltierrez
- Arthur Chen
- Vigneshwar Patcheappane
- Himani Bhatt
- Marlee LaBell
- Aaron Romero
- Izma Syed

## 8. Contacts

| Role | Contact |
| --- | --- |
| ASU EPICS Team | GitHub: [Jazzwal4980](https://github.com/Jazzwal4980)<br>Email: shaalinjaisqal@gmail.com |
