# Security

Report security issues privately to the maintainer via the repository security advisory channel when available. Keep real photographs and identities out of reports. Give the browser, reproduction steps with synthetic inputs and expected behaviour. Keep release blocked for unexpected data transmission, silent matches, data loss or failures to clear data.

Serve from a dedicated HTTPS origin. Use the headers in serve.js and disallow third-party scripts. Treat backups as sensitive unencrypted archives. Only restore your own files. Do not run an untrusted build on an origin with existing event data. Browser profiles are a trust boundary. The app does not encrypt local data or protect it from a person with access to that browser profile. Clearing an event does not clear exports or device originals.

## Consent and deletion

Review uploads locally with permission. Avoid scanning anyone who has declined or is underage. Consent applies to the scan. No enrollment vectors are stored. Profile pictures and suggested names are sensitive. Remove results with Withdraw and clear results in Face review. Remove the optional model separately. Opting a person out cannot remove their image from a group photo. Delete affected stored photos and backups separately when required. Clear all personal data clears the app database. Browser caches and exported files have separate lifetimes.

The only intended third-party request is an explicitly confirmed model download described in docs/MODELS.md. The local server binds to loopback. On a hosted copy the hosting provider can see asset requests. Verify the build and headers on your own host. Keep unencrypted archives out of public issue trackers. Use a synthetic test case for reports.

## Maintainer response

Use [private reporting](https://github.com/ThamaraiselvanS2005/RollDue/security/advisories/new) if enabled. If unavailable, open a minimal request for a confidential contact method without posting details. Never include credentials or personal data. Maintainers should reproduce with synthetic fixtures, assess affected versions, prepare a regression test and verify a fix before disclosure. Current main is the maintenance target. No support window is promised for historical downloads.

Event ZIP checksums are inside the archive and are only an accidental damage check. Only import your own trusted files. Shared Pages origins and exported data are covered in [Privacy](PRIVACY.md).
