# RollDue

[Open RollDue](https://thamaraiselvans2005.github.io/RollDue/) · [Deployment and browser tests](https://github.com/ThamaraiselvanS2005/RollDue/actions/workflows/check.yml)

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

## GitHub Pages and Android

Open [RollDue](https://thamaraiselvans2005.github.io/RollDue/) in Chrome on Android. Wait for the initial download to finish, then use **Install app** or **Add to Home screen**. Reopen in airplane mode to check the cache before leaving for an event. Clearing site data removes local events and offline assets. Keep originals and export regular Event ZIP backups.

No account, subscription, API key or application server is required. The app bundles its fonts, illustrations, templates, face detector and WebAssembly runtime. Optional name suggestions require a separate user-approved model download or local model file. See [model details](docs/MODELS.md).

**Moving from another address or device?** Export each Event ZIP from the old copy, import it here and check your photos and wishes before retiring the old copy. Browser storage does not sync across origins. GitHub Pages sites under the same hostname share browser storage, even with different project paths. For sensitive events use an isolated local installation on a dedicated origin.

In **Settings → Pages**, select **GitHub Actions**. The [workflow](.github/workflows/check.yml) checks pushes and pull requests, publishes only the tested dist directory from main in this repository and tests the public address. Deployment uses GitHub's built-in permissions. For a fork, update the repository guard and public URL. For local subpath checks after building, run `npx playwright install chromium firefox webkit` then `ALL_ENGINES=1 node tests/pages.js` in a POSIX shell.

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
