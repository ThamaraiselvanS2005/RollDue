// Isolated cookie-gated fixture, no hosted credentials or user information.
import { launch } from "./browser.js";
import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { resolve, extname } from "node:path";
import assert from "node:assert/strict";
let blocked = [],
  paths = new Set();
const server = createServer((req, res) => {
  const path = new URL(req.url, "http://localhost").pathname;
  if (req.headers.cookie !== "simulation=ok") {
    console.log("gate", path);
    blocked.push(path);
    res.writeHead(401).end();
    return;
  }
  let f = resolve("dist", "." + (path === "/" ? "/index.html" : path));
  if (!f.startsWith(resolve("dist") + "/") || !existsSync(f)) {
    res.writeHead(404).end();
    return;
  }
  paths.add(path);
  const mime = {
    html: "text/html",
    webmanifest: "application/manifest+json",
    js: "text/javascript",
    css: "text/css",
    wasm: "application/wasm",
    png: "image/png",
    svg: "image/svg+xml",
    woff2: "font/woff2",
  };
  res.writeHead(200, {
    "Content-Type": mime[extname(f).slice(1)] || "application/octet-stream",
    "Cache-Control": "no-cache",
  });
  res.end(readFileSync(f));
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const url = "http://127.0.0.1:" + server.address().port + "/";
const b = await launch(),
  ctx = await b.newContext(),
  p = await ctx.newPage();
try {
  assert.equal((await ctx.request.get(url)).status(), 401);
  await ctx.addCookies([
    { url, name: "simulation", value: "ok", httpOnly: true, sameSite: "Lax" },
  ]);
  const c = await ctx.newCDPSession(p);
  await p.goto(url);
  await p.getByText("No events yet").waitFor();
  console.log("home loaded");
  const { data, errors } = await c.send("Page.getAppManifest");
  assert.deepEqual(errors, []);
  assert.equal(JSON.parse(data).display, "standalone");
  await p.waitForFunction(() => !!navigator.serviceWorker.controller, null, {
    timeout: 30000,
  });
  console.log("controlled");
  assert.deepEqual(blocked, ["/"]);
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  await click("Plan an Event");
  await p.getByLabel("Event name").fill("Private fixture");
  await click("Create event");
  await p.getByText("Photo wishlist").waitFor();
  await ctx.setOffline(true);
  await p.reload();
  await p.getByText("Private fixture").first().waitFor();
  await click("Memories");
  await p.locator("dialog .wide").first().click();
  await p.locator("input[multiple]").first().setInputFiles("public/192.png");
  await p.getByText(/1\/1 processed/).waitFor();
  await click("Face review");
  await p.locator("dialog input[type=checkbox]").check();
  await p.getByRole("button", { name: /Detect faces/ }).click();
  await p
    .getByText(/0 detected/)
    .first()
    .waitFor();
  console.log(
    "PASS gated manifest, service worker, offline event, photo and offline WASM",
    paths.size,
  );
} finally {
  await b.close();
  server.close();
}
