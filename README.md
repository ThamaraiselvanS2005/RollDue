<picture>
  <source media="(prefers-color-scheme: dark)" srcset="src/brand/horizontal-dark.webp">
  <img src="src/brand/horizontal.webp" width="260" alt="RollDue — Before We Leave">
</picture>

# RollDue

**Get the group photo before someone heads home.** RollDue is an offline-first photo checklist for weddings, college farewells and reunions. Plan the shots, see who leaves next and follow up with the friend who has the only copy.

**No account required** · **Installable on Android** · **Works offline after setup**

[**Open RollDue**](https://thamaraiselvans2005.github.io/RollDue/) · [**Try a demo event**](https://thamaraiselvans2005.github.io/RollDue/?demo=1) · [Give feedback](https://github.com/ThamaraiselvanS2005/RollDue/issues/new/choose)

[![Checks and Pages](https://github.com/ThamaraiselvanS2005/RollDue/actions/workflows/check.yml/badge.svg?branch=main)](https://github.com/ThamaraiselvanS2005/RollDue/actions/workflows/check.yml)
[![Release](https://img.shields.io/github/v/release/ThamaraiselvanS2005/RollDue)](https://github.com/ThamaraiselvanS2005/RollDue/releases/latest)
[![Code license MIT](https://img.shields.io/badge/code-MIT-blue)](LICENSE)
[![Node 24](https://img.shields.io/badge/build-Node%2024-356442)](.node-version)

![RollDue home with event planning and photo review actions](docs/screens/desktop-dark.png)

## Try a farewell in a minute

[Open the fictional event](https://thamaraiselvans2005.github.io/RollDue/?demo=1) and choose **Check Before Leaving**. No camera or upload needed.

Ravi leaves in a few minutes. Jo has the class photo. The photo at the gate arrived in a message. Which shot should you take next?

1. **Plan** your wishes. Select people, mark exact pairs and set departure times.
2. **Check Before Leaving** prioritises shots that fit the time left. Mark a shot taken or record who has it.
3. **Memories** shows local copies and outstanding requests. Review people manually, compare similar frames, pick favourites and export an Event ZIP.

**One-minute usability test.** Choose **1 min**, then find the photo still held by a friend in Memories. [Tell us where you hesitated](https://github.com/ThamaraiselvanS2005/RollDue/issues/new?template=demo.md). GitHub reports are public. Please use fictional details only.

The demo uses fictional names and a generated postcard. Reset or exit any time. No login or personal photos required.

<img src="docs/screens/mobile-dark.png" width="30%" alt="Demo event plan"> <img src="docs/screens/departure-dark.png" width="30%" alt="Departure check with a time budget"> <img src="docs/screens/gallery-dark.png" width="30%" alt="Gallery with a fictional postcard">

**Taken** records a shot. **Received outside RollDue** means a copy reached you elsewhere. Choose **Attach received photo** or **Use gallery** to connect a file. One file may support several compatible wishes. Review the people and details before relying on a match. Finishing an event leaves open wishes visible and you can reopen it.

## Web, Android and offline use

Open the app online. In Android Chrome choose **Install app** or **Add to Home screen**. Wait for the initial download, then reopen in airplane mode before travelling. In the current web build, open **Settings → Check for updates**. [Update safely or recover an older installation](docs/OFFLINE.md). No separate APK or server account is needed. [Realme test checklist](docs/ANDROID.md)

| Storage | What happens |
|---|---|
| Temporary | Refreshing or closing loses unsaved work. Export first. |
| Previews | Keeps smaller images and details. Reselect originals for full resolution. |
| Complete | Keeps imported originals plus previews, subject to space and batch choices. Check the actual stored count. |

Events stay in this browser. Clearing site data or eviction can erase them. There is no cloud sync. Other projects on the same GitHub Pages hostname share the origin. Use a dedicated local origin for sensitive events. Face review is optional. [Privacy, consent and model downloads](PRIVACY.md)

## Back up before switching phones or sites

In **Memories → Export**, choose **Event ZIP** for stored images and progress. **Metadata JSON** keeps details and progress without image bytes. **Plan JSON** starts a new plan without photos or progress. A photo ZIP is for sharing and cannot restore an event.

Use **Import plan or backup** on Home to restore a separate event. Verify photos, references and requests before deleting anything. Archives are unencrypted and may include GPS data. Keep camera originals. [Recovery and limits](docs/RELEASE.md)

## Run locally

For a ready-to-run copy, download **RollDue-web.zip** from the [latest stable release](https://github.com/ThamaraiselvanS2005/RollDue/releases/latest), extract it and run `node serve.js` with Node.js 24. On Windows you can also use `Start-RollDue.cmd`. The portable **RollDue.html** is a separate download.

To work from source, use Node.js 24 and Git. The main branch may be ahead of the release.

~~~sh
git clone https://github.com/ThamaraiselvanS2005/RollDue.git
cd RollDue
npm ci --ignore-scripts
npm test
npm run build
node serve.js
~~~

Open [127.0.0.1:4173](http://127.0.0.1:4173/). Stop with Ctrl+C. Generate the self-contained desktop preview with `node preview.js`. Use the hosted or loopback app for installation and durable work. File URL storage varies by browser.

## For contributors

React renders the event views. Pure JavaScript handles shot matching and scheduling. IndexedDB stores events and media, workers prepare previews, and a scoped service worker caches the application. Recent Chromium, Firefox and WebKit engines run in CI. Camera, file sharing, memory limits and installation vary by device. The first eight Realme P3 Ultra checks passed. See [remaining hardware checks](docs/ANDROID.md).

- [Architecture](docs/ARCHITECTURE.md) · [Reusable event API](docs/API.md) · [Tests and performance](docs/TESTING.md)
- [Contributing](CONTRIBUTING.md) · [Support](SUPPORT.md) · [Conduct](CODE_OF_CONDUCT.md) · [Security](SECURITY.md)
- [Roadmap](ROADMAP.md) · [Changelog](CHANGELOG.md) · [Release and rollback](docs/RELEASE.md) · [Usability trial](docs/TRIAL.md)

Code uses the [MIT license](LICENSE). Artwork, fonts, models and dependencies have separate terms. Read [third-party notices](docs/NOTICES.md) before redistribution.
