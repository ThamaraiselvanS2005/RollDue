// A fixed synthetic workload for comparison, never use real photos in CI.
import "../serve.js";
import { launch } from "./browser.js";
import assert from "node:assert/strict";
import fs from "node:fs";
const browser = await launch(),
  ctx = await browser.newContext({ viewport: { width: 390, height: 844 } }),
  p = await ctx.newPage(),
  root = "http://127.0.0.1:4173/",
  measurements = {};
const click = (name) =>
  p.getByRole("button", { name, exact: true }).first().click();
async function timed(key, fn) {
  const start = Date.now();
  await fn();
  measurements[key] = Date.now() - start;
}
const files = Array.from({ length: 10 }, (_, i) => ({
  name: "sample-" + i + ".png",
  mimeType: "image/png",
  buffer: Buffer.concat([fs.readFileSync("public/192.png"), Buffer.from([i])]),
}));
p.on("dialog", (d) => d.accept());
try {
  await p.goto(root);
  await click("Plan an Event");
  await p.getByLabel("Event name").fill("Synthetic");
  await click("Create event");
  await click("Memories");
  const select = () =>
    p.locator("input[multiple]").first().setInputFiles(files);
  await select();
  await p
    .getByText(/10\/10 processed/)
    .first()
    .waitFor();
  await click("Dismiss");
  await timed("duplicates", async () => {
    await select();
    await p
      .getByText(/10 duplicates/)
      .first()
      .waitFor();
  });
  assert.equal(await p.locator(".tile").count(), 10);
  await timed("scroll", () =>
    p.evaluate(async () => {
      for (let i = 0; i < 16; i++) {
        window.scrollTo(0, (document.body.scrollHeight * (i % 8)) / 7);
        await new Promise(requestAnimationFrame);
      }
    }),
  );
  await click("Face review");
  await p.locator("dialog input[type=checkbox]").check();
  await timed("detection", async () => {
    await p.getByRole("button", { name: /Detect faces/ }).click();
    await p.getByText(/Review each result/).waitFor();
  });
  await click("Close");
  await click("Export");
  let buffer;
  await timed("zip", async () => {
    const dl = p.waitForEvent("download");
    await click("Event ZIP");
    buffer = fs.readFileSync(await (await dl).path());
  });
  await p.waitForFunction(() => !!navigator.serviceWorker.controller);
  await ctx.setOffline(true);
  await timed("offline", async () => {
    await p.reload();
    await p.getByText("Synthetic", { exact: true }).first().waitFor();
  });
  await timed("restore", async () => {
    await p
      .locator("input[type=file]")
      .first()
      .setInputFiles({
        name: "backup.zip",
        mimeType: "application/zip",
        buffer,
      });
    await p.getByText("Photo wishlist").waitFor();
  });
  await click("Memories");
  assert.equal(await p.locator(".tile").count(), 10);
  console.log(measurements);
} finally {
  await browser.close();
  setTimeout(() => process.exit(), 200);
}
