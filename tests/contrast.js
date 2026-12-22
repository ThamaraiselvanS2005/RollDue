import fs from "node:fs";
import assert from "node:assert/strict";
const css = fs.readFileSync("src/style.css", "utf8");
const colors = [
  ...css.matchAll(/(?:^:root|^\[data-theme="dark"\]) \{([^}]+)\}/gm),
]
  .slice(0, 2)
  .map((m) =>
    Object.fromEntries(
      [...m[1].matchAll(/--([\w-]+): #([\da-f]{6});/gi)].map(([, k, v]) => [
        k,
        v.match(/../g).map((c) => parseInt(c, 16)),
      ]),
    ),
  );
const L = (rgb) =>
  rgb
    .map((v) => v / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
function ratio(a, b) {
  const x = L(a) + 0.05,
    y = L(b) + 0.05;
  return Math.max(x / y, y / x);
}
for (const c of colors) {
  const mix = (a, b, w) => c[a].map((v, i) => w * v + (1 - w) * c[b][i]);
  c.field = mix("sub", "card", 0.73);
  c["success-bg"] = mix("success", "card", 0.08);
  c.hover = mix("brand", "ink", 0.89);
  c.pressed = mix("brand", "ink", 0.77);
}
assert.equal(colors.length, 2);
for (const pair of [
  "ink bg",
  "ink card",
  "sub bg",
  "sub card",
  "on-brand brand",
  "on-brand hover",
  "on-brand pressed",
  "brand soft",
  "brand card",
  "brand bg",
  "warn warn-bg",
  "success success-bg",
  "error error-bg",
  "field card",
]) {
  const [a, b] = pair.split(" "),
    ratios = colors.map((c) => ratio(c[a], c[b]));
  assert(ratios.every((x) => x >= (a === "field" ? 3 : 4.5)));
  console.log(
    "| " +
      a +
      " on " +
      b +
      " | " +
      ratios.map((x) => x.toFixed(2) + ":1").join(" | ") +
      " |",
  );
}
