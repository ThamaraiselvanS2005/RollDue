// Within an event a file digest identifies an asset, a UUID identifies a report.
// A link joins them into one exposure. Edges survive deletion of the local bytes.
export const edge = (a, b) => [a, b].sort().join(":");
export function decide(w, a, b, same) {
  const k = edge(a, b);
  for (const field of ["links", "separate", "hints"])
    w[field] = (w[field] || []).filter((x) => x !== k);
  w[same ? "links" : "separate"].push(k);
}
export function reports(e, w) {
  return [
    ...(w.records || []),
    ...e.requests.filter((r) => r.wid === w.id && r.taken),
  ];
}
export function graph(w, rs) {
  const parent = new Map();
  function root(k) {
    if (!parent.has(k)) parent.set(k, k);
    let a = k;
    while (parent.get(a) !== a) a = parent.get(a);
    parent.set(k, a);
    return a;
  }
  function join(a, b) {
    let x = root(a),
      y = root(b);
    if (x !== y) parent.set(x < y ? y : x, x < y ? x : y);
  }
  for (const r of rs) if (r.photo || r.asset) join(r.id, r.photo || r.asset);
  for (let pair of w.links || []) join(...pair.split(":"));
  return { root, join };
}
export function closeCopy(q, p) {
  if (
    !q.signature ||
    !p.signature ||
    q.signature.length !== p.signature.length ||
    !q.signature.length
  )
    return false;
  let distance = 0;
  for (let i = 0; i < (q.hash || "").length; i++)
    if (q.hash[i] !== p.hash?.[i] && ++distance > 3) return false;
  let max = 0,
    total = 0;
  for (let i = 0; i < q.signature.length; i++) {
    let d = Math.abs(q.signature[i] - p.signature[i]);
    if (d >= 16) return false;
    max = Math.max(d, max);
    total += d;
  }
  return (!distance && max < 7) || total <= 3 * q.signature.length;
}
export function countEvidence(e, w, matches) {
  const rs = reports(e, w),
    remote = rs.filter((r) => r.kind !== "manual" && !r.photo);
  const { root, join } = graph(w, rs);
  const assets = [...new Map(matches.map((p) => [p.id, p])).values()].sort(
    (a, b) => a.id.localeCompare(b.id),
  );
  const denied = new Set([...(w.reject || []), ...(w.retired || [])].map(root));
  const accepted = assets.filter((p) => !denied.has(root(p.id)));
  const linked = new Set(
    rs.filter((r) => r.photo || r.inactive).map((r) => root(r.id)),
  );
  if (rs.length) for (const p of e.photos) linked.add(root(p.id));

  const byCapture = new Map();
  for (let p of accepted)
    if (!byCapture.has(root(p.id))) byCapture.set(root(p.id), p);
  const distinct = [
    ...(w.separate || []).map((k) => k.split(":")),
    ...rs.flatMap((r) => (r.distinct || []).map((k) => [r.id, k])),
  ];
  const different = (a, b) =>
    distinct.some(
      ([x, y]) =>
        (root(x) === root(a) && root(y) === root(b)) ||
        (root(y) === root(a) && root(x) === root(b)),
    );
  const pairs = [],
    conflicts = [],
    questions = [];
  const unlinked = rs.filter(
    (r) =>
      !linked.has(root(r.id)) &&
      !denied.has(root(r.id)) &&
      !byCapture.has(root(r.id)) &&
      !r.inactive,
  );
  // Soft copy links suppress overcounting but never identify a person or delete data.
  function suggest(a, b) {
    if (root(a) === root(b) || different(a, b)) return;
    let x = byCapture.get(root(a)),
      y = byCapture.get(root(b));
    if (x && y) pairs.push([x, y]);
    join(a, b);
    if (x || y) byCapture.set(root(b), y || x);
  }
  for (const pair of [...(w.hints || [])].sort()) suggest(...pair.split(":"));
  if (w.target > 1)
    for (let i = 0; i < accepted.length; i++)
      for (let j = 0; j < i; j++) {
        let p = accepted[i],
          q = accepted[j];
        if (closeCopy(p, q)) suggest(p.id, q.id);
      }
  const files = new Map(accepted.map((p) => [root(p.id), p]));
  const groups = new Map(
    unlinked.filter((r) => !files.has(root(r.id))).map((r) => [root(r.id), r]),
  );
  for (let p of files.values()) {
    let possible = [...groups.values()].filter((r) => !different(r.id, p.id));
    if (possible.length) conflicts.push({ p, possible });
  }

  // A confirmed set needs proof for every pair. Files already form a
  // clique. Search only the reports, intersecting compatible files.
  const reportsLeft = [...groups.values()].sort((a, b) =>
    a.id.localeCompare(b.id),
  );
  const adj = new Map();
  const contradictions = [];
  for (const [x, y] of distinct) {
    const a = root(x),
      b = root(y);
    if (a === b) {
      contradictions.push([x, y]);
      continue;
    }
    for (const [u, v] of [
      [a, b],
      [b, a],
    ]) {
      if (!adj.has(u)) adj.set(u, new Set());
      adj.get(u).add(v);
    }
  }
  const apart = (x, y) => adj.get(root(x.id))?.has(root(y.id));
  // Ask about one unresolved pair at a time, without merging it.
  for (let i = 0; i < reportsLeft.length && !questions.length; i++) {
    const next = reportsLeft
      .slice(i + 1)
      .find((t) => !apart(reportsLeft[i], t));
    if (next) questions.push([reportsLeft[i], next]);
  }
  let count = Math.max(files.size, w.manual || 0);
  function extend(size, remaining, common) {
    count = Math.max(count, size + common.length);
    while (
      size + remaining.length + common.length > count &&
      remaining.length
    ) {
      const r = remaining.pop();
      extend(
        size + 1,
        remaining.filter((t) => apart(r, t)),
        common.filter((t) => apart(r, t)),
      );
    }
  }
  extend(0, reportsLeft, [...files.values()]);
  return {
    count,
    contradictions,
    remote,
    conflicts,
    pairs,
    questions,
    unique: [...files.values()],
    eligible: accepted,
  };
}
