# Verification and performance

Use Node 24. Install with `npm ci --ignore-scripts`, run `npm test` and `npm run build`. Install engines with `npx playwright install --with-deps chromium firefox webkit`. Stop any local server on port 4173. Browser scripts run their own servers. Use a clean worktree because visual tests regenerate evidence.

~~~sh
node tests/updates.js
node tests/demo.js
node tests/roundtrip.js
node tests/operations.js
node tests/matrix.js
NIGHT=1 node tests/matrix.js
ALL_ENGINES=1 node tests/pages.js
node preview.js
node tests/portable.js
COUNTS=10,50,100,350,500 OUT=/tmp/batches.json node tests/perf.js
~~~

Use a POSIX shell for the environment assignments. See [the complete CI sequence](../.github/workflows/check.yml). Set OLD_DIST to an absolute path containing a previous Pages build for tests/upgrade.js. Set SCREENS=1 for the four demo screenshots, using synthetic data only.

## Baseline and candidate, 23 December 2026

Baseline main d9aac78 passed 60 unit tests and the local subpath test. It displayed Received beside a zero-item gallery after marking a friend's photo received, and did not mark a missing event title invalid. Candidate tests cover the distinction, duplicate reports, removal history, altered metadata, missing checksums, album retention, simulated quota failures, focus, demo reset, preserved real events and backup restore.

The local candidate passed 64 unit tests. Accessibility checks include axe rules for WCAG A and AA through 2.2, keyboard activation, Escape, invalid-field focus, reduced motion, layout overflow at ten widths from 320 to 1920 and 200% root font size at 320. The two matrix runs each covered 20 states and found no flagged violations or horizontal overflow. This is automated evidence, not certification. Manual TalkBack, switch access, physical Android and human usability remain open. The separate Prism app was not used.

## Synthetic performance

Linux x64, Node 24.24, headless Chromium 158, GPU disabled, emulated 390 × 844 viewport. One local run per build per size. The same canvas produces numbered 1440 × 960 JPEGs. Each row gives baseline → candidate. Durations are milliseconds. Memory is sampled JavaScript heap in decimal MB, excluding decoded images and native allocations. Timer is maximum observed interval for a 50 ms poll. Host load, cache and scheduling affect individual results.

| Photos | Load | First tile | Import | Heap MB | Timer |
|---:|---:|---:|---:|---:|---:|
| 10 | 78 → 79 | 78 → 83 | 155 → 114 | 5.4 → 5.3 | 51 → 53 |
| 50 | 86 → 87 | 88 → 86 | 881 → 890 | 7.0 → 6.7 | 58 → 50 |
| 100 | 70 → 118 | 76 → 80 | 1364 → 865 | 8.4 → 7.5 | 50 → 55 |
| 350 | 76 → 71 | 85 → 79 | 3897 → 2882 | 15.3 → 14.8 | 77 → 83 |
| 500 | 75 → 75 | 79 → 81 | 4907 → 4908 | 19.5 → 18.0 | 66 → 81 |

All batches finished with zero failed files and no external requests. The candidate avoids a repeated queue computation and uses larger database batches for collections above 300 on two-worker devices. Import times varied. There is no clear overall speedup. Keep cancellation and the smaller batch path for constrained devices. Similarity comparisons can still grow quadratically. Test varied full-resolution originals before increasing batch sizes further.

A separate ten-file probe reused the public icon with unique trailing bytes. Duplicate reimport took 47 → 69 ms, 16 scheduled scroll frames 260 → 256 ms, local negative detection 1027 → 1280 ms, ZIP preparation 73 → 85 ms, offline reopening 81 → 80 ms and restore 73 → 154 ms. The backup now checks more bytes. This small probe does not measure identity accuracy, sustained scrolling or large-archive peak RAM. Raw [baseline](perf-before.json) and [candidate](perf-after.json) data are included.

Older reports dated 22 December, including TEST-RESULTS.json, layout records and branding audits, describe earlier builds. Use the [main workflow](https://github.com/ThamaraiselvanS2005/RollDue/actions/workflows/check.yml?query=branch%3Amain) for current deployment evidence.

## Countdown benchmark

Run `node tests/countdown-bench.js` with Node 24. This synthetic event has 40 wishes, 10 people and 500 photo records. After five warm-up ticks it compares 60 paired ticks, alternating the order and checking identical output. A local run measured median 2.20 ms for full recomputation and 0.095 ms when reusing prepared evidence (95th percentile 9.11 and 0.67 ms). These figures cover the scheduling functions only. Initial preparation, React rendering, decoding, storage and physical phone performance are outside the measurement.

Home and Check prepare evidence once per event snapshot. Each tick still updates availability, deadlines, time budgets and order. A committed edit supplies a new event object and triggers fresh preparation. Callers that mutate data directly should use `queue` to recompute everything.
