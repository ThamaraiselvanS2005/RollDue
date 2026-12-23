import "../serve.js";
import { launch } from "./browser.js";
import assert from "node:assert/strict";
const b = await launch(),
  ctx = await b.newContext(),
  one = await ctx.newPage(),
  two = await ctx.newPage(),
  url = "http://127.0.0.1:4173/";
const click = (p, name) =>
  p.getByRole("button", { name, exact: true }).first().click();
await one.goto(url);
await click(one, "Plan an Event");
await one.getByLabel("Event name").fill("Concurrent");
await click(one, "Create event");
await one.getByText("Photo wishlist").waitFor();
await two.goto(url);
await two.getByText(/add your first photo wish/).waitFor();
const search = two.getByText("Search and filter", { exact: true });
await search.click();
await two.getByLabel("Search events").fill(" concurrent ");
await two.getByText("1 of 1 events shown").waitFor();
await two.getByLabel("Show", { exact: true }).selectOption("Archived");
await search.click();
await two.getByText("No matching events").waitFor();
await click(two, "Clear filters");
assert.equal(
  await search.evaluate((el) => document.activeElement === el),
  true,
);
assert.equal(await two.getByText("No matching events").count(), 0);
await click(two, "Edit plan");
for (let [p, name] of [
  [one, "First"],
  [two, "Second"],
]) {
  await click(p, "Add person");
  await p.getByLabel("Name or unique nickname").fill(name);
  await click(p, "Save person");
  if (p === one) await p.locator("dialog").waitFor({ state: "hidden" });
}
await two
  .locator("dialog")
  .getByText(/changed in another tab/)
  .waitFor();
await two.reload();
await click(two, "Edit plan");
await two.getByLabel("First availability").waitFor();
assert.equal(await two.getByLabel("Second availability").count(), 0);
// Simulate an interrupted write without consuming actual device storage.
await two.evaluate(() => {
  const put = IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put = function (...args) {
    if (this.name === "events") {
      IDBObjectStore.prototype.put = put;
      throw new DOMException("Test quota", "QuotaExceededError");
    }
    return put.apply(this, args);
  };
});
await click(two, "Add person");
await two.getByLabel("Name or unique nickname").fill("Unsaved");
await click(two, "Save person");
await two
  .getByText(/Storage full/)
  .first()
  .waitFor();
await two.reload();
await click(two, "Edit plan");
await two.getByLabel("First availability").waitFor();
assert.equal(await two.getByLabel("Unsaved availability").count(), 0);
console.log("PASS quota interruption retains last committed event");
one.on("dialog", (d) => d.accept());
await click(one, "Settings");
await click(one, "Clear all personal data");
await two.getByText("No events yet").waitFor();
console.log("PASS two-tab conflict, persistence and wipe broadcast");
await b.close();
process.exit();
