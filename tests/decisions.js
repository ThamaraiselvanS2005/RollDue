import "../serve.js";
import { launch } from "./browser.js";
import { fresh, wish, uid } from "../src/engine.js";
import assert from "node:assert/strict";
import fs from "node:fs";
const b = await launch(),
  p = await b.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
  }),
  errors = [];
p.on("pageerror", (err) => errors.push(err.message));
p.on("dialog", (d) => d.accept());
let e = fresh("Farewell decisions");
e.people = ["Meera", "Arun", "Divya", "Kavin"].map((name) => ({
  name,
  id: uid(),
  state: "Here",
}));
let w = wish("Project team"),
  second = wish("Meera and friends");
w.need = e.people.slice(0, 2).map((q) => q.id);
w.target = 2;
second.need = w.need.slice(0, 1);
e.wishes = [w, second];
const file = (name, buffer) => ({ name, buffer, mimeType: "application/json" });
const click = (name, s = p) =>
  s.getByRole("button", { name, exact: true }).first().click();
const team = p.locator("article").filter({ hasText: "Project team" }).first();
const check = (n) =>
  team
    .getByText(new RegExp(n + "/2"))
    .first()
    .waitFor();
const dialog = p.locator("dialog");
const close = async () => {
  await click("Close", dialog);
  await dialog.waitFor({ state: "hidden" });
};
const tag = async () => {
  for (let name of ["Meera", "Arun"]) await click(name, dialog);
  await click("Confirm people");
  await p.getByText("People confirmed", { exact: true }).first().waitFor();
};
try {
  await p.goto("http://127.0.0.1:4173/");
  const restore = async (f) => {
    await p.locator("input[type=file]").first().setInputFiles(f);
    await p.getByText("Photo wishlist").waitFor();
  };
  await restore(
    file(
      "test.json",
      Buffer.from(
        JSON.stringify({ data: e, format: "RollDue/2", kind: "Metadata" }),
      ),
    ),
  );
  await click("Already taken", team);
  await check(1);
  await click("Taken on another phone", team);
  await p.getByLabel("Who has it?").selectOption("Kavin");
  await click("Save request");
  await dialog.waitFor({ state: "hidden" });
  await check(1);
  await click("Yes, the same photo", team);
  await check(1);
  await click("Undo last change");
  await click("No, another photo", team);
  await check(2);
  await click("Undo last change");
  await click("Yes, the same photo", team);
  await click("Memories");
  let copy = await p.evaluate(async () => {
    const r = await fetch("512.png"),
      img = await createImageBitmap(await r.blob()),
      c = document.createElement("canvas");
    c.width = c.height = 420;
    c.getContext("2d").drawImage(img, 0, 0, 420, 420);
    return c.toDataURL("image/jpeg", 0.82).split(",")[1];
  });
  await p
    .locator("article input[type=file]")
    .last()
    .setInputFiles({
      name: "copy.jpg",
      mimeType: "image/jpeg",
      buffer: Buffer.from(copy, "base64"),
    });
  await dialog.waitFor();
  await tag();
  await click("Confirm received copy");
  await dialog.waitFor({ state: "hidden" });
  await p.locator("input[multiple]").first().setInputFiles("public/512.png");
  await click("512.png");
  await tag();
  const box = dialog.locator("article").filter({ hasText: "Project team" });
  await click("Same photo", box);
  await click("Reject for wish", box);
  await close();
  await click("Plan");
  await check(0);
  assert.match(
    await p
      .locator("article")
      .filter({ hasText: "Meera and friends" })
      .first()
      .innerText(),
    /Taken/,
  );
  await click("Memories");
  for (let name of ["copy.jpg", "512.png"]) {
    await click(name);
    await click("Remove photo");
    await dialog.waitFor({ state: "hidden" });
    await click("Plan");
    await check(0);
    await click("Memories");
  }
  await click("Export");
  let download = p.waitForEvent("download");
  await click("Event ZIP");
  const zip = fs.readFileSync(await (await download).path());
  await close();
  await click("Home");
  await restore({ name: "test.zip", mimeType: "application/zip", buffer: zip });
  await check(0);
  assert.deepEqual(errors, []);
  console.log(
    "PASS reports, undo, explicit split and merge, received JPEG, original, wish-specific rejection, successive removals, restore",
  );
} catch (err) {
  console.error(err, errors, (await p.locator("body").innerText()).slice(-850));
  process.exit(1);
}
await b.close();
process.exit();
