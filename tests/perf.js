import "../serve.js";
import { launch } from "./browser.js";
import fs from "node:fs";
let b = await launch(),
  results = [];
for (let n of process.env.COUNTS
  ? process.env.COUNTS.split(",").map(Number)
  : [5, 20, 50, 100, 350, 400, 500]) {
  let p = await b.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  p.on("pageerror", console.error);
  p.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 100));
  });
  let external = [];
  p.on("request", (r) => {
    if (
      !r.url().startsWith("http://127.0.0.1:4173/") &&
      !r.url().startsWith("blob:") &&
      !r.url().startsWith("data:")
    )
      external.push(r.url());
  });
  let t = Date.now();
  await p.goto("http://127.0.0.1:4173");
  await p.getByText("No events yet").waitFor();
  let load = Date.now() - t;
  await p.getByText("Plan an Event", { exact: true }).first().click();
  await p.getByLabel("Event name").fill("Batch test");
  await p.getByText("Create event", { exact: true }).click();
  await p.getByRole("button", { name: "Memories", exact: true }).click();
  await p.getByText("Add photos", { exact: true }).waitFor();
  await p.evaluate(async (n) => {
    let c = document.createElement("canvas");
    c.width = 1440;
    c.height = 960;
    let g = c.getContext("2d");
    let a = g.createLinearGradient(0, 0, 1440, 960);
    a.addColorStop(0, "#eeddaa");
    a.addColorStop(1, "#536b80");
    g.fillStyle = a;
    g.fillRect(0, 0, 1440, 960);
    g.font = "80px sans-serif";
    let files = new DataTransfer();
    for (let i = 0; i < n; i++) {
      g.fillStyle = "navy";
      g.fillRect(0, 0, 300, 150);
      g.fillStyle = "white";
      g.fillText("" + i, 10, 110);
      files.items.add(
        new File(
          [await new Promise((r) => c.toBlob(r, "image/jpeg"))],
          i + ".jpg",
          { type: "image/jpeg" },
        ),
      );
    }
    let input = document.querySelector("input[multiple]");
    input.files = files.files;
    window.peaks = [0, 0];
    let t = performance.now();
    window.poll = setInterval(() => {
      let now = performance.now();
      peaks[0] = Math.max(peaks[0], performance.memory.usedJSHeapSize);
      peaks[1] = Math.max(peaks[1], now - t);
      t = now;
    }, 50);
    input.dispatchEvent(new Event("change", { bubbles: true }));
  }, n);
  let start = Date.now();
  await p.locator(".tile").first().waitFor({ timeout: 45000 });
  let first = Date.now() - start;
  await p
    .getByText(/processed ·/)
    .first()
    .waitFor({ timeout: 420000 });
  let elapsed = Date.now() - start;
  let data = await p.evaluate(async () => {
    clearInterval(poll);
    return {
      peaks,
      usage: (await navigator.storage.estimate()).usage,
      message: document.querySelector("[role=status]").innerText,
      count: document.querySelector(".row.between h2")?.innerText,
    };
  });
  results.push({ n, load, first, elapsed, ...data, external });
  console.log(results.at(-1));
  fs.writeFileSync(
    process.env.OUT || "docs/performance.json",
    JSON.stringify(results, null, 2),
  );
  await p.close();
}
await b.close();
process.exit();
