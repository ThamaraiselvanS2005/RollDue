// Compare the two computation paths in the same process. No CI speed threshold.
import assert from "node:assert/strict";
import { fresh, wish, prepareQueue, rankQueue, queue } from "../src/engine.js";
const e = fresh("Synthetic group");
e.people = Array.from({ length: 10 }, (_, i) => ({
  id: String(i),
  state: "Here",
  name: String(i),
}));
e.wishes = Array.from({ length: 40 }, (_, i) => ({
  ...wish("Pair " + i),
  need: [String(i % 10), String((i + 1) % 10)],
}));
e.photos = Array.from({ length: 500 }, (_, i) => ({
  id: String(i).padStart(64, "0"),
  tags: ["0"],
  review: true,
  preview: true,
}));
const prepared = prepareQueue(e);
const times = [[], []];
const start = Date.now();
for (let i = 0; i < 65; i++) {
  const now = start + i * 1000;
  const calls = [
    () => queue(e, now, 1),
    () => rankQueue(e, prepared.open, now, 1),
  ];
  const answers = [];
  for (const index of i % 2 ? [0, 1] : [1, 0]) {
    const t = performance.now();
    answers[index] = calls[index]();
    if (i >= 5) times[index].push(performance.now() - t);
  }
  assert.deepEqual(answers[0], answers[1]);
}
for (const [index, values] of times.entries()) {
  values.sort((a, b) => a - b);
  console.log(index ? "Reused" : "Full", {
    medianMs: (values[29] + values[30]) / 2,
    p95Ms: values[56],
  });
}
