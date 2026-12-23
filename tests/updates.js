import fs from "node:fs";
import os from "node:os";
import assert from "node:assert/strict";
import { AxeBuilder } from "@axe-core/playwright";
import { launch } from "./browser.js";
const temp = fs.mkdtempSync(os.tmpdir() + "/rd-update-");
fs.cpSync("dist", temp + "/dist", { recursive: true });
process.chdir(temp);
process.on("exit", () => fs.rmSync(temp, { recursive: true, force: true }));
await import("../serve.js");
const b = await launch();
const ctx = await b.newContext({
  viewport: { width: 320, height: 700 },
  colorScheme: "dark",
});
const p = await ctx.newPage();
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
p.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});
p.setDefaultTimeout(12000);
const click = (name) =>
  p.getByRole("button", { name, exact: true }).first().click();
try {
  await p.goto("http://127.0.0.1:4173/");
  await p.waitForFunction(() => !!navigator.serviceWorker.controller);
  await click("Settings");
  await p.getByText(/RollDue v\d/).waitFor();
  await click("Check for updates");
  await p.getByText("No new update found.").waitFor();
  const report = await new AxeBuilder({ page: p })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  assert.deepEqual(
    report.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
    [],
  );
  assert.ok(
    await p
      .locator("dialog")
      .evaluate((d) => d.scrollWidth <= d.clientWidth + 1),
  );
  await ctx.setOffline(true);
  await click("Check for updates");
  await p.getByText(/Reconnect to check/).waitFor();
  await ctx.setOffline(false);
  const worker = fs.readFileSync("dist/sw.js", "utf8");
  fs.writeFileSync("dist/sw.js", worker.replace(/[a-f0-9]{64}/, "next-build"));
  await click("Check for updates");
  await p.getByText(/Update ready/).waitFor();
  await click("Close");
  await click("Settings");
  await p.getByText(/Update ready/).waitFor();
  assert.ok(
    await p.evaluate(
      async () => !!(await navigator.serviceWorker.ready).waiting,
    ),
  );
  assert.deepEqual(errors, []);
  console.log(
    "PASS 320px dark settings, axe, unchanged build, offline, update waiting without forced reload",
  );
} finally {
  await b.close();
  setTimeout(() => process.exit(), 200);
}
