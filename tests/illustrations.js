import "../serve.js";
import { launch } from "./browser.js";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const b = await launch();
try {
  for (const portable of [false, true])
    for (const colorScheme of ["light", "dark"]) {
      const c = await b.newContext({
        colorScheme,
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
        deviceScaleFactor: 2,
      });
      const p = await c.newPage();
      p.setDefaultTimeout(12000);
      if (portable) await c.setOffline(true);
      await p.goto(
        portable
          ? pathToFileURL("RollDue.html").href
          : "http://127.0.0.1:4173/",
      );
      if (!portable) {
        await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
        await c.setOffline(true);
        await p.reload();
      }
      const check = async (selector) => {
        const img = p.locator(selector);
        await img.evaluate((i) => i.decode());
        assert(
          await img.evaluate(
            (i) =>
              i.naturalWidth === 508 &&
              i.naturalHeight === 508 &&
              i.clientHeight === i.clientWidth &&
              i.getBoundingClientRect().right <= innerWidth,
          ),
        );
      };
      await check(".groupPortrait");
      await p
        .getByRole("button", { name: "Plan an Event", exact: true })
        .click();
      await p.getByLabel("Event name").fill("Test");
      await p
        .getByRole("button", { name: "Create event", exact: true })
        .click();
      await check(".wishStarter img");
      console.log("PASS offline", portable ? "file" : "PWA", colorScheme);
      await c.close();
    }
} finally {
  await b.close();
}
process.exit();
