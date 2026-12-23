import test from "node:test";
import assert from "node:assert/strict";
import { fresh, wish, reason, coverage } from "../src/engine.js";
import { summary, inventory, receipt, duplicate } from "../src/summary.js";
import { reconcile, removeFiles, unlink } from "../src/evidence.js";
function fixture() {
  const e = fresh(),
    w = wish("Entrance"),
    r = { id: "report", label: "Jo", wid: w.id, taken: true },
    p = { id: "file", tags: [], preview: new Blob(["preview"]), review: true };
  e.wishes.push(w);
  e.requests.push(r);
  return { e, w, r, p };
}
test("an outside delivery is not a local file or verified match", () => {
  const { e, r, w } = fixture();
  r.received = true;
  assert.equal(summary(e).completed, 1);
  assert.equal(summary(e).outside, 1);
  assert.equal(summary(e).stored, 0);
  assert.equal(coverage(e, w).matches.length, 0);
  assert.match(receipt(e, r), /outside/);
  r.received = false;
  assert.equal(inventory(e).waiting, 1);
});
test("deleting a received file keeps history, wrong attachment reverses receipt", () => {
  const { e, r, p, w } = fixture();
  e.photos.push(p);
  w.accept.push(p.id);
  reconcile(r, p, true);
  assert.equal(inventory(e).attached, 1);
  unlink(r);
  assert.equal(inventory(e).waiting, 1);
  reconcile(r, p, true);
  removeFiles(e, [p.id], reason);
  assert.equal(summary(e).removed, 1);
  assert.equal(summary(e).stored, 0);
  assert.equal(inventory(e).waiting, 0);
});
test("multiple providers can supply the same stored asset without extra shots", () => {
  const { e, r, w, p } = fixture();
  assert.ok(duplicate(e, { ...r, id: "2", label: " JO " }));
  const other = { ...r, label: "Devi", id: "2" };
  assert.ok(!duplicate(e, other));
  e.requests.push(other);
  e.photos.push(p);
  w.accept.push(p.id);
  for (const report of e.requests) reconcile(report, p, true);
  assert.equal(summary(e).attached, 1);
  assert.equal(summary(e).taken, 1);
  p.preview = null;
  assert.equal(summary(e).attached, 0);
  assert.match(receipt(e, r), /unavailable/);
});
test("multi-shot targets, optional and skipped wishes are distinct", () => {
  const { e, w } = fixture();
  w.target = 2;
  e.wishes.push(
    { ...wish("bonus"), priority: 2 },
    { ...wish("skip"), skip: true },
  );
  const s = summary(e);
  assert.deepEqual(
    [s.taken, s.planned, s.completed, s.skipped, s.missing, s.optional],
    [1, 4, 0, 1, 2, 1],
  );
});
