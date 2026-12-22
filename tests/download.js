import "../serve.js";
import { launch } from "./browser.js";
import assert from "node:assert/strict";
const b = await launch(),
  p = await b.newPage();
p.setDefaultTimeout(60000);
let requests = [];
p.on("dialog", (d) => d.accept());
await p.route("https://media.githubusercontent.com/**", async (route) => {
  const r = route.request();
  requests.push([
    r.method(),
    r.postData(),
    r.headers().cookie,
    r.headers().referer,
  ]);
  await route.fulfill({
    status: 200,
    headers: { "Access-Control-Allow-Origin": "*" },
    contentType: "application/octet-stream",
    ...(requests.length === 1
      ? { body: "wrong" }
      : { path: process.env.SFACE }),
  });
});
const click = (name) => p.getByRole("button", { name }).first().click();
await p.goto("http://127.0.0.1:4173/");
await click(/Check Photos Now/);
await click(/^Face review$/);
assert.equal(requests.length, 0);
await click(/Enable name/);
await p.getByText(/verification failed/).waitFor();
await click(/Enable name/);
await p.getByText(/Ready for offline matching/).waitFor();
assert.deepEqual(requests, [
  ["GET", null, undefined, undefined],
  ["GET", null, undefined, undefined],
]);
await p.context().setOffline(true);
await click(/^Close$/);
await click(/^Face review$/);
await click(/Remove model/);
await p.getByRole("button", { name: /Enable name/ }).waitFor();
console.log(
  "PASS intercepted response, bad bytes rejected, valid model saved and removed offline, two credential-free GETs",
);
await b.close();
process.exit();
