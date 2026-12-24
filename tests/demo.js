import "../serve.js";
import { launch } from "./browser.js";
import { AxeBuilder } from "@axe-core/playwright";
import assert from "node:assert/strict";
const b = await launch(),
  ctx = await b.newContext({
    reducedMotion: "reduce",
    viewport: { width: 1280, height: 850 },
  }),
  p = await ctx.newPage(),
  root = process.env.PUBLIC_URL || "http://127.0.0.1:4173/",
  issues = [];
p.setDefaultTimeout(30000);
p.on("pageerror", (e) => issues.push(e.message));
ctx.on("request", (r) => {
  if (
    /^https?:/.test(r.url()) &&
    (!r.url().startsWith(root) || r.method() !== "GET")
  )
    issues.push(r.url());
});
const button = (name) => p.getByRole("button", { name, exact: true }).first(),
  click = (name) => button(name).click();
async function inspect(name) {
  await p.evaluate(() => document.fonts.ready);
  if (process.env.SCREENS)
    await p.screenshot({ path: "docs/screens/" + name + ".jpg", quality: 82 });
  const result = await new AxeBuilder({ page: p })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  for (const v of result.violations)
    issues.push([name, v.id, v.nodes.slice(0, 3).map((n) => n.target)]);
  for (const width of [320, 390]) {
    await p.setViewportSize({ width, height: 844 });
    const overflow = await p.evaluate(() => {
      document.documentElement.style.fontSize = "200%";
      let delta = document.documentElement.scrollWidth - innerWidth;
      document.documentElement.style.fontSize = "";
      return delta;
    });
    if (overflow > 1) issues.push([name, width, overflow]);
  }
  console.log(name, issues);
}
try {
  await p.goto(root);
  await p.getByText("No events yet").waitFor();
  const feedback = p.getByRole("complementary", { name: "Demo feedback" });
  assert.equal(await feedback.count(), 0);
  await inspect("desktop");
  await button("Plan an Event").focus();
  await p.keyboard.press("Enter");
  await click("Create event");
  const invalid = p.locator("[aria-invalid=true]");
  await invalid.waitFor();
  assert.equal(
    await invalid.evaluate((el) => document.activeElement === el),
    true,
  );
  await p.keyboard.press("Escape");
  await p.locator("dialog").waitFor({ state: "hidden" });
  await click("Plan an Event");
  await p.getByLabel("Event name").fill("Private fixture");
  await click("Create event");
  await click("Add person");
  await p.getByLabel("Name or unique nickname").fill("Alex");
  await click("Save person");
  await click("Add wish");
  await p.getByLabel("Wish title").fill("Group");
  await click("Save wish");
  await click("Taken on another phone");
  await p.getByLabel("Friend’s name").fill("Jo");
  await click("Save request");
  await click("Check");
  await click("Mark received outside RollDue");
  await click("Memories");
  await p
    .getByText(/no file attached/)
    .first()
    .waitFor();
  await p
    .getByText(/0 photos here/)
    .first()
    .waitFor();
  await click("Export");
  const download = p.waitForEvent("download");
  await click("Event ZIP");
  const path = await (await download).path();
  await p
    .getByText(/ZIP prepared/)
    .filter({ visible: true })
    .first()
    .waitFor();
  await click("Close");
  await click("Reopen request");
  await p.locator(".inventory").filter({ hasText: "1 to collect" }).waitFor();
  await click("Home");
  await p.waitForFunction(() => !!navigator.serviceWorker.controller);
  await ctx.setOffline(true);
  await click("Try a demo event");
  await p.getByText("College Farewell", { exact: true }).first().waitFor();
  await inspect("mobile");
  await click("Check Before Leaving");
  await p
    .getByText(/One last photo with Ravi/)
    .first()
    .waitFor();
  await inspect("departure");
  await click("Memories");
  await button("Farewell postcard.jpg").waitFor();
  await p
    .locator(".tile img")
    .first()
    .evaluate((img) => img.decode());
  await feedback.getByText("Reconnect to give feedback on GitHub.").waitFor();
  assert.equal(await feedback.getByRole("link").count(), 0);
  await ctx.setOffline(false);
  const link = feedback.getByRole("link");
  await link.waitFor();
  assert.equal(
    await link.getAttribute("href"),
    "https://github.com/ThamaraiselvanS2005/RollDue/issues/new?template=demo.md",
  );
  assert.equal(await link.getAttribute("rel"), "noopener noreferrer");
  await inspect("gallery");
  await ctx.setOffline(true);
  await click("Reset demo");
  await p.getByText("Photo wishlist").waitFor();
  await click("Exit demo");
  await p.getByText("Private fixture", { exact: true }).first().waitFor();
  assert.equal(
    await p.getByText("College Farewell", { exact: true }).count(),
    0,
  );
  assert.equal(await feedback.count(), 0);
  let duplicate = false;
  p.once("dialog", async (dialog) => {
    duplicate = dialog.message().includes("Same name and date");
    await dialog.accept();
  });
  await p
    .locator("input[type=file]")
    .first()
    .setInputFiles({
      name: "test.zip",
      mimeType: "application/zip",
      buffer: (await import("node:fs")).readFileSync(path),
    });
  await p.getByText("Photo wishlist").waitFor();
  assert.ok(duplicate);
  await p
    .getByText(/1 received outside/)
    .first()
    .waitFor();
  await p.getByText("Alex", { exact: false }).first().waitFor();
  assert.deepEqual(issues, []);
  console.log(
    "PASS keyboard validation, external receipt, offline demo isolation and accessibility",
  );
} finally {
  await b.close();
  process.exitCode = issues.length ? 1 : process.exitCode;
  setTimeout(() => process.exit(), 200);
}
