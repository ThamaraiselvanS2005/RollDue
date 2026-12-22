import { test } from "node:test";
import assert from "node:assert/strict";
import {
  fresh,
  wish,
  coverage,
  reason,
  queue,
  protect,
  similar,
  at,
} from "../src/engine.js";
import {
  composition,
  withdraw,
  migrate,
  record,
  reconcile,
  unlink,
  detach,
  copyPair,
} from "../src/evidence.js";
import { validate } from "../src/validate.js";
function setup() {
  let e = fresh(),
    w = wish("Together"),
    p = {
      id: "a".repeat(64),
      tags: ["a", "b"],
      extra: false,
      review: true,
      sources: [],
      score: 3,
    };
  e.people = ["a", "b", "c"].map((id) => ({ id, name: id, state: "Here" }));
  e.date = "2026-12-20";
  e.photos.push(p);
  w.need = ["a", "b"];
  w.exact = true;
  e.wishes.push(w);
  return {
    e,
    w,
    p,
    c: () => coverage(e, w),
    q: (t = "16:54:30", mins = 5) =>
      queue(e, Date.parse(e.date + "T" + t), mins)[0],
  };
}
test("01/02 opt out and removal preserve visible extra person", () => {
  for (let remove of [true, false]) {
    let { e, p, w, c } = setup();
    p.tags.push("c");
    assert.equal(c().count, 0);
    withdraw(e, "c");
    if (remove) e.people.pop();
    else e.people[2].state = "Not participating";
    assert.deepEqual(p.tags, ["a", "b"]);
    assert.equal(p.extra, true);
    assert.equal(c().status, "Review");
    w.exact = false;
    assert.equal(c().count, 1);
    w.exclude = ["c"];
    assert.equal(c().count, 0);
  }
});
test("03/04/05 flexible and exact share one file without combining subsets", () => {
  let { e, p, w, c } = setup(),
    other = { ...wish("All"), need: ["a", "b", "c"] };
  e.photos.push({ ...p, id: "d", tags: ["b", "c"] });
  assert.equal(coverage(e, other).count, 0);
  p.tags.push("c");
  assert.equal(coverage(e, other).count, 1);
  assert.equal(c().count, 0);
  w.exact = false;
  assert.equal(c().count, 1);
});
test("06/07 same imported and manual exposure counts once until linked", () => {
  let { e, w, p, c } = setup();
  w.target = 2;
  record(w);
  e.photos.push({ ...p, name: "renamed" });
  assert.equal(c().status, "Review");
  assert.equal(c().count, 1);
  reconcile(w.records[0], p, true);
  assert.equal(c().count, 1);
  assert.equal(c().conflicts.length, 0);
  detach(e, p.id);
  e.photos = [];
  assert.equal(c().count, 1);
});
test("08 explicitly different exposure counts once more", () => {
  let { w, p, c } = setup();
  record(w);
  w.target = 2;
  reconcile(w.records[0], p, false);
  assert.equal(c().status, "Taken");
  assert.equal(c().count, 2);
});
test("09 time budget uses earliest constraint and permits quick alternative", () => {
  let { e, w, q } = setup();
  e.people[0].leave = "16:55";
  w.kind = "Recreation";
  assert.equal(q().budget, 30000);
  assert.equal(q().ready, false);
  w.seconds = 30;
  assert.ok(q().ready);
  w.deadline = "16:54";
  assert.ok(!q().ready);
  delete w.deadline;
  e.end = "16:54";
  assert.ok(!q().ready);
});
test("10/11 pose and suggested identities need manual approval", () => {
  let { e, p, w, c } = setup();
  w.kind = "Recreation";
  p.guesses = p.tags;
  p.review = false;
  assert.equal(c().count, 0);
  p.review = true;
  assert.equal(c().status, "Review");
  w.accept.push(p.id);
  assert.equal(c().count, 1);
  composition(e, p, ["a"], false);
  assert.ok(p.extra);
  assert.equal(w.accept.length, 0);
});
test("12/13/14 remote receipt, correction and independent request history", () => {
  let { e, w, p, c } = setup(),
    r = { id: "r", wid: w.id, taken: true, requested: 123 };
  e.photos = [];
  e.requests = [r];
  assert.equal(c().count, 1);
  assert.equal(c().matches.length, 0);
  e.photos = [p];
  assert.equal(c().count, 1);
  reconcile(r, p, true);
  assert.equal(c().count, 1);
  assert.ok(r.received);
  unlink(r);
  w.reject = [p.id];
  assert.ok(!r.received);
  assert.equal(r.requested, 123);
  assert.equal(c().count, 1);
});
test("15 unique evidence is protected", () => {
  let { e, w, p } = setup();
  assert.ok(protect(e, p).includes(w.title));
});
test("16 consent withdrawal removes all model data and inferred tags", () => {
  let { e, p, c } = setup();
  p.guesses = ["a"];
  p.faces = 3;
  p.assisted = ["b"];
  e.people[1].portrait = new Blob();
  withdraw(e);
  assert.equal(e.people[1].portrait, null);
  assert.deepEqual(p.tags, ["a"]);
  assert.equal(p.faces, undefined);
  assert.equal(p.guesses, undefined);
  assert.equal(c().count, 0);
});
test("21 resized copies remain unresolved until user separates them", () => {
  let { e, w, p, c } = setup();
  w.target = 2;
  p.signature = [128, 90];
  p.hash = "0110";
  let q = { ...p, id: "b".repeat(64) };
  e.photos.push(q);
  assert.equal(c().status, "Review");
  w.separate = [copyPair(p, q)];
  assert.equal(c().count, 2);
});
test("22 modified requirements revalidate group membership", () => {
  let { w, p, c } = setup();
  p.tags.push("c");
  w.exact = false;
  assert.equal(c().count, 1);
  w.exact = true;
  assert.equal(c().count, 0);
});
test("23 after return, departure and event end override countdown", () => {
  let { e, w, q } = setup();
  w.kind = "Recreation";
  e.people[0].leave = "16:55";
  assert.ok(q("16:50", 5).ready);
  assert.ok(!q("16:56", 0).ready);
  e.start = "22:00";
  e.end = "01:00";
  e.people[0].leave = "00:15";
  assert.ok(q("23:55", 10).ready);
  assert.ok(at(e, e.end) > at(e, e.start));
  e.people[0].state = "Away";
  assert.ok(!q("23:55", 10).ready);
});
test("migration is conservative and idempotent", () => {
  let { e, w, p, c } = setup();
  delete e.schema;
  w.manual = 1;
  delete w.records;
  migrate(e);
  let id = w.records[0].id;
  migrate(e);
  assert.equal(w.records[0].id, id);
  assert.equal(w.records.length, 1);
  assert.ok(p.extra);
  assert.equal(c().matches.length, 0);
});
test("invalid backup links fail validation", () => {
  let { e, w } = setup();
  validate(e);
  w.need.push("ghost");
  assert.throws(() => validate(e));
  w.need.pop();
  e.requests.push({ wid: w.id, photo: "bad" });
  assert.throws(() => validate(e));
});
test("low information and different participants are not grouped", () => {
  let { p } = setup();
  p.signature = Array(144).fill(22);
  p.light = 22;
  p.hash = "0".repeat(64);
  assert.equal(similar([p, { ...p }]).length, 0);
  let q = { ...p, tags: ["c"] };
  assert.equal(similar([p, q]).length, 0);
});
