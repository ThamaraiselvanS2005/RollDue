# Architecture

## Boundaries

The Vite entry is index.html. React views use the shared event context and browser history. Home, Plan, Check and Memories stay within the same origin. Settings is separate. Dialogs use native focus containment, Escape and browser back. The current event is passed by ID. There is no backend.

| Module | Responsibility |
|---|---|
| src/app.jsx | Routing, a serial commit queue, one-step undo, online status and current event |
| src/ui.jsx, style.css, illustrations/ | Native controls, forms, dialogs, image URL lifetime and visual system |
| src/plan.jsx, ideas.js | Event, participant and wish editing. Local curated suggestions and group shortcuts |
| src/check.jsx, engine.js, captures.js, evidence.js, timing.js | Coverage, time priorities, departure queue, collection and matching |
| src/photos.jsx | Gallery, viewer, alignment overlay, camera, exports |
| src/import.jsx, worker.js, process.js | Bounded worker processing, staging, SHA-256, preview generation, EXIF date, perceptual descriptors |
| src/vision.js, settings.jsx | On-demand inference, consent controls, local model selection, install and update state |
| src/database.js, storage.js, largeZip.js | IndexedDB, optimistic revision check, restore validation and ZIP streaming |
| public, shell.js, serve.js | Static assets, generated allowlisted offline worker, local production server |
| tests | Unit, integration, browser, performance, screenshot and model checks |

## Data and matching

Events are aggregates with UUID keys. Each has a storage mode, local date/time strings, state, revision, people, wishes, photos, requests, cover ID and saved or dismissed ideas. Names and group labels are event-local. Use distinct nicknames for people with identical names. Group shortcuts snapshot current members. Editing a group does not silently rewrite a wish. Photo IDs are SHA-256 digests of file bytes. Byte-identical copies merge filenames. Re-encoded pictures remain distinct and may be surfaced as similar. A source filename is not proof of authorship.

A photo has separate reviewed tags, optional model guesses, unknown-person flag, file availability, favourite, optional album and quality descriptors. A wish references required and excluded person IDs, exactness, count, priority, time, pose, instructions, per-photo acceptance and rejection, optional best ID and individual manual records. Each collection request references one wish and may reference a person, received copy and request date.

The engine tests each photo separately. Rejection wins. People must be confirmed, required tags present and exclusions absent. Exact requests also check tag count. Unknown extras block exact and exclusion-based wishes. Moment, recreation, location, time and other non-membership conditions require separate acceptance. Confirmed tags can satisfy several compatible wishes. Each confirmed capture counts once per wish. Explicit file identity is event-wide. Eligibility and rejection are per wish. Skip is a separate decision. Corrections trigger fresh derived coverage. A manual or remote report can point to a digest and may exclude other digests as different exposures. Linked reports add no count over their eligible image. The lower bound is the largest pairwise distinct subset of report and file groups. Search branches on reports and intersects compatible files, with an upper bound for pruning. Contradictory edges flag review. Ambiguities prompt a same/different decision. This can deliberately undercount complex overlaps. Similar copies in multi-shot wishes need confirmation before they increase the count. Unlinking restores the previous receipt state. A removed tag cannot certify that nobody else appears. A fresh visual check is required.

The feasible queue suppresses people marked away or gone and checks participant arrival and departure. It considers the nearest time limit, priority, compatible coverage, time budget and stable ordering. Leaving soon without a fixed time uses a short priority window. A one-minute budget restricts the top list to one quick action. Five minutes favours larger groups on ties. Timings are estimates. Reminders need the app open. New events use their original IANA time zone. Optional integer day offsets move with the event. Unspecified times between the overnight end and start are interpreted using the closer boundary. Older events keep device time and surface an inference reminder for ambiguous participant times. A recurring calendar is outside this release. A wish duration can override defaults. The earliest participant departure, wish deadline, event end or active time budget limits eligibility. Set dates correctly when testing old events.

Perceptual groups compare a 64-bit horizontal difference fingerprint with averaged luminance and a 12 × 12 grid using normalised correlation, absolute error and a short burst window. Reviewed tag sets must agree. Near-copy counting uses stricter grid tolerances. Grouping is heuristic and non-destructive. Splitting is manual. The best suggestion considers eligible photos first, then an explicit choice, favourites and an edge-energy versus exposure heuristic. No automatic expression, beauty, eye-state, obstruction or pose scoring.

## Privacy and storage

IndexedDB rolldue v3 holds events, models and media. Existing inline blobs are readable and move to the media store on the next successful save. Immutable media keys let routine edits write only changed blobs. Event format 2 migrates old counters to records and marks old reviewed compositions uncertain. Separate numbering is intentional. An event write is atomic. Revision conflicts fail instead of overwriting a second tab. The UI updates after commit. Undo is one action deep, not a durable history. Destructive event and participant removals require confirmation. Quota, deletion and device loss are reasons to keep separate backups.

Temporary mode keeps event data in memory. Reloading loses it. Previews saves smaller JPEGs plus metadata and thumbnails. Explicitly selected original copies can be retained during reselection or capture. Complete mode saves the originals too. A persistent mode is chosen at creation or on saving a temporary event. Keep previews only can discard stored originals after confirmation. It does not affect files on the device. The first success and subsequent chunks of up to 12 files (24 on large selections) are checkpointed. After interruption reselect the batch. Duplicates merge. Only a foreground tab can continue processing.

The shell worker caches a build-time list of app assets. No personal files, generated photo URLs, names or model inputs enter the asset list. The detector and WASM are cached at setup. Optional local or explicitly downloaded SFace weights are verified and stored separately. The dark-theme preference uses localStorage. No analytics, account, GPS polling or contact permission. Sharing opens the device chooser or copies text on user action. The user decides where to send it. Share completion does not verify delivery.

Plan JSON omits images and resets progress. Metadata JSON keeps history, hashes and tags but omits all image bytes. Event ZIP contains event.json and stored bytes including previews and any available originals. It excludes model files and scan candidates. Restore creates a separate event and validates the schema, references, image decoding and original digests. Export is unencrypted. ZIP creation uses uncompressed chunks. A supporting file picker writes large exports directly. Other browsers assemble Blob parts. Restore still reads the whole ZIP. Large archives can exceed device memory. Keep originals elsewhere. Optimised JPEGs are canvas redraws and may flatten transparency, change colour or lose animation.

## Visual system

Nunito 400 and 700 are self-hosted in WOFF2 format. Marigold uses semantic variables with a dark theme. The 1120 px content limit, responsive spacing and bottom navigation below 821 px are retained. The supplied film-frame symbol and horizontal logo are raster assets. The welcome hero and empty wishlist use separate bundled WebP illustrations. Run node tests/icons.js and node tests/brand.js after updating the built assets.

## Capture relationships

A report has its own UUID. A file has a digest. A wish has its own decisions, so the same group image may qualify for the group and be rejected for a pair. The graph is reconstructed on demand inside the event. It does not use a mutable counter or a global biometric index.

| Field | Interpretation |
|---|---|
| records, requests | Manual reports and requests. Only requests marked taken provide a report. |
| photo, asset | Current file attachment and retained identity of a previously attached exposure. Wrong attachment forgets the association. Removal retains the historical identity. |
| links, separate | Confirmed same or different decisions between endpoint IDs. The endpoint order is canonical. |
| hints | Previously observed near-copy edges kept when one file disappears. These provide conservative counts, never approval. |
| reject, retired | Veto for a current or removed digest. Reimporting the same bytes restores the veto. Explicit same-photo links carry it across the affected wish. |
| inactive | A report that lost valid supporting evidence cannot independently revive on removal. |
| requiresReference | A pose requirement remains a manual check when a plan or metadata transfer omits the image. |

The engine first tests each image against the whole wish. It builds equivalence classes from explicit decisions. It then conservatively groups very similar signatures for multi-shot counts. This step runs in digest order, independently of favourites and quality rank. It counts known distinct captures and adds reports with explicit evidence of independence. A question remains when different interpretations could affect the target. Similarity is only a hint. Two arbitrary edits to the same shot may require a manual link, and genuinely different adjacent frames may require a split.

Removal uses a cloned event and the same removal and coverage code as the real operation. Each affected wish is checked after removing the entire selection. The original files on the device are outside the app's control. The gallery split control changes comparison groups. Capture decisions are made in each affected wish. Undo applies to the active event, not a permanent chronological log.

The update is additive within event format 2. Old reports retain UUIDs and existing photo links initialise historical asset IDs. Missing optional arrays are empty. Version 1 imports take the conservative path above. New fields require the current reader. Do not edit a migrated event in an older client.

## Import and device limits

A bounded queue uses up to two workers for small files in batches of eight or more when hardware hints permit. Large files or modest device hints use one. The first file stays first. The Check page processes later files in descending file-modified order. Modification time is only a proxy for recency. A digest index shortens lookups and catches repeated files across lanes. Gallery tiles use lazy loading, content visibility and pages of 48. Similarity is evaluated on demand, with worst-case pairwise work. The gallery remains useful as checkpoints finish.

Face review is a foreground operation. It yields between photos. Closing the panel stops remaining work. One inference can still occupy the UI thread. Permission is reset on each attempt. Bulk confirmation is restricted to suggestions from the current run. Separate withdrawal and model removal controls serve different purposes.

## Current changes

The [summary module](API.md) separates reported captures from physical files. Demo navigation uses the same views and in-memory drafts. Demo startup skips saved event reads, its commits bypass the database, and personal settings and imports are unavailable. Navigation requests use the cached page for allowlisted paths regardless of query order. The page reads demo mode from the original URL. API requests and file requests retain their exact URLs.

## Update lifecycle

The build hashes the worker template, sorted file list and file digests. Identical output produces an identical worker. When a file changes the browser stages a separate cache and waits for existing clients to close. This preserves temporary sessions until the user exits. A failed installation removes its candidate cache. Activation prunes older caches within the same registration scope. Settings listens for installation and activation, including a worker already waiting when the dialog opens.

The official build embeds static link metadata. Its preview uses a synthetic screenshot excluded from offline caching. Other builds retain the search exclusion. A changed build still downloads the full offline set, including WASM. See [recovery instructions](OFFLINE.md).

Messages in src/messages.js support English fallback while the interface is being extracted. Historical QA and branding reports predate these changes.
