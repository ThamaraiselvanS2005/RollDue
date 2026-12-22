import "../serve.js";
import { launch } from "./browser.js";
const b = await launch();
for (const colorScheme of ["light", "dark"])
  for (const width of [390, 1440]) {
    const p = await b.newPage({
      colorScheme,
      viewport: { width, height: width === 390 ? 844 : 900 },
      deviceScaleFactor: width === 390 ? 2 : 1,
    });
    await p.goto("http://127.0.0.1:4173/");
    await p.getByText("No events yet").waitFor();
    await p.evaluate(async () => {
      await document.fonts.ready;
      await document.querySelector("header img").decode();
    });
    await p.screenshot({
      path:
        "docs/screens/RollDue-" +
        (width === 390 ? "Mobile" : "Desktop") +
        "-" +
        (colorScheme === "light" ? "Light" : "Dark") +
        ".png",
    });
    await p.close();
  }
await b.close();
process.exit();
