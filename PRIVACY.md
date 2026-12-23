# Privacy and consent

## What leaves this browser?

The app requests its static files from the hosting origin. GitHub Pages can observe ordinary web requests. The app has no analytics, login, sync or photo upload endpoint. Photo selection, resizing, comparison, wish checks and face processing run locally. Sharing, copying a message, opening an external link or exporting files puts the selected information under your control and potentially in another app.

Optional name suggestions can download one fixed SFace model from media.githubusercontent.com after confirmation. That server can see a network request. The request omits credentials and referrer and carries no photos. A verified local file also works. See [model sources and hashes](docs/MODELS.md).

## Using the manual path

Plan wishes and select people yourself. Mark a shot taken or held by someone else. In Memories open a photo, identify the people, leave uncertain extras marked and confirm. No face scan or recognition model is needed.

Face review is off until you explicitly choose to scan. Use only consenting adults. Detection estimates a face count. Suggestions compare selected adult profiles to faces on this device. Review each result, including unknown people. Mistakes can occur. A suggestion alone cannot fulfil a wish. The opt-in covers that scan, not future uses.

Photos, previews, names, notes, capture dates, profile images, references, review status and suggested tags can be stored in IndexedDB. Feature comparisons run in memory. RollDue does not save face embeddings. In Face review choose **Withdraw and clear results** to remove event profiles, scan results and assisted tags. Remove the model separately with **Remove model**. Also review manual tags and delete any photos or exports that should no longer be kept. Opting out does not erase a person from a photo.

## Storage boundaries

The database is named `rolldue`. The reset channel is `rolldue-reset`. Pages uses `rolldue.theme`. Offline caches include the full service worker scope. These names prevent accidental collisions. Other scripts on the same origin can still access browser storage. GitHub Pages project paths do not isolate it. For sensitive events use a dedicated browser profile and the loopback server from the README. Reserve that origin and port for trusted RollDue builds.

Camera originals may contain location and device metadata. Event ZIPs can include these originals, portraits and unredacted notes. Exported previews are re-encoded, but filenames and visible details can still identify people. Store backups privately. The app cannot revoke copies already shared. Settings can clear RollDue data. Delete downloaded copies separately.
