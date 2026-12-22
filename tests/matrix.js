import "../serve.js";
import { launch } from "./browser.js";
import { AxeBuilder } from "@axe-core/playwright";
import fs from "node:fs";
let b = await launch(),
  ctx = await b.newContext({
    colorScheme: process.env.NIGHT ? "dark" : "light",
  }),
  p = await ctx.newPage(),
  errors = [],
  records = [];
p.setDefaultTimeout(45000);
p.on("pageerror", (e) => errors.push(e.message));
p.on("dialog", (d) => d.accept());
let click = async (n) =>
  p.getByRole("button", { name: n, exact: true }).first().click();
await p.goto("http://127.0.0.1:4173");
await p.getByText("No events yet").waitFor();
async function inspect(state) {
  let widths = [320, 360, 390, 412, 430, 768, 1024, 1280, 1440, 1920];
  let over = [];
  for (let width of widths) {
    await p.setViewportSize({ width, height: width < 500 ? 844 : 900 });
    let delta = await p.evaluate(() =>
      Math.max(
        document.documentElement.scrollWidth - innerWidth,
        ...[...document.querySelectorAll("dialog[open]")].map(
          (x) => x.scrollWidth - x.clientWidth,
        ),
      ),
    );
    const clipped = await p.evaluate(() =>
      [...document.querySelectorAll("button,h1,h2,h3,p,small,summary,label")]
        .filter(
          (n) =>
            n.clientWidth > 0 &&
            n.textContent.trim() &&
            (n.scrollWidth > n.clientWidth + 2 ||
              (getComputedStyle(n).overflowY !== "visible" &&
                n.scrollHeight > n.clientHeight + 2)) &&
            !n.closest(".tile"),
        )
        .map((n) => [
          n.tagName,
          n.textContent.slice(0, 30),
          n.scrollWidth - n.clientWidth,
          n.scrollHeight - n.clientHeight,
        ]),
    );
    if (clipped.length)
      console.log("Check bounds", state, width, JSON.stringify(clipped));
    if (delta > 1) over.push([width, delta]);
    if ([390, 768, 1280].includes(width))
      await p.screenshot({
        path:
          "docs/screens/" +
          (process.env.NIGHT ? "inverse-" : "") +
          state +
          width +
          ".png",
      });
  }
  await p.setViewportSize({ width: 320, height: 850 });
  await p.evaluate(() => (document.documentElement.style.fontSize = "24px"));
  let zoom = await p.evaluate(
    () => document.documentElement.scrollWidth - innerWidth,
  );
  await p.evaluate(() => (document.documentElement.style.fontSize = ""));
  await p.setViewportSize({ width: 390, height: 850 });
  let issues = [];
  {
    let result = await new AxeBuilder({ page: p })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    issues = result.violations.map((v) => [
      v.id,
      v.nodes[0].target,
      v.nodes[0].failureSummary,
    ]);
  }
  records.push({ state, over, zoom, issues });
  console.log(records.at(-1));
  fs.writeFileSync(
    process.env.NIGHT ? "docs/layout-inverse.json" : "docs/layout.json",
    JSON.stringify({ errors, records }, null, 2),
  );
}
await inspect("welcome", true);
await click("Plan an Event");
await inspect("create");
await p.getByLabel("Event name").fill("Farewell at the lake");
await click("Create event");
await p.getByText("Photo wishlist").waitFor();
await p.locator(".wishStarter img").evaluate((img) => img.decode());
await inspect("emptyWishlist", true);
await click("Add person");
await inspect("person", true);
await p.getByLabel("Name or unique nickname").fill("Meera");
await click("Save person");
await p.locator("dialog").waitFor({ state: "hidden" });
await click("Add wish");
await inspect("wish", true);
await click("Close");
await p.locator("dialog").waitFor({ state: "hidden" });
await click("Photo ideas");
await inspect("ideas", true);
await p.locator("dialog article button").first().click();
await p.waitForTimeout(350);
await click("Close");
await inspect("plan", true);
if (await p.locator(".wishStarter").count())
  throw new Error("Garden Party stayed after first wish");
await click("Check Before Leaving");
await inspect("quick", true);
await click("1 min");
await inspect("lastMinute");
await click("Exit");
await click("Smart review");
await inspect("smart");
await click("Face review");
await inspect("vision");
await click("Close");
await click("Memories");
await p
  .locator("input[multiple]")
  .setInputFiles([
    "public/512.png",
    "public/192.png",
    "docs/screens/RollDue-Mobile-Light.png",
  ]);
await p.getByText(/3\/3 processed/).waitFor();
await click("Dismiss");
if (process.argv.length > 2) {
  await p
    .locator("input[multiple]")
    .first()
    .setInputFiles(process.argv.slice(2));
  await p
    .getByText(
      new RegExp(
        process.argv.length -
          2 +
          "/" +
          (process.argv.length - 2) +
          " processed",
      ),
    )
    .waitFor();
  await click("Dismiss");
}
await p.evaluate(() => window.scrollTo(0, 0));
await inspect("gallery", true);
await click("Search & filter");
await inspect("filters", true);
await click("Search & filter");
await click(
  process.argv.length > 2 ? process.argv.at(-1).split("/").pop() : "192.png",
);
await inspect("viewer", true);
await click("Close");
await click("Export");
await inspect("export");
await click("Close");
await click("Settings");
await click(process.env.NIGHT ? "Light theme" : "Dark theme");
await inspect("settings", true);
await click("Close");
await inspect("nightGallery", true);
await click("Check");
await inspect("nightCheck", true);
await click("Plan");
await inspect("nightPlan", true);
await click("Home");
await inspect("resume", true);
await b.close();
process.exit(
  errors.length ||
    records.some((r) => r.over.length || r.zoom || r.issues.length)
    ? 1
    : 0,
);
