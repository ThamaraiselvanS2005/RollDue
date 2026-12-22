import { openDB } from "idb";
import { migrate } from "./evidence.js";
const db = openDB("rolldue", 3, {
  upgrade(d, old) {
    if (!old) d.createObjectStore("events");
    if (old < 2) d.createObjectStore("models");
    if (old < 3) d.createObjectStore("media");
  },
  blocking() {
    db.then((d) => d.close());
  },
});
// Blob objects are immutable. Keep their identity across draft edits and undo.
export function draft(x) {
  if (!x || typeof x !== "object" || x instanceof Blob) return x;
  if (Array.isArray(x)) return x.map(draft);
  const result = {};
  for (const [key, val] of Object.entries(x)) {
    if (key === "__proto__") continue;
    result[key] =
      Array.isArray(val) &&
      [
        "signature",
        "color",
        "sources",
        "tags",
        "accept",
        "reject",
        "need",
        "exclude",
      ].includes(key)
        ? val.slice()
        : draft(val);
  }
  return result;
}
const fields = ["thumb", "preview", "file", "portrait", "second", "ref"];
function rows(e) {
  return [...e.photos, ...e.people, ...e.wishes];
}
function paths(e) {
  return rows(e).flatMap((o) =>
    fields.map((k) => o[k]).filter((v) => typeof v === "string"),
  );
}
const token = new WeakMap();
export async function read() {
  const tx = (await db).transaction(["events", "media"]);
  const events = await tx.objectStore("events").getAll();
  await Promise.all(
    events.flatMap((e) =>
      rows(e).flatMap((o) =>
        fields.map(async (k) => {
          if (typeof o[k] !== "string") return;
          let key = o[k],
            file = await tx.objectStore("media").get(key);
          if (!file) {
            e.missingMedia = true;
            if (k === "ref") o.requiresReference = true;
            o[k] = null;
            return;
          }
          token.set(file, key);
          o[k] = file;
        }),
      ),
    ),
  );
  return events.map(migrate);
}
export async function save(e, remove = false) {
  if (e.mode === "Temporary") return;
  const t = (await db).transaction(["events", "media"], "readwrite"),
    store = t.objectStore("events"),
    media = t.objectStore("media");
  try {
    const old = await store.get(e.id);
    if (old?.rev !== e.rev)
      throw Error("Event changed in another tab. Reload before editing.");
    const previous = new Set(old ? paths(old) : []),
      meta = {
        ...e,
        photos: e.photos.map((p) => ({ ...p })),
        people: e.people.map((p) => ({ ...p })),
        wishes: e.wishes.map((w) => ({ ...w })),
      },
      pending = [];
    if (remove) pending.push(store.delete(e.id));
    else {
      for (let row of rows(meta))
        for (let k of fields)
          if (row[k] instanceof Blob) {
            let f = row[k],
              key = e.id + "/" + row.id + "/" + k;
            if (k === "portrait" || k === "second" || k === "ref")
              key +=
                "/" + (token.get(f)?.split("/").pop() || crypto.randomUUID());
            if (token.get(f) !== key || !previous.has(key))
              pending.push(media.put(f, key));
            token.set(f, key);
            previous.delete(key);
            row[k] = key;
          }
      meta.rev = (e.rev || 0) + 1;
      pending.push(store.put(meta, e.id));
    }
    for (let key of previous) pending.push(media.delete(key));
    await Promise.all([...pending, t.done]);
    if (!remove) e.rev = meta.rev;
  } catch (error) {
    try {
      t.abort();
    } catch {}
    await t.done.catch(() => {});
    throw error;
  }
}
export async function wipe() {
  const stores = ["events", "models", "media"],
    t = (await db).transaction(stores, "readwrite");
  await Promise.all([...stores.map((k) => t.objectStore(k).clear()), t.done]);
}
export async function model(f, signal) {
  let d = await db;
  if (signal && f) {
    signal.throwIfAborted();
    const tx = d.transaction("models", "readwrite");
    const abort = () => {
      try {
        tx.abort();
      } catch {}
    };
    signal.addEventListener("abort", abort, { once: true });
    try {
      await Promise.all([tx.store.put(f, "sface"), tx.done]);
    } finally {
      signal.removeEventListener("abort", abort);
    }
    return;
  }
  return f === undefined
    ? d.get("models", "sface")
    : f
      ? d.put("models", f, "sface")
      : d.clear("models");
}
