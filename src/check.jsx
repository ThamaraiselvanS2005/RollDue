import { demo } from "./demo";
import { available } from "./timing";
import { Resolve } from "./resolve";
import { record, unlink, dropReport, unlinkDecision } from "./evidence";
import { Inventory } from "./Inventory";
import { duplicate, receipt } from "./summary";
import React from "react";
import { ScanLine, Timer, Lightbulb } from "lucide-react";
import {
  B,
  useApp,
  useForm,
  Field,
  invalid,
  Modal,
  Pick,
  Img,
  find,
  useState,
  names,
  Plus,
  Camera,
  Check,
} from "./ui";
import {
  at,
  uid,
  queue,
  prepareQueue,
  rankQueue,
  coverage,
  priorities,
  states,
} from "./engine";
import { People } from "./plan";
export function ImportBar() {
  let { imports, open } = useApp();
  if (demo) return null;
  return (
    <div className="row">
      <Pick multiple look="primary" action={(files) => imports.run(files)}>
        Add photos
      </Pick>
      <B icon={Camera} onClick={() => open("camera")}>
        Camera
      </B>
      <B icon={ScanLine} onClick={() => open("recognition")}>
        Face review
      </B>
    </div>
  );
}
export function Checkup() {
  let { e, now, open, commit, go } = useApp(),
    [all, A] = useState(false),
    [end, E] = useState(0),
    [mode, M] = useState("Quick check");
  const [, refresh] = useState(0);
  React.useEffect(() => {
    if (!end) return;
    let id = setInterval(() => {
      refresh((v) => v + 1);
      if (Date.now() >= end) clearInterval(id);
    }, 1000);
    return () => clearInterval(id);
  }, [end]);
  now = end ? Date.now() : now;
  const { open: pending, done } = React.useMemo(() => prepareQueue(e), [e]);
  let remaining = Math.max(0, (end - now) / 60000),
    mins = Math.ceil(remaining),
    items = rankQueue(e, pending, now, remaining);
  let ready = items.filter((a) => a.ready),
    shown = all ? items : ready.slice(0, mins === 1 ? 1 : 3);
  let reviewed = e.photos.filter((p) => p.review).length,
    un = e.photos.length - reviewed;
  let rush = items.find(
    (a) =>
      !a.restricted &&
      !a.blocked.length &&
      !a.fits &&
      a.budget > 0 &&
      !(a.w.snooze > now),
  );
  if (e.status !== "Active")
    return (
      <>
        <h2>Event closed</h2>
        <B onClick={() => commit((x) => (x.status = "Active"))}>Reopen event</B>
        <Collect />
      </>
    );
  function timer(n) {
    E(n ? Date.now() + n * 60000 : 0);
    A(false);
  }
  return (
    <>
      <div className="row between">
        <h2>Check Before Leaving</h2>
        <div className="seg">
          {["Quick check", "Smart review"].map((k) => (
            <B key={k} aria-pressed={mode === k} onClick={() => M(k)}>
              {k}
            </B>
          ))}
        </div>
      </div>
      <div
        className={"summaryLine" + (mins === 1 && !all ? " focusMinute" : "")}
      >
        <span>
          <b>{items.length}</b> remaining
        </span>
        <span>
          Review · {items.filter((a) => a.status === "Review").length}
        </span>
        <span
          className={done.some((a) => a.status === "Taken") ? "success" : ""}
        >
          {done.filter((a) => a.status === "Taken").length} taken
        </span>
        <span>{e.requests.filter((r) => !r.received).length} to collect</span>
      </div>
      {mode === "Smart review" && (
        <section className="panel">
          <ImportBar />
          <p>
            {reviewed} reviewed · {un} unchecked
          </p>
          {un > 0 && (
            <B onClick={() => go("Memories", e.id, "Unreviewed")}>
              Review {un} {un === 1 ? "photo" : "photos"}
            </B>
          )}
        </section>
      )}
      <div className="checkTools">
        <details>
          <summary>
            Who’s here? · {e.people.filter((p) => available(e, p, now)).length}
          </summary>
          <People />
        </details>
        <div className="row">
          <Timer size={18} aria-hidden />
          {[1, 5, 10].map((n) => (
            <B key={n} aria-pressed={mins === n} onClick={() => timer(n)}>
              {n} min
            </B>
          ))}
          <B
            title="Custom time"
            onClick={() => {
              let n = Number(prompt("Minutes left"));
              if (n > 0 && Number.isFinite(n)) timer(n);
            }}
          >
            +
          </B>
          {!!end && <B onClick={() => timer(0)}>Exit</B>}
        </div>
      </div>
      {end > 0 && (
        <small role="timer" className="timeLeft">
          {mins
            ? Math.floor(remaining) +
              ":" +
              String(Math.floor(remaining * 60) % 60).padStart(2, "0") +
              " left · Last Minute Mode"
            : "Timer ended · Regular recommendations restored"}
        </small>
      )}
      {rush && !all && (!ready.length || mins !== 1) && (
        <div className="resolve">
          <strong className="urgent">{rush.note}</strong>
          <p>
            “{rush.w.title}” needs about {rush.seconds} seconds.{" "}
            {rush.budget >= 15000
              ? "Try a quick photo together instead."
              : "There may be too little time. Ask a friend for a copy."}
          </p>
          <div className="row">
            {rush.budget >= 15000 && (
              <B icon={Camera} onClick={() => open("camera")}>
                Quick photo
              </B>
            )}
            <B onClick={() => open("camera", { wid: rush.w.id })}>
              Try original anyway
            </B>
          </div>
        </div>
      )}
      {un > 0 && (
        <small className="scope">
          {reviewed} of {e.photos.length} reviewed · Other photos may match
        </small>
      )}
      {shown.map((a, i) => (
        <WishRow key={a.w.id} a={a} live lead={i === 0 && a.ready} />
      ))}
      {!shown.length && (
        <div className="empty">
          {items.length
            ? "No other shot fits right now. Check availability or see all."
            : !e.wishes.length
              ? "What photo would you regret missing?"
              : "No open wishes in this list."}
        </div>
      )}
      <div className="row between space">
        <div className="row">
          <B icon={Plus} onClick={() => open("wish")}>
            Add wish
          </B>
          {mins !== 1 && (
            <B
              icon={Lightbulb}
              onClick={() => open("ideas", { fast: mins > 0 && mins < 10 })}
            >
              Photo ideas
            </B>
          )}
        </div>
        {items.length > 0 && (
          <B look="plain" onClick={() => A(!all)}>
            {all ? "Top picks" : "See all (" + items.length + ")"}
          </B>
        )}
      </div>
      {mode === "Quick check" && (
        <details open={!e.wishes.length}>
          <summary>Review photos · {un} unchecked</summary>
          <ImportBar />
          {!!un && (
            <B onClick={() => go("Memories", e.id, "Unreviewed")}>
              Review unchecked photos
            </B>
          )}
        </details>
      )}
      {e.people
        .filter(
          (p) =>
            p.camera &&
            available(e, p, now) &&
            !e.photos.some((q) => q.review && q.tags.includes(p.id)),
        )
        .map((p) => (
          <p key={p.id}>
            Pass the camera to a friend so {p.name} can join the next shot.
          </p>
        ))}
      {!!done.length && (
        <details>
          <summary>Taken and skipped · {done.length}</summary>
          {done.map((a) => (
            <WishRow key={a.w.id} a={a} />
          ))}
        </details>
      )}
      <Collect />
    </>
  );
}
export function WishRow({ a, index, live, lead }) {
  let { e, open, commit, imports, now, go } = useApp(),
    { w, status, matches, pending, count, remote } = a;
  let change = (fn) => commit((x) => fn(find(x.wishes, w.id), x)),
    done = status === "Taken" || status === "Skipped";
  return (
    <article className={lead ? "spotlight" : ""}>
      <div className="row between">
        <small>
          {priorities[w.priority]} · {w.kind} ·{" "}
          {w.exact ? "Only these people" : "Flexible"}
        </small>
        <strong className={status === "Taken" ? "success" : "progressCount"}>
          {status} · {count}/{w.target}
        </strong>
      </div>
      {lead && (
        <small className="kicker">
          {w.priority === 0 ? "MUST HAVE · TAKE NEXT" : "TAKE NEXT"}
        </small>
      )}
      <h3>{w.title}</h3>
      {w.need.length > 0 && <p>{names(e, w.need)}</p>}
      {a.restricted && (
        <p className="urgent">Edit this wish to update removed participants.</p>
      )}
      {live && (
        <>
          <strong className={a.budget <= 600000 ? "urgent" : ""}>
            {a.note}
          </strong>
          {w.exact &&
            e.photos.some(
              (p) =>
                p.review &&
                w.need.every((i) => p.tags.includes(i)) &&
                p.tags.length > w.need.length,
            ) && (
              <p>
                You have a group photo. You still need one with just{" "}
                {names(e, w.need)}.
              </p>
            )}
          {!a.fits && <p>Allow about {a.seconds} seconds. This may not fit.</p>}
          {a.benefit > 0 && <p>One shot could cover {a.benefit + 1} wishes.</p>}
          {w.need
            .map((id) => find(e.people, id))
            .filter((p) => p?.preference)
            .map((p) => (
              <small key={p.id}>
                {p.name} · {p.preference}
              </small>
            ))}
        </>
      )}
      {count > 0 && (
        <small>
          {a.unique.filter((p) => p.preview || p.file).length} distinct local ·{" "}
          {remote.length} reported by friends
        </small>
      )}
      <Resolve a={a} />
      {[w.pose, w.location, w.time, w.instructions, w.notes]
        .filter(Boolean)
        .join(" · ")}
      {w.ref && <Img file={w.ref} className="reference" alt="Pose reference" />}
      {w.link && <p>{w.link}</p>}
      {!done && !a.restricted && (
        <div className="row space">
          {!a.blocked?.length && (
            <B
              icon={Camera}
              look={lead ? "primary" : ""}
              onClick={() => open("camera", { wid: w.id })}
            >
              Take photo
            </B>
          )}
          <B icon={Check} onClick={() => change((t) => record(t))}>
            Already taken
          </B>
          <B
            look="plain"
            onClick={() => open("request", { wid: w.id, taken: true })}
          >
            Taken on another phone
          </B>
        </div>
      )}
      {remote
        .filter((r) => !r.inactive)
        .map((r) => (
          <small key={r.id}>
            Taken by {owner(e, r)} ·{" "}
            {r.received ? receipt(e, r) : "Awaiting collection"}
          </small>
        ))}
      {matches.length > 0 && (
        <small>
          {matches.length === 1
            ? "Only eligible file"
            : w.pick === matches[0].id
              ? "Your chosen shot"
              : matches[0].star
                ? "Your favourite matches this wish"
                : "Suggested for detail and exposure"}
          {matches[0].quality ? " · " + matches[0].quality : ""}
        </small>
      )}
      {matches.length + pending.length > 0 && (
        <div className="row space">
          {[...matches, ...pending].map((p, i) => (
            <B key={p.id} onClick={() => open("view", { id: p.id, wid: w.id })}>
              <Img file={p.thumb} />
              {pending.includes(p)
                ? "Confirm details"
                : i === 0
                  ? matches.length === 1
                    ? "Only match"
                    : w.pick === p.id
                      ? "Your pick"
                      : p.star
                        ? "Favourite"
                        : "Best detail & exposure"
                  : "Matched"}
            </B>
          ))}
        </div>
      )}
      <details>
        <summary>
          {!matches.length && !done
            ? "No confirmed match in " +
              e.photos.filter((q) => q.review).length +
              " reviewed · Options"
            : "Evidence and options"}
        </summary>
        <div className="row">
          <Pick action={(f) => imports.run([f], { wid: w.id })}>
            Add existing photo
          </Pick>
          <B onClick={() => go("Memories", e.id, "wish-" + w.id)}>
            Browse evidence
          </B>
          <B onClick={() => open("wish", { id: w.id })}>Edit wish</B>
          {!done && (
            <>
              <B onClick={() => open("request", { wid: w.id })}>Ask a friend</B>
              <B onClick={() => change((t) => (t.snooze = now + 300000))}>
                Remind in 5 min
              </B>
              <B onClick={() => change((t) => (t.skip = true))}>Skip</B>
            </>
          )}
          {done && (
            <B
              onClick={() => {
                if (
                  status === "Taken" &&
                  !confirm(
                    "Clear manual counts, unlink requests and reject current matches for this wish?",
                  )
                )
                  return;
                change((t, x) => {
                  t.skip = false;
                  if (status === "Taken") {
                    t.manual = 0;
                    t.records = [];
                    t.pick = null;
                    t.links = [];
                    t.reject.push(...matches.map((p) => p.id));
                    x.requests.forEach((r) => {
                      if (r.wid === w.id) {
                        if (r.photo) unlink(r);
                        r.taken = false;
                      }
                    });
                  }
                });
              }}
            >
              Reopen
            </B>
          )}
          {(w.links || []).map((pair, i) => (
            <B
              key={pair}
              onClick={() => change((t, x) => unlinkDecision(x, t, pair))}
            >
              Undo same-photo link {i + 1}
            </B>
          ))}
          {w.records?.map((r) => (
            <B
              key={r.id}
              onClick={() => change((t, x) => dropReport(x, t, r.id))}
            >
              Remove {r.photo ? "linked" : "manual"} record ·{" "}
              {new Date(r.at).toLocaleTimeString()}
            </B>
          ))}
          <B
            onClick={() =>
              change((t, x) =>
                x.wishes.push({
                  ...t,
                  id: uid(),
                  manual: 0,
                  records: [],
                  separate: [],
                  skip: false,
                  accept: [],
                  reject: [],
                  links: [],
                  retired: [],
                  hints: [],
                  pick: null,
                  title: t.title + " copy",
                }),
              )
            }
          >
            Duplicate
          </B>
          {index > 0 && (
            <B
              onClick={() =>
                change((t, x) => {
                  x.wishes.splice(index, 1);
                  x.wishes.splice(index - 1, 0, t);
                })
              }
            >
              Move up
            </B>
          )}
        </div>
      </details>
    </article>
  );
}
const owner = (e, r) => find(e.people, r.owner)?.name || r.label || "a friend";
export function Request() {
  let { e, m, commit, close, notify } = useApp(),
    [d, set, fields] = useForm(
      find(e.requests, m.id) || { id: uid(), wid: m.wid, taken: !!m.taken },
    );
  return (
    <Modal title={d.taken ? "Taken on another phone" : "Ask a friend"}>
      <h3>{find(e.wishes, d.wid)?.title}</h3>
      <Field
        label="Who has it?"
        value={find(e.people, d.owner)?.name || "Other"}
        options={["Other", ...e.people.map((p) => p.name)]}
        set={(v) => set("owner", e.people.find((p) => p.name === v)?.id)}
      />
      {!d.owner && fields([["label", "Friend’s name"]])}
      {fields([["description", "Short description for sharing"]])}
      <B
        look="primary"
        onClick={async () => {
          if (!d.owner && !d.label?.trim())
            return invalid(
              "Friend’s name",
              "Enter a friend’s name or select a person.",
            );
          if (
            await commit((x) => {
              if (duplicate(x, d))
                throw Error(
                  "Already tracked. Edit the existing request or use a different description for another copy.",
                );
              if (m.id) Object.assign(find(x.requests, d.id), d);
              else x.requests.push(d);
            })
          )
            close();
        }}
      >
        Save request
      </B>
    </Modal>
  );
}
export function Collect() {
  let { e, open, imports, commit, notify, go } = useApp();
  return (
    <>
      <h2 id="collection">Photos to collect</h2>
      {!e.requests.length && (
        <p>Use “Taken on another phone” on a wish to track a friend’s copy.</p>
      )}
      <Inventory event={e} />{" "}
      {e.requests.map((r) => {
        let w = find(e.wishes, r.wid),
          msg =
            "Hey " +
            owner(e, r) +
            ", could you send me the photo of " +
            (r.description || w.title) +
            " from " +
            e.title +
            "? Thanks!";
        let change = (f) => commit((x) => f(find(x.requests, r.id), x));
        return (
          <article key={r.id}>
            <small className={r.received ? "success" : ""}>
              {owner(e, r)} · {receipt(e, r)}
            </small>
            <h3>{w.title}</h3>
            {!r.received && (
              <>
                <p>{msg}</p>
                <div className="row">
                  <B
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(msg);
                        notify("Copied");
                      } catch {
                        notify("Select the message and copy manually.");
                      }
                    }}
                  >
                    Copy message
                  </B>
                  {navigator.share && (
                    <B
                      onClick={() =>
                        navigator
                          .share({ text: msg })
                          .catch(() => notify("Share closed"))
                      }
                    >
                      Share
                    </B>
                  )}
                  <B onClick={() => change((t) => (t.requested = Date.now()))}>
                    Mark requested
                  </B>
                  <B onClick={() => change((t) => (t.received = true))}>
                    Mark received outside RollDue
                  </B>
                </div>
              </>
            )}
            <div className="row">
              {r.photo ? (
                <>
                  <B onClick={() => open("view", { id: r.photo, wid: w.id })}>
                    View copy
                  </B>
                  <B
                    onClick={() =>
                      change((t, x) => {
                        let w = find(x.wishes, t.wid);
                        if (
                          ![...w.records, ...x.requests].some(
                            (r) =>
                              r !== t && r.wid === w.id && r.photo === t.photo,
                          ) &&
                          !w.reject.includes(t.photo)
                        )
                          w.reject.push(t.photo);
                        w.accept = w.accept.filter((id) => id !== t.photo);
                        unlink(t);
                      })
                    }
                  >
                    Wrong attachment
                  </B>
                </>
              ) : (
                <>
                  <Pick
                    action={(f) => imports.run([f], { rid: r.id, wid: w.id })}
                  >
                    Attach received photo
                  </Pick>
                  <B onClick={() => go("Memories", e.id, "request-" + r.id)}>
                    Use gallery
                  </B>
                </>
              )}
              {!r.photo && r.received && (
                <B
                  onClick={() =>
                    change((t) => {
                      t.received = false;
                      delete t.removedCopy;
                    })
                  }
                >
                  Reopen request
                </B>
              )}
              {!r.photo &&
                coverage(e, w)
                  .matches.filter((p) => !r.distinct?.includes(p.id))
                  .slice(0, 2)
                  .map((p) => (
                    <B
                      key={p.id}
                      onClick={() =>
                        open("view", { id: p.id, wid: w.id, rid: r.id })
                      }
                    >
                      <Img file={p.thumb} />
                      Possible copy
                    </B>
                  ))}
              <B onClick={() => open("request", { id: r.id })}>Edit</B>
              <B
                onClick={() =>
                  change((t, x) => dropReport(x, find(x.wishes, t.wid), t.id))
                }
              >
                Remove request
              </B>
            </div>
          </article>
        );
      })}
      {e.status !== "Active" && (
        <>
          <h2>Memory recovery</h2>
          {queue(e).map(({ w }) => (
            <B
              key={w.id}
              look="wide"
              onClick={() => open("request", { wid: w.id })}
            >
              Ask about {w.title}
            </B>
          ))}
        </>
      )}
    </>
  );
}
