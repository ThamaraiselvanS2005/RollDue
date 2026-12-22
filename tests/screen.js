import "../serve.js";
import { launch } from "./browser.js";
let b = await launch();
for (let width of [1350, 390, 800]) {
  let p = await b.newPage({ viewport: { width, height: 900 } });
  p.on("pageerror", console.error);
  p.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 100));
  });
  await p.goto("http://127.0.0.1:4173");
  await p.waitForTimeout(600);
  await p.screenshot({ path: "docs/screens/home" + width + ".png" });
  await p.close();
}
await b.close();
process.exit();
