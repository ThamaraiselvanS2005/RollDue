# RollDue 1.1.0

The previous tagged release was v1.0.0 at d502147. Before this upgrade main was four commits ahead, at d9aac78. The [archive check](https://github.com/ThamaraiselvanS2005/RollDue/actions/runs/51260073724) verified the published ZIP against its release digest and checked its entries. It contains a web build and portable HTML. Use the separate tag source archives for source comparison.

## Release notes

The new guided farewell demo uses no account or personal uploads. Friend receipts now distinguish external delivery, linked files and removed copies. Field errors remain visible. New Event ZIPs verify metadata and media using included SHA-256 checksums. Checksums detect accidental corruption, not malicious replacement. See the [changelog](../CHANGELOG.md).

## Upgrade, restore and recovery

1. Save temporary work first. Export an Event ZIP per event. Verify it by importing in a separate profile. Keep earlier backups and originals.
2. The database remains rolldue v3. No manual conversion is needed on the same origin. You can cancel during the checksum phase before the ZIP is written. Older inline media migrate during a successful edit. Old ZIPs without the new manifest still receive structural, image decoding and original digest checks where applicable.
3. After an update close all app windows and reopen. For a different origin, import from Home. A restore always creates a distinct event. A matching date and title trigger an additional warning. Temporary restores still disappear on reload.
4. During interrupted imports, reopen the saved event, compare the gallery against your originals and reselect the batch. Exact bytes are deduplicated. Allow one editing tab. Reload on a conflict. Back up before deleting an event. Undo is limited to the last eligible edit.
5. ZIP restore requires an uncompressed RollDue archive up to 768 MiB and 100 MiB per entry. RAM may run out sooner. Keep originals separately and use previews for large collections. Never overwrite a good backup with an unverified download.

## Candidate and deployment

The Check RollDue workflow produces a short-lived **RollDue-candidate** artifact for pushes. Extract it and run `sha256sum -c SHA256SUMS` on Linux. RollDue.html is the file preview. Extract RollDue-web.zip and run `node serve.js` with Node 24. Save notices with the build. Checksums vary between builds because each service worker receives a fresh cache ID.

Settings → Pages uses GitHub Actions. Only main in the upstream repository can deploy after verification and three-engine compatibility jobs. Pull requests receive read-only checks. A final anonymous test exercises Pages, the demo and recovery. Fork maintainers must update the repository guard and public URL before enabling Pages.

## Checklist for future releases and rollback

- [ ] Review clean main logs, public offline smoke tests and the candidate archive checksums.
- [ ] Complete [physical Android checks](ANDROID.md), manual accessibility review and the [trial](TRIAL.md). Document outstanding limitations.
- [ ] Confirm distribution rights for supplied artwork and preserve notices. Keep optional weights separate.
- [ ] Obtain maintainer approval before publishing a release or tag.

For a regression, preserve backups and stop editing affected events. Revert the offending changes with a new commit on a branch, run the full checks and merge the tested fix to main. Use the [v1.1.0 tag](https://github.com/ThamaraiselvanS2005/RollDue/releases/tag/v1.1.0) as a stable reference. Do not reset history or clear site data. Retest archive restore in a separate profile before relying on an older client, which may not display new receipt history.
