# Realme P3 Ultra field check

Status **partially tested**. The owner reported passing checks 1–8 on a Realme P3 Ultra, through tracking a receipt outside the app. Checks 9–15 were skipped, covering attachment, camera, gallery performance, face detection, backup restore, offline use and broader UI testing. Chromium touch, camera mocks and WebKit are browser simulations. Test in a fresh Chrome profile with the demo and synthetic files. Record Android, Chrome, available space, date and build. Keep personal media out of reports.

1. Open [RollDue](https://thamaraiselvans2005.github.io/RollDue/), wait for the first complete load and install from Chrome. Inspect icon cropping, standalone launch and system bars.
2. Try the demo and reset it. Exit. Plan a temporary event and a saved event. Use Android Back in a dialog and rotate the display. Check dark mode, large text, keyboard and TalkBack announcements.
3. Deny camera permission, try the picker and cancel. Allow camera and photograph a blank sheet. Switch lenses, retake and save. Verify the preview and original counters.
4. Record a friend's photo, mark external receipt, attach and verify it, remove the local copy and check its history. Test a cancelled share, file download and ZIP restore to a separate event.
5. Close the app, enable airplane mode and relaunch. Verify the saved event and gallery. Temporary work should disappear. Check offline manual review and negative face detection with a synthetic image.
6. Return online. Back up first. Use [Settings → Check for updates](OFFLINE.md), then close all RollDue windows and relaunch when ready. Confirm favourites, file access and receipts. On a low-space device use small synthetic batches. Stop at warnings and avoid filling the device.

Record pass, fail or skipped for each step. Submit redacted observations through [Issues](https://github.com/ThamaraiselvanS2005/RollDue/issues/new/choose).
