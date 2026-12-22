import { launch } from "./browser.js";
import { pathToFileURL } from "node:url";
let b = await launch(),
  p = await b.newPage();
p.on("pageerror", console.log);
p.on("console", (m) => {
  if (m.type() === "error") console.log(m.text().slice(0, 100));
});
p.setDefaultTimeout(30000);
await p.goto(pathToFileURL("RollDue.html").href);
await p.getByRole("button", { name: /Check Photos Now/ }).click();
await p.locator("input[multiple]").setInputFiles("public/192.png");
await p.getByText(/1\/1 processed/).waitFor();
await p.getByRole("button", { name: "Memories", exact: true }).click();
await p.getByRole("button", { name: "192.png", exact: true }).click();
await p.getByText("Confirm people").click();
await p.getByText("People confirmed").first().waitFor();
console.log("PASS file preview");
await b.close();
