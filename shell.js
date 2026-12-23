import fs from "node:fs";
import { createHash } from "node:crypto";
const index = "dist/index.html";
const policy =
  "default-src 'self'; connect-src 'self' https://media.githubusercontent.com/media/opencv/opencv_zoo/main/models/face_recognition_sface/face_recognition_sface_2021dec.onnx; img-src 'self' blob: data:; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'";
let html = fs.readFileSync(index, "utf8");
// Only the official hosted site opts in. Local copies and forks stay private by default.
if (process.env.GITHUB_REPOSITORY === "ThamaraiselvanS2005/RollDue") {
  const home = "https://thamaraiselvans2005.github.io/RollDue/";
  fs.copyFileSync("docs/screens/desktop.jpg", "dist/preview.jpg");
  html = html.replace(
    '<meta name="robots" content="noindex,nofollow,noarchive" />',
    `<link rel="canonical" href="${home}" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="RollDue" />
    <meta property="og:title" content="RollDue · Get the group photo before everyone leaves" />
    <meta property="og:description" content="Plan group shots, prioritise people leaving soon and track copies from friends. Try the fictional farewell without signing in." />
    <meta property="og:url" content="${home}" />
    <meta property="og:image" content="${home}preview.jpg" />
    <meta property="og:image:width" content="1280" />
    <meta property="og:image:height" content="850" />
    <meta property="og:image:alt" content="RollDue home with an illustrated group portrait and options to plan an event or check photos" />
    <meta name="twitter:card" content="summary_large_image" />`,
  );
}
if (!html.includes("Content-Security-Policy"))
  fs.writeFileSync(
    index,
    html.replace(
      "<head>",
      `<head>
    <meta http-equiv="Content-Security-Policy" content="${policy}">
    <meta name="referrer" content="no-referrer">`,
    ),
  );
const urls = [
  "./",
  ...fs
    .readdirSync("dist", { recursive: true })
    .filter(
      (x) =>
        fs.statSync("dist/" + x).isFile() &&
        x !== "sw.js" &&
        x !== "preview.jpg",
    )
    .map((x) => "./" + x.replaceAll("\\", "/")),
];
const template = fs.readFileSync("src/offline.js", "utf8");
const files = urls.sort();
const digest = createHash("sha256")
  .update(template)
  .update(JSON.stringify(files));
for (const file of files) {
  if (file !== "./")
    digest.update(
      createHash("sha256")
        .update(fs.readFileSync("dist/" + file))
        .digest(),
    );
}
fs.writeFileSync(
  "dist/sw.js",
  template
    .replace("__DIGEST__", digest.digest("hex"))
    .replace("__ASSETS__", JSON.stringify(files)),
);
