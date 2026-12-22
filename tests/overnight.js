import "../serve.js";
import { launch } from "./browser.js";
import { AxeBuilder } from "@axe-core/playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
let b = await launch(),
  ctx = await b.newContext({
    viewport: { width: 390, height: 850 },
    isMobile: true,
    timezoneId: "UTC",
    hasTouch: true,
  }),
  p = await ctx.newPage(),
  root = "http://127.0.0.1:4173/",
  errors = [],
  network = [];
p.setDefaultTimeout(35000);
await p.clock.setFixedTime(new Date("2026-12-20T16:45:00Z"));
p.on("pageerror", (err) => {
  console.log(err.message);
  errors.push(err.message);
});
p.on("console", (m) => {
  if (m.type() === "error") console.log(m.text().slice(0, 150));
});
ctx.on("request", (r) => {
  if (/^https?:/.test(r.url())) network.push([r.method(), r.url()]);
});
p.on("dialog", (d) => d.accept());
let btn = (name, scope = p) =>
    scope.getByRole("button", { name, exact: true }).first(),
  click = async (name, s) => btn(name, s).click(),
  txt = (t) => p.getByText(t, { exact: true }).first(),
  field = (t) => p.getByLabel(t, { exact: true }).first(),
  dialog = p.locator("dialog"),
  done = () => dialog.waitFor({ state: "hidden" }),
  close = async () => {
    await click("Close");
    await done();
  };
async function axe(label) {
  let r = await new AxeBuilder({ page: p })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  console.log(
    label,
    r.violations.map((v) => [v.id, v.nodes[0]?.target]),
  );
  assert.ok(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
}
try {
  await p.goto(root);
  await txt("No events yet").waitFor();
  await p.clock.setFixedTime(new Date("2026-12-22T23:10:00Z"));
  await click("Plan an Event");
  await field("Event name").fill("Overnight");
  await txt("Time, place and notes").click();
  await field("Starts").fill("23:00");
  await field("Ends").fill("02:00");
  await field("End date").waitFor();
  assert.equal(await field("End date").inputValue(), "2026-12-23");
  await click("Create event");
  await done();
  await click("Add person");
  await field("Name or unique nickname").fill("Arun");
  await field("Arrival").fill("22:45");
  await field("Departure").fill("01:30");
  assert.equal(await field("Arrival date").inputValue(), "2026-12-22");
  assert.equal(await field("Departure date").inputValue(), "2026-12-23");
  await click("Save person");
  await done();
  await click("Add wish");
  await field("Wish title").fill("Portrait");
  await click("Arun", dialog);
  await click("Save wish");
  await done();
  await click("Check Before Leaving");
  await p
    .getByText(/Arun leaves in 140 min/)
    .first()
    .waitFor();
  await p.clock.setFixedTime(new Date("2026-12-23T01:29:30Z"));
  await p.reload();
  await click("Check");
  await p
    .getByText(/Arun leaves in 30 sec/)
    .first()
    .waitFor();
  console.log(
    "PASS UI overnight date inference, arrival, departure, reopened after midnight",
  );
} catch (err) {
  console.log(err, (await p.locator("body").innerText()).slice(-800));
  process.exit(1);
}
await b.close();
process.exit();
