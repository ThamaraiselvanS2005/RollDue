import fs from "node:fs";
import { randomUUID } from "node:crypto";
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
fs.writeFileSync(
  "dist/sw.js",
  `
const prefix='rd-marigold-'+self.registration.scope+'|', key=prefix+ '${randomUUID()}', assets=${JSON.stringify(urls)}.map(s=>new URL(s,self.registration.scope).href)
self.oninstall=e=>e.waitUntil(caches.open(key).then(c=>c.addAll(assets.map(url=>new Request(url,{cache:"reload",credentials:"same-origin"})))))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==key).map(k=>caches.delete(k)))).then(()=>clients.claim()))
self.onfetch=e=>{const url=e.request.mode==="navigate"&&e.request.url===self.registration.scope+"?demo=1"?self.registration.scope:e.request.url;if(e.request.method==="GET"&&assets.includes(url))e.respondWith(caches.open(key).then(c=>c.match(url)).then(r=>r||fetch(e.request)))}
`,
);
