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
  await axe("home");
  await click("Plan an Event");
  await field("Event name").fill("College Farewell");
  await field("Storage on this device").selectOption("Complete");
  await click("Create event");
  await done();
  for (let name of ["Meera", "Arun", "Divya", "Kavin"]) {
    await click("Add person");
    await field("Name or unique nickname").fill(name);
    if (name === "Arun") await field("Departure").fill("16:55");
    if (name === "Kavin") await txt("Usually takes the photos").click();
    await click("Save person");
    await done();
  }
  for (let [title, people, kind] of [
    ["Just us", ["Meera", "Arun"], "Pair"],
    ["All four", ["Meera", "Arun", "Divya", "Kavin"], "Complete group"],
    ["First year", ["Meera", "Divya"], "Recreation"],
    ["A candid walk", [], "Candid"],
    ["Include Kavin", ["Kavin"], "Include photographer"],
  ]) {
    await click("Add wish");
    await field("Wish title").fill(title);
    for (let a of people) await click(a, dialog);
    if (kind === "Pair") await txt("Just the two of us").click();
    await field("Photo type").selectOption(kind);
    await click("Save wish");
    await done();
  }
  await axe("plan");
  await click("Check Before Leaving");
  const files = ["192.png", "512.png", "192.png"].map((name) => ({
    name,
    mimeType: "image/png",
    buffer: fs.readFileSync("public/" + name),
  }));
  const samples = await p.evaluate(() => {
    const canvas = document.createElement("canvas"),
      c = canvas.getContext("2d");
    return Array.from({ length: 10 }, (_, i) => {
      c.fillStyle = "rgb(" + 20 * i + ",80,70)";
      c.fillRect(0, 0, 300, 150);
      return canvas.toDataURL().split(",")[1];
    });
  });
  await p.locator("input[multiple]").setInputFiles([
    ...files,
    ...samples.map((s, i) => ({
      name: "sample" + i + ".png",
      mimeType: "image/png",
      buffer: Buffer.from(s, "base64"),
    })),
  ]);
  await p.getByText(/13\/13 processed/).waitFor();
  await p.getByText(/1 duplicate\b/).waitFor();
  await click("Dismiss");
  await click("Memories");
  for (let [file, people] of [
    ["192.png", ["Meera", "Arun", "Divya", "Kavin"]],
    ["512.png", ["Meera", "Divya"]],
  ]) {
    await click(file);
    for (let n of people) await click(n, dialog);
    await txt("Other or uncertain people appear").click();
    await click("Confirm people");
    await txt("People confirmed").waitFor();
    await close();
  }
  await click("Check");
  await txt("Arun leaves in 10 min").waitFor();
  await p.clock.setFixedTime(new Date("2026-12-20T16:50:00Z"));
  await p.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await txt("Arun leaves in 5 min").waitFor();
  await click("1 min");
  assert.equal(await p.locator("main > div > article").count(), 1);
  await click("5 min");
  await click("See all (4)");
  await axe("check");
  await p.locator(".toast").waitFor({ state: "hidden" });
  await p.evaluate(() => scrollTo(0, 0));
  await p.screenshot({ path: "docs/screens/check.png" });
  let article = p.locator("article").filter({ hasText: "Just us" }).first();
  await click("Taken on another phone", article);
  await field("Who has it?").selectOption("Kavin");
  await click("Save request");
  await done();
  await click("Mark requested");
  await p
    .locator("article")
    .filter({ hasText: "Requested" })
    .last()
    .locator("input[type=file]")
    .setInputFiles("docs/screens/RollDue-Mobile-Light.png");
  await dialog.waitFor();
  for (let n of ["Meera", "Arun"]) await click(n, dialog);
  await txt("Other or uncertain people appear").click();
  await click("Confirm people");
  await click("Favourite");
  await click("Confirm received copy");
  await done();
  await click("Memories");
  await txt("Event summary · 2 of 5 wishes taken").waitFor();
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await ctx.setOffline(true);
  await p.reload();
  await txt("College Farewell").waitFor();
  await click("Memories");
  await p.locator("dialog .wide").first().click();
  await click("RollDue-Mobile-Light.png");
  assert.equal(await btn("Favourite").getAttribute("aria-pressed"), "true");
  await close();
  await click("Export");
  let download = p.waitForEvent("download");
  await click("Event ZIP");
  let file = await (await download).path();
  await close();
  await click("Home");
  await p
    .locator("input[type=file]")
    .first()
    .setInputFiles({
      name: "restore.zip",
      mimeType: "application/zip",
      buffer: fs.readFileSync(file),
    });
  await txt("Photo wishlist").waitFor();
  await click("Memories");
  await txt("Event summary · 2 of 5 wishes taken").waitFor();
  await click("Wrong attachment");
  await txt("Event summary · 2 of 5 wishes taken").waitFor();
  await click("Undo last change");
  await txt("View copy").waitFor();
  await click("Settings");
  await click("Dark theme");
  await close();
  await click("Settings");
  await click("Clear all personal data");
  await txt("No events yet").waitFor();
  assert.deepEqual(
    network.filter(
      ([m, u]) => m !== "GET" || !u.startsWith(root) || u.includes("?"),
    ),
    [],
  );
  assert.deepEqual(errors, []);
  console.log(
    "PASS: local journey, offline, backup, correction, undo, clear, network",
    network.length,
  );
} catch (err) {
  console.error(err.message.slice(0, 500), err.stack.split("\n").slice(-3));
  console.log((await p.locator("body").innerText()).slice(-700));
  process.exit(1);
}
await b.close();
process.exit();
