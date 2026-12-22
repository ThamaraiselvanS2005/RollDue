import "../serve.js";
import { launch } from "./browser.js";
import assert from "node:assert/strict";
const b = await launch(),
  p = await b.newPage({
  });
p.on("dialog", (d) => d.accept());
p.on("requestfailed", (r) => console.log(r.url(), r.failure()));
p.on("response", (r) => {
  if (r.url().includes("githubusercontent"))
    console.log(r.status(), r.headers()["access-control-allow-origin"]);
});
const click = (name) => p.getByRole("button", { name }).first().click();
await p.goto("http://127.0.0.1:4173/");
await click(/Check Photos Now/);
await click(/^Face review$/);
await click(/Enable name/);
await p
  .getByText(/Ready for offline matching|verification failed/)
  .waitFor({ timeout: 120000 });
assert.ok(await p.getByText(/Ready for offline matching/).count());
await p.context().setOffline(true);
await p.reload();
await click(/Check Photos Now/);
await click(/^Face review$/);
await p.getByRole("button", { name: "Remove model" }).waitFor();
console.log("PASS live download, offline persistence");
await b.close();
process.exit();
