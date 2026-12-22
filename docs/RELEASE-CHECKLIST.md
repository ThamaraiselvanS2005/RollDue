> Earlier functional review. See [Marigold verification](BRANDING.md) for the current build.

# RollDue release checklist

22 December 2026 · Owner-only device trial

## Decision

| Intended use | Recommendation |
|---|---|
| Personal use | Yes, as a companion. Keep your camera originals and test an Event ZIP before relying on saved data. |
| Private demonstrations | Yes. Open the standalone file in current Chrome. |
| Controlled user testing | Yes, starting with non-sensitive images and explicit consent. Test the quick manual flow before assisted review. |
| Android installation | Deployed to a dedicated owner-only HTTPS origin. Credentialed manifest and offline use passed a local cookie gate. Physical installation and OS-specific behaviour remain unverified. No public URL or APK is supplied. |
| Open-source publication | Reviewable source package. Hold publication pending owner approval, model-use review, support details and a CI run in the target repository. |
| Public production | Hold. Physical-device behaviour, sustained performance, representative recognition and usability evidence remain insufficient. |

## Access and verification

[https://rolldue.cifera-3832.chatgpt.site](https://rolldue.cifera-3832.chatgpt.site) uses the owning ChatGPT account. No second credential, workspace group or external tester was added. Signed-out checks returned 401. The online access check cannot protect previously cached data on an unlocked device. Keep exported archives private. Use a dedicated browser profile.

## Completion by area

| Capability | Status | Evidence or remaining work |
|---|---|---|
| Private deployment | Implemented and verified | Native deploy succeeded, owner-only policy checked, sign-in page and HTTP 401 verified |
| Signed-in live app and Android | Genuinely blocked here | No owner session in the test browser. No service token created. Test installation, camera, WASM, sign-in persistence, service worker updates and offline reopening on the device. |
| Three-shot evidence | Implemented and verified | Actual UI reproduced 1/3 before the fix. New run retained 2/3 and reached 3/3 after both decisions. |
| Overnight scheduling | Implemented and verified | Controlled UTC browser, day overrides, changed dates and DST logic. Recheck legacy estimated dates. |
| Clean install, production build and standalone file | Implemented and verified | Lockfile installation, build and Chromium smoke tests |
| Planning, participants, templates, wishes and requests | Implemented and verified | Farewell, additional flows and correction tests |
| Quick check, Smart review and time constraints | Implemented and verified | Clock, departure and visibility simulations |
| Manual and remote reports, same/different decisions and undo | Implemented and verified | Count and decision regressions plus browser sequence |
| Rejected evidence, removals, reimport and Only Copy protection | Implemented and verified | Single and bulk coverage tests with extra review cases |
| Gallery browsing, favourites, comparisons, selection and ZIP | Implemented and verified | Mobile and desktop Chromium checks and actual captures |
| Existing saved data, offline use, quota failure and update waiting | Implemented and verified | Synthetic prior schema, injected failure, cancellation and service worker tests |
| Clear data, stale revisions, model integrity and permission gating | Implemented and verified | Two-tab test, local model test and request logs |
| Name suggestions in varied real group photos | Implemented but requiring external model validation | Limited synthetic positives, negatives and ambiguity checks only |
| Android camera, installation, sharing and lifecycle | Implemented but awaiting physical-device verification | Chromium touch viewport and simulated stream. Test real devices, OS permissions, orientation and native share targets. |
| Recognition background work | Partially implemented | Scan is foreground and interruptible. One inference may still block interaction. |
| Perceptual matching and ranking | Partially implemented | Technical cues and manual corrections. Heavy edits, crops, eyes and poses need human judgement. |
| Large collections | Partially implemented | Bounded workers and progressive display. Load variance prevents a consistent latency guarantee. |
| Accessibility and usability | Partially implemented | Automated checks and visual review. Manual screen reader, large keyboard, one-handed and timed student testing remain open. |
| Independent accuracy and physical-device certification | Genuinely blocked | No consented multi-session group dataset, physical Android device or configured Android emulator was available. |

## Quality assessment

These are engineering assessments of the private build. They are not averaged test percentages or independent user ratings.

| Area | Judgement | Reason |
|---|---|---|
| Core usefulness | Strong | The next action, file availability and receipt are distinct. |
| Matching and evidence | Strong on exercised cases | Multiple linked reports and corrections have permanent tests. Edited files still require judgement. |
| Visual design and gallery | Strong | Photos appear on the first mobile screen, with controls revealed on demand. |
| UX and photography assistance | Promising | The departure scenario works. No timed first-time user study. |
| Privacy | Strong local defaults | Consent and transfer checked. Backups are unencrypted and old copies cannot be remotely erased. |
| Reliability | Good in controlled tests | Requires real device eviction, abrupt termination and extended event tests. |
| Performance | Mixed | Measurements varied significantly under load. |
| Maintainability | Good | Separate rules, tests and documentation. Several React modules remain large. |
| Testing and documentation | Strong for this environment | Reproducible scripts and raw results, with missing real-world coverage disclosed. |
| Android and production | Insufficient evidence for sign-off | Hardware, native flows, representative recognition and legal review pending. |

**Overall judgement — 8.8/10 for private evaluation.** The 9.5 target is not substantiated. The score is a qualitative judgement about the delivered build, not a production certification.
