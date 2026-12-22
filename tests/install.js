import "../serve.js";
import { launch } from "./browser.js";
import assert from "node:assert/strict";
const browser = await launch();
const p = await browser.newPage();
const session = await p.context().newCDPSession(p);
await p.goto("http://127.0.0.1:4173/");
await p.evaluate(async () => {
  await navigator.serviceWorker.ready;
});
let { errors, data } = await session.send("Page.getAppManifest");
assert.deepEqual(errors, []);
assert.equal(JSON.parse(data).display, "standalone");
console.log("Browser", browser.version(), "Manifest parsed", errors);
console.log(
  "Installability",
  await session.send("Page.getInstallabilityErrors"),
);
const urls = await p.evaluate(async () => {
  const c = await caches.open((await caches.keys())[0]);
  return (await c.keys()).map((x) => new URL(x.url).pathname);
});
assert.ok(urls.includes("/512.png") && urls.some((u) => u.endsWith(".wasm")));
console.log("Cached assets", urls.length);
await browser.close();
process.exit();
