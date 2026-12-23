import test from "node:test";
import assert from "node:assert/strict";
import { fresh, wish, prepareQueue, rankQueue, queue } from "../src/engine.js";
function fixture() {
  const e = {
    ...fresh("Farewell"),
    date: "2026-12-23",
    zone: "UTC",
    end: "18:00",
  };
  e.people = [{ id: "1", name: "Ravi", state: "Leaving soon", leave: "16:58" }];
  e.wishes = [
    { ...wish("Pair"), need: ["1"], seconds: 20 },
    { ...wish("Skipped"), skip: true },
  ];
  return e;
}
const time = (s) => Date.parse("2026-12-23T" + s + "Z");
test("countdown reuses evidence but recomputes availability and budget", () => {
  const e = fixture(),
    prepared = prepareQueue(e);
  assert.equal(prepared.done.length, 1);
  for (const [now, mins, ready] of [
    ["16:50", 1, true],
    ["16:50", 0.1, false],
    ["16:57:45", 0, false],
    ["16:59", 0, false],
  ]) {
    const result = rankQueue(e, prepared.open, time(now), mins);
    assert.deepEqual(result, queue(e, time(now), mins));
    assert.equal(result[0].ready, ready);
  }
  assert.match(queue(e, time("16:50"))[0].note, /aim to finish within/);
  assert.match(queue(e, time("16:57:45"))[0].note, /leaves in 15 sec/);
  assert.ok(!("budget" in prepared.open[0]));
});
test("new event snapshot removes skipped wishes without mutating the previous queue", () => {
  const e = fixture(),
    before = prepareQueue(e);
  const after = prepareQueue({
    ...e,
    wishes: e.wishes.map((w) => ({ ...w, skip: true })),
  });
  assert.equal(before.open.length, 1);
  assert.equal(after.open.length, 0);
  assert.equal(after.done.length, 2);
});
