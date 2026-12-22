import { test } from "node:test";
import assert from "node:assert/strict";
import { fresh, wish, coverage, queue } from "../src/engine.js";
import { decide, countEvidence, edge } from "../src/captures.js";
import { timing, at } from "../src/timing.js";
const event = () => ({
  ...fresh(),
  date: "2026-12-22",
  zone: "UTC",
  start: "23:00",
  end: "02:00",
  people: [{ id: "a", name: "Arun", state: "Here" }],
});
const W = () => ({ ...wish("Team"), target: 3, need: ["a"] });
function check(ids, split = [], same = [], files = []) {
  let w = W(),
    e = event();
  w.records = ids
    .filter((i) => i.startsWith("m"))
    .map((id) => ({ id, kind: "manual" }));
  e.requests = ids
    .filter((i) => !i.startsWith("m"))
    .map((id) => ({ id, taken: true, wid: w.id }));
  w.links = same;
  w.separate = split;
  return countEvidence(
    e,
    w,
    files.map((id) => ({ id })),
  );
}
test("Kavin and Divya plus an uncertain manual report", () =>
  assert.equal(check(["k", "d", "m"], ["d:k"]).count, 2));
const ms = (t) => Date.parse("2026-12-" + t + "Z");
function run(p, now = "22T23:10", extra = {}, w = {}) {
  let e = { ...event(), ...extra };
  Object.assign(e.people[0], p);
  e.wishes = [{ ...W(), ...w }];
  return queue(e, ms(now))[0];
}
test("early arrival", () => assert.equal(run({ arrive: "22:45" }).ready, true));
function perms(a) {
  return a.length
    ? a.flatMap((x, i) =>
        perms(a.filter((_, j) => j !== i)).map((t) => [x, ...t]),
      )
    : [[]];
}
test("three distinct and one unknown in all orders", () => {
  for (const r of perms(["a", "b", "c", "u"]))
    for (const s of perms(["a:b", "a:c", "b:c"]))
      assert.equal(check(r, s).count, 3);
});
test("multiple unresolved manuals remain one", () =>
  assert.equal(check(["m1", "m2", "m3"]).count, 1));
test("mixed manual, remote and files in all orders", () => {
  for (const ids of perms(["m", "a", "b"]))
    for (const files of perms(["x", "y"]))
      assert.equal(check(ids, ["a:b", "a:x", "b:x"], [], files).count, 3);
});
test("transitive same exposure with redundant edge", () => {
  for (const s of perms(["a:b", "a:c", "b:c"]))
    assert.equal(check(["a", "b", "c", "d"], ["b:d"], s).count, 2);
});
test("contradictory reports force review even at target", () => {
  const e = event(),
    w = W();
  w.target = 1;
  w.records = ["a", "b", "c"].map((id) => ({ kind: "manual", id }));
  w.separate = ["a:c"];
  w.links = ["a:b", "b:c"];
  const a = coverage(e, w);
  assert.equal(a.status, "Review");
  assert.equal(a.count, 1);
  assert.equal(a.contradictions.length, 1);
});
test("serialized decisions preserve rejection and independent wishes", () => {
  const e = event(),
    w = W(),
    v = W();
  e.wishes = [w, v];
  e.photos = [{ id: "photo", review: true, extra: false, tags: ["a"] }];
  w.reject = ["photo"];
  w.records = ["m", "u", "v"].map((id) => ({ kind: "manual", id }));
  decide(w, "u", "v", false);
  for (const copy of [e, JSON.parse(JSON.stringify(e))]) {
    assert.deepEqual(
      copy.wishes.map((x) => coverage(copy, x).count),
      [2, 1],
    );
  }
});
test("detached then restored linked shot remains distinct from second report", () => {
  const w = W(),
    e = event();
  w.records = [
    { kind: "manual", id: "m", asset: "x" },
    { kind: "manual", id: "r" },
  ];
  decide(w, "m", "r", false);
  for (const photos of [[{ id: "x" }], [], [{ id: "x" }]]) {
    e.photos = photos;
    assert.equal(countEvidence(e, w, photos).count, 2);
  }
});
test("post-midnight arrival automatically becomes available", () => {
  const p = { state: "Arriving later", arrive: "00:15" };
  assert.match(run(p).note, /Unavailable.*Arun/);
  assert.equal(run(p, "23T00:15").ready, true);
});
test("1:30 departure", () =>
  assert.equal(run({ leave: "01:30" }).due, ms("23T01:30")));
test("11:45 departure", () =>
  assert.equal(run({ leave: "23:45" }).due, ms("22T23:45")));
test("8 to 1 overnight reopened at 12:30", () =>
  assert.match(
    run({}, "23T00:30", { start: "20:00", end: "01:00" }).note,
    /30 min/,
  ));
test("no end", () =>
  assert.equal(run({}, undefined, { end: "" }).due, Infinity));
test("same day event", () =>
  assert.equal(
    run({ arrive: "09:40" }, "22T10:10", { start: "10:00", end: "11:00" })
      .ready,
    true,
  ));
test("30 second limit and expiry", () => {
  assert.match(run({ leave: "23:11" }, "22T23:10:30").note, /30 sec/);
  assert.equal(run({ leave: "23:11" }, "22T23:10:45").ready, false);
  assert.equal(run({ leave: "23:11" }, "22T23:11").blocked.length, 1);
});
test("changed departure after background time", () => {
  const e = event();
  e.wishes = [W()];
  let p = e.people[0];
  p.leave = "01:00";
  assert.equal(queue(e, ms("22T23:30"))[0].ready, true);
  p.leave = "23:40";
  assert.equal(queue(e, ms("23T00:05"))[0].ready, false);
});
test("reopen after midnight with deadline", () =>
  assert.equal(run({}, "23T00:06", {}, { deadline: "00:05" }).ready, false));
test("explicit day overrides and moves with event date", () => {
  let e = event();
  assert.equal(at(e, "22:45", 1), ms("23T22:45"));
  e.date = "2026-12-23";
  assert.equal(at(e, "22:45", 1), ms("24T22:45"));
  assert.equal(
    run({ leave: "00:10", leaveDay: 2 }, "23T23:45", { endDay: 2 }).ready,
    true,
  );
});
test("time zone is anchored independently of device", () =>
  assert.equal(
    at({ ...event(), zone: "Asia/Kolkata" }, "00:15"),
    ms("22T18:45"),
  ));
test("DST spring gap and fall repeated hour", () => {
  const e = { ...event(), zone: "America/New_York", date: "2026-03-07" };
  assert.equal(at(e, "02:30", 1), Date.parse("2026-03-08T07:30Z"));
  e.date = "2026-10-31";
  assert.equal(at(e, "01:30", 1), Date.parse("2026-11-01T05:30Z"));
});
test("legacy ambiguity disclosed without mutating data", () => {
  const e = event();
  delete e.zone;
  e.people[0].arrive = "22:45";
  assert.match(timing(e, W(), at(e, "23:10"), 0).note, /Check inferred day/);
  assert.equal(e.people[0].arriveDay, undefined);
});
