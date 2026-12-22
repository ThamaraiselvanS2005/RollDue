import "./portable.js";
import fs from "node:fs";
import { gzipSync } from "node:zlib";
const read = (p) => fs.readFileSync(".portable/" + p, "utf8"),
  uri = (p, m) =>
    "data:" +
    m +
    ";base64," +
    fs.readFileSync(".portable/" + p).toString("base64");
let html = read("index.html")
  .replace(/<link rel="manifest"[^>]+>/, "")
  .replace(/<link rel="preload"[^>]+>/g, "")
  .replace(
    /href="\.\/(favicon[^"]+|apple-touch-icon.png)"/g,
    (_, name) =>
      'href="' +
      uri(name, name.endsWith("ico") ? "image/x-icon" : "image/png") +
      '"',
  );
let wasm = fs.readdirSync(".portable/assets").find((x) => x.endsWith(".wasm"));
let binary = gzipSync(fs.readFileSync(".portable/assets/" + wasm), {
  level: 6,
}).toString("base64");
let worker = fs
  .readdirSync(".portable/assets")
  .find((x) => x.startsWith("worker-"));
let script = read(html.match(/src="\.\/([^"]+\.js)"/)[1])
  .replaceAll("__WORKER_URI__", uri("assets/" + worker, "text/javascript"))
  .replaceAll("__MODEL_BINARY__", binary)
  .replaceAll(
    "__DETECTOR_URI__",
    uri("models/face_detection_yunet_2023mar.onnx", "application/octet-stream"),
  )

  .replaceAll(/<\/script/gi, "<\\/script");
let css = read(html.match(/href="\.\/([^"]+\.css)"/)[1]).replace(
  /url\(\.\/([^)]*)\)/g,
  (_, p) =>
    "url(" +
    uri(
      "assets/" + p,
      p.endsWith(".svg") ? "image/svg+xml" : "font/" + p.split(".").pop(),
    ) +
    ")",
);
html = html
  .replace(
    /<script[^>]+><\/script>/,
    () => '<script type="module">' + script + "</script>",
  )
  .replace(/<link rel="stylesheet"[^>]+>/, () => "<style>" + css + "</style>");
fs.writeFileSync("RollDue.html", html);
const notices = [
  "LICENSE",
  "public/models/face_detection_yunet.txt",
  ...fs.readdirSync("docs/licenses").map((k) => "docs/licenses/" + k),
]
  .map((p) => p + "\n" + fs.readFileSync(p, "utf8"))
  .join("\n\n");
fs.appendFileSync(
  "RollDue.html",
  "\n<!--\n" + notices.replaceAll("--", "- -") + "\n-->",
);
