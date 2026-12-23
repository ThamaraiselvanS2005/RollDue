import { decide, edge, graph, reports } from "./captures";
import { Resolve } from "./resolve";
import {
  composition,
  removeFiles,
  reconcile,
  unlinkDecision,
} from "./evidence";
import { Logo } from "./branding";
import React from "react";
import {
  B,
  Field,
  Img,
  Modal,
  Pick,
  Tags,
  Tick,
  find,
  names,
  toggle,
  useApp,
  useEffect,
  useRef,
  useState,
  Heart,
  ChevronLeft,
  ChevronRight,
  Camera,
} from "./ui";
import { summary } from "./summary";
import { similar, reason, protect, coverage } from "./engine";
import { Collect, ImportBar } from "./check";
import { archive, backup, download } from "./storage";
export function Gallery() {
  let { e, go, route, open, commit, imports } = useApp(),
    s = route.section || "",
    rid = s.startsWith("request-") ? s.slice(8) : null,
    wid =
      find(e.requests, rid)?.wid || (s.startsWith("wish-") ? s.slice(5) : null);
  useEffect(() => {
    if (s === "collect")
      document.getElementById("collection")?.scrollIntoView();
    if (s === "add") document.querySelector("main input[multiple]")?.click();
  }, [s]);
  let [q, Q] = useState(""),
    [f, F] = useState(
      ["Favourites", "Unreviewed"].includes(s) ? s : "All photos",
    ),
    [tags, T] = useState([]),
    [exact, X] = useState(false),
    [sort, S] = useState("Newest"),
    [sel, L] = useState([]),
    [bulk, Bulk] = useState([]),
    [byWish, W] = useState(""),
    [multi, M] = useState(false),
    [limit, N] = useState(48);
  const [filterOpen, filterSet] = useState(false);
  let groups = React.useMemo(
      () => (f === "Similar" ? similar(e.photos) : []),
      [e.photos, f],
    ),
    related = new Set(groups.flat()),
    a = React.useMemo(() => e.wishes.map((w) => coverage(e, w)), [e]),
    done = a.filter((v) => v.status === "Taken");
  const stats = React.useMemo(() => summary(e, a), [e, a]);
  const { backupNote } = useApp();
  let best = new Set(done.map((v) => v.matches[0]).filter(Boolean));
  let list = e.photos.filter(
    (p) =>
      (!byWish || a.find((v) => v.w.id === byWish)?.matches.includes(p)) &&
      (!q ||
        [
          p.name,
          p.album,
          ...p.sources,
          names(e, p.tags),
          ...a.filter((v) => v.matches.includes(p)).map((v) => v.w.title),
          ...e.requests
            .filter((r) => r.photo === p.id)
            .map((r) => find(e.people, r.owner)?.name || r.label),
        ]
          .join(" ")
          .toLowerCase()
          .includes(q.toLowerCase())) &&
      tags.every((i) => p.tags.includes(i)) &&
      (!exact ||
        (p.review &&
          !p.extra &&
          (!tags.length || tags.length === p.tags.length))) &&
      (f === "All photos" ||
        (f === "Unreviewed" && !p.review) ||
        (f === "Reviewed" && p.review) ||
        (f === "Untagged" && !p.tags.length) ||
        (f === "Favourites" && p.star) ||
        (f === "Similar" && related.has(p)) ||
        (f === "Best shots" && best.has(p)) ||
        (f === "Originals" && p.file) ||
        (f === "Received" && e.requests.some((r) => r.photo === p.id)) ||
        (f === "Needs reselection" && !p.file)),
  );
  list.sort((a, b) =>
    sort === "Newest"
      ? b.added - a.added
      : sort === "Oldest"
        ? a.added - b.added
        : sort === "Capture time"
          ? (a.captured || "z").localeCompare(b.captured || "z")
          : b.score - a.score,
  );
  let chosen = e.photos.filter((p) => sel.includes(p.id));
  return (
    <div
      className="memoryBody"
      onDragOver={(ev) => ev.preventDefault()}
      onDrop={(ev) => {
        ev.preventDefault();
        imports.run([...ev.dataTransfer.files]);
      }}
    >
      <div className="row between galleryTitle">
        <h2>Gallery · {list.length}</h2>
        <div className="row">
          <B
            onClick={() => {
              M(!multi);
              L([]);
            }}
          >
            {multi ? "Cancel selection" : "Select"}
          </B>
          <B onClick={() => open("export", { ids: sel })}>
            Export {sel.length || ""}
          </B>
        </div>
      </div>
      <div className="galleryActions">
        <ImportBar />
      </div>
      <div className="row shelf">
        <B
          aria-pressed={f === "All photos" && !byWish && !tags.length && !q}
          onClick={() => {
            F("All photos");
            T([]);
            Q("");
            W("");
            X(false);
          }}
        >
          All
        </B>
        <B
          aria-pressed={f === "Favourites"}
          onClick={() => F(f === "Favourites" ? "All photos" : "Favourites")}
        >
          Favourites
        </B>
        <B aria-expanded={filterOpen} onClick={() => filterSet(!filterOpen)}>
          Search & filter
        </B>
      </div>
      {filterOpen && (
        <section className="galleryFilters">
          {" "}
          <div className="row">
            <Field label="Search photos, albums or names" value={q} set={Q} />
            <Field
              label="Filter"
              options={[
                "All photos",
                "Unreviewed",
                "Reviewed",
                "Untagged",
                "Favourites",
                "Similar",
                "Best shots",
                "Originals",
                "Received",
                "Needs reselection",
              ]}
              value={f}
              set={F}
            />
            <Field
              label="Sort"
              options={[
                "Newest",
                "Oldest",
                "Capture time",
                "Detail & exposure",
              ]}
              value={sort}
              set={S}
            />
          </div>
          <details>
            <summary>Filter by people or group</summary>
            <label>
              Matching wish
              <select onChange={(ev) => W(ev.target.value)} value={byWish}>
                <option value="">All wishes</option>
                {e.wishes.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.title}
                  </option>
                ))}
              </select>
            </label>
            <Tags value={tags} set={T} people={e.people} />
            {[...new Set(e.people.map((p) => p.group).filter(Boolean))].map(
              (g) => (
                <B
                  key={g}
                  onClick={() =>
                    T(e.people.filter((p) => p.group === g).map((p) => p.id))
                  }
                >
                  {g}
                </B>
              ),
            )}
            <Tick value={exact} set={X}>
              Only these people · no extras
            </Tick>
          </details>
        </section>
      )}
      {!filterOpen &&
        (f !== "All photos" || q || tags.length > 0 || byWish || exact) && (
          <small>
            Filtered · {f} · {list.length} shown · Choose All to reset
          </small>
        )}
      <div className="galleryInfo">
        {" "}
        {e.checkComposition &&
          e.photos.some((p) => p.composition === "uncertain") && (
            <p>
              Some older photos need an extra-person check before exact wishes
              can count.
            </p>
          )}
        {e.photos.some((p) => !p.review) && (
          <B
            look="plain"
            onClick={() => {
              let ids = e.photos.filter((p) => !p.review).map((p) => p.id);
              open("view", { id: ids[0], order: ids });
            }}
          >
            Continue review · {e.photos.filter((p) => !p.review).length} left →
          </B>
        )}
        {e.status !== "Active" && (
          <B onClick={() => commit((x) => (x.status = "Active"))}>
            Reopen event
          </B>
        )}
      </div>{" "}
      {wid && (
        <p>
          Choose evidence for {find(e.wishes, wid)?.title}.{" "}
          <B onClick={() => go("Memories")}>Exit selection</B>
        </p>
      )}
      {multi && (
        <div className="row">
          {!!chosen.length && (
            <B
              look="danger"
              disabled={imports.busy}
              onClick={async () => {
                const flags = protect(e, chosen);
                if (
                  !confirm(
                    (flags.length
                      ? "Only Copy warning · " + flags.join(". ") + ". "
                      : "") +
                      "Remove " +
                      chosen.length +
                      " from the event? Device originals are untouched.",
                  )
                )
                  return;
                if (
                  await commit((x) =>
                    removeFiles(
                      x,
                      chosen.map((p) => p.id),
                      reason,
                    ),
                  )
                ) {
                  L([]);
                  M(false);
                }
              }}
            >
              Remove selected
            </B>
          )}
          <B onClick={() => L(list.map((p) => p.id))}>Select all results</B>
          <strong>{chosen.length} selected</strong>
          {chosen.length > 0 && e.people.length > 0 && (
            <details>
              <summary>Add people to selected photos</summary>
              <Tags value={bulk} set={Bulk} people={e.people} />
              <p>
                Confirm these people appear in every selected photo. Other
                people will stay uncertain.
              </p>
              <B
                disabled={!bulk.length}
                onClick={async () => {
                  if (
                    await commit((x) => {
                      for (let p of x.photos)
                        if (sel.includes(p.id))
                          composition(
                            x,
                            p,
                            [...p.tags, ...bulk],
                            true,
                            p.assisted,
                          );
                    })
                  ) {
                    Bulk([]);
                    M(false);
                    L([]);
                  }
                }}
              >
                Apply to {chosen.length} photos
              </B>
            </details>
          )}
          <B
            onClick={() => {
              let name = prompt("Album name");
              if (name != null)
                commit((x) =>
                  x.photos.forEach((p) => {
                    if (sel.includes(p.id)) p.album = name;
                  }),
                );
            }}
          >
            Set album
          </B>
          <B
            onClick={() =>
              commit((x) =>
                x.photos.forEach((p) => {
                  if (sel.includes(p.id)) p.star = true;
                }),
              )
            }
          >
            Favourite
          </B>
        </div>
      )}
      {f === "Similar" && groups.length > 0 && (
        <small>
          Compare before deciding. Similar frames are suggestions only. Separate
          changes this gallery. Use capture records inside a photo to correct
          wish counts.
        </small>
      )}
      {f === "Similar" &&
        !multi &&
        groups
          .map((g) => g.filter((p) => list.includes(p)))
          .filter((g) => g.length)
          .map((g) => (
            <article key={g[0].id}>
              <p>Similar frames · compare before choosing</p>
              <div className="grid">
                {g.map((p) => (
                  <div key={p.id}>
                    <B
                      look="tile"
                      onClick={() =>
                        open("view", {
                          id: p.id,
                          stack: g.map((i) => i.id),
                          order: g.map((i) => i.id),
                        })
                      }
                    >
                      <Img file={p.thumb} alt={p.name} />
                    </B>
                    <B
                      onClick={() =>
                        commit((x) => (find(x.photos, p.id).split = true))
                      }
                    >
                      Separate
                    </B>
                  </div>
                ))}
              </div>
              <B
                onClick={() =>
                  commit((x) =>
                    g.forEach((p) => (find(x.photos, p.id).split = true)),
                  )
                }
              >
                Keep all separately
              </B>
            </article>
          ))}
      {f === "Best shots" && (
        <p>
          One confirmed match per wish. Your pick comes first, then favourites,
          detail and exposure.
        </p>
      )}
      {(f !== "Similar" || multi) && (
        <div className="grid">
          {list.slice(0, limit).map((p, i) => (
            <React.Fragment key={p.id}>
              {sort === "Capture time" &&
                (!i ||
                  list[i - 1].captured?.slice(0, 10) !==
                    p.captured?.slice(0, 10)) && (
                  <h3 style={{ gridColumn: "1/-1" }}>
                    {p.captured?.slice(0, 10) || "No capture date"}
                  </h3>
                )}
              <div className="imageBox">
                <B
                  look="tile"
                  key={p.id}
                  title={p.name}
                  aria-pressed={sel.includes(p.id)}
                  onClick={() =>
                    multi
                      ? L(toggle(sel, p.id))
                      : open("view", {
                          id: p.id,
                          wid,
                          rid,
                          order: list.map((o) => o.id),
                        })
                  }
                >
                  <Img file={p.thumb} loading="lazy" />
                  <span>
                    {sel.includes(p.id) ? "✓ " : ""}
                    {p.star ? "♥ " : ""}
                    {!p.review ? "Review" : names(e, p.tags) || "Checked"}
                  </span>
                </B>
                {!multi && (
                  <B
                    look="quickStar"
                    icon={Heart}
                    title={
                      p.star ? "Unfavourite " + p.name : "Favourite " + p.name
                    }
                    aria-pressed={!!p.star}
                    onClick={() =>
                      commit((x) => (find(x.photos, p.id).star = !p.star))
                    }
                  />
                )}
              </div>
            </React.Fragment>
          ))}
        </div>
      )}
      {(f !== "Similar" || multi) && list.length > limit && (
        <B onClick={() => N(limit + 48)}>Show more</B>
      )}
      {!list.length && (
        <div className="empty">
          {e.photos.length
            ? "No photos match these filters."
            : stats.outside
              ? "Received outside RollDue. Attach a copy below to see it here."
              : "Choose photos above or drop them here."}
        </div>
      )}
      <details className="eventReport" open={e.status === "Completed"}>
        <summary>
          Event summary · {done.length} of {a.length}{" "}
          {a.length === 1 ? "wish" : "wishes"} taken
        </summary>
        <p>
          {stats.taken} of {stats.planned} planned shots · {stats.missing}{" "}
          wishes open ({stats.optional} optional) · {stats.skipped} skipped
        </p>
        <p>
          {stats.waiting} to collect · {stats.outside} received outside RollDue
          · {stats.attached} attached from friends · {stats.removed} removed
          after receipt
        </p>
        <p>
          {stats.stored} stored here · {stats.originals} originals ·{" "}
          {stats.stored - stats.originals} preview only · {stats.favourites}{" "}
          favourites
        </p>
        <p>{backupNote}</p>
        <p>
          {
            done.filter((v) => v.matches.some((p) => p.preview || p.file))
              .length
          }{" "}
          wishes verified with local photos · {e.photos.length - stats.stored}{" "}
          unavailable files
        </p>
        {e.people
          .filter((p) => p.state !== "Not participating")
          .map((p) => (
            <small key={p.id}>
              {e.photos.filter((q) => q.review && q.tags.includes(p.id)).length}{" "}
              confirmed · {p.name}
            </small>
          ))}
        {a.map((v) => (
          <p key={v.w.id}>
            {v.w.title} · {v.status}
          </p>
        ))}
        {e.status === "Active" && (
          <B onClick={() => commit((x) => (x.status = "Completed"))}>
            Finish event
          </B>
        )}
      </details>
      <Collect />
    </div>
  );
}
export function Viewer() {
  let { e, m, commit, close, open, notify } = useApp(),
    p = find(e.photos, m.id);
  if (!p) return <Modal title="Photo removed">Return to your gallery.</Modal>;
  return <Review p={p} />;
}
function Review({ p }) {
  let { e, m, commit, close, open, notify } = useApp(),
    [tags, T] = useState(p.tags),
    [extra, X] = useState(p.extra ?? true),
    [zoom, Z] = useState(false),
    start = useRef();
  let order = m.order || e.photos.map((q) => q.id),
    i = order.indexOf(p.id),
    step = (n) => {
      if (order[i + n]) open("view", { ...m, id: order[i + n] });
    };
  let change = (fn) => commit((x) => fn(find(x.photos, p.id), x)),
    dirty = tags.join() !== p.tags.join() || extra !== p.extra;
  let w0 = find(e.wishes, m.wid),
    other = find(
      e.photos,
      m.stack?.find((id) => id !== p.id),
    );
  const [fromGuess, G] = useState(p.assisted || []);
  const [side, Side] = useState(!!other);
  useEffect(() => {
    let key = (ev) => {
      if (/INPUT|SELECT|TEXTAREA/.test(ev.target.tagName)) return;
      if (ev.key === "ArrowLeft") step(-1);
      if (ev.key === "ArrowRight") step(1);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  return (
    <Modal title={"Photo " + (i + 1) + " of " + order.length}>
      <div
        className={"compare " + (zoom ? "zoom" : "")}
        onDoubleClick={() => Z(!zoom)}
        onTouchStart={(ev) =>
          (start.current =
            ev.touches.length === 1 ? ev.touches[0].clientX : NaN)
        }
        onTouchEnd={(ev) => {
          let dx = ev.changedTouches[0].clientX - start.current;
          if (!zoom && Math.abs(dx) > 80) step(dx < 0 ? 1 : -1);
        }}
      >
        {other && side && <Img file={other.preview} alt="Comparison" />}
        {w0?.ref && <Img file={w0.ref} alt="Original reference" />}
        <Img file={p.file || p.preview} alt={p.name} />
      </div>
      <div className="row between">
        <B
          icon={ChevronLeft}
          title="Previous"
          disabled={!i}
          onClick={() => step(-1)}
        />
        {other && (
          <B onClick={() => Side(!side)}>{side ? "Single" : "Compare"}</B>
        )}
        <B onClick={() => Z(!zoom)}>{zoom ? "Fit" : "Zoom"}</B>
        <B
          onClick={() =>
            document
              .querySelector(".compare")
              .requestFullscreen?.()
              .catch(() => notify("Fullscreen unavailable"))
          }
        >
          Fullscreen
        </B>
        <B
          icon={Heart}
          aria-pressed={!!p.star}
          onClick={() => change((q) => (q.star = !q.star))}
        >
          Favourite
        </B>
        <B
          icon={ChevronRight}
          title="Next"
          disabled={i === order.length - 1}
          onClick={() => step(1)}
        />
      </div>
      <small>
        {p.sources.join(" · ")} ·{" "}
        {p.captured && new Date(p.captured).toLocaleString() + " · "}
        {p.album}{" "}
        {p.file ? "Original available" : "Reselect original to export it"}
      </small>
      {p.width && (
        <small>
          {p.width} × {p.height} ·{" "}
          {p.file ? "Full size saved" : "Preview saved"}
        </small>
      )}
      {p.quality && <small>{p.quality}</small>}
      {p.preview && (
        <B
          onClick={() =>
            download(p.preview, "RollDue-" + p.id.slice(0, 10) + ".jpg")
          }
        >
          Save preview
        </B>
      )}
      {p.file && <B onClick={() => download(p.file, p.name)}>Save original</B>}
      {p.preview && navigator.canShare && (
        <B
          onClick={async () => {
            let data = {
              files: [
                new File([p.preview], "RollDue.jpg", { type: "image/jpeg" }),
              ],
            };
            try {
              if (!navigator.canShare(data))
                return notify("File sharing unavailable. Use Save preview.");
              await navigator.share(data);
            } catch {
              notify("Sharing cancelled or unavailable");
            }
          }}
        >
          Share preview
        </B>
      )}
      <h3>Who’s in this photo?</h3>
      {p.composition === "uncertain" && (
        <p>
          Someone may still be visible. Only clear the extra-person box after
          checking.
        </p>
      )}
      {!!p.guesses?.length && (
        <B
          onClick={() => {
            G(p.guesses);
            T([...new Set([...tags, ...p.guesses])]);
          }}
        >
          Use suggestions · {names(e, p.guesses)}
        </B>
      )}
      <Tags
        value={tags}
        set={(v) => {
          if (tags.some((i) => !v.includes(i))) X(true);
          T(v);
        }}
        people={e.people}
      />
      <Tick value={extra} set={X}>
        Other or uncertain people appear
      </Tick>
      <B
        look="primary"
        onClick={async () => {
          if (
            await change((q, x) => {
              composition(x, q, tags, extra, fromGuess, true);
            })
          )
            notify("People confirmed");
        }}
      >
        {p.review && !dirty ? "People confirmed" : "Confirm people"}
      </B>
      {i < order.length - 1 && (
        <B look="plain" onClick={() => step(1)}>
          {p.review && !dirty ? "Continue →" : "Skip for now →"}
        </B>
      )}
      {[...e.wishes]
        .sort((a, b) => Number(b === w0) - Number(a === w0))
        .map((w) => {
          let r = reason(w, p),
            link = (fn) => change((q, x) => fn(find(x.wishes, w.id), x));
          const { root } = graph(w, reports(e, w));
          const denied = [...w.reject, ...(w.retired || [])].filter(
            (id) => root(id) === root(p.id),
          );
          if (denied.length) r = "Rejected for this wish";
          return (
            <article key={w.id}>
              <strong>{w.title}</strong>
              <small>
                {dirty
                  ? "Confirm people to update matches"
                  : r || "Confirmed match"}
              </small>
              {!dirty && !r && !m.rid && (
                <Resolve a={coverage(e, w)} photo={p} />
              )}
              {!dirty && !r && coverage(e, w).matches.length > 1 && (
                <details>
                  <summary>Compare capture records</summary>
                  {coverage(e, w)
                    .matches.filter((v) => v.id !== p.id)
                    .map((q) => (
                      <div className="row" key={q.id}>
                        <Img file={q.thumb} alt={q.name} className="avatar" />
                        <small>{q.name}</small>
                        {root(p.id) === root(q.id) ? (
                          <B
                            onClick={() =>
                              link((t, x) => {
                                for (let pair of t.links || [])
                                  if (pair.split(":").includes(p.id))
                                    unlinkDecision(x, t, pair);
                                decide(t, p.id, q.id, false);
                              })
                            }
                          >
                            Separate shots
                          </B>
                        ) : (
                          <B
                            onClick={() =>
                              link((t) => decide(t, p.id, q.id, true))
                            }
                          >
                            Same capture
                          </B>
                        )}
                      </div>
                    ))}
                </details>
              )}
              {w.ref && w !== w0 && (
                <B onClick={() => open("view", { ...m, wid: w.id, rid: null })}>
                  Compare reference
                </B>
              )}
              {!dirty && (
                <div className="row">
                  {r === "Confirm the moment and details" && (
                    <>
                      <p>
                        {[w.location, w.pose, w.time, w.instructions]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                      <B onClick={() => link((t) => t.accept.push(p.id))}>
                        Confirm moment
                      </B>
                    </>
                  )}
                  {!r && (
                    <B onClick={() => link((t) => (t.pick = p.id))}>
                      Use as best shot
                    </B>
                  )}
                  <B
                    onClick={() =>
                      link((t) => {
                        if (denied.length) {
                          t.reject = t.reject.filter(
                            (id) => !denied.includes(id),
                          );
                          t.retired = (t.retired || []).filter(
                            (id) => !denied.includes(id),
                          );
                        } else t.reject.push(p.id);
                        if (t.pick === p.id) t.pick = null;
                      })
                    }
                  >
                    {denied.length > 0 ? "Allow again" : "Reject for wish"}
                  </B>
                  {m.rid && w === w0 && !r && (
                    <B
                      look="primary"
                      onClick={async () => {
                        if (
                          await link((t, x) => {
                            let req = find(x.requests, m.rid);
                            reconcile(req, p, true);
                          })
                        )
                          close();
                      }}
                    >
                      Confirm received copy
                    </B>
                  )}
                </div>
              )}
            </article>
          );
        })}
      <div className="row">
        <B onClick={() => change((q, x) => (x.cover = q.id))}>Use as cover</B>
        <B
          look="danger"
          onClick={async () => {
            let flags = protect(e, p);
            if (
              !confirm(
                (flags.length
                  ? "Only Copy warning · " + flags.join(", ") + ". "
                  : "") +
                  "Remove this photo from the event? Device originals are untouched.",
              )
            )
              return;
            if (
              await change((q, x) => {
                removeFiles(x, [q.id], reason);
              })
            )
              close();
          }}
        >
          Remove photo
        </B>
      </div>
    </Modal>
  );
}
export function CameraView() {
  let { m, e, imports, close } = useApp(),
    ref = find(e.wishes, m.wid)?.ref,
    v = useRef(),
    [side, S] = useState("environment"),
    [opacity, O] = useState(0.45),
    [shot, P] = useState(),
    [err, E] = useState(""),
    [ready, R] = useState(false);
  useEffect(() => {
    let stream,
      dead = false;
    R(false);
    E("");
    const pause = () => {
      if (document.hidden && !shot) {
        dead = true;
        stream?.getTracks().forEach((t) => t.stop());
        R(false);
        E("Camera paused. Reopen to resume.");
      }
    };
    document.addEventListener("visibilitychange", pause);
    if (!shot)
      navigator.mediaDevices?.getUserMedia
        ? navigator.mediaDevices
            .getUserMedia({ video: { facingMode: side }, audio: false })
            .then((s) => {
              if (dead) return s.getTracks().forEach((t) => t.stop());
              stream = s;
              v.current.srcObject = s;
            })
            .catch(() =>
              E("Camera unavailable. Allow access or choose a file."),
            )
        : E("Choose a photo on this device.");
    return () => {
      document.removeEventListener("visibilitychange", pause);
      dead = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [side, shot]);
  function capture() {
    let video = v.current,
      c = document.createElement("canvas");
    if (!video?.videoWidth || !video.videoHeight)
      return E("Camera is not ready. Reopen to retry.");
    c.width = video.videoWidth;
    c.height = video.videoHeight;
    c.getContext("2d").drawImage(video, 0, 0);
    c.toBlob(
      (blob) =>
        blob
          ? P(
              new File([blob], "RollDue-" + Date.now() + ".jpg", {
                type: "image/jpeg",
              }),
            )
          : E("Capture failed. Try again."),
      "image/jpeg",
      0.96,
    );
  }
  return (
    <Modal title="Take photo">
      <p>{err}</p>
      <div className="camera">
        {shot ? (
          <Img file={shot} />
        ) : (
          <video ref={v} autoPlay muted playsInline onCanPlay={() => R(true)} />
        )}
        {ref && <Img className="overlay" file={ref} style={{ opacity }} />}
      </div>
      {ref && (
        <Field
          type="range"
          min="0"
          max="1"
          step=".05"
          label="Reference opacity"
          value={opacity}
          set={O}
        />
      )}
      <div className="row">
        {shot ? (
          <>
            <B onClick={() => P(null)}>Retake</B>
            <B
              look="primary"
              onClick={() => imports.run([shot], { wid: m.wid, camera: true })}
            >
              Use photo
            </B>
            <B onClick={() => download(shot, shot.name)}>Save to device</B>
          </>
        ) : (
          !err && (
            <>
              <B
                icon={Camera}
                look="primary"
                disabled={!ready}
                onClick={capture}
              >
                Capture
              </B>
              <B onClick={() => S(side === "user" ? "environment" : "user")}>
                Switch camera
              </B>
            </>
          )
        )}
        <Pick
          action={(file) => imports.run([file], { wid: m.wid, camera: true })}
        >
          Choose photo
        </Pick>
      </div>
    </Modal>
  );
}
export function Export() {
  const checking = useRef(null),
    [progress, showProgress] = useState("");
  useEffect(() => () => checking.current?.abort(), []);
  let { e, m, notify, exported, backupNote } = useApp(),
    [filter, F] = useState(m.ids?.length ? "Selected" : "Favourites"),
    [original, O] = useState(false),
    [busy, D] = useState(false);
  let groups =
    filter === "By wish"
      ? e.wishes.map((w, i) => [
          i +
            1 +
            "-" +
            w.title.replace(/[^\p{L}\p{N} -]/gu, "").slice(0, 55) +
            "/",
          coverage(e, w).matches,
        ])
      : [
          [
            "",
            e.photos.filter(
              (p) =>
                filter === "All photos" ||
                (filter === "Selected" && m.ids.includes(p.id)) ||
                (filter === "Favourites" && p.star),
            ),
          ],
        ];
  let entries = groups.flatMap(([prefix, photos]) =>
    photos.map((p) => [
      prefix +
        p.id.slice(0, 16) +
        (original
          ? "." +
            (p.name
              .split(".")
              .pop()
              .match(/^(jpe?g|png|webp|avif|heic|heif|gif|bmp)$/i)?.[0] ||
              "bin")
          : ".jpg"),
      original ? p.file : p.preview,
      p,
    ]),
  );
  let available = entries.filter((a) => a[1]),
    size = available.reduce((n, a) => n + a[1].size, 0);
  async function run(fn) {
    D(true);
    try {
      await fn();
    } catch (err) {
      notify(
        err.name === "AbortError"
          ? "Operation cancelled"
          : err.message?.startsWith("This backup")
            ? err.message
            : "Export failed. Try fewer photos or another browser.",
      );
    } finally {
      checking.current = null;
      showProgress("");
      D(false);
    }
  }
  return (
    <Modal title="Export and backup">
      {progress && (
        <div className="row">
          <span role="status">{progress}</span>
          {checking.current && (
            <B onClick={() => checking.current?.abort()}>Cancel backup</B>
          )}
        </div>
      )}
      <Field
        label="Photos"
        value={filter}
        set={F}
        options={[
          ...(m.ids?.length ? ["Selected"] : []),
          "Favourites",
          "All photos",
          "By wish",
        ]}
      />
      <Tick value={original} set={O}>
        Use originals · may contain GPS and other metadata
      </Tick>
      <p>
        {original
          ? "Reselect missing originals in the gallery."
          : "Optimised JPEGs redrawn without source EXIF."}{" "}
        {available.length} of {entries.length} available ·{" "}
        {(size / 1e6).toFixed(1)} MB
      </p>
      <details>
        <summary>Review files</summary>
        {available.map(([name, file, p]) => (
          <div className="row" key={name}>
            <Img file={p.thumb} />
            <B onClick={() => download(file, name.split("/").pop())}>
              {p.name}
            </B>
          </div>
        ))}
      </details>
      <div className="row">
        <B
          look="primary"
          disabled={!available.length || busy}
          onClick={() =>
            run(async () => {
              if (
                size > 300e6 &&
                !confirm(
                  "Large ZIP. Smaller selections use less memory. Continue?",
                )
              )
                return;
              let files = available.map(([name, file]) => [name, file]);
              await archive(files, "RollDue-photos");
            })
          }
        >
          Download ZIP
        </B>
        {navigator.share && (
          <B
            disabled={!available.length || busy}
            onClick={() =>
              run(async () => {
                let files = available.map(
                  ([n, f, p]) =>
                    new File([f], n.split("/").pop(), {
                      type: original ? p.mime : "image/jpeg",
                    }),
                );
                if (!navigator.canShare?.({ files }))
                  return notify("Use Download ZIP for these files.");
                if (confirm("Share " + files.length + " photo files?"))
                  await navigator.share({ files });
              })
            }
          >
            Share photos
          </B>
        )}
        <B onClick={() => window.print()}>Print or save PDF</B>
      </div>
      <h3>Private transfer</h3>
      <p>
        Plan includes names and notes. Metadata adds progress without images.
        Event ZIP includes every stored image, including references and
        available originals. ZIPs are unencrypted. Originals may contain GPS
        locations. Keep files private. {backupNote}
      </p>
      <div className="row">
        {["Plan", "Metadata", "Event"].map((k) => (
          <B
            disabled={busy}
            key={k}
            onClick={() =>
              run(async () => {
                const abort = new AbortController();
                checking.current = abort;
                await backup(
                  e,
                  k,
                  (i, n) => {
                    if (!n) checking.current = null;
                    showProgress(
                      n
                        ? "Checking backup " + i + " of " + n
                        : "Preparing ZIP…",
                    );
                  },
                  abort.signal,
                );
                if (k === "Event") exported(e);
              })
            }
          >
            {k} {k === "Event" ? "ZIP" : "JSON"}
          </B>
        ))}
      </div>
      <div className="print">
        <Logo />
        <h1>
          {e.title} · {e.date}
        </h1>
        {e.wishes.map((w) => (
          <p key={w.id}>
            {coverage(e, w).status} — {w.title} · {names(e, w.need)}
          </p>
        ))}
      </div>
    </Modal>
  );
}
