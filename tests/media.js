import "../serve.js";
import { launch } from "./browser.js";
import fs from "node:fs";
import assert from "node:assert/strict";
let b = await launch(),
  p = await b.newPage(),
  root = "http://127.0.0.1:4173/";
p.setDefaultTimeout(90000);
p.on("pageerror", console.error);
const click = (name) =>
  p.getByRole("button", { name, exact: true }).first().click();
await p.goto(root);
await click("Plan an Event");
await p.getByLabel("Event name").fill("Travel");
await click("Create event");
await p.getByText("Photo wishlist").waitFor();
await click("Memories");
const list = process.argv.slice(2);
const file = p.locator("input[multiple]").first();
let t = Date.now();
await file.setInputFiles(list);
await p.locator(".tile").first().waitFor();
let first = Date.now() - t;
await p
  .getByText(/processed ·/)
  .first()
  .waitFor();
let elapsed = Date.now() - t;
assert.equal(await p.locator(".tile").count(), list.length);
let times = {
  count: list.length,
  bytes: list.reduce((n, f) => n + fs.statSync(f).size, 0),
  first,
  elapsed,
};
await p.getByRole("button", { name: "Search & filter" }).click();
await p.getByLabel("Filter", { exact: true }).selectOption("Similar");
times.unrelatedGroups = await p.getByText(/Similar frames/).count();
await click("Dismiss");
t = Date.now();
await file.setInputFiles(list);
await p
  .getByText(new RegExp(list.length + " duplicates"))
  .first()
  .waitFor();
times.duplicateMs = Date.now() - t;
await click("Export");
await p.getByLabel("Photos", { exact: true }).selectOption("All photos");
t = Date.now();
let d = p.waitForEvent("download");
await click("Download ZIP");
await (await d).path();
times.zip = Date.now() - t;
console.log(JSON.stringify(times));
await b.close();
process.exit();
