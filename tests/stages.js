import { createServer } from "vite";
import { launch } from "./browser.js";
const server = await createServer({
  server: { host: "127.0.0.1", port: 4173, strictPort: true },
  optimizeDeps: { include: ["idb", "exifr"] },
});
await server.listen();
let b = await launch(),
  p = await b.newPage();
await p.route("**/bench.html", (r) =>
  r.fulfill({ contentType: "text/html", body: "<html></html>" }),
);
await p.goto("http://127.0.0.1:4173/bench.html");
await p.setContent('<input type="file" multiple>');
await p.locator("input").setInputFiles(process.argv.slice(2));
console.log(
  await p.evaluate(async () => {
    const engine = await import("/src/engine.js"),
      proc = await import("/src/process.js"),
      db = await import("/src/database.js");
    const stats = {},
      time = async (k, fn) => {
        let t = performance.now(),
          result = await fn();
        stats[k] = Math.round(100 * (performance.now() - t)) / 100;
        return result;
      };
    let files = [...document.querySelector("input").files],
      e = engine.fresh();
    await time("digest", async () => {
      for (let f of files) await proc.digest(f);
    });
    await time("thumbnailWithDecode", async () => {
      for (let f of files) await proc.resize(f, 320);
    });
    await time("pipeline", async () => {
      for (let f of files) e.photos.push(await proc.processImage(f));
    });
    await time("group", () => engine.similar(e.photos));
    e.people = [{ id: "A", name: "A", state: "Here" }];
    for (let i = 0; i < 20; i++)
      e.wishes.push({ ...engine.wish("Test " + i), need: ["A"] });
    await time("nextOf20", () => engine.queue(e)[0]);
    await time("save", () => db.save(e));
    await time("read", () => db.read());
    return stats;
  }),
);
await b.close();
await server.close();
process.exit();
