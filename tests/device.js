import "../serve.js";
import { chromium } from "playwright";
import assert from "node:assert/strict";
let b = await chromium.launch({
  executablePath: process.env.CHROME,
  args: [
    "--no-sandbox",
    "--use-fake-device-for-media-stream",
    "--disable-dev-shm-usage",
  ],
});
let root = "http://127.0.0.1:4173/";
for (let allow of [false, true]) {
  const ctx = await b.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    permissions: allow ? ["camera"] : [],
  });
  const p = await ctx.newPage(),
    click = (name) =>
      p.getByRole("button", { name, exact: true }).first().click();
  p.on("dialog", (d) => d.accept());
  if (allow)
    await p.addInitScript(() => {
      window.sides = [];
      navigator.mediaDevices.getUserMedia = async ({ video }) => {
        const c = document.createElement("canvas");
        c.width = 640;
        c.height = 480;
        window.sides.push(video.facingMode);
        const ctx = c.getContext("2d");
        let id = setInterval(() => {
          ctx.fillStyle = video.facingMode === "environment" ? "green" : "blue";
          ctx.fillRect(0, 0, 640, 480);
          ctx.fillStyle = "white";
          ctx.fillText(Date.now().toString(), 12, 20);
        }, 60);
        const stream = c.captureStream(15);
        const track = stream.getVideoTracks()[0],
          stop = track.stop.bind(track);
        track.stop = () => {
          clearInterval(id);
          stop();
        };
        return stream;
      };
    });
  await p.goto(root);
  await p.getByRole("button", { name: /Check Photos Now/ }).click();
  await click("Camera");
  if (!allow) {
    await p
      .getByText(/Camera unavailable|Choose a photo on this device/)
      .waitFor();
    await p.getByRole("button", { name: "Choose photo" }).waitFor();
    await p.goBack();
    await p.locator("dialog").waitFor({ state: "hidden" });
    console.log("PASS denial, picker fallback and browser back");
  } else {
    await p.locator("video").waitFor();
    await click("Switch camera");
    await click("Capture");
    await click("Retake");
    await p.setViewportSize({ width: 844, height: 390 });
    await click("Capture");
    await click("Use photo");
    await p.getByRole("button", { name: "Confirm people" }).waitFor();
    assert.equal(await p.locator("video").count(), 0);
    assert.ok((await p.evaluate(() => sides)).includes("user"));
    console.log(
      "PASS simulated camera, switch request, capture, retake, landscape and import",
    );
  }
  await ctx.close();
}
await b.close();
process.exit();
