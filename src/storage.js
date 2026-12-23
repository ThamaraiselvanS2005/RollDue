import { validate } from "./validate";
import { migrate } from "./evidence";
export { read, wipe, model, save } from "./database";
import { uid } from "./engine";
import { types } from "./ideas";
import { digest } from "./process";
import { unzipSync } from "fflate";
import { streamArchive } from "./largeZip";
export function download(file, name) {
  let a = document.createElement("a");
  a.href = URL.createObjectURL(file);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
export function plan(e) {
  return {
    ...e,
    id: uid(),
    rev: undefined,
    cover: null,
    status: "Active",
    photos: [],
    assetLinks: [],
    requests: [],
    people: e.people.map(({ portrait, second, ...p }) => ({
      ...p,
      state: p.state === "Not participating" ? p.state : "Here",
    })),
    wishes: e.wishes.map((w) => ({
      ...w,
      accept: [],
      reject: [],
      manual: 0,
      records: [],
      separate: [],
      links: [],
      hints: [],
      retired: [],
      requiresReference: !!(w.ref || w.requiresReference),
      skip: false,
      pick: null,
      snooze: 0,
      ref: null,
    })),
  };
}
export function archive(files, name) {
  return streamArchive(files, name, download);
}
export async function backup(e, kind, progress = () => {}, signal) {
  let data = structuredClone(kind === "Plan" ? plan(e) : e),
    files = [],
    full = kind === "Event";
  for (let item of [...data.photos, ...data.wishes, ...data.people]) {
    delete item.guesses;
    delete item.faces;
    delete item.ambiguous;
    delete item.scan;
    if (kind !== "Event" && item.ref) item.requiresReference = true;
    for (let k of ["file", "thumb", "preview", "ref", "portrait", "second"])
      if (item[k]) {
        let key = item.id + "-" + k;
        if (full) files.push([key, item[k]]);
        item[k] = full ? key : null;
      }
  }
  let json = JSON.stringify({
    format: "RollDue/2",
    kind,
    data,
    integrity: full ? "sha256" : undefined,
  });
  if (!full)
    return download(
      new Blob([json], { type: "application/json" }),
      kind + ".json",
    );
  files.push(["event.json", new Blob([json])]);
  if (
    files.length >= 65535 ||
    files.some(([, f]) => f.size > 100 * 1024 ** 2) ||
    files.reduce(
      (n, [name, file]) => n + file.size + 256 + name.length * 2,
      64,
    ) >
      768 * 1024 ** 2
  )
    throw Error(
      "This backup exceeds the restore limit. Export originals separately and back up previews.",
    );
  // Sequential reads bound additional working memory to one entry.
  const hashes = {};
  let done = 0;
  for (const [key, blob] of files) {
    signal?.throwIfAborted();
    progress(++done, files.length);
    hashes[key] = await digest(blob);
  }
  signal?.throwIfAborted();
  progress(0, 0);
  const manifest = new Blob([JSON.stringify(hashes)]);
  if (
    manifest.size +
      files.reduce((n, [k, b]) => n + b.size + 256 + 2 * k.length, 512) >
      768 * 1024 ** 2 ||
    files.length >= 65534
  )
    throw Error("This backup exceeds the restore limit.");
  files.push(["checksums.json", manifest]);
  await archive(files, "RollDue");
}
export async function restore(f) {
  if (f.size > 768 * 1024 ** 2)
    throw Error("Restore is limited to 768 MiB. Use smaller events.");
  let files = f.name.toLowerCase().endsWith(".zip")
    ? unzipSync(new Uint8Array(await f.arrayBuffer()), {
        filter: (x) =>
          x.originalSize <= 100 * 1024 ** 2 &&
          x.originalSize === x.size &&
          x.compression === 0,
      })
    : null;
  if (files?.["checksums.json"]) {
    const hashes = JSON.parse(
      new TextDecoder().decode(files["checksums.json"]),
    );
    const entries = Object.keys(files).filter((k) => k !== "checksums.json");
    if (entries.length !== Object.keys(hashes).length)
      throw Error("Incomplete backup");
    for (const key of entries)
      if ((await digest(new Blob([files[key]]))) !== hashes[key])
        throw Error("Damaged backup");
  }
  let {
    format,
    data: e,
    kind,
    integrity,
  } = JSON.parse(
    files ? new TextDecoder().decode(files["event.json"]) : await f.text(),
  );
  if (
    !["RollDue/1", "RollDue/2"].includes(format) ||
    !types.includes(e.type) ||
    !["Temporary", "Previews", "Complete"].includes(e.mode) ||
    !["Plan", "Metadata", "Event"].includes(kind)
  )
    throw Error("Choose a RollDue backup or plan");
  if (
    integrity !== undefined &&
    (integrity !== "sha256" || !files?.["checksums.json"])
  )
    throw Error("Incomplete backup");
  if (kind === "Event" && !files) throw Error("Missing archive");
  if (
    !Array.isArray(e.saved) ||
    !Array.isArray(e.dismissed) ||
    typeof e.title !== "string" ||
    !Array.isArray(e.photos) ||
    !Array.isArray(e.people) ||
    !Array.isArray(e.wishes) ||
    !Array.isArray(e.requests)
  )
    throw Error("Invalid event");
  for (let obj of [e, ...e.people, ...e.photos, ...e.wishes, ...e.requests]) {
    for (let [k, v] of Object.entries(obj)) {
      if (v === null || ["string", "boolean", "number"].includes(typeof v))
        continue;
      if (
        !Array.isArray(v) ||
        ![
          "saved",
          "assetLinks",
          "dismissed",
          "photos",
          "people",
          "wishes",
          "requests",
          "tags",
          "sources",
          "color",
          "need",
          "exclude",
          "accept",
          "reject",
          "records",
          "separate",
          "signature",
          "assisted",
          "distinct",
          "links",
          "hints",
          "retired",
        ].includes(k)
      )
        throw Error("Invalid field");
      if (
        !["people", "photos", "wishes", "requests", "records"].includes(k) &&
        v.some((n) => typeof n !== "string" && typeof n !== "number")
      )
        throw Error("Invalid list");
    }
  }
  if (e.people.some((p) => typeof p.name !== "string" || !p.name))
    throw Error("Invalid person");
  let ids = new Set();
  for (let item of [...e.photos, ...e.wishes, ...e.people, ...e.requests]) {
    if (!/^[a-f0-9-]{36,64}$/.test(item.id) || ids.has(item.id))
      throw Error("Invalid identifier");
    ids.add(item.id);
    delete item.guesses;
    delete item.faces;
    delete item.ambiguous;
    delete item.scan;
    if (kind !== "Event" && item.ref) item.requiresReference = true;
    for (let k of ["file", "thumb", "preview", "ref", "portrait", "second"])
      if (item[k]) {
        if (kind !== "Event" || item[k] !== item.id + "-" + k)
          throw Error("Invalid media link");
        let bytes = files?.[item.id + "-" + k];
        if (!bytes) throw Error("Incomplete backup");
        item[k] = new Blob([bytes], {
          type: k === "file" ? "application/octet-stream" : "image/jpeg",
        });
        if (k === "file" && (await digest(item[k])) !== item.id)
          throw Error("File integrity check failed");
        let bitmap = await createImageBitmap(item[k]);
        bitmap.close();
      }
  }
  let people = new Set(e.people.map((p) => p.id));
  for (let p of e.photos)
    if (
      !Array.isArray(p.tags) ||
      !Array.isArray(p.sources) ||
      !p.tags.every((t) => people.has(t)) ||
      !Array.isArray(p.color) ||
      typeof p.hash !== "string"
    )
      throw Error("Invalid photo");
  for (let w of e.wishes)
    if (
      !Array.isArray(w.need) ||
      !Array.isArray(w.exclude) ||
      !Array.isArray(w.accept) ||
      !Array.isArray(w.reject) ||
      !Number.isInteger(w.target) ||
      w.target < 1
    )
      throw Error("Invalid wish");
  for (let r of e.requests)
    if (!e.wishes.some((w) => w.id === r.wid)) throw Error("Missing wish");
  if (format === "RollDue/1") {
    delete e.schema;
  } else if (e.schema !== 2) throw Error("Wrong schema");
  migrate(e);
  validate(e);
  return { ...e, id: uid(), rev: undefined };
}
