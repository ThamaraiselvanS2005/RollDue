# RollDue

[![Check RollDue](https://github.com/ThamaraiselvanS2005/RollDue/actions/workflows/check.yml/badge.svg)](https://github.com/ThamaraiselvanS2005/RollDue/actions/workflows/check.yml) · [Releases](https://github.com/ThamaraiselvanS2005/RollDue/releases)

[Marigold update and test coverage](docs/BRANDING.md) · [Nunito licence](docs/licenses/Nunito-OFL.txt)

The supplied RollDue logos and their derivatives in branding/ remain separate from the code licence. The two supplied illustrations are included as application assets; do not assume they are licensed for unrelated reuse. The originals are included for reference. The app uses the transparent WebP variants and the installation assets in public/.

**Know which photos you still need before everyone leaves.**

RollDue is a local-first event photo companion. Make a wishlist, check selected pictures against it, plan the next few shots and follow up with friends who have copies. The same event stays available throughout the workflow. The local app needs no account or API key. Events stay on each device. The existing owner-only deployment remains separate from the public source repository.

![Desktop home](docs/screens/RollDue-Desktop-Light.png)

## Run locally

To generate the portable preview, run `npm ci --ignore-scripts`, `npm run build`, then `node preview.js`. Open **RollDue.html** in a modern desktop browser for an offline file preview. The file contains the interface, worker, detector and compressed WASM runtime. Storage, camera and model downloads depend on browser permissions on file URLs. Use a recent Chromium browser with DecompressionStream support. Only the hosted build supports installation and service worker updates. Keep a backup before closing a file preview. Currently open and temporary events do not automatically transfer between origins or devices.

For a source checkout, use Node.js 24, run `npm ci --ignore-scripts` and `npm run build`, then start the production build from the project directory. A packaged build containing dist/ can start directly.

```sh
node serve.js
```

Open [the local app](http://127.0.0.1:4173/). Keep the terminal open while using the local server. Windows users may also run Start-RollDue.cmd. Stop the server with Ctrl+C. This uses only the bundled dist folder and Node built-ins. Never double-click dist/index.html.

### First event

1. **Plan an Event** lets you choose one of 14 templates, save the details and add names, groups and departure times. For a spontaneous start, **Check Photos Now** and **Organise Memories** also offer temporary sessions. Change a temporary session to Previews or Complete through Event details before closing.
2. Create a wish, choose required people and select **Only these people** if extras would spoil the shot. The general People type and group types match reviewed tags. For a moment like a recreation, attach a reference and confirm the moment separately.
3. Pick files in **Check** or drop them into **Memories**. Open each photo, select people and leave the extra-person box checked whenever uncertain. Confirm people. An exact pair will stay open if extras remain possible. Optional face review is described in [Models](docs/MODELS.md).
4. Use **Check Before Leaving** to see up to three available suggestions. Choose a time budget. Availability uses the device's local clock, event date and participant times. For an overnight event set both start and end, with the end earlier than the start. A five-minute snooze acts in the open app.
5. If a friend took it, choose **Taken on another phone** and record the owner. Review or edit the request before sharing. When it arrives choose **Attach received photo**, confirm tags and any moment, then **Confirm received copy**. A wrong attachment can be unlinked. The recorded historical shot remains separate.
6. In **Memories**, find groups of similar pictures, favourite a shot, choose a cover or set a manual album on a selection. Export selected files, favourites or matches by wish. Use **Print or save PDF** for the checklist where your browser supports it.

## Firebase Hosting

Use a separate RollDue Spark project for static Hosting. The GitHub workflow builds and tests the app before publishing the tested dist directory. Deployment stays disabled until these repository variables are configured.

- `ROLLDUE_FIREBASE_PROJECT` — new project's ID, either rolldue or rolldue followed by a hyphen and a unique suffix
- `ROLLDUE_WIF_PROVIDER` — Google Workload Identity Federation provider resource name
- `ROLLDUE_DEPLOYER` — dedicated Hosting deployment service account email

Restrict the provider to this repository, its owner and the main branch. Grant the deployment account Hosting permissions only on the RollDue project. No long-lived service account key is stored in the repository. Push to main or manually run Check RollDue on main after setup. Pull requests only run verification.

## Cloudflare Pages deployment

Import this repository in Cloudflare Pages using the GitHub integration. Select only RollDue when granting repository access. Use the following settings.

| Setting | Value |
|---|---|
| Production branch | `main` |
| Framework preset | None |
| Root directory | Repository root |
| Build command | `npm test && npm run build` |
| Output directory | `dist` |
| Node.js | 24, pinned in `.node-version` |

No application secrets are required. Pages reads the headers in `public/_headers` at deployment. Open the assigned HTTPS URL in a signed-out browser and check installation and offline reopening before sharing it. Use the production URL consistently. A new domain has separate browser storage. Export an Event ZIP from the old address and import it at the new one to transfer an event.

## Android installation and hosting

Use a dedicated HTTPS origin you control to serve the entire contents of dist. No server-side application is required. Keep relative paths and the service worker scope intact. Serve WASM as application/wasm and the manifest as application/manifest+json. Use the CSP in serve.js. Revalidate sw.js and the HTML on each request. Avoid third-party analytics and URL rewriting of missing assets. The hosted app has a separate origin from the HTML file. See the [Android worksheet](docs/RollDue-Android-Testing.pdf).

For private or sensitive events, use a dedicated origin with no unrelated websites or scripts. Paths on a shared host do not provide separate browser-storage security boundaries.

On Android open your hosted HTTPS address in Chrome. Let the first online load finish. Choose Install app or Add to Home screen in the browser menu, or use the prompt in Settings when available. Open once, close and reopen offline to verify caching. A file URL or a Windows loopback address on another device cannot install this PWA. This archive contains no APK. Updates wait for old tabs to close. Export temporary sessions first.

## Build and test

```sh
npm ci --ignore-scripts
npm run dev
npm test
npm run build
node preview.js
npx playwright install chromium
node tests/screen.js
node tests/install.js
node tests/journey.js
node tests/extra.js
node tests/preview.js
node tests/portable.js
node tests/recovery.js
node tests/migration.js
node tests/changes.js
node tests/three.js
node tests/overnight.js
node tests/private.js
node tests/decisions.js
node tests/roundtrip.js
node tests/tabs.js
node tests/device.js
node tests/matrix.js
node tests/perf.js
```

Run one command at a time. Stop dev before the build and stop the preview server before browser tests. Each web test opens its own loopback listener on port 4173. Set CHROME to use a specific compatible browser executable. Set SFACE to an authorised local model path for the optional node tests/model.js smoke test. The build uses React, JS modules, Vite, CSS tokens, IndexedDB and single-thread ONNX Runtime Web. Prettier is provided for formatting. The repository ignores generated outputs. Rebuild dist and RollDue.html after any source change.

## Moving an event safely

From Memories → Export choose **Event ZIP**. Keep the original archive private. Plan JSON omits progress. Metadata JSON cannot recover image bytes. A full ZIP can include location metadata, portraits and names. Check whether originals were saved in the first place. Keep your camera originals. Use Import plan or backup on Home in the destination browser. Restore creates another event. Check counts, open several images and check receipts before removing the old copy. Older exact portraits require a fresh composition check. If storage is tight, back up first, then use the previews option in Settings. Temporary events disappear on reload.

## Review material

- [Upgrade audit, feature checklist and release decision](docs/IMPROVEMENTS.md)

- [Architecture, matching and storage](docs/ARCHITECTURE.md)
- [Tests, compatibility and gaps](docs/QA.md)
- [Vision setup and third-party attribution](docs/MODELS.md)
- [Research and implementation decisions](docs/RESEARCH.md)
- [Privacy and security](SECURITY.md) · [Contributing](CONTRIBUTING.md) · [MIT licence](LICENSE)

![Mobile home](docs/screens/RollDue-Mobile-Light.png)
![Check screen](docs/screens/check.png)

## Reviewing a missed shot

If both you and Kavin report the same portrait, choose **Yes, the same photo**. Choose **No, another photo** only when there were separate shots. When in doubt, defer the decision. Attach a received image from Photos to collect. If a second version arrives, open the picture and use **Compare capture records** under its wish. Rejection applies to that wish. Removing the file does not cancel the rejection. A different owner's wrong attachment can be corrected separately.

## Evidence from the review

- [Release checklist](docs/RELEASE-CHECKLIST.md)
- [Machine-readable results](docs/TEST-RESULTS.json)
- [Updated gallery on a phone](docs/screens/gallery390.png) and [larger screen](docs/screens/gallery1280.png)
- [Dark gallery](docs/screens/nightGallery390.png) and [departure check](docs/screens/check.png)

Optional tests need local files. Set SFACE to the authorised model path. Run node tests/download.js and node tests/transfer.js for controlled responses. The live test contacts the model endpoint. The namewish test also downloads it before testing a local correction with one synthetic image path. Use standard browser trust and the environment proxy where required. The consent test takes one permitted solo portrait path. The recognition test takes three fixture paths. Use the fixture order in QA. The media, stages and matrix scripts accept image paths. Use COUNTS=350 and OUT=docs/repeat.json with node tests/perf.js to repeat a single size. Use a fresh output path per run. Do not commit personal test files or screenshots.
