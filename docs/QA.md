> Earlier functional review. See [Marigold verification](BRANDING.md) for the current build.

# RollDue field trial report

22 December 2026 · Private deployment

## Recommendation

Ready for an owner-led trial with test photos. Preserve originals and verify an Event ZIP restore. The engineering assessment is 8.8/10 for private testing. Physical Android performance, owner-authenticated installation and real-world recognition remain unverified.

## Hosting and data protection

[Open the private site](https://rolldue.cifera-3832.chatgpt.site) using the owning ChatGPT account. Hosting reported a successful deployment of static commit d0c8105167a5c50258110035cfbe22c539278667. The site has one permitted owner, no groups and no external visitors. No service token was created. There was no public repository or paid hosting purchase.

The cloud browser reached the sign-in page for RollDue. A fresh client received HTTP 401 for the root and all 19 build files on the first release. The updated release again refused the root, manifest and worker. This checks access before sign-in. Signed-in hosting behaviour remains unverified. The browser had no owner session. No account was added and no sign-in check was bypassed. Keep the device locked. Browser caches, local event data and downloaded archives can remain accessible on an unlocked device after sign-out.

The revised manifest link requests credentials so protected browser installation can use the same session. A separate cookie-gated loopback test refused an anonymous request, served a credentialed manifest, registered the worker and reloaded an event offline. The test imported a file and ran offline face detection through WASM. A local check reported zero manifest and installability errors, with 19 cached entries. Worker update waiting and persistence were tested using a disposable copy. This cannot establish how a hosted session expiry, redirects, cookies or OS installation will behave.

## Test environment and scope

Linux x64, Node 24.24.0 and Playwright with headless Chromium 158.0.8127.0, GPU disabled. The farewell workflow used a 390 × 850 touch viewport and a controlled UTC clock. Baseline 38/38 passed. Both new core reproductions failed before changes. The previous interface showed Review 1/3 after two separate owner reports and an additional manual report. The old timing rule placed 22:45 tomorrow. The clean project installed 47 packages from the lockfile, passed 60/60 logic tests with zero skipped, and built the production and standalone files. The bundler warned about client directives. The application code and asset hashes were unchanged by the final manifest-only adjustment. The clean packaging directory initially omitted the licence folder needed by the standalone notice step. Copying the original notices and rerunning the builder produced the same standalone bytes.

## What passed

| Area | Reproduction and result |
|---|---|
| Photograph counts | The browser recorded Kavin and Divya as different, added a manual report and retained 2/3. Unsure and same held at two. Undo and two separate comparisons produced 3/3. |
| Order and corrections | Permutations of four reports and three edges, unresolved manuals, mixed files, shared wishes, conflicting decisions, transitive links, linked-file removal, restoration and serialization. Additional browser tests exercised compressed images, originals, explicit decisions, undo and rejections. |
| Scheduling | The browser created a 23:00–02:00 event. Arun arrived at 22:45 and left at 01:30. At 23:10 the queue showed 140 minutes. Reopening at 01:29:30 showed 30 seconds. Logic tests covered the ten requested scenarios, rescheduling, rollover, state changes, DST and time zone anchoring. Background edits were simulated with changed state and a re-evaluation, without suspending a phone. |
| Farewell | Four participants, five wishes, timed departure, incomplete exact match, review, favourite, receipt, undo, ZIP, offline return and clearing. No external photo or name transfers were observed. |
| Data integrity | Backup with six wishes and media digests, damaged original refusal, independent restores, quota failure and retry, interrupted import, two-tab conflict and reset, synthetic v2 migration to IndexedDB v3. |
| Device simulation | Camera denial, file selection fallback, simulated stream, facing direction request, retake, landscape layout and import. Physical camera, native share, OS suspension, storage eviction, TalkBack and battery use remain open. No Android device or configured emulator was available. |
| Layout | 17 states across ten widths from 320 to 1920. No overflow, recorded application errors or axe violations on scanned states. Large-text probe included. This is not a manual accessibility audit. |
| Standalone | Local file preview import and review, embedded WASM and zero-face detection on a test icon. No install from file URLs. |

An early private fixture test missed the event chooser on reopening. Selecting the restored event fixed the test. An added test cleanup tried to write after its disposable directory had been deleted. Removing that redundant cleanup restored the original test. Neither affected deployed data.

## Recognition

The actual 38,696,353-byte model matched the pinned SHA-256 in MODELS.md. The isolated browser without environment networking got ERR_EMPTY_RESPONSE. A fresh browser profile using the configured proxy and its existing trusted CA received HTTP 200 and CORS permission. Certificate checks remained enabled. The app verified the file, persisted it and reopened offline. This establishes availability from the configured environment. It does not prove the cause of every earlier failure or guarantee access on a school network. There was no change to the user's certificate settings.

In a second live download test the browser went offline, obtained a name suggestion, confirmed the wish at 1/1, then removed the tag and verified 0/1. The only external request was for the model. Controlled responses covered cancellation, network interruption, redirect refusal, corrupted file rejection, insufficient storage, retry, removal and reinstallation. The local file test checked consent gating, profile setup, opt-out and clearing assisted results without external requests.

Of three artificial portraits, two passed enrollment. Both matched their own transformed copies, eight additional variations matched, two absent references and two ties produced no name, and a composite produced both IDs. A low-resolution face failed enrollment. These are repeated synthetic identities. There was no consented multi-session dataset and no estimate of error on real students. Manual corrections were exercised. Incorrect suggestions remain possible. Keep all scans consensual and adult-only.

Current OpenCV Zoo licence files were fetched and compared with both bundled notices. YuNet carries MIT and the SFace folder carries Apache 2.0. The optional weights remain at the official endpoint because broader training provenance and redistribution clearance remain unsettled. See MODELS.md for sources. Vectors are computed locally. The manual flow needs no model.

## Timings

| Photos | Earlier benchmark | Run 1 | Run 2 | Run 3 | New median |
|---:|---:|---:|---:|---:|---:|
| 20 | 2.180 s | 1.229 s | 5.929 s | 1.040 s | 1.229 s |
| 100 | 9.560 s | 4.761 s | 9.362 s | 4.322 s | 4.761 s |
| 350 | 38.660 s | 10.466 s | 22.600 s | 11.668 s | 11.668 s |

All nine batches finished with zero failures. The medians were lower than the supplied comparison. One 20-photo run was slower than the benchmark. Treat these as observations on a shared host. The import algorithm was unchanged.

Three runs with 1440 × 960 generated numbered JPEGs, Previews storage, a fresh browser page per size and timing after fixture creation. Comparison values came from the user brief. Different hardware, shared load, disk cache and run order limit comparison. No accuracy or quality setting changed. Times cover import processing, excluding fixture creation. JavaScript heap samples exclude native decode buffers and workers.

Five real landscapes totaling 9,609,905 bytes produced a first tile in 861 ms, finished in 962 ms, detected all five repeated files in 252 ms and exported a ZIP in 119 ms. There were no unrelated groups. These files do not represent all Android camera formats.

## Reproduction

See README and tests. TEST-RESULTS.json and test-results.txt include this run. The release-performance files hold the three new samples. Earlier baseline and performance files are historical. The Android worksheet contains the 20 user checks. The test inputs were five Pexels landscape files (1486672, 210186, 2662116, 414171, 417074) and three synthetic images from Wikimedia Commons in this order.

- [GAN Mensch StyleGAN2](https://commons.wikimedia.org/wiki/File:GAN_Mensch_StyleGAN2.png)
- [This AI-generated woman does not exist](https://commons.wikimedia.org/wiki/File:This_AI-generated_woman_does_not_exist.png)
- [This Person Does Not Exist example](https://commons.wikimedia.org/wiki/File:This_Person_Does_Not_Exist_example.jpg)

No source portraits, personal photographs or SFace weights are included. Licensed application notices are retained. Screenshots include test landscapes.
