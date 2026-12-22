import "../serve.js";
import { launch } from "./browser.js";
import { fresh, wish, uid } from "../src/engine.js";
import { record } from "../src/evidence.js";
import assert from "node:assert/strict";
let e = fresh("Farewell edits");
e.people = ["Meera", "Arun", "Divya", "Kavin"].map((name) => ({
  id: uid(),
  name,
  state: "Here",
}));
let a = wish("Only two"),
  w = wish("Two flexible photos");
a.need = e.people.slice(0, 2).map((x) => x.id);
a.exact = true;
w.need = a.need;
w.target = 2;
record(w);
e.wishes = [a, w];
const b = await launch(),
  p = await b.newPage();
p.setDefaultTimeout(60000);
p.on("dialog", (d) => d.accept());
let click = (name, scope = p) =>
  scope.getByRole("button", { name, exact: true }).first().click();
await p.goto("http://127.0.0.1:4173/");
await p
  .locator("input[type=file]")
  .first()
  .setInputFiles({
    name: "metadata.json",
    mimeType: "application/json",
    buffer: Buffer.from(
      JSON.stringify({ format: "RollDue/2", kind: "Metadata", data: e }),
    ),
  });
await p.getByText("Photo wishlist").waitFor();
await click("Memories");
await p.locator("input[multiple]").first().setInputFiles("public/512.png");
await click("512.png");
let dialog = p.locator("dialog");
for (let name of ["Meera", "Arun", "Divya"]) await click(name, dialog);
await p.getByText("Other or uncertain people appear").click();
await click("Confirm people");
await p.getByText("People confirmed").first().waitFor();
await click("Close", dialog);
await click("Plan");
let exact = p.locator("article").filter({ hasText: "Only two" }),
  flex = p.locator("article").filter({ hasText: "Two flexible photos" });
await flex.getByText(/1\/2/).first().waitFor();
assert.match(await exact.innerText(), /0\/1/);
await click("Same photo", flex);
await flex.getByText("Same photo").waitFor({ state: "hidden" });
assert.match(await flex.innerText(), /1\/2/);
await p.getByRole("button", { name: /Divya/ }).first().click();
await dialog
  .getByLabel("Availability", { exact: true })
  .selectOption("Not participating");
await click("Save changes");
await p.getByText("Opted out").waitFor();
assert.match(await exact.innerText(), /0\/1/);
await click("Memories");
await click("Face review");
await p.getByText("Manual review only for events with opt-outs.").waitFor();
assert.ok(await p.getByRole("button", { name: /Detect faces/ }).isDisabled());
console.log(
  "PASS metadata restore, manual link, opt-out, exact stays open, recognition disabled",
);
await b.close();
process.exit();
