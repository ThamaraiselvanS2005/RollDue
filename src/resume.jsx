import React from "react";
import { B, Img, useApp, ArrowRight, find, Plus } from "./ui";
import { prepareQueue, rankQueue } from "./engine";
export function Resume({ event }) {
  const { now, go, open } = useApp(),
    active = event.status === "Active";
  const plan = React.useMemo(() => prepareQueue(event), [event]);
  let pending = rankQueue(event, plan.open, now),
    first = pending.find((a) => a.ready);
  const empty = active && !event.wishes.length && !event.photos.length;
  let waiting = event.requests.filter((r) => !r.received).length;
  let cover =
    find(event.photos, event.cover) ||
    event.photos.find((p) => p.star && p.preview) ||
    event.photos.find((p) => p.preview);
  const favourites = event.photos.filter((p) => p.star && p.thumb);
  return (
    <>
      <section className={"resume " + (cover?.preview ? "personal" : "")}>
        <div>
          <small className="kicker">
            {active ? "IN PROGRESS" : "RECENT EVENT"} · {event.date}
          </small>
          <h1>{event.title}</h1>
          {active && first && (
            <p>
              <strong>{first.w.title}</strong>
              <br />
              <span className={first.budget <= 600000 ? "urgent" : ""}>
                {first.note}
              </span>
            </p>
          )}
          {event.mode === "Temporary" && (
            <p>
              <strong>Temporary · lost on reload.</strong> Export before
              closing.
            </p>
          )}
          {empty ? (
            <p>
              Choose Edit plan to add your first photo wish, or add photos you
              already took.
            </p>
          ) : (
            <p>
              {pending.length} {pending.length === 1 ? "wish" : "wishes"} open ·{" "}
              {event.photos.filter((p) => !p.review).length} unchecked ·{" "}
              {waiting} to collect
            </p>
          )}
          <div className="row">
            <B
              look={empty ? "" : "primary"}
              onClick={() => go(active ? "Check" : "Memories", event.id)}
            >
              {active ? "Check Before Leaving" : "Continue organising"}
              <ArrowRight size={17} />
            </B>
            <B
              look={empty ? "primary" : ""}
              onClick={() =>
                go(
                  active ? "Plan" : "Memories",
                  event.id,
                  active ? undefined : "Unreviewed",
                )
              }
            >
              {active ? "Edit plan" : "Review photos"}
            </B>
          </div>
        </div>
        {cover?.preview && <Img file={cover.preview} alt="Event cover" />}
      </section>
      <div className="row space">
        <B icon={Plus} onClick={() => open("event")}>
          New event
        </B>
        <B onClick={() => go("Memories", event.id, "add")}>Add photos</B>
        {!!waiting && (
          <B onClick={() => go("Memories", event.id, "collect")}>
            Collect {waiting} {waiting === 1 ? "photo" : "photos"}
          </B>
        )}
        {active && (
          <B look="plain" onClick={() => go("Memories", event.id)}>
            Open gallery
          </B>
        )}
      </div>
      {!active && !!favourites.length && (
        <>
          <h2>Recent favourites</h2>
          <div className="grid">
            {favourites.slice(0, 6).map((p) => (
              <B
                look="tile"
                key={p.id}
                onClick={() => go("Memories", event.id, "Favourites")}
              >
                <Img file={p.thumb} alt="View favourites" />
              </B>
            ))}
          </div>
        </>
      )}
    </>
  );
}
