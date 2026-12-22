import fs from "node:fs";
import os from "node:os";
import assert from "node:assert/strict";
import { launch } from "./browser.js";
const tmp = fs.mkdtempSync(os.tmpdir() + "/roll-test-"),
  dist = tmp + "/dist";
const copy = (source) => fs.cpSync(source, dist, { recursive: true });
copy(process.env.OLD_DIST);
const http = await import("node:http");
const server = http
  .createServer((req, res) => {
    const path = dist + (req.url === "/" ? "/index.html" : req.url);
    if (!fs.existsSync(path) || req.url.includes(".."))
      return res.writeHead(404).end();
    res.writeHead(200, {
      "content-type":
        {
          html: "text/html",
          js: "text/javascript",
          css: "text/css",
          webp: "image/webp",
          png: "image/png",
          woff2: "font/woff2",
          webmanifest: "application/manifest+json",
          svg: "image/svg+xml",
        }[path.split(".").pop()] || "application/octet-stream",
      "cache-control": "no-cache",
    });
    fs.createReadStream(path).pipe(res);
  })
  .listen(4188, "127.0.0.1");
const b = await launch(),
  ctx = await b.newContext(),
  root = "http://127.0.0.1:4188/";
ctx.setDefaultTimeout(15000);
let p = await ctx.newPage();
const click = (name) =>
  p.getByRole("button", { name, exact: true }).first().click();
try {
  await p.goto(root);
  await click("Plan an Event");
  await p.getByLabel("Event name").fill("Upgrade rehearsal");
  await click("Create event");
  await p.getByText("Photo wishlist").waitFor();
  await click("Memories");
  await p.locator("input[multiple]").first().setInputFiles("public/192.png");
  await click("192.png");
  await click("Favourite");
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  fs.rmSync(dist, { recursive: true });
  copy("dist");
  await p.evaluate(async () => {
    await (await navigator.serviceWorker.ready).update();
  });
  await p.waitForFunction(
    async () => !!(await navigator.serviceWorker.ready).waiting,
  );
  console.log("Update waiting");
  await p.close();
  p = await ctx.newPage();
  await p.waitForTimeout(750);
  await p.goto(root + "index.html");
  console.log(await p.evaluate(() => caches.keys()));
  await p.waitForFunction(async () => {
    const keys = await caches.keys();
    return keys.length === 1 && keys[0].startsWith("rd-marigold-");
  });
  const urls = await p.evaluate(async () =>
    (await (await caches.open((await caches.keys())[0])).keys()).map(
      (k) => k.url,
    ),
  );
  console.log(await p.evaluate(() => caches.keys()), urls.length);
  assert(!urls.some((u) => /icon.svg|dm-sans|fraunces/i.test(u)));
  assert(
    urls.some((u) => u.includes("Group-Portrait")) &&
      urls.some((u) => u.includes("Garden-Party")) &&
      !urls.some((u) => u.includes("/lake-")),
  );
  assert.equal(urls.filter((u) => u.endsWith(".woff2")).length, 2);
  await ctx.setOffline(true);
  await p.goto(root);
  await p.getByText("Upgrade rehearsal", { exact: true }).first().waitFor();
  await p.locator("header img").evaluate((i) => i.decode());
  await click("Memories");
  await p.locator("dialog .wide").first().click();
  await click("192.png");
  assert.equal(
    await p
      .getByRole("button", { name: "Favourite", exact: true })
      .getAttribute("aria-pressed"),
    "true",
  );
  console.log(
    "PASS previous site to Marigold, old cache gone, offline event, image and favourite preserved",
  );
} finally {
  await b.close();
  server.close();
  fs.rmSync(tmp, { recursive: true, force: true });
}
