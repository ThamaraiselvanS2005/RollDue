import assert from "node:assert/strict";
import fs from "node:fs";
const manifest = JSON.parse(fs.readFileSync("public/app.webmanifest"));
for (const { src, sizes, purpose } of manifest.icons) {
  let data = fs.readFileSync("public/" + src);
  assert.equal(data.readUInt32BE(16) + "x" + data.readUInt32BE(20), sizes);
  assert.ok(["any", "maskable"].includes(purpose));
}
assert.equal(manifest.icons.length, 4);
console.log("PASS manifest icon dimensions and purposes");
