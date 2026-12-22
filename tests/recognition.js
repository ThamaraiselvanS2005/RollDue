import "../serve.js";
import { launch } from "./browser.js";
import fs from "node:fs";
import assert from "node:assert/strict";
const browser = await launch(),
  page = await browser.newPage();
page.setDefaultTimeout(60000);
await page.goto("http://127.0.0.1:4173/");
const mod = fs.readdirSync("dist/assets").find((s) => s.startsWith("vision-"));
await page.setContent("<input type=file multiple>");
await page
  .locator("input")
  .setInputFiles([process.env.SFACE, ...process.argv.slice(2)]);
let results = await page.evaluate(async (mod) => {
  const v = await import("./assets/" + mod);
  const [model, ...fixtures] = document.querySelector("input").files;
  let start = performance.now();
  await v.load(model);
  let load = performance.now() - start,
    results = [],
    refs = [];
  for (let [id, file] of fixtures.entries()) {
    let f = await v.detect(file);
    if (f.faces.length !== 1) {
      results.push({ id, count: f.faces.length });
      continue;
    }
    let t = performance.now(),
      ref;
    try {
      ref = await v.reference(file);
    } catch {
      results.push({ id, filtered: f.faces[0] });
      continue;
    }
    refs.push([id, ref]);
    results.push({ id, ref: performance.now() - t });
  }
  let trials = [];
  for (let [id] of refs) {
    let image = await createImageBitmap(fixtures[id]),
      c = new OffscreenCanvas(
        500,
        Math.round((500 * image.height) / image.width),
      ),
      ctx = c.getContext("2d");
    ctx.filter = "brightness(85%)";
    ctx.drawImage(image, 0, 0, c.width, c.height);
    image.close();
    let input = await c.convertToBlob({ type: "image/jpeg", quality: 0.75 });
    let t = performance.now(),
      positive = await v.predict(input, refs),
      ms = performance.now() - t;
    let negative = await v.predict(
      input,
      refs.filter(([i]) => i !== id),
    );
    let ambiguous = await v.predict(input, [
      [id, refs.find(([i]) => i === id)[1]],
      ["lookalike", refs.find(([i]) => i === id)[1]],
    ]);
    trials.push({ id, ms, positive, negative, ambiguous });
  }
  const variations = [];
  for (const [id] of refs) {
    const img = await createImageBitmap(fixtures[id]);
    for (const [label, size, turn, filter] of [
      ["dark", 360, 0, "brightness(60%)"],
      ["rotation", 360, 0.15, "none"],
      ["obstruction", 420, 0, "none"],
      ["small", 110, 0, "none"],
    ]) {
      let c = new OffscreenCanvas(500, 500),
        ctx = c.getContext("2d");
      ctx.fillStyle = "#f2decf";
      ctx.fillRect(0, 0, 500, 500);
      ctx.translate(250, 250);
      ctx.rotate(turn);
      ctx.filter = filter;
      ctx.drawImage(img, -size / 2, -size / 2, size, size);
      if (label === "obstruction") {
        ctx.fillStyle = "#191919";
        ctx.fillRect(-size / 2, size * 0.12, size, size * 0.16);
      }
      let f = await c.convertToBlob({ type: "image/jpeg", quality: 0.82 }),
        start = performance.now(),
        out = await v.predict(f, refs);
      variations.push({
        id,
        label,
        ...out,
        ms: Math.round(performance.now() - start),
      });
    }
    img.close();
  }
  let g = new OffscreenCanvas(960, 480),
    ctx = g.getContext("2d");
  for (const [idx, [id]] of refs.slice(0, 2).entries()) {
    const image = await createImageBitmap(fixtures[id]);
    ctx.drawImage(image, 480 * idx, 0, 480, 480);
    image.close();
  }
  const grouped = await v.predict(await g.convertToBlob(), refs);
  return { load, results, trials, variations, grouped };
}, mod);
console.log(JSON.stringify(results, null, 2));
assert.ok(results.trials.length >= 2);
for (let t of results.trials) {
  assert.deepEqual(t.positive.guesses, [t.id]);
  assert.deepEqual(t.negative.guesses, []);
  assert.deepEqual(t.ambiguous.guesses, []);
}
await browser.close();
process.exit();
