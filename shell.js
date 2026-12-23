import fs from "node:fs";
import { randomUUID } from "node:crypto";
const urls = [
  "./",
  ...fs
    .readdirSync("dist", { recursive: true })
    .filter((x) => fs.statSync("dist/" + x).isFile() && x !== "sw.js" && x !== "_headers")
    .map((x) => "./" + x.replaceAll("\\", "/")),
];
fs.writeFileSync(
  "dist/sw.js",
  `
const key='rd-marigold-'+ '${randomUUID()}', assets=${JSON.stringify(urls)}.map(s=>new URL(s,self.registration.scope).href)
self.oninstall=e=>e.waitUntil(caches.open(key).then(c=>c.addAll(assets.map(url=>new Request(url,{cache:"reload",credentials:"same-origin"})))))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('rd-')&&k!==key).map(k=>caches.delete(k)))).then(()=>clients.claim()))
self.onfetch=e=>{if(e.request.method==='GET'&&assets.includes(e.request.url))e.respondWith(caches.open(key).then(c=>c.match(e.request)).then(r=>r||fetch(e.request)))}
`,
);
