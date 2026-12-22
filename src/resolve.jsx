import { decide } from "./captures";
import React from "react";
import { B, Img, useApp, find } from "./ui";
import { reconcile } from "./evidence";
export function Resolve({ a, photo }) {
  const { e, commit, open } = useApp();
  const { w, conflicts, pairs } = a;
  const apply = (fn) => commit((x) => fn(find(x.wishes, w.id), x));
  return (
    <>
      {a.contradictions.length > 0 && (
        <div className="resolve">
          <strong>Conflicting photo decisions</strong>
          <p>
            These reports are linked but also marked different. Undo the link or
            keep them together.
          </p>
          <B
            onClick={() =>
              apply((t, x) => {
                for (const [u, v] of a.contradictions) {
                  t.separate = (t.separate || []).filter(
                    (k) => k !== [u, v].sort().join(":"),
                  );
                  for (const r of [
                    ...t.records,
                    ...x.requests.filter((r) => r.wid === t.id),
                  ])
                    if (r.id === u)
                      r.distinct = r.distinct?.filter((k) => k !== v);
                }
              })
            }
          >
            Keep as one photo
          </B>
        </div>
      )}
      {!photo &&
        a.questions.map(([r, s]) => (
          <div className="resolve" key={s.id}>
            <strong>Is this the photo already recorded?</strong>
            <p>
              {[r, s]
                .map((t) =>
                  t.kind === "manual"
                    ? "Manual report"
                    : find(e.people, t.owner)?.name || t.label || "Friend",
                )
                .join(" and ")}{" "}
              · confirm whether these are different
            </p>
            <div className="row">
              {!w.reviewLater && (
                <>
                  <B onClick={() => apply((t) => decide(t, r.id, s.id, true))}>
                    Yes, the same photo
                  </B>
                  <B onClick={() => apply((t) => decide(t, r.id, s.id, false))}>
                    No, another photo
                  </B>
                </>
              )}
              <B onClick={() => apply((t) => (t.reviewLater = !t.reviewLater))}>
                {w.reviewLater ? "Review now" : "I’m not sure"}
              </B>
            </div>
          </div>
        ))}
      {conflicts
        .filter((c) => !photo || c.p === photo)
        .map(({ p, possible }) => (
          <div key={p.id} className="resolve">
            <strong>This photo may already be counted</strong>
            {a.contradictions.length > 0 && (
              <div className="resolve">
                <strong>Conflicting photo decisions</strong>
                <p>
                  These reports are linked but also marked different. Undo the
                  link or keep them together.
                </p>
                <B
                  onClick={() =>
                    apply((t, x) => {
                      for (const [u, v] of a.contradictions) {
                        t.separate = (t.separate || []).filter(
                          (k) => k !== [u, v].sort().join(":"),
                        );
                        for (const r of [
                          ...t.records,
                          ...x.requests.filter((r) => r.wid === t.id),
                        ])
                          if (r.id === u)
                            r.distinct = r.distinct?.filter((k) => k !== v);
                      }
                    })
                  }
                >
                  Keep as one photo
                </B>
              </div>
            )}
            {!photo && (
              <B onClick={() => open("view", { id: p.id, wid: w.id })}>
                <Img file={p.thumb} />
                Review photo
              </B>
            )}
            {possible.map((r) => {
              const manual = r.kind === "manual";
              const resolve = (same) =>
                apply((t, x) =>
                  reconcile(
                    find(manual ? t.records : x.requests, r.id),
                    p,
                    same,
                  ),
                );
              return (
                <div key={r.id}>
                  <p>
                    {manual
                      ? "Manually recorded" +
                        (r.at ? " · " + new Date(r.at).toLocaleString() : "")
                      : "Held by " +
                        (find(e.people, r.owner)?.name ||
                          r.label ||
                          "a friend")}
                  </p>
                  <div className="row">
                    <B onClick={() => resolve(true)}>
                      {manual ? "Same photo" : "Link received copy"}
                    </B>
                    <B onClick={() => resolve(false)}>Another photo</B>
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      {pairs
        .filter(([x, y]) => !photo || photo === x || photo === y)
        .map(([x, y]) => (
          <div key={y.id} className="resolve">
            <strong>Possible resized copy · counted once</strong>
            <B onClick={() => apply((t) => decide(t, x.id, y.id, true))}>
              Same photo
            </B>
            <div className="compare">
              <Img file={x.preview} />
              <Img file={y.preview} />
            </div>
            <B onClick={() => apply((t) => decide(t, x.id, y.id, false))}>
              These are different shots
            </B>
          </div>
        ))}
    </>
  );
}
