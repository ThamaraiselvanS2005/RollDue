import "../serve.js";
import { launch } from "./browser.js";
import fs from "node:fs";
import { createHash } from "node:crypto";
import { zipSync, unzipSync } from "fflate";
import assert from "node:assert/strict";
import { fresh, wish, uid, coverage } from "../src/engine.js";
import { record, reconcile } from "../src/evidence.js";
import { decide } from "../src/captures.js";
const b = await launch(),
  p = await b.newPage(),
  e = fresh("All relationships"),
  bytes = fs.readFileSync("public/512.png");
const digest = (buf) => createHash("sha256").update(buf).digest("hex");
e.mode = "Complete";
e.people = ["Meera", "Arun", "Divya", "Kavin"].map((name) => ({
  id: uid(),
  name,
  state: "Here",
}));
e.people[1].state = "Already left";
e.people[1].leave = "16:55";
let files = {};
for (const [i, title] of [
  "Just us",
  "Complete group",
  "Recreation",
  "Candid",
  "Include photographer",
  "Project team",
].entries()) {
  const w = wish(title);
  w.need = e.people.slice(0, i === 1 ? 4 : 2).map((p) => p.id);
  e.wishes.push(w);
}
const [a, g, r, c, h, w] = e.wishes;
w.target = 2;
a.exact = true;
r.kind = "Recreation";
r.ref = r.id + "-ref";
files[r.ref] = bytes;
let pics = [bytes, fs.readFileSync("public/192.png")];
for (let buf of pics) {
  const id = digest(buf),
    img = {
      id,
      name: "same-name.png",
      album: "Day one",
      tags: a.need,
      review: true,
      extra: false,
      sources: ["same-name.png"],
      star: true,
      hash: "1".repeat(64),
      color: [1],
      score: 4,
    };
  for (let k of ["file", "preview", "thumb"]) {
    img[k] = id + "-" + k;
    files[img[k]] = buf;
  }
  e.photos.push(img);
}
const [m, n] = e.photos;
r.accept = [m.id];
a.reject = [n.id];
e.cover = m.id;
record(w);
let report = {
  wid: w.id,
  id: uid(),
  owner: e.people[3].id,
  taken: true,
  requested: 133,
};
e.requests = [report];
decide(w, w.records[0].id, report.id, true);
decide(w, m.id, n.id, true);
reconcile(report, m, true);
files["event.json"] = Buffer.from(
  JSON.stringify({ format: "RollDue/2", kind: "Event", data: e }),
);
const submit = async (obj) =>
  p
    .locator("input[type=file]")
    .first()
    .setInputFiles({
      name: "backup.zip",
      mimeType: "application/zip",
      buffer: Buffer.from(zipSync(obj, { level: 0 })),
    });
const click = (name) =>
  p.getByRole("button", { name, exact: true }).first().click();
p.on("dialog", (d) => d.accept());
await p.goto("http://127.0.0.1:4173/");
await submit({ ...files, [m.file]: pics[1] });
await p.getByText(/Cannot restore/).waitFor();
await submit(files);
await p.getByText("Photo wishlist").waitFor();
await click("Memories");
await click("Export");
let wait = p.waitForEvent("download");
await click("Event ZIP");
let copy = fs.readFileSync(await (await wait).path());
const altered = unzipSync(new Uint8Array(copy));
assert.ok(altered["checksums.json"]);
altered["event.json"] = new TextEncoder().encode(
  new TextDecoder()
    .decode(altered["event.json"])
    .replace("All relationships", "Bad relationships"),
);
await p.reload();
await p.getByText("All relationships", { exact: true }).first().waitFor();
const missing = unzipSync(new Uint8Array(copy));
delete missing["checksums.json"];
await submit(missing);
await p.getByText(/Part of the backup is missing/).waitFor();
await p.reload();
await p.getByText("All relationships", { exact: true }).first().waitFor();
await submit(altered);
await p.getByText(/checksum changed/).waitFor();
await p.locator("input[type=file]").first().setInputFiles({
  name: "again.zip",
  mimeType: "application/zip",
  buffer: copy,
});
await p.getByText("Photo wishlist").waitFor();
let events = await p.evaluate(async () => {
  const db = await new Promise((resolve) => {
    let req = indexedDB.open("rolldue");
    req.onsuccess = () => resolve(req.result);
  });
  const get = (req) =>
    new Promise((resolve) => (req.onsuccess = () => resolve(req.result)));
  const events = await get(
    db.transaction("events").objectStore("events").getAll(),
  );
  for (let x of events) {
    for (let row of [...x.photos, ...x.wishes])
      for (let key of ["file", "thumb", "preview", "ref"])
        if (row[key]) {
          const f = await get(
            db.transaction("media").objectStore("media").get(row[key]),
          );
          row[key] = Array.from(
            new Uint8Array(
              await crypto.subtle.digest("SHA-256", await f.arrayBuffer()),
            ),
            (v) => v.toString(16).padStart(2, "0"),
          ).join("");
        }
  }
  return events;
});
assert.equal(events.length, 2);
assert.notEqual(events[0].id, events[1].id);
for (let x of events) {
  assert.deepEqual(x.people, e.people);
  assert.equal(x.cover, m.id);
  assert.deepEqual(x.requests, e.requests);
  assert.deepEqual(x.wishes[5].records, w.records);
  assert.deepEqual(x.wishes[5].links, w.links);
  assert.deepEqual(x.wishes[0].reject, a.reject);
  assert.deepEqual(x.wishes[2].accept, r.accept);
  assert.equal(x.wishes[2].ref, m.id);
  for (let img of x.photos) {
    assert.equal(img.album, "Day one");
    assert.ok(img.star);
    for (let key of ["file", "thumb", "preview"])
      assert.equal(img[key], img.id);
  }
  assert.equal(coverage(x, x.wishes[5]).count, 1);
}
console.log(
  "PASS invalid original refused, duplicate restore isolated, all six wishes, reports, references, same filenames and complete media digests",
);
await b.close();
process.exit();
