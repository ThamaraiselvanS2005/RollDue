import "../serve.js";
import { launch } from "./browser.js";
import fs from "node:fs";
let b = await launch(),
  p = await b.newPage();
p.on("console", (m) => console.log(m.text().slice(0, 110)));
await p.goto("http://127.0.0.1:4173/");
let mod = fs.readdirSync("dist/assets").find((s) => s.startsWith("vision-"));
console.log(fs.readFileSync("dist/assets/" + mod, "utf8").slice(-240));
await p.setContent("<input type=file>");
await p.locator("input").setInputFiles(process.env.SFACE);
console.log(
  await p.evaluate(async (mod) => {
    let m = await import("./assets/" + mod);
    await m.load(document.querySelector("input").files[0]);
    let file = await (await fetch("./512.png")).blob(),
      { faces, image } = await m.detect(file),
      v = await m.embed(image, {
        points: [160, 160, 400, 160, 280, 240, 210, 340, 350, 340],
      });
    return { faces: faces.length, length: v.length, norm: Math.hypot(...v) };
  }, mod),
);
await b.close();
process.exit();
