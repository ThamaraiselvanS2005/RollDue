import fs from "node:fs";
import { createHash } from "node:crypto";
const index = "dist/index.html";
const policy =
  "default-src 'self'; connect-src 'self' https://media.githubusercontent.com/media/opencv/opencv_zoo/main/models/face_recognition_sface/face_recognition_sface_2021dec.onnx; img-src 'self' blob: data:; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'";
const html = fs.readFileSync(index, "utf8");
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
    .filter((x) => fs.statSync("dist/" + x).isFile() && x !== "sw.js")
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
