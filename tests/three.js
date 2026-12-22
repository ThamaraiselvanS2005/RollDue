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
w.target = 3;
second.need = w.need.slice(0, 1);
e.wishes = [w, second];
const file = (name, buffer) => ({ name, buffer, mimeType: "application/json" });
const click = (name, s = p) =>
  s.getByRole("button", { name, exact: true }).first().click();
const team = p.locator("article").filter({ hasText: "Project team" }).first();
const check = (n) =>
  team
    .getByText(new RegExp(n + "/3"))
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

  for (const name of ["Kavin", "Divya"]) {
    await click("Taken on another phone", team);
    await p.getByLabel("Who has it?").selectOption(name);
    await click("Save request");
    await dialog.waitFor({ state: "hidden" });
  }
  await click("No, another photo", team);
  await check(2);
  await click("Already taken", team);
  await team.getByText("I’m not sure").first().waitFor();
  console.log(await team.innerText());
  await check(2);
  await click("I’m not sure", team);
  await check(2);
  await click("Review now", team);
  await click("Yes, the same photo", team);
  await check(2);
  await click("Undo last change");
  await click("No, another photo", team);
  await check(2);
  await click("No, another photo", team);
  await check(3);
  console.log("PASS two confirmed plus manual, unsure, same, undo, third");
} catch (err) {
  console.error(err, errors, (await p.locator("body").innerText()).slice(-850));
  process.exit(1);
}
await b.close();
process.exit();
