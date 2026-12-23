> Historical brand review. Current evidence is in [Testing](TESTING.md).

# RollDue · Marigold verification

22 December 2026 · Private version 4 · Chromium 158.0.8127.0

## What changed

- Both themes use the specified Marigold tokens in src/style.css. Plum signals departure warnings, green marks completed work and red identifies errors and destructive actions.
- Nunito Latin 400 and 700 are bundled locally, preloaded in the PWA and embedded in the HTML preview. The SIL Open Font License is in docs/licenses, the production build and the preview. Characters outside the bundled subset use the system fallback.
- Both supplied raster images were separated from their off-white backgrounds. The two inks were mapped to the approved theme colours while retaining the lettering, tagline, perforations and alignment. No tracing or replacement text was used. The header switches to the symbol below 360 px and from 821 through 949 px. The full artwork appears in Settings and the printable report. Original photo files are not watermarked.
- Group Portrait replaces the landscape in the welcome hero. Garden Party appears only in the empty photo wishlist with a suggestion to capture the setup. Both images are lossless WebP crops of the original sheet. The 508 × 508 areas start at (1026, 2) and (514, 514). Both production images match the decoded source pixels exactly. Storage keys, database schema, app URL and manifest scope are unchanged.

## Results

| Check | Result |
| --- | --- |
| Existing unit suite | 60 passed, zero failures |
| Layout | 20 states × 10 widths × 2 theme sequences. No page or dialog overflow, including the 320 px enlarged-text check. No flagged clipping in the sampled headings, buttons, summaries, labels or paragraphs. |
| Accessibility | No automated axe violations in 40 scans at 390 px. Contrast values below. |
| Offline | 20 installed-shell browser checks and 6 standalone file checks passed, including the header image, both font weights, theme metadata and viewport width. |
| Installation | Chromium reported no manifest or installability errors. 31 shell resources cached. PNG sizes and purposes verified. The furthest maskable artwork falls within 38.8% of icon width from centre at both resolutions, inside the 40% radius. |
| Upgrade | Served the previous build, added a sample event, image and favourite, installed this build at the same origin, closed the old page and reopened offline. All three persisted. The active cache contained only the new shell, with no previous fonts or SVG icon. |
| Deployment | Private publication succeeded on the existing URL. The access list contains the owner only. An unsigned request returned HTTP 401. No service-access token was created. |

Widths were 320, 360, 390, 412, 430, 768, 1024, 1280, 1440 and 1920 CSS pixels. Additional header checks covered 821 and 950 px. Screens included home, event creation, empty wishlist, people, wishes, ideas, plan, Check Before Leaving, Last Minute Mode, Smart Review, face review, gallery, filters, viewer, export, settings, alternate-theme gallery, check, plan and return home. Both colour schemes were used as the initial preference and switched during each run.

The illustration update passed the unit suite, full layout matrix, sample upgrade, core event journey, offline tests and installation checks. Both illustrations decoded offline in both themes in the PWA and file preview. The previous branding release also passed separate interaction tests for import, collection reports, sharing preparation, photo review, duplicate handling, undo, backup and restore, older records, failed storage and retry, multi-tab changes, camera permission denial and simulated capture. These flows were sampled separately from the layout matrix. The test data was synthetic.

## Colour contrast

Ratios use relative luminance. The threshold is 4.5 for normal text and 3 for the field boundary. The table covers solid token pairs and calculated interaction colours.

| Foreground and surface | Light | Dark |
| --- | ---: | ---: |
| ink on bg | 15.43:1 | 16.36:1 |
| ink on card | 16.39:1 | 13.79:1 |
| sub on bg | 7.27:1 | 11.08:1 |
| sub on card | 7.73:1 | 9.34:1 |
| on-brand on brand | 5.65:1 | 10.21:1 |
| on-brand on hover | 6.37:1 | 10.70:1 |
| on-brand on pressed | 7.29:1 | 11.26:1 |
| brand on soft | 4.95:1 | 6.99:1 |
| brand on card | 5.65:1 | 8.98:1 |
| brand on bg | 5.31:1 | 10.65:1 |
| warn on warn-bg | 8.68:1 | 8.01:1 |
| success on success-bg | 6.27:1 | 7.82:1 |
| error on error-bg | 6.73:1 | 8.16:1 |
| field on card | 3.89:1 | 5.71:1 |

## Updating safely

Open the existing private app online and let the update download. Save any temporary work before closing every RollDue window and tab. Reopen the same URL or installed app in the same browser profile. Do not clear site storage. The standalone HTML preview has separate storage.

## Limits and reproduction

The live sign-in boundary was checked without entering the owner's session. Functional tests used the matching local build. No personal records were accessed. Physical Android installation, launcher refresh, actual camera hardware, native share targets and other browser engines were not tested. Automated scans cannot certify full WCAG compliance or cover every possible photo background, device setting or user-entered string.

Run npm ci, npm test, npm run build and node preview.js with Node 24. With Chromium available to Playwright, run node tests/illustrations.js, node tests/brand.js, node tests/contrast.js, node tests/icons.js, node tests/install.js and node tests/matrix.js. Repeat the matrix with NIGHT=1. For the upgrade rehearsal set OLD_DIST to the previous production build directory and run node tests/upgrade.js. Detailed results are in layout.json, layout-inverse.json and branding-checks.json. The historical field notes and performance reports describe the baseline.
