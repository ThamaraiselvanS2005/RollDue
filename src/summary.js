// Pure, read-only projections. A receipt describes a handoff, not proof of content.
import { coverage } from "./engine.js";
export const available = (p) => !!(p?.preview || p?.file);
export function receipt(e, r) {
  const p = e.photos.find((p) => p.id === r.photo);
  if (r.photo)
    return !available(p)
      ? "Attachment unavailable · reselect file"
      : "Attached · " +
          (p.file ? "original stored" : "preview only") +
          (p.review ? " · people reviewed" : " · needs review");
  if (r.received)
    return r.removedCopy
      ? "Received · local copy removed"
      : "Received outside RollDue · no file attached";
  return r.requested
    ? "Requested " + new Date(r.requested).toLocaleString()
    : r.taken
      ? "Held by friend"
      : "Waiting";
}
export function duplicate(e, d) {
  const key = (r) =>
    (e.people.find((p) => p.id === r.owner)?.name || r.label || "")
      .trim()
      .toLowerCase();
  return e.requests.some(
    (r) =>
      r.id !== d.id &&
      r.wid === d.wid &&
      key(r) === key(d) &&
      (r.description || "").trim().toLowerCase() ===
        (d.description || "").trim().toLowerCase(),
  );
}
export function inventory(e) {
  const stored = e.photos.filter(available),
    ids = new Set(stored.map((p) => p.id));
  return {
    waiting: e.requests.filter((r) => !r.received).length,
    outside: e.requests.filter((r) => r.received && !r.photo && !r.removedCopy)
      .length,
    removed: e.requests.filter((r) => r.received && r.removedCopy && !r.photo)
      .length,
    attached: new Set(
      e.requests.filter((r) => ids.has(r.photo)).map((r) => r.photo),
    ).size,
    stored: stored.length,
    originals: stored.filter((p) => p.file).length,
    favourites: stored.filter((p) => p.star).length,
  };
}
export function summary(e, rows = e.wishes.map((w) => coverage(e, w))) {
  const open = rows.filter((a) => !["Skipped", "Taken"].includes(a.status));
  return {
    ...inventory(e),
    planned: rows.reduce((n, a) => n + a.w.target, 0),
    taken: rows.reduce(
      (n, a) =>
        n + (a.status === "Skipped" ? 0 : Math.min(a.w.target, a.count)),
      0,
    ),
    completed: rows.filter((a) => a.status === "Taken").length,
    missing: open.length,
    optional: open.filter((a) => a.w.priority === 2).length,
    skipped: rows.filter((a) => a.status === "Skipped").length,
  };
}
