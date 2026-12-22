# Product and feasibility notes · 20 December 2026

The supplied 43-section brief defines the product. Evidence below is a focused review of public descriptions, not an independent test of every competing product. No claim of exclusive functionality or trademark availability follows from it.

| Sources | Design decision |
|---|---|
| [Showrunner](https://devpost.com/software/event-director), [PosePocket](https://devpost.com/software/posepocket) | Both describe forms of missing-shot assistance. Center RollDue on personal, explicit requirements, rechecking evidence when corrected, and a named friend's pending copy. Treat these listings as project descriptions. |
| [Wedding Group Photo Planner](https://play.google.com/store/apps/details?id=com.syanac.marshal), [Unscripted](https://unscriptedphotographers.com/blog/what-is-photography-prompting) | Keep groups reusable and prompts optional. Put a short actionable queue above the full checklist. |
| [Google Photos](https://support.google.com/photos/community-guide/375338197/guidelines-for-photos-face-groups), [Immich](https://github.com/immich-app/immich/blob/main/docs/docs/features/facial-recognition.md), [GuestCam](https://guestcam.co/pricing), [Kwikpic](https://www.kwikpic.in/) | Separate face counts and suggested labels from reviewed identities. Use event-local references and avoid mandatory upload. |
| [GUESTPIX](https://guestpix.com/albums/) | For a private workflow, track the owner and receipt separately, and let the user send one reviewed request. |
| [digiKam](https://docs.digikam.org/en/left_sidebar/similarity_view.html), [Aftershoot](https://aftershoot.com/) | Keep perceptual groups reversible. Rank only matching photos and let favourites override a simple technical heuristic. |
| Photo Constellation and EventPhotos IO | Search did not reliably establish the intended products. No capabilities attributed. |

The exact-name search did not establish a competing photo app called RollDue. Search trademarks, app stores, domains and relevant markets with qualified help before release. No name reservation or formal clearance was performed.

## Implementation references

- [MDN installation](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Installing) and [storage quotas](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria). Use HTTPS, user-initiated installation, storage estimates, opt-in persistence and backups. An Android device cannot use the Windows computer's loopback address as its own.
- [Web Content Accessibility Guidelines](https://www.w3.org/TR/WCAG22/). Target AA. Use keyboard-operable native controls and dialogs, text labels, reduced motion, focus rings and touch-friendly sizes. Automated scans alone cannot establish compliance.
- [India's Digital Personal Data Protection Act](https://www.meity.gov.in/static/uploads/2024/02/Digital-Personal-Data-Protection-Act-2023.pdf). Avoid identity matching for minors. Permission is user-attested and cannot verify age. Obtain jurisdiction-specific review of commencement, rules, consent and retention before distribution. No legal compliance certification.
- [ONNX Runtime Web](https://onnxruntime.ai/docs/tutorials/web/ep-webgpu.html). Use single-thread WASM to avoid a WebGPU or cross-origin isolation requirement. Test target hardware before making speed claims.

## Upgrade decisions

- [Google Photos stacks](https://support.google.com/photos/answer/14169846) informed the separate compare and keep controls. A visual group never authorises deletion or changes the original files.
- [OpenCV Laplacian](https://docs.opencv.org/5.0/tutorials/imgproc/imgtrans/laplace_operator.html) informed the edge-energy hint. Fine patterns can outweigh blur. We combine it with gradients and clipped pixel counts and leave final selection to the user.
- [IndexedDB terminology](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Basic_Terminology) and [worker lifecycle](https://developer.chrome.com/docs/workbox/service-worker-lifecycle/) informed the atomic media transaction and waiting update. Simulated quota and waiting-worker tests are recorded in QA.
- [Indian data protection rules](https://www.meity.gov.in/static/uploads/2025/11/c56ceae6c383460ca69577428d36828b.pdf) are a starting point for regional review. RollDue cannot verify permission, age or compliance. Default to manual organisation. Model provenance and opt-in network scope are in MODELS.md.
