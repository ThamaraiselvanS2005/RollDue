import { chromium, firefox, webkit } from "playwright";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFileSync, statSync } from "node:fs";
import { resolve, extname } from "node:path";
const server = createServer((req, res) => {
  const path = new URL(req.url, "http://localhost").pathname;
  const file = resolve("dist", path.slice(9) || "index.html");
  if (
    !path.startsWith("/RollDue/") ||
    !file.startsWith(resolve("dist") + "/") ||
    !statSync(file, { throwIfNoEntry: false })?.isFile()
  )
    return res.writeHead(404).end();
  const mime = {
    html: "text/html",
    js: "text/javascript",
    css: "text/css",
    wasm: "application/wasm",
    webmanifest: "application/manifest+json",
    png: "image/png",
    webp: "image/webp",
    woff2: "font/woff2",
  };
  res.writeHead(200, {
    "Content-Type": mime[extname(file).slice(1)] || "application/octet-stream",
  });
  res.end(readFileSync(file));
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const url =
  process.env.PUBLIC_URL ||
  "http://127.0.0.1:" + server.address().port + "/RollDue/";
try {
  for (const engine of process.env.ALL_ENGINES
    ? [chromium, firefox, webkit]
    : [chromium]) {
    const browser = await engine.launch(
      engine === chromium ? { executablePath: process.env.CHROME } : {},
    );
    try {
      const ctx = await browser.newContext({
        viewport: { width: 390, height: 844 },
        hasTouch: true,
      });
      const p = await ctx.newPage(),
        errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("response", (r) => {
        if (r.status() >= 400) errors.push(r.url());
      });
      p.on("request", (r) => {
        if (/^https?:/.test(r.url()) && !r.url().startsWith(url))
          errors.push(r.url());
      });
      assert.equal((await p.goto(url)).status(), 200);
      await p.getByText("No events yet").waitFor();
      if (process.env.GITHUB_REPOSITORY === "ThamaraiselvanS2005/RollDue") {
        const canonical = await p
          .locator('link[rel="canonical"]')
          .getAttribute("href");
        assert.equal(
          canonical,
          "https://thamaraiselvans2005.github.io/RollDue/",
        );
        assert.equal(await p.locator('meta[name="robots"]').count(), 0);
        assert.equal(
          await p.locator('meta[property="og:image"]').getAttribute("content"),
          canonical + "preview.jpg",
        );
        const preview = await ctx.request.get(url + "preview.jpg");
        assert.equal(preview.status(), 200);
        assert.equal(
          (await preview.body()).length,
          readFileSync("docs/screens/desktop.jpg").length,
        );
      }
      const click = (name) =>
        p.getByRole("button", { name, exact: true }).first().click();
      await click("Plan an Event");
      await p.getByLabel("Event name").fill("Pages trial");
      await click("Create event");
      await p.getByText("Photo wishlist").waitFor();
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      await p.waitForFunction(() => navigator.serviceWorker.controller);
      const cache = await p.evaluate(async () => {
        const { scope } = await navigator.serviceWorker.ready;
        const key = (await caches.keys()).find((k) =>
          k.startsWith("rd-marigold-"),
        );
        return {
          scope,
          urls: (await (await caches.open(key)).keys()).map((r) => r.url),
        };
      });
      assert.equal(cache.scope, url);
      assert.ok(!cache.urls.includes(url + "preview.jpg"));
      assert.ok(cache.urls.every((s) => s.startsWith(url)));
      for (const ext of [
        ".wasm",
        ".onnx",
        ".woff2",
        ".webmanifest",
        ".webp",
        ".css",
        ".js",
      ])
        assert.ok(
          cache.urls.some((s) => s.endsWith(ext)),
          ext,
        );
      if (engine === chromium) await ctx.setOffline(true);
      await p.reload();
      await p.getByText("Pages trial").first().waitFor();
      await click("Memories");
      await p.locator("dialog .wide").first().click();
      await p
        .locator("input[multiple]")
        .first()
        .setInputFiles("public/192.png");
      await p.getByText(/1\/1 processed/).waitFor();
      if (engine === chromium) {
        await click("Face review");
        await p.locator("dialog input[type=checkbox]").check();
        await p.getByRole("button", { name: /Detect faces/ }).click();
        await p
          .getByText(/0 detected/)
          .first()
          .waitFor();
      }
      await p.goto(url + "?source=share&demo=1");
      await p.getByText("Photo wishlist").waitFor();
      await click("Check Before Leaving");
      await p
        .getByText(/One last photo with Ravi/)
        .first()
        .waitFor();
      await click("Memories");
      await p
        .locator(".tile img")
        .first()
        .evaluate((img) => img.decode());
      await click("Exit demo");
      await p.getByText("Pages trial").first().waitFor();
      assert.deepEqual(errors, []);
      console.log(
        "PASS",
        engine.name(),
        browser.version(),
        url,
        cache.urls.length,
      );
    } finally {
      await browser.close();
    }
  }
} finally {
  server.close();
}
