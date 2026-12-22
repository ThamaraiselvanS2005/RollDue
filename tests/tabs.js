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
one.on("dialog", (d) => d.accept());
await click(one, "Settings");
await click(one, "Clear all personal data");
await two.getByText("No events yet").waitFor();
console.log("PASS two-tab conflict, persistence and wipe broadcast");
await b.close();
process.exit();
