import test from "node:test";
import assert from "node:assert/strict";
import { archiveFilter, restoreMessage } from "../src/restoreErrors.js";
const entry = (name, size = 20) => ({
  name,
  size,
  originalSize: size,
  compression: 0,
});
test("restore checks duplicate names per archive and refuses repacked entries", () => {
  const check = archiveFilter();
  assert.ok(check(entry("event.json")));
  assert.throws(() => check(entry("event.json")), /Invalid archive/);
  assert.ok(archiveFilter()(entry("event.json")));
  for (const bad of [{ compression: 8 }, { size: 0 }, { originalSize: 1 }])
    assert.throws(
      () => archiveFilter()({ ...entry("copy"), ...bad }),
      /Invalid archive/,
    );
});
test("restore enforces cumulative and single-file limits before extraction", () => {
  const check = archiveFilter(),
    limit = 100 * 1024 ** 2;
  for (let i = 0; i < 7; i++) assert.ok(check(entry(String(i), limit)));
  assert.throws(() => check(entry("last", limit)), /Too large/);
  assert.throws(
    () => archiveFilter()(entry("huge", limit + 1)),
    /Invalid archive/,
  );
});
test("recovery messages explain integrity failures without echoing private details", () => {
  assert.match(restoreMessage(Error("Damaged backup")), /checksum/);
  assert.match(restoreMessage(Error("Incomplete backup")), /missing/);
  for (const message of ["personal name", "__proto__", "constructor"])
    assert.ok(!restoreMessage(Error(message)).includes(message));
});
