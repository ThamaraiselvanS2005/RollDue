import http from "node:http";
import fs from "node:fs";
import path from "node:path";
const types = {
  css: "text/css",
  js: "text/javascript",
  html: "text/html",
  webmanifest: "application/manifest+json",
  wasm: "application/wasm",
  png: "image/png",
  ico: "image/x-icon",
  webp: "image/webp",
  svg: "image/svg+xml",
  woff2: "font/woff2",
};
http
  .createServer((req, res) => {
    let url = new URL(req.url, "http://localhost").pathname;
    let p = path.resolve("dist", "." + (url === "/" ? "/index.html" : url));
    if (
      !p.startsWith(path.resolve("dist") + path.sep) ||
      !fs.statSync(p, { throwIfNoEntry: false })?.isFile()
    ) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, {
      "Content-Type":
        types[path.extname(p).slice(1)] || "application/octet-stream",
      "Cache-Control": "no-cache",
      "Content-Security-Policy":
        "default-src 'self'; connect-src 'self' https://media.githubusercontent.com/media/opencv/opencv_zoo/main/models/face_recognition_sface/face_recognition_sface_2021dec.onnx; img-src 'self' blob: data:; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
    });
    fs.createReadStream(p).pipe(res);
  })
  .listen(4173, "127.0.0.1", () =>
    console.log("RollDue • http://127.0.0.1:4173"),
  );
