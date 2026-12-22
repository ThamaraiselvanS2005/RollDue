import "../serve.js";
import { launch } from "./browser.js";
import { fresh, wish } from "../src/engine.js";
import assert from "node:assert/strict";
let b = await launch(),
  p = await b.newPage(),
  url = "http://127.0.0.1:4173/";
await p.goto(url + "favicon-32x32.png");
const e = fresh("Restored event"),
  w = wish("Exact pair");
delete e.schema;
delete w.records;
e.rev = 4;
w.need = ["a", "b"];
w.exact = true;
w.manual = 1;
w.target = 2;
e.people = w.need.map((id) => ({ id, name: id, state: "Here" }));
e.wishes = [w];
await p.evaluate(async (e) => {
  let blob = await (await fetch("192.png")).blob();
  e.photos = [
    {
      id: "f".repeat(64),
      name: "legacy.png",
      thumb: blob,
      preview: blob,
      tags: ["a", "b"],
      review: true,
      extra: false,
      score: 2,
      sources: [],
    },
  ];
  await new Promise((ok, fail) => {
    let q = indexedDB.open("rolldue", 2);
    q.onupgradeneeded = () => {
      q.result.createObjectStore("events");
      q.result.createObjectStore("models");
    };
    q.onsuccess = () => {
      let db = q.result,
        t = db.transaction("events", "readwrite");
      t.objectStore("events").put(e, e.id);
      t.oncomplete = () => {
        db.close();
        ok();
      };
      t.onabort = fail;
    };
  });
}, e);
await p.goto(url);
await p.getByText("Restored event", { exact: true }).first().waitFor();
await p.getByRole("button", { name: "Edit plan" }).click();
await p.getByText("Exact pair", { exact: true }).first().waitFor();
await p.getByRole("button", { name: "Event details" }).click();
await p.getByRole("button", { name: "Save changes" }).click();
await p.locator("dialog").waitFor({ state: "hidden" });
let observed = await p.evaluate(
  async (id) =>
    new Promise((resolve) => {
      let q = indexedDB.open("rolldue");
      q.onsuccess = () => {
        let db = q.result,
          t = db.transaction(["events", "media"]),
          get = t.objectStore("events").get(id);
        get.onsuccess = () => {
          let x = get.result,
            photo = x.photos[0],
            r = t.objectStore("media").get(photo.preview);
          r.onsuccess = () =>
            resolve([
              db.version,
              x.schema,
              x.rev,
              x.wishes[0].records.length,
              photo.extra,
              photo.composition,
              r.result?.size > 0,
            ]);
        };
      };
    }),
  e.id,
);
assert.deepEqual(observed, [3, 2, 5, 1, true, "uncertain", true]);
console.log(
  "PASS v2 inline photo and manual count migrated to v3 with uncertainty, revision and readable media",
);
await b.close();
process.exit();
