import "../serve.js";
import { launch } from "./browser.js";
import assert from "node:assert/strict";
const b = await launch(),
  p = await b.newPage();
let external = [];
p.on("request", (r) => {
  if (/^https?:/.test(r.url()) && !r.url().startsWith("http://127.0.0.1:4173/"))
    external.push(r.url());
});
p.on("dialog", (d) => d.accept());
const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click(),
  dialog = p.locator("dialog");
try {
  await p.goto("http://127.0.0.1:4173/");
  await click("Plan an Event");
  await p.getByLabel("Event name").fill("Local consent");
  await click("Create event");
  await click("Add person");
  await p.getByLabel("Name or unique nickname").fill("Sample");
  await dialog
    .locator("input[type=file]")
    .first()
    .setInputFiles(process.argv[2]);
  await p.getByText("Remove image").waitFor();
  await click("Save person");
  await dialog.waitFor({ state: "hidden" });
  await click("Add wish");
  await p.getByLabel("Wish title").fill("Sample solo");
  await dialog.getByRole("button", { name: "Sample", exact: true }).click();
  await click("Save wish");
  await dialog.waitFor({ state: "hidden" });
  await click("Memories");
  await p.locator("input[multiple]").first().setInputFiles(process.argv[2]);
  await p.getByText(/1\/1 processed/).waitFor();
  await click("Face review");
  await p.getByRole("button", { name: /Enable name/ }).click();
  await p.getByText("Ready for offline matching").waitFor({ timeout: 120000 });
  await p.context().setOffline(true);
  await click("Sample");
  const scan = p.getByRole("button", { name: /Suggest names/ });
  assert.ok(await scan.isDisabled());
  await dialog.locator("input[type=checkbox]").first().check();
  await scan.click();
  await p.getByText(/1 detected · Sample/).waitFor();
  assert.ok(await scan.isDisabled());
  await click("Confirm reviewed suggestions");
  await p.getByRole("button", { name: /Suggest names \(0/ }).waitFor();
  await click("Close");
  await click("Plan");
  const card = p.locator("article").filter({ hasText: "Sample solo" }).first();
  await card.getByText(/1\/1/).first().waitFor();
  await click("Memories");
  await click(process.argv[2].split("/").pop());
  await dialog.getByRole("button", { name: "Sample", exact: true }).click();
  await click("Confirm people");
  await p.getByText("People confirmed").first().waitFor();
  await click("Close");
  await click("Plan");
  await card.getByText(/0\/1/).first().waitFor();
  assert.equal(external.length, 1);
  assert.ok(external[0].startsWith("https://media.githubusercontent.com/"));
  console.log(
    "PASS live, offline recognition, confirmed wish, correction, only model requested",
  );
} catch (err) {
  console.error(err, (await p.locator("body").innerText()).slice(-730));
  process.exit(1);
}
await b.close();
process.exit();
