import os from "node:os";
const temp = fs.mkdtempSync(os.tmpdir() + "/rd-");
fs.cpSync("dist", temp + "/dist", { recursive: true });
fs.cpSync("public", temp + "/public", { recursive: true });
process.chdir(temp);
process.on("exit", () => fs.rmSync(temp, { recursive: true, force: true }));
await import("../serve.js");
import { launch } from "./browser.js";
import assert from "node:assert/strict";
import fs from "node:fs";
let b = await launch(),
  ctx = await b.newContext(),
  p = await ctx.newPage(),
  root = "http://127.0.0.1:4173/";
p.setDefaultTimeout(60000);
p.on("pageerror", console.error);
p.on("dialog", (d) => d.accept());
const click = (n) =>
  p.getByRole("button", { name: n, exact: true }).first().click();
const text = (t) => p.getByText(t, { exact: true }).first();
await p.goto(root);
await click("Plan an Event");
await p.getByLabel("Event name").fill("Durability");
await click("Create event");
await text("Photo wishlist").waitFor();
await click("Memories");
const upload = (a) => p.locator("input[multiple]").first().setInputFiles(a);
await upload("public/192.png");
await click("192.png");
await click("Favourite");
await p.locator('dialog button[aria-label="Close"]').click();
await p.locator("dialog").waitFor({ state: "hidden" });
await p.evaluate(() => {
  let put = IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put = function (...args) {
    if (this.name === "media") {
      IDBObjectStore.prototype.put = put;
      throw new DOMException("Test quota", "QuotaExceededError");
    }
    return put.apply(this, args);
  };
});
await upload("public/512.png");
await p
  .getByText(/1 failed/)
  .first()
  .waitFor();
await text("Gallery · 1").waitFor();
await click("Retry");
await text("Gallery · 2").waitFor();
console.log("18 quota injection + retry passed");
await click("Dismiss");
const many = Array.from({ length: 60 }, (_, i) => ({
  name: i + ".png",
  mimeType: "image/png",
  buffer: Buffer.concat([
    fs.readFileSync("public/192.png"),
    Buffer.from("x" + i),
  ]),
}));
await upload(many);
await click("Cancel");
await p
  .getByText(/Stopped ·/)
  .first()
  .waitFor();
let count = await p.locator(".tile").count();
assert.ok(count >= 2);
let old = await p.evaluate(async () => {
  let r = await navigator.serviceWorker.ready;
  return r.active.scriptURL;
});
assert.ok(old.endsWith("sw.js"));
let original = fs.readFileSync("dist/sw.js", "utf8");
fs.writeFileSync("dist/sw.js", original.replace(/rd-/g, "rd-test-"));
await p.evaluate(async () => {
  let r = await navigator.serviceWorker.ready;
  await r.update();
});
await p.waitForFunction(
  async () => !!(await navigator.serviceWorker.ready).waiting,
  null,
  { timeout: 8000 },
);
console.log("25 update waiting");
assert.equal(await p.locator(".tile").count(), count);
await p.reload();
await text("Durability").waitFor();
await click("Memories");
await p.locator("dialog .wide").first().click();
await p.locator(".tile").first().waitFor();
assert.equal(await p.locator(".tile").count(), count);
console.log("24 cancellation persisted", count);
await click("192.png");
assert.equal(
  await p
    .getByRole("button", { name: "Favourite", exact: true })
    .getAttribute("aria-pressed"),
  "true",
);
await click("Close");
await p.locator("dialog").waitFor({ state: "hidden" });
await click("Export");
let promise = p.waitForEvent("download");
await click("Event ZIP");
let file = await (await promise).path();
let other = await b.newPage();
other.on("dialog", (d) => d.accept());
await other.goto(root);
await other
  .locator("input[type=file]")
  .first()
  .setInputFiles({
    name: "received.zip",
    mimeType: "application/zip",
    buffer: fs.readFileSync(file),
  });
await other.getByText("Photo wishlist").waitFor();
await other.getByRole("button", { name: "Memories", exact: true }).click();
await other.locator(".tile").first().waitFor();
assert.equal(await other.locator(".tile").count(), count);
console.log("19 restored in clean context");
await b.close();
process.exit();
