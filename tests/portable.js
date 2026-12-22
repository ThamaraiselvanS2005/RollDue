import { launch } from "./browser.js";
import { pathToFileURL } from "node:url";
let b = await launch(),
  p = await b.newPage();
p.setDefaultTimeout(60000);
p.on("console", (m) => {
  if (m.type() === "error") console.log(m.text().slice(0, 300));
});
p.on("pageerror", console.error);
await p.goto(pathToFileURL("RollDue.html").href);
await p.getByRole("button", { name: /Check Photos Now/ }).click();
await p.locator("input[multiple]").first().setInputFiles("public/192.png");
await p.getByText(/1\/1 processed/).waitFor();
await p.getByRole("button", { name: "Face review" }).click();
await p.locator("dialog input[type=checkbox]").check();
await p.getByRole("button", { name: /Detect faces/ }).click();
await p
  .getByText(/0 detected/)
  .first()
  .waitFor();
console.log(await p.locator("dialog").innerText());
await b.close();
