import { graph, reports, closeCopy, edge } from "./captures.js";
export { countEvidence } from "./captures.js";
// A record is a report of an exposure. Linking it never adds a second exposure.
export function record(w) {
  (w.records ??= []).push({
    id: crypto.randomUUID(),
    wid: w.id,
    kind: "manual",
    at: Date.now(),
    distinct: [],
  });
}
export function reconcile(r, p, same) {
  if (same) {
    r.photo = p.id;
    r.asset = p.id;
    delete r.inactive;
    if (r.kind !== "manual") {
      r.beforeRemoval = !!r.removedCopy;
      delete r.removedCopy;
      r.beforeReceipt = !!r.received;
      r.received = true;
    }
  } else r.distinct = [...new Set([...(r.distinct || []), p.id])];
}
export function unlink(r) {
  r.photo = null;
  delete r.asset;
  delete r.inactive;
  if (r.kind !== "manual") {
    r.received = !!r.beforeReceipt;
    if (r.beforeRemoval) r.removedCopy = true;
    else delete r.removedCopy;
    delete r.beforeRemoval;
    delete r.beforeReceipt;
  }
}
export function detach(e, id, removed = e.photos.find((p) => p.id === id)) {
  for (const w of e.wishes) {
    const rs = reports(e, w),
      { root } = graph(w, rs);
    if (w.pick === id) w.pick = null;
    w.accept = w.accept.filter((x) => x !== id);
    if (w.reject.includes(id))
      w.retired = [...new Set([...(w.retired || []), id])];
    w.reject = w.reject.filter((x) => x !== id);
    if (removed && w.target > 1)
      for (const p of e.photos)
        if (
          id !== p.id &&
          closeCopy(removed, p) &&
          !w.separate?.includes(edge(id, p.id))
        ) {
          w.hints = [...new Set([...(w.hints || []), edge(id, p.id)])];
        }
    for (const r of [...w.records, ...e.requests.filter((r) => r.wid === w.id)])
      if (r.photo === id) {
        const invalid =
          r.inactive || w.retired?.some((k) => root(k) === root(r.id));
        unlink(r);
        if (r.kind !== "manual" && !r.received) {
          r.received = true;
          r.removedCopy = true;
        }
        r.asset = id;
        r.inactive = !!invalid;
      }
  }
}
// Drop an owner or a report without erasing a surviving report's connection
// to a file, or treating the withdrawal as proof of a separate exposure.
export function dropReport(e, w, id) {
  const rs = reports(e, w),
    { root } = graph(w, rs);
  const old = rs.find((r) => r.id === id);
  if (old) {
    const group = rs.filter((r) => r !== old && root(r.id) === root(id));
    for (const r of group) {
      if (!r.photo && !r.asset && old.asset) r.asset = old.asset;
      if (old.inactive) r.inactive = true;
    }
  }
  w.records = w.records.filter((r) => r.id !== id);
  e.requests = e.requests.filter((r) => r.id !== id);
}
export const fileEdge = (k) =>
  typeof k === "string" && /^[a-f0-9]{64}:[a-f0-9]{64}$/.test(k);
export function unlinkDecision(e, w, pair) {
  if (fileEdge(pair)) {
    e.assetLinks = (e.assetLinks || []).filter((k) => k !== pair);
    for (const wish of e.wishes)
      wish.links = (wish.links || []).filter((k) => k !== pair);
  } else w.links = (w.links || []).filter((k) => k !== pair);
}
export function removeFiles(e, ids, reason) {
  const selected = new Set(ids);
  for (let p of e.photos.filter((p) => selected.has(p.id))) {
    for (let w of e.wishes)
      if (reason(w, p)) {
        const rs = reports(e, w),
          { root } = graph(w, rs);
        for (let r of rs) if (root(r.id) === root(p.id)) r.inactive = true;
      }
    detach(e, p.id, p);
    if (e.cover === p.id) e.cover = null;
    e.photos = e.photos.filter((q) => q.id !== p.id);
  }
}
export function composition(
  e,
  p,
  tags,
  extra,
  automatic = [],
  checked = false,
) {
  let removed = p.tags.some((id) => !tags.includes(id));
  if (removed || extra !== p.extra || tags.some((id) => !p.tags.includes(id)))
    for (let w of e.wishes) w.accept = w.accept.filter((id) => id !== p.id);
  p.tags = [...new Set(tags)];
  p.review = true;
  p.extra = !!extra || (removed && !checked);
  p.composition =
    removed && !checked ? "uncertain" : p.extra ? "others" : "confirmed";
  p.assisted = automatic.filter((id) => p.tags.includes(id));
  delete p.guesses;
  delete p.faces;
  delete p.ambiguous;
  delete p.scan;
}
export function withdraw(e, id) {
  for (let p of e.photos) {
    let lost = id ? p.tags.includes(id) : !!p.assisted?.length;
    if (lost) {
      let kept = p.tags.filter((t) =>
        id ? t !== id : !p.assisted.includes(t),
      );
      composition(e, p, kept, true, p.assisted || []);
      p.composition = "uncertain";
    }
    delete p.guesses;
    delete p.faces;
    delete p.ambiguous;
    delete p.scan;
  }
  for (let person of e.people)
    if (!id || person.id === id) {
      person.portrait = null;
      person.second = null;
    }
  if (id) {
    for (let w of e.wishes)
      if (w.need.includes(id) || w.exclude.includes(id)) {
        w.records = [];
        w.manual = 0;
        w.accept = [];
        w.pick = null;
        for (let r of e.requests) if (r.wid === w.id) r.taken = false;
      }
  }
}
export function migrate(e) {
  const legacy = e.schema !== 2;
  if (e.schema > 2) throw Error("Newer event format");
  // Share only explicit physical identity. Approval and rejection are local.
  if (
    e.assetLinks !== undefined &&
    (!Array.isArray(e.assetLinks) || !e.assetLinks.every(fileEdge))
  )
    throw Error("Invalid file identity");
  const shared = new Set(e.assetLinks || []);
  for (const w of e.wishes)
    for (const k of w.links || []) if (fileEdge(k)) shared.add(k);
  e.assetLinks = [...shared];
  for (let w of e.wishes) {
    if (shared.size) w.links = [...new Set([...(w.links || []), ...shared])];
    w.records ??= [];
    for (const r of [
      ...w.records,
      ...e.requests.filter((t) => t.wid === w.id),
    ]) {
      if (r.photo) r.asset = r.photo;
    }
    if (w.retired?.length) {
      let returned = w.retired.filter((id) =>
        e.photos.some((p) => p.id === id),
      );
      w.reject = [...new Set([...w.reject, ...returned])];
      w.retired = w.retired.filter((id) => !returned.includes(id));
    }

    if (
      !Number.isSafeInteger(w.manual ?? 0) ||
      w.manual > 10000 ||
      w.manual < 0
    )
      throw Error("Invalid count");
    for (let n = 0; n < w.manual; n++) record(w);
    w.manual = 0;
  }
  if (legacy) {
    let people = new Set(e.people.map((p) => p.id));
    for (let w of e.wishes) {
      w.reject = [
        ...new Set(w.reject.filter((i) => e.photos.some((p) => p.id === i))),
      ];
      w.accept = [
        ...new Set(w.accept.filter((i) => e.photos.some((p) => p.id === i))),
      ];
      if ([...w.need, ...w.exclude].some((id) => !people.has(id))) {
        w.blockedIdentity = true;
        w.need = w.need.filter((i) => people.has(i));
        w.exclude = w.exclude.filter((i) => people.has(i));
      }
    }
    for (let r of e.requests) if (!people.has(r.owner)) delete r.owner;

    // Old clients discarded opt-out history. An apparently complete tag list isn't proof.
    for (let p of e.photos) {
      if (p.review) {
        p.extra = true;
        p.composition = "uncertain";
      }
      delete p.faces;
      delete p.guesses;
    }
    for (let person of e.people)
      if (person.state === "Not participating") withdraw(e, person.id);
    e.checkComposition = e.photos.some((p) => p.review);
    e.schema = 2;
  }
  return e;
}
export function copyPair(a, b) {
  return [a.id, b.id].sort().join(":");
}
