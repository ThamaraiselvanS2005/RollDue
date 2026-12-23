import { countEvidence, removeFiles } from "./evidence.js";
import { timing } from "./timing.js";
export { at } from "./timing.js";
export const states = [
  "Here",
  "Leaving soon",
  "Arriving later",
  "Away",
  "Already left",
  "Not participating",
];
export const priorities = ["Must have", "Important", "Nice to have"];
export const kinds = [
  "People",
  "Portrait",
  "Pair",
  "Small group",
  "Complete group",
  "Candid",
  "Funny pose",
  "Traditional pose",
  "Walking",
  "Recreation",
  "Location",
  "Activity",
  "Detail",
  "Include photographer",
  "Custom",
];
export const uid = () => crypto.randomUUID();
export const day = () =>
  new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
export const fresh = (title = "New event") => ({
  id: uid(),
  title,
  schema: 2,
  date: day(),
  zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  mode: "Previews",
  type: "College farewell",
  people: [],
  wishes: [],
  photos: [],
  requests: [],
  saved: [],
  dismissed: [],
  status: "Active",
});
export const wish = (title) => ({
  id: uid(),
  title,
  need: [],
  exclude: [],
  kind: "People",
  priority: 1,
  target: 1,
  accept: [],
  reject: [],
  manual: 0,
  records: [],
});
export const tagged = (w, p) => w.need.every((id) => p.tags.includes(id));
export function reason(w, p) {
  if (w.blockedIdentity) return "Update removed participants first";
  if (w.reject.includes(p.id) || w.retired?.includes(p.id))
    return "Rejected for this wish";
  if (!p.review) return "Confirm who appears first";
  if (!tagged(w, p)) return "Missing a required person";
  if (w.exclude.some((id) => p.tags.includes(id)))
    return "Excluded person present";
  if (w.exact && p.tags.length > w.need.length) return "Extra person present";
  if (
    (w.exact || w.exclude.length) &&
    (p.extra !== false || p.composition === "uncertain")
  )
    return "Other or unknown people present";
  if (
    (!w.need.length ||
      !kinds.slice(0, 5).includes(w.kind) ||
      w.location ||
      w.pose ||
      w.ref ||
      w.requiresReference ||
      w.time ||
      w.link ||
      w.instructions) &&
    !w.accept.includes(p.id)
  )
    return "Confirm the moment and details";
  return "";
}
export function coverage(e, w) {
  let matches = [],
    pending = [];
  for (let p of e.photos) {
    let r = reason(w, p);
    if (
      !r &&
      w.need.some(
        (id) =>
          !e.people.some((t) => t.id === id && t.state !== "Not participating"),
      )
    )
      r = "Unavailable identity";
    if (!r) matches.push(p);
    else if (
      (r.startsWith("Confirm the") && w.need.length) ||
      (r.startsWith("Other") && p.composition === "uncertain") ||
      (!p.review &&
        !w.reject.includes(p.id) &&
        w.need.length &&
        w.need.every((i) => p.tags.includes(i) || p.guesses?.includes(i)))
    )
      pending.push(p);
  }
  matches.sort(
    (a, b) =>
      Number(b.id === w.pick) - Number(a.id === w.pick) ||
      Number(!!b.star) - Number(!!a.star) ||
      b.score - a.score,
  );
  let totals = countEvidence(e, w, matches);
  const restricted =
    w.blockedIdentity ||
    w.need.some(
      (i) =>
        !e.people.some((p) => p.id === i && p.state !== "Not participating"),
    );
  if (restricted) totals.count = 0;
  const valid = new Set(totals.eligible);
  matches = matches.filter((p) => valid.has(p));
  let status = w.skip
    ? "Skipped"
    : totals.contradictions.length
      ? "Review"
      : totals.count >= w.target
        ? "Taken"
        : pending.length ||
            totals.questions.length ||
            totals.conflicts.length ||
            totals.pairs.length
          ? "Review"
          : "Wanted";
  return { w, restricted, matches, pending, status, ...totals };
}
// The app replaces an event on each committed change. Only the clock and
// time budget need to be recomputed during countdown ticks.
export function prepareQueue(e) {
  const rows = e.wishes.map((w) => coverage(e, w));
  const open = rows.filter((a) => ["Review", "Wanted"].includes(a.status));
  return {
    done: rows.filter((a) => ["Taken", "Skipped"].includes(a.status)),
    open: open.map((a) => {
      const { w } = a;
      let benefit = open.filter(
        ({ w: v }) =>
          v !== w &&
          v.need.length &&
          v.need.every((i) => w.need.includes(i)) &&
          !v.exclude.some((i) => w.need.includes(i)) &&
          (!v.exact || v.need.length === w.need.length) &&
          v.kind === "People" &&
          !v.location &&
          !v.pose &&
          !v.time &&
          !v.ref &&
          !v.instructions &&
          !v.link,
      ).length;
      return { ...a, benefit };
    }),
  };
}
export function queue(e, now = Date.now(), mins = 0) {
  return rankQueue(e, prepareQueue(e).open, now, mins);
}
export function rankQueue(e, open, now, mins = 0) {
  return open
    .map((a) => ({ ...a, ...timing(e, a.w, now, mins) }))
    .sort(
      (a, b) =>
        b.ready - a.ready ||
        Math.min(a.due, a.soon ? now + 60000 : Infinity) -
          Math.min(b.due, b.soon ? now + 60000 : Infinity) ||
        a.w.priority - b.w.priority ||
        b.benefit - a.benefit ||
        (Math.ceil(mins) === 5 ? b.w.need.length - a.w.need.length : 0) ||
        a.cost - b.cost,
    );
}
export function protect(e, input) {
  const selected = Array.isArray(input) ? input : [input],
    ids = selected.map((p) => p.id);
  const sim = structuredClone(e),
    flags = new Set();
  removeFiles(sim, ids, reason);
  for (let p of selected) {
    if (p.star) flags.add("a favourite");
    if (p.file) flags.add("a saved original");
    if (p.id === e.cover) flags.add("the event cover");
    if (e.requests.some((r) => r.photo === p.id)) flags.add("a collected copy");
    if (
      p.tags.length &&
      !sim.photos.some(
        (q) =>
          q.review &&
          q.tags.length === p.tags.length &&
          p.tags.every((t) => q.tags.includes(t)),
      )
    )
      flags.add("the only photo of this combination");
  }
  e.wishes.forEach((w, i) => {
    const before = coverage(e, w),
      after = coverage(sim, sim.wishes[i]);
    if (before.count > after.count) {
      flags.add(w.title);
      flags.add(
        w.title +
          " will have " +
          after.count +
          " of " +
          w.target +
          " required shots",
      );
    } else if (before.unique.length > after.unique.length)
      flags.add(w.title + " will lose a local match");
    if (ids.includes(w.pick)) flags.add("the chosen shot for " + w.title);
  });
  return [...flags];
}
export function comparable(p, q) {
  if (
    p.review &&
    q.review &&
    (p.tags.length !== q.tags.length ||
      p.tags.some((id) => !q.tags.includes(id)))
  )
    return false;
  if (Math.abs(p.light - q.light) > 38) return false;
  let bits = 0;
  for (let i = 0; i < p.hash.length; i++)
    if (p.hash[i] !== q.hash[i] && ++bits > 11) return false;
  if (!p.signature || !q.signature)
    return (
      bits <= 7 &&
      p.color.reduce((s, v, i) => s + Math.abs(v - q.color[i]), 0) < 480
    );
  let a = 0,
    b = 0,
    c = 0,
    err = 0;
  for (let i = 0; i < p.signature.length; i++) {
    let x = p.signature[i] - p.light,
      y = q.signature[i] - q.light;
    a += x * x;
    b += y * y;
    c += x * y;
    err += Math.abs(x - y);
  }
  if (Math.min(a, b) < 144 * 16) return false;
  let burst =
    p.captured &&
    q.captured &&
    Math.abs(Date.parse(p.captured) - Date.parse(q.captured)) < 3000;
  return c / Math.sqrt(a * b) > (burst ? 0.88 : 0.93) && err / 144 < 19;
}
export function similar(photos) {
  const groups = [];
  for (let p of photos.filter((p) => !p.split)) {
    let g = groups.find(([q]) => comparable(p, q));
    if (g) g.push(p);
    else groups.push([p]);
  }
  return groups.filter((g) => g.length > 1);
}
