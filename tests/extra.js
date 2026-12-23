import "../serve.js";
import { launch } from "./browser.js";
import assert from "node:assert/strict";
let b = await launch(),
  p = await b.newPage({ viewport: { width: 360, height: 800 } }),
  errors = [];
p.on("pageerror", (err) => errors.push(err.message));
p.on("dialog", (d) => d.accept());
p.setDefaultTimeout(30000);
let btn = (name) => p.getByRole("button", { name }).first(),
  click = (name) => btn(name).click(),
  txt = (text) => p.getByText(text, { exact: true }).first(),
  hide = () => p.locator("dialog").waitFor({ state: "hidden" });
await p.goto("http://127.0.0.1:4173");
await click(/Check Photos Now/);
await click(/^Camera$/);
await click(/^Close$/);
await hide();
await p.locator("input[multiple]").setInputFiles([
  {
    name: "broken.png",
    mimeType: "image/png",
    buffer: Buffer.from("not an image"),
  },
]);
await p
  .getByText(/1 failed/)
  .first()
  .waitFor();
await click("Dismiss");
await p.locator("input[multiple]").setInputFiles("public/512.png");
await p
  .getByText(/0 failed/)
  .first()
  .waitFor();
await click(/Smart review/);
await p.getByRole("button", { name: "Face review" }).first().click();
await p.locator("dialog input[type=checkbox]").check();
await click(/Detect faces/);
await p
  .getByText(/0 detected/)
  .first()
  .waitFor();
await click(/Withdraw and clear/);
await click("Close");
await hide();
await p.reload();
await txt("No events yet").waitFor();
await click(/Organise Memories/);
await click("Event details");
await p.getByLabel("Storage on this device").selectOption("Previews");
await click("Save changes");
await hide();
await p
  .locator("input[multiple]")
  .setInputFiles(["public/512.png", "public/192.png"]);
await p.getByText(/2\/2 processed/).waitFor();
await p.getByRole("button", { name: "Search & filter" }).click();
await p.getByLabel("Filter", { exact: true }).selectOption("Similar");
await txt("Similar frames · compare before choosing").waitFor();
await click("Keep all separately");
await click("Undo last change");
await txt("Similar frames · compare before choosing").waitFor();
await click("Export");
await p.getByLabel("Photos", { exact: true }).selectOption("All photos");
let d = p.waitForEvent("download");
await click("Download ZIP");
assert.equal((await d).suggestedFilename(), "RollDue-photos.zip");
await click("Close");
await hide();
await click("Plan");
await click("Add person");
await p.getByLabel("Name or unique nickname").fill("Meera");
await click("Save person");
await hide();
await click("Add person");
await p.getByLabel("Name or unique nickname").fill("Meera");
await click("Save person");
await p
  .getByRole("alert")
  .filter({ hasText: /unique name/ })
  .waitFor();
assert.equal(
  await p.getByLabel("Name or unique nickname").getAttribute("aria-invalid"),
  "true",
);
await p.getByLabel("Name or unique nickname").fill("Meera (team)");
await click("Save person");
await hide();
await click("Photo ideas");
await p.locator("dialog article button").first().click();
await click("Close");
await hide();
await click("Finish event");
await click("Reopen event");
await p.reload();
await txt("My memories").waitFor();
assert.deepEqual(errors, []);
console.log(
  "PASS temporary, camera dismissal, bad input, negative face detection, clearing, preview save, similar images, undo, ZIP, duplicate names, suggestions, finish and reopen",
);
await b.close();
process.exit();
