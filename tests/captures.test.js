import { test } from "node:test";
import assert from "node:assert/strict";
import { fresh, wish, coverage, protect } from "../src/engine.js";
import * as ev from "../src/evidence.js";
export function sample() {
  const e = fresh(),
    w = wish("Team");
  w.need = ["a"];
  e.people = [{ id: "a", name: "Meera", state: "Here" }];
  e.wishes = [w];
  const photo = (key, v) => ({
    id: key.repeat(64),
    signature: [v, 100],
    hash: "0110",
    tags: ["a"],
    extra: false,
    review: true,
    sources: [],
    score: 100 - v,
  });
  const a = photo("a", 70),
    b = photo("b", 74),
    c = photo("c", 78),
    d = photo("d", 170);
  const count = () => coverage(e, w).count,
    remove = (p) => {
      e.photos = e.photos.filter((x) => x !== p);
      ev.detach(e, p.id, p);
    };
  return { e, w, a, b, c, d, count, remove };
}
test("rejection survives deletion and reimport", () => {
  let { e, w, a, count, remove } = sample();
  e.photos = [a];
  ev.record(w);
  ev.reconcile(w.records[0], a, true);
  w.reject.push(a.id);
  assert.equal(count(), 0);
  remove(a);
  assert.equal(count(), 0);
  e.photos = [a];
  assert.equal(count(), 0);
});
test("manual and owner report are unresolved until distinct", () => {
  let { e, w, count } = sample();
  w.target = 2;
  ev.record(w);
  e.requests = [{ id: "k", wid: w.id, taken: true }];
  assert.equal(count(), 1);
  assert.equal(coverage(e, w).status, "Review");
});
test("same asset two reports after deletion", () => {
  let { e, w, a, count, remove } = sample();
  w.target = 2;
  e.photos = [a];
  ev.record(w);
  e.requests = [{ id: "k", wid: w.id, taken: true }];
  for (let r of [...w.records, ...e.requests]) ev.reconcile(r, a, true);
  remove(a);
  assert.equal(count(), 1);
});
test("only copy with redundant files", () => {
  let { e, w, a, b, d, count } = sample();
  e.photos = [a, b, d];
  w.target = 2;
  assert.equal(count(), 2);
  assert.ok(protect(e, d).includes(w.title));
  assert.ok(!protect(e, b).includes(w.title));
});
test("ranking and deleting bridge never inflate coverage", () => {
  let { e, w, a, b, c, count, remove } = sample();
  w.target = 2;
  e.photos = [a, b, c];
  assert.equal(count(), 1);
  b.star = true;
  assert.equal(count(), 1);
  remove(b);
  assert.equal(count(), 1);
});
test("required opted out person blocks reports", () => {
  let { e, w, count } = sample();
  e.people[0].state = "Not participating";
  ev.record(w);
  assert.equal(count(), 0);
});
import { decide } from "../src/captures.js";
import { reason } from "../src/engine.js";
test("bulk warnings simulate all copies and leave source untouched", () => {
  let { e, w, a, b, d, count } = sample();
  e.photos = [a, b, d];
  w.target = 2;
  assert.ok(protect(e, [a, b]).includes(w.title));
  assert.equal(count(), 2);
  assert.equal(e.photos.length, 3);
});
test("same, different, unsure across two reports and an import", () => {
  const { e, w, a, count } = sample();
  w.target = 2;
  ev.record(w);
  let r = w.records[0],
    s = { wid: w.id, id: crypto.randomUUID(), taken: true };
  e.requests = [s];
  assert.equal(count(), 1);
  decide(w, r.id, s.id, false);
  assert.equal(count(), 2);
  decide(w, r.id, s.id, true);
  assert.equal(count(), 1);
  e.photos = [a];
  ev.reconcile(s, a, true);
  assert.equal(count(), 1);
  w.reject = [a.id];
  assert.equal(count(), 0);
  ev.removeFiles(e, [a.id], reason);
  assert.equal(count(), 0);
  let recovered = ev.migrate(JSON.parse(JSON.stringify(e)));
  assert.equal(coverage(recovered, recovered.wishes[0]).count, 0);
});
test("reference omitted from a metadata transfer still needs approval", () => {
  const { e, w, a, count } = sample();
  e.photos = [a];
  w.requiresReference = true;
  assert.equal(count(), 0);
  w.accept = [a.id];
  assert.equal(count(), 1);
});
test("approval invalidated by changed participant list stays withdrawn on removal", () => {
  const { e, w, a, count } = sample();
  e.photos = [a];
  ev.record(w);
  ev.reconcile(w.records[0], a, true);
  ev.composition(e, a, [], true);
  assert.equal(count(), 0);
  ev.removeFiles(e, [a.id], reason);
  assert.equal(count(), 0);
});
test("permutations, favourites, removals and availability do not fabricate shots", () => {
  for (let k = 0; k < 32; k++) {
    let { e, w, a, b, c, d, count } = sample();
    w.target = 3;
    e.photos = k % 2 ? [a, b, c, d] : [d, c, b, a];
    if (k & 2) ev.record(w);
    if (k & 4) e.photos[1].star = true;
    if (k & 8) e.people[0].state = "Already left";
    if (k & 16) w.reject = [d.id];
    const n = count();
    for (let p of e.photos) {
      let copy = structuredClone(e);
      ev.removeFiles(copy, [p.id], reason);
      assert.ok(coverage(copy, copy.wishes[0]).count <= n);
    }
  }
});
test("wrong reimport and second removal keep linked reports inactive", () => {
  const { e, a, w, count } = sample();
  ev.record(w);
  e.photos = [a];
  ev.reconcile(w.records[0], a, true);
  ev.removeFiles(e, [a.id], reason);
  assert.equal(count(), 1);
  e.photos = [a];
  ev.composition(e, a, [], true);
  assert.equal(count(), 0);
  ev.removeFiles(e, [a.id], reason);
  assert.equal(count(), 0);
});
test("invalidating a received image also invalidates a merged manual report", () => {
  const { e, a, w, count } = sample();
  ev.record(w);
  e.photos = [a];
  const r = { id: crypto.randomUUID(), wid: w.id, taken: true };
  e.requests = [r];
  decide(w, r.id, w.records[0].id, true);
  ev.reconcile(r, a, true);
  ev.composition(e, a, [], true);
  ev.removeFiles(e, [a.id], reason);
  assert.equal(count(), 0);
});
test("removing owner cannot sever a merged report from its rejected asset", () => {
  const { e, a, w, count } = sample();
  ev.record(w);
  e.photos = [a];
  const r = { id: crypto.randomUUID(), wid: w.id, taken: true };
  e.requests = [r];
  decide(w, r.id, w.records[0].id, true);
  ev.reconcile(r, a, true);
  w.reject = [a.id];
  ev.dropReport(e, w, r.id);
  assert.equal(count(), 0);
});
test("file identity survives wish edits and never propagates a wish veto", () => {
  const { e, a, d, w } = sample();
  e.photos = [a, d];
  w.target = 2;
  let v = { ...structuredClone(w), id: crypto.randomUUID() };
  e.wishes.push(v);
  decide(w, a.id, d.id, true);
  ev.migrate(e);
  assert.equal(coverage(e, v).count, 1);
  w.links = [];
  v.reject = [a.id];
  ev.migrate(e);
  assert.equal(coverage(e, w).count, 1);
  assert.equal(coverage(e, v).count, 0);
});
