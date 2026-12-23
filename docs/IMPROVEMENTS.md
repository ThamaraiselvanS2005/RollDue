> Historical review only. For current checks see [Testing](TESTING.md) and [Release](RELEASE.md).

# RollDue • What changed

22 December 2026 · Owner-only field trial

## Changes in this build

- **Progress that fell from two to one.** The original greedy count depended on which report it encountered first. An uncertain report could displace two proven shots. RollDue now collapses linked reports, preserves explicit differences during copy grouping and finds the largest set whose members are all known to be different. File groups are handled together. Unresolved reports are compared one pair at a time. An inconsistent decision puts the wish in Review. Use Undo or confirm the merged shot after checking. With many conflicting reports the exact search can be expensive.
- **Overnight events.** The previous rule moved every earlier time to tomorrow. Times inside an overnight window now use their correct day. For times outside that window, RollDue estimates the closest day and labels the estimate in the editor. Open the day control to choose Event day, Following day or a date. This also covers the event end and wish deadline. If an overnight end is missing, explicitly choose the next day for an after-midnight time.
- **Other timing fixes.** The queue, suggestions, photographer reminder and attendance count now use one rule. Arriving later with a scheduled time becomes available at that time. Explicit Away and Already left still block. The original zone travels with new events. Calendar offsets survive a date change. Spring gaps move forward and repeated times use the first occurrence. Check unusual shifts manually. No database reset or new schema is needed. Older events retain local time and inferred dates stay editable.
- **Recognition.** Download progress now distinguishes transfer and verification. Connection and storage failures provide more specific advice. A live browser run demonstrated model download, offline inference, confirmed wish coverage and correction. The network fault was reproduced in an isolated client. The environment proxy and its existing trust root resolved it without disabling verification. SFace remains opt-in with a local file alternative.
- **Private hosting.** The manifest requests same-site session credentials for protected installation. A no-index directive supplements owner access. The production package contains the static build served on the private site. Local files do not inherit its sign-in gate. Only deployable assets were published privately. No reference portraits or recognition weights were uploaded.

## Earlier improvements retained

**A shot, a report and a local file are different things.** If you mark a team portrait taken and Kavin says he has it, RollDue now asks if you mean the same photo. A single exposure can have several reports and files. A wish can remain open even when the group has sent several versions of one image.

## Corrections and evidence

| Problem | What caused it | What changed |
|---|---|---|
| A rejected shot returned after deletion | Deleting the file unlinked its manual report and discarded the veto. | A removed digest retains the wish-specific decision. Reimporting the same bytes restores it. An invalid report remains inactive. |
| A manual report plus a friend's claim completed two shots | Reports were added together without proof they were different. | Same photo, another photo and defer actions. Ambiguous reports contribute a conservative lower bound. Undo can reverse a merge. |
| Removing a photo revived two reports | The local file was the only record of shared identity. | Historical asset IDs persist across deletion and transfer. Removing an owner preserves a surviving report's relationship to the shot. |
| A resized copy hid an Only Copy warning | Protection counted matching files. | Simulate the entire selection, recompute every wish, warn about effective count drops, local matches, originals, cover, favourite, selected shot, combination and receipts. |
| A favourite changed the number taken | The chosen thumbnail was also used to group copies. | A stable order and connected copy hints separate grouping from ranking. A removed intermediate file no longer breaks a known chain. |
| An invalid reimport restored a report | Reports looked only at current attachments. | A local file with a historical ID needs fresh eligibility. Linked inactive reports cannot resurrect each other. |
| Editing a title or another wish changed a known file relationship | A display change was treated as a new requirement. | Cosmetic edits keep confirmations. Explicit file identity is shared across the event. A rejection is local to its wish. |
| Missing reference bytes weakened a wish | Metadata omitted both the image and its meaning. | Transfer preserves a separate requirement to review the moment. |
| Unavailable or unknown participants | Empty participant lists implied availability. New reports could count after opt-out. | The app names missing requirements, counts actual availability and blocks invalid reports. Previous opt-out and timing regressions remain in the suite. |

The six first-pass and four follow-up failures were reproduced before their corrections. Two read-only reviewers examined evidence and privacy separately. The final assessment is an engineering judgement, not a third-party certification.

## Experience

- **Before leaving.** The one-minute view reduces secondary controls. An active timer displays seconds. The queue checks participant times, event end, wish deadlines and estimated effort. Partial review is labelled. Time estimates cannot predict how long it takes to gather a group.
- **Memories.** The previous phone viewport filled with controls. The new layout uses a compact event header, a three-column phone grid where space permits, on-demand search and filters, and the report below the photos. Full-size availability, favourites, browser back, arrows, swipe, double-click zoom, file export and supported native sharing stay available. The gallery uses progressive pages of 48 with lazy image loading.
- **Photo selection.** Confirmed eligibility comes first. Manual pick, favourite, detail, gradients and exposure guide the choice. Explanations describe available evidence. No automatic eye-state, pose, attractiveness or personal-importance scoring.
- **Privacy.** Only an explicit download fetches the optional name model. The scanner rechecks consent for each operation. Batch review uses the current scan. Withdrawal clears stored results, profile images and assisted tags. Clearing the database notifies other open tabs. A notification is not a remote wipe of exports or other devices.
- **Reliability.** Undo is scoped to an event and guarded against stale saved revisions. A missing media blob now produces an event warning. Invalid or oversized full backups are refused. A failed checkpoint no longer opens a missing image. Large imports use a bounded worker queue, digest lookups, smaller metadata copies and incremental commits. Measured performance varied. See QA for actual timings.

## Migration and safe use

Make a full backup before moving to a different browser or origin. Existing version 3 databases and format 2 backups gain optional relationship fields on save. Earlier inline-media records can still migrate. Old data cannot reconstruct a prior identity that was never recorded. Recheck old exact wishes and unresolved reports. The new reader preserves confirmed physical links across wishes. Keep the upgraded reader when using new backups.

A Plan resets history. Metadata retains history without image bytes. Event ZIP includes locally available media and may contain location data, names and reference portraits. Backups are unencrypted. Keep originals elsewhere and verify a restore before clearing. The maximum restore size is 768 MiB. The app refuses archives it expects to exceed that bound. Exports are separate from event backups.

## Limits

The strongest remaining uncertainties are physical Android performance, real-world recognition and first-time usability. A crop or heavy edit may evade similarity checks. Visually similar adjacent frames can require an explicit split. Manual confirmation can be wrong. No local algorithm can see unselected photographs on a friend's phone. A local preview cannot provide the service worker or installation. A hosted PWA requires a secure origin. Nothing was publicly deployed.
