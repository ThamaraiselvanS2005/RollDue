import test from "node:test";
import assert from "node:assert/strict";
import {
  fresh,
  wish,
  coverage,
  reason,
  queue,
  protect,
  similar,
} from "../src/engine.js";
function setup() {
  let e = fresh("Farewell");
  e.date = "2026-12-20";
  e.people = ["Meera", "Arun", "Divya", "Kavin"].map((id) => ({
    id,
    state: "Here",
  }));
  e.people[1].leave = "16:55";
  let add = (title, need, more) => {
    let w = { ...wish(title), need, ...more };
    e.wishes.push(w);
    return w;
  };
  let pair = add("Only us", ["Meera", "Arun"], { exact: true }),
    group = add(
      "All four",
      e.people.map((p) => p.id),
    ),
    pose = add("First year", ["Meera", "Divya"], { kind: "Recreation" }),
    walk = add("Walking", [], { kind: "Candid" }),
    camera = add("Include Kavin", ["Kavin"], { kind: "Include photographer" });
  let p = {
      id: "1",
      tags: group.need.slice(),
      review: true,
      extra: false,
      score: 1,
    },
    q = { ...p, id: "2", tags: pose.need.slice() };
  e.photos = [
    p,
    q,
    ...Array.from({ length: 10 }, (_, i) => ({ id: "x" + i, tags: [] })),
  ];
  return {
    e,
    pair,
    group,
    pose,
    walk,
    camera,
    p,
    q,
    get: (w) => coverage(e, w),
    at: (t) => +new Date(e.date + "T" + t),
  };
}
test("Farewell from 16:45 to receipt and correction", () => {
  let { e, pair, group, pose, walk, camera, p, q, get, at } = setup();
  assert.equal(get(group).status, "Taken");
  for (let w of [pair, pose, walk, camera]) assert.equal(get(w).count, 0);
  assert.equal(queue(e, at("16:45"))[0].due, at("16:55"));
  assert.equal(queue(e, at("16:50"))[0].w, pair);
  let r = { wid: pair.id, taken: true, owner: "Kavin" };
  e.requests.push(r);
  assert.equal(get(pair).count, 1);
  assert.equal(e.photos.length, 12);
  let copy = { ...p, id: "3", tags: pair.need.slice(), star: true };
  e.photos.push(copy);
  r.photo = copy.id;
  r.received = true;
  assert.equal(get(pair).count, 1);
  assert.equal(get(pair).matches[0], copy);
  assert.ok(protect(e, copy).length >= 3);
  copy.tags.push("Divya");
  assert.equal(get(pair).count, 0);
});
test("additional and unknown people, exact and flexible, exclusion", () => {
  let { pair, p } = setup();
  assert.match(reason(pair, p), /Extra/);
  pair.exact = false;
  assert.equal(reason(pair, p), "");
  pair.exclude = ["Divya"];
  assert.match(reason(pair, p), /Excluded/);
  p.tags = pair.need;
  p.extra = true;
  assert.match(reason(pair, p), /unknown/);
  pair.exact = true;
  assert.ok(reason(pair, p));
});
test("subsets cannot complete a group, guesses never become evidence", () => {
  let { e, p, group, get } = setup();
  p.tags = ["Arun", "Kavin"];
  assert.equal(get(group).count, 0);
  p.review = false;
  p.guesses = group.need;
  assert.equal(get(group).status, "Review");
  assert.equal(get(group).count, 0);
});
test("pose, time and location need confirmation", () => {
  let { pose, q, pair, p } = setup();
  assert.ok(reason(pose, q));
  pose.accept = [q.id];
  assert.equal(reason(pose, q), "");
  pair.exact = false;
  pair.location = "Campus";
  assert.ok(reason(pair, p));
  pair.location = "";
  pair.time = "15:00";
  assert.ok(reason(pair, p));
});
test("compatible wishes, independent quality rejection and evidence removal", () => {
  let { e, p, pair, group, get } = setup();
  pair.exact = false;
  assert.equal(get(pair).count, 1);
  pair.reject = [p.id];
  assert.equal(get(pair).count, 0);
  assert.equal(get(group).count, 1);
  e.photos = [];
  assert.equal(get(group).count, 0);
  group.manual++;
  assert.equal(get(group).count, 1);
});
test("distinct photos and best eligible result", () => {
  let { e, p, q, group, get } = setup();
  group.target = 3;
  e.photos.push(p, p);
  assert.equal(get(group).count, 1);
  q.score = 999;
  assert.equal(get(group).matches[0], p);
});
test("availability, opt out, urgency and last minute", () => {
  let { e, pair, at, pose } = setup();
  assert.equal(queue(e, at("16:56")).find((a) => a.w === pair).ready, false);
  for (let state of [
    "Already left",
    "Away",
    "Not participating",
    "Arriving later",
  ]) {
    e.people[1].state = state;
    assert.equal(queue(e, at("16:50")).find((a) => a.w === pair).ready, false);
  }
  assert.equal(queue(e, at("16:50"), 1).find((a) => a.w === pose).ready, false);
});
test("near duplicates keep both until separated", () => {
  let a = { hash: "0".repeat(64), light: 120, color: [5] },
    b = { ...a, hash: "1" + "0".repeat(63) };
  assert.equal(similar([a, b])[0].length, 2);
  b.split = true;
  assert.equal(similar([a, b]).length, 0);
});
