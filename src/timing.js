// Store calendar offsets so moving an event also moves its schedule.
// Legacy events keep local wall time. Inferred days remain editable.
export function dayFor(e, t, offset) {
  if (Number.isInteger(offset)) return offset;
  if (!e.start || !e.end || !t) return 0;
  const days = e.endDay ?? Number(e.end < e.start);
  if (days < 1 || t >= e.start) return 0;
  if (t <= e.end) return 1;
  const minutes = (x) => Number(x.slice(0, 2)) * 60 + Number(x.slice(3, 5));
  return Number(minutes(t) - minutes(e.end) < minutes(e.start) - minutes(t));
}
const formats = new Map(),
  instants = new Map();
function parts(zone, ms) {
  if (!formats.has(zone))
    formats.set(
      zone,
      new Intl.DateTimeFormat("en-GB", {
        timeZone: zone,
        year: "numeric",
        month: "numeric",
        day: "numeric",
        hour: "numeric",
        minute: "numeric",
        second: "numeric",
        hourCycle: "h23",
      }),
    );
  const f = Object.fromEntries(
    formats
      .get(zone)
      .formatToParts(ms)
      .map((x) => [x.type, +x.value]),
  );
  return Date.UTC(f.year, f.month - 1, f.day, f.hour, f.minute, f.second);
}
export function at(e, t, offset) {
  if (!t) return Infinity;
  const n = dayFor(e, t, offset);
  if (!e.zone) {
    const d = new Date(e.date + "T00:00:00");
    d.setDate(d.getDate() + n);
    d.setHours(...t.split(":").map(Number));
    return +d;
  }
  const wall = Date.parse(e.date + "T" + t + "Z") + n * 86400000,
    key = e.zone + "/" + wall;
  if (instants.has(key)) return instants.get(key);
  if (!Number.isFinite(wall)) return NaN;
  // Wall clock offset on either side of a transition. Prefer the first
  // occurrence of repeated times. Advance skipped times across the gap.
  const choices = [-86400000, 86400000].map(
    (delta) => 2 * wall + delta - parts(e.zone, wall + delta),
  );
  const valid = choices.filter((x) => parts(e.zone, x) === wall);
  const value = valid.length ? Math.min(...valid) : Math.max(...choices);
  if (instants.size > 2048) instants.clear();
  instants.set(key, value);
  return value;
}
export function available(e, p, now) {
  return (
    !!p &&
    (["Here", "Leaving soon"].includes(p.state) ||
      (p.state === "Arriving later" && !!p.arrive)) &&
    (!p.arrive || at(e, p.arrive, p.arriveDay) <= now) &&
    at(e, p.leave, p.leaveDay) > now
  );
}
export function estimate(e, w) {
  if (+w.seconds > 0) return Number(w.seconds);
  return (
    (w.kind === "Recreation" || w.ref
      ? 180
      : w.pose || w.kind.includes("pose")
        ? 90
        : w.need.length > 5
          ? 100
          : w.need.length >= 3
            ? 45
            : w.kind === "Walking"
              ? 60
              : 20) + (w.location && w.location !== e.location ? 60 : 0)
  );
}
export function timing(e, w, now, mins) {
  let people = w.need.map((id) => e.people.find((p) => p.id === id));
  let blocked = people.filter((p) => !available(e, p, now));
  let limits = [
    ["Event ends", at(e, e.end, e.endDay)],
    ["Wish deadline", at(e, w.deadline, w.deadlineDay)],
    ...people
      .filter(Boolean)
      .map((p) => [p.name + " leaves", at(e, p.leave, p.leaveDay)]),
  ].sort((a, b) => a[1] - b[1]);
  let [label, due] = limits[0],
    soon = people.find((p) => p?.state === "Leaving soon");
  let budget = Math.min(
    due - now,
    mins ? mins * 60000 : Infinity,
    soon ? 60000 : Infinity,
  );
  let seconds = estimate(e, w),
    fits = budget >= seconds * 1000;
  let constraint =
    due - now <= budget
      ? label
      : soon && budget === 60000
        ? soon.name + " is leaving soon"
        : "Time left";
  let remaining = Math.max(0, Math.floor(budget / 1000));
  let note = blocked.length
    ? "Unavailable · " +
      blocked.map((p) => p?.name || "Removed person").join(", ")
    : w.snooze > now
      ? "Snoozed"
      : budget <= 0
        ? "Time window has ended"
        : !isFinite(budget)
          ? people.length
            ? "Everyone needed is available"
            : "No named participants · check who’s ready"
          : constraint +
            (constraint === "Time left"
              ? " · "
              : constraint.endsWith("soon")
                ? " · aim to finish within "
                : " in ") +
            (remaining < 60
              ? remaining + " sec"
              : Math.ceil(remaining / 60) + " min");
  if (
    !e.zone &&
    e.end < e.start &&
    people.some(
      (p) =>
        p &&
        ["leave", "arrive"].some(
          (k) => p[k] && p[k] > e.end && p[k] < e.start && p[k + "Day"] == null,
        ),
    )
  )
    note += " · Check inferred day";
  return {
    blocked,
    due,
    soon: !!soon,
    budget,
    cost: seconds / 60,
    seconds,
    note,
    fits,
    ready:
      !w.blockedIdentity &&
      e.status === "Active" &&
      !blocked.length &&
      fits &&
      !(w.snooze > now),
  };
}
