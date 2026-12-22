import "../serve.js";
import { launch } from "./browser.js";
import assert from "node:assert/strict";
const b = await launch(),
  p = await b.newPage();
p.on("dialog", (d) => d.accept());
let mode = "cancel",
  seen = [];
await p.route("https://media.githubusercontent.com/**", async (route) => {
  seen.push(mode);
  if (mode === "cancel") {
    await new Promise((r) => setTimeout(r, 1200));
    return route.abort().catch(() => {});
  }
  if (mode === "interrupt") return route.abort("connectionreset");
  if (mode === "redirect")
    return route.fulfill({
      status: 302,
      headers: {
        location: "https://example.invalid/missing",
        "Access-Control-Allow-Origin": "*",
      },
    });
  await route.fulfill({
    status: 200,
    headers: { "Access-Control-Allow-Origin": "*" },
    path: process.env.SFACE,
  });
});
const click = (name) => p.getByRole("button", { name }).first().click();
await p.goto("http://127.0.0.1:4173/");
await click(/Check Photos Now/);
await click(/^Face review$/);
await click(/Enable name/);
await click(/Cancel download/);
await p.getByText(/Download stopped/).waitFor();
for (mode of ["interrupt", "redirect", "quota", "install", "reinstall"]) {
  if (mode === "quota")
    await p.evaluate(() => {
      let put = IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put = function (...args) {
        if (this.name === "models") {
          IDBObjectStore.prototype.put = put;
          throw new DOMException("Quota reached", "QuotaExceededError");
        }
        return put.apply(this, args);
      };
    });
  await click(/Enable name/);
  if (mode.endsWith("install")) {
    await p.getByText("Ready for offline matching").waitFor();
    await click(/Remove model/);
  } else await p.getByText(/verification failed/).waitFor();
}
assert.ok(seen.includes("reinstall"));
console.log("PASS", seen.join(", "));
await b.close();
process.exit();
