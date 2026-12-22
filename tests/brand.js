import "../serve.js";
import { launch } from "./browser.js";
import fs from "node:fs";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const b = await launch(),
  checks = [],
  issues = [];
const sizes = [320, 360, 390, 412, 768, 821, 950, 1024, 1280, 1440];
try {
  for (let portable of [false, true]) {
    const ctx = await b.newContext(),
      p = await ctx.newPage();
    p.on("pageerror", (e) => issues.push(e.message));
    p.on("request", (r) => {
      if (
        /^https?:/.test(r.url()) &&
        (portable || !r.url().startsWith("http://127.0.0.1:4173/"))
      )
        issues.push(r.url());
    });
    if (portable) await ctx.setOffline(true);
    await p.goto(
      portable ? pathToFileURL("RollDue.html").href : "http://127.0.0.1:4173/",
    );
    await p.getByText("No events yet").waitFor();
    if (!portable) {
      await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
      await ctx.setOffline(true);
      await p.reload();
      await p.getByText("No events yet").waitFor();
    }
    for (let mode of ["light", "dark"]) {
      if (mode === "dark") {
        for (const name of ["Settings", "Dark theme", "Close"])
          await p.getByRole("button", { name, exact: true }).click();
      }
      for (let width of portable ? [320, 390, 1280] : sizes) {
        await p.setViewportSize({ width, height: width < 600 ? 844 : 900 });
        console.log({ portable, mode, width });
        await p.evaluate(async () => {
          await document.fonts.ready;
          await new Promise((r) =>
            requestAnimationFrame(() => requestAnimationFrame(r)),
          );
          await document.querySelector("header img").decode();
        });
        const res = await p.evaluate(async () => {
          let q = (s) => document.querySelector(s),
            css = (s) => getComputedStyle(q(s)),
            box = (s) => q(s).getBoundingClientRect();
          let fonts = await Promise.all(
            [400, 700].map(
              async (w) =>
                (await document.fonts.load(w + " 16px Nunito")).length,
            ),
          );
          return {
            theme: document.documentElement.dataset.theme,
            meta: q("[name=theme-color]").content,
            fonts,
            logo: q("header img").naturalWidth,
            over: document.documentElement.scrollWidth - innerWidth,
            collision: innerWidth > 820 && box(".logo").right > box("nav").left,
            heading: css("h1").fontFamily,
            size: css("h1").fontSize,
            button: css(".primary").color,
          };
        });
        checks.push({ portable, mode, width, ...res });
        if (
          res.theme !== mode ||
          res.over ||
          res.collision ||
          !res.heading.includes("Nunito") ||
          !res.logo ||
          !res.fonts.every(Boolean) ||
          res.meta.toLowerCase() !== (mode === "dark" ? "#f6c546" : "#886000")
        )
          issues.push(checks.at(-1));
        if (!portable)
          await p.screenshot({
            path: "docs/screens/" + mode + "-" + width + ".png",
          });
      }
    }
    await ctx.close();
  }
  fs.writeFileSync(
    "docs/branding-checks.json",
    JSON.stringify({ checks, issues }, null, 2),
  );
  console.log(checks.length, issues);
  assert.deepEqual(issues, []);
} finally {
  await b.close();
}
process.exit(0);
