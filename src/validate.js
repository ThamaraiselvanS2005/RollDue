import { states, kinds } from "./engine.js";
const fail = () => {
  throw Error("Invalid event relationships");
};
const ids = (list, set) =>
  Array.isArray(list) &&
  new Set(list).size === list.length &&
  list.every((id) => set.has(id));
export function validate(e) {
  if (e.zone != null) {
    if (typeof e.zone !== "string") fail();
    new Intl.DateTimeFormat("en", { timeZone: e.zone });
  }
  for (const row of [e, ...e.people, ...e.wishes])
    for (const key of ["end", "leave", "arrive", "deadline"]) {
      const offset = row[key + "Day"];
      if (
        offset != null &&
        (!Number.isInteger(offset) || Math.abs(offset) > 3650000)
      )
        fail();
      if (row[key] && !/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(row[key]))
        fail();
    }
  const people = new Set(e.people.map((p) => p.id)),
    photos = new Set(e.photos.map((p) => p.id)),
    wishes = new Set(e.wishes.map((w) => w.id));
  let known = new Set([
    ...people,
    ...photos,
    ...wishes,
    ...e.requests.map((r) => r.id),
  ]);
  if (
    !["Active", "Completed", "Archived"].includes(e.status) ||
    typeof e.date !== "string" ||
    !Number.isFinite(Date.parse(e.date))
  )
    fail();
  if (e.cover && !photos.has(e.cover)) fail();
  for (let p of e.people) if (!states.includes(p.state)) fail();
  for (let p of e.photos) {
    if (
      !/^[a-f0-9]{64}$/.test(p.id) ||
      !ids(p.tags, people) ||
      (p.assisted && !ids(p.assisted, new Set(p.tags))) ||
      (p.review !== undefined && typeof p.review !== "boolean") ||
      (p.extra !== undefined && typeof p.extra !== "boolean") ||
      !p.sources.every((s) => typeof s === "string") ||
      (p.signature && !Array.isArray(p.signature))
    )
      fail();
    if (
      p.tags.some(
        (id) => e.people.find((u) => u.id === id).state === "Not participating",
      )
    )
      fail();
    if (p.composition === "uncertain") p.extra = true;
  }
  function check(r) {
    if (
      !wishes.has(r.wid) ||
      (r.photo && !photos.has(r.photo)) ||
      (r.owner && !people.has(r.owner)) ||
      !Array.isArray(r.distinct || []) ||
      (r.distinct || []).some((id) => !/^[a-f0-9]{64}$/.test(id)) ||
      (r.asset && !/^[a-f0-9]{64}$/.test(r.asset)) ||
      (r.photo && r.asset && r.asset !== r.photo) ||
      (r.taken !== undefined && typeof r.taken !== "boolean")
    )
      fail();
  }
  for (let r of e.requests) {
    check(r);
    if (
      (r.label != null && typeof r.label !== "string") ||
      (r.description != null && typeof r.description !== "string") ||
      ["removedCopy", "beforeRemoval", "received", "beforeReceipt"].some(
        (k) => r[k] != null && typeof r[k] !== "boolean",
      )
    )
      fail();
  }
  for (let w of e.wishes) {
    if (
      typeof w.title !== "string" ||
      !kinds.includes(w.kind) ||
      ![0, 1, 2].includes(w.priority) ||
      !Array.isArray(w.records) ||
      w.manual !== 0 ||
      !ids(w.accept, photos) ||
      !ids(w.reject, photos) ||
      (w.pick && !photos.has(w.pick)) ||
      [w.links, w.separate, w.hints].some(
        (arr) =>
          arr !== undefined &&
          (!Array.isArray(arr) ||
            !arr.every(
              (k) =>
                typeof k === "string" &&
                k.split(":").length === 2 &&
                k
                  .split(":")
                  .every((v) => /^(?:[a-f0-9]{64}|[-a-f0-9]{36})$/.test(v)),
            )),
      ) ||
      (w.retired &&
        (!Array.isArray(w.retired) ||
          w.retired.some((id) => !/^[a-f0-9]{64}$/.test(id))))
    )
      fail();
    if (
      !ids(w.need, people) ||
      !ids(w.exclude, people) ||
      w.need.some((i) => w.exclude.includes(i))
    )
      fail();
    for (let r of w.records) {
      if (
        r.kind !== "manual" ||
        !/^[-a-f0-9]{36}$/.test(r.id) ||
        r.wid !== w.id ||
        known.has(r.id)
      )
        fail();
      known.add(r.id);
      check(r);
    }
  }
}
