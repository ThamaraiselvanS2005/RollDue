import gardenParty from "./illustrations/RollDue-05-Garden-Party.webp";
import { dayFor, at } from "./timing";
import { withdraw } from "./evidence";
import { Inventory } from "./Inventory";
import React from "react";
import { Lightbulb, Pencil, Users } from "lucide-react";
import {
  B,
  useApp,
  useForm,
  Tags,
  Field,
  invalid,
  Tick,
  Modal,
  Pick,
  Img,
  find,
  useState,
  names,
  Plus,
  toggle,
} from "./ui";
import {
  day,
  uid,
  fresh,
  wish,
  states,
  kinds,
  priorities,
  coverage,
} from "./engine";
import { suggest, types } from "./ideas";
import { plan } from "./storage";
import { resize } from "./process";
import { WishRow } from "./check";
export function People() {
  let { e, open, commit } = useApp();
  return (
    <>
      <div className="row between">
        <h2>Who’s here?</h2>
        <B icon={Plus} onClick={() => open("person")}>
          Add person
        </B>
      </div>
      {!e.people.length ? (
        <p>Add names to check who’s missing from each photo.</p>
      ) : (
        <div className="people">
          {e.people.map((p) => (
            <div key={p.id} className="row between">
              <B look="plain" onClick={() => open("person", { id: p.id })}>
                {p.portrait ? (
                  <Img file={p.portrait} />
                ) : (
                  <span className="avatar">{p.name[0]}</span>
                )}
                <span>
                  {p.name}
                  {p.me ? " (me)" : ""}
                  <small>
                    {[
                      p.group,
                      p.camera ? "Photographer" : "",
                      p.leave ? "Leaves " + p.leave : "",
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </small>
                </span>
              </B>
              {p.state === states[5] ? (
                <small>Opted out</small>
              ) : (
                <select
                  aria-label={p.name + " availability"}
                  value={p.state}
                  onChange={(ev) => {
                    let v = ev.target.value;
                    commit((x) => {
                      find(x.people, p.id).state = v;
                    });
                  }}
                >
                  {states.slice(0, 5).map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              )}
            </div>
          ))}
        </div>
      )}
    </>
  );
}
export function Plan() {
  let { e, open, go, commit } = useApp(),
    [f, F] = useState("All wishes");
  return (
    <>
      <Inventory event={e} />
      <People />
      <div className="row between">
        <h2>Photo wishlist</h2>
        <div className="row">
          <B icon={Lightbulb} onClick={() => open("ideas")}>
            Photo ideas
          </B>
          <B look="primary" icon={Plus} onClick={() => open("wish")}>
            Add wish
          </B>
        </div>
      </div>
      {!e.wishes.length ? (
        <div className="empty wishStarter">
          <img width="508" height="508" src={gardenParty} alt="" />
          <div>
            <strong>Start with a photo you’d regret missing.</strong>
            <small>Try a shot of the setup before guests arrive.</small>
          </div>
        </div>
      ) : (
        <>
          <Field
            label="Filter wishes"
            value={f}
            set={F}
            options={[
              "All wishes",
              "Must have",
              "Taken",
              "Wanted",
              "Review",
              "Skipped",
              "Individual",
              "Pairs",
              "Groups",
              "Exact",
              "Flexible",
              "Location",
              "Moment",
            ]}
          />
          {e.wishes.map((w, i) => {
            let a = coverage(e, w),
              n = w.need.length;
            if (
              ![
                "All wishes",
                a.status,
                w.priority === 0 && "Must have",
                n === 1
                  ? "Individual"
                  : n === 2
                    ? "Pairs"
                    : n > 2
                      ? "Groups"
                      : "Moment",
                w.exact ? "Exact" : "Flexible",
                w.location && "Location",
              ].includes(f)
            )
              return null;
            return <WishRow key={w.id} a={a} index={i} />;
          })}
        </>
      )}
      <div className="row space">
        <B onClick={() => open("export")}>Export or back up</B>
        <B
          onClick={async () => {
            if (
              await commit(
                (x) =>
                  (x.status = e.status === "Active" ? "Completed" : "Active"),
              )
            )
              go(e.status === "Active" ? "Memories" : "Check");
          }}
        >
          {e.status === "Active" ? "Finish event" : "Reopen event"}
        </B>
      </div>
    </>
  );
}
export function Editor() {
  let { e, m, close, commit, go, create, notify, open } = useApp(),
    event = m.type === "event",
    person = m.type === "person",
    edit = m.edit || !!m.id;
  let list = person ? "people" : "wishes";
  let old = event
    ? edit
      ? e
      : fresh("")
    : find(e[list], m.id) ||
      (person ? { id: uid(), name: "", state: "Here" } : wish(""));
  let [d, set, fields] = useForm(old),
    opt = person && d.state === states[5];
  const { imports: batchStatus } = useApp();
  let photoKey = person ? "portrait" : "ref";
  function strip(x, remove = false) {
    withdraw(x, d.id);
    if (remove) {
      for (let w of x.wishes)
        if ([...w.need, ...w.exclude].includes(d.id)) {
          w.blockedIdentity = true;
          w.need = w.need.filter((i) => i !== d.id);
          w.exclude = w.exclude.filter((i) => i !== d.id);
        }
      for (let r of x.requests) if (r.owner === d.id) delete r.owner;
    }
  }
  function calendar(key, label) {
    const ev = event ? d : e;
    if (!d[key] || !ev.date) return null;
    const day = key + "Day",
      inferred = dayFor(ev, d[key]),
      selected = d[day] ?? inferred;
    const start = Date.parse(ev.date + "T00:00:00Z");
    if (!Number.isFinite(start)) return null;
    const date = new Date(start + selected * 86400000)
      .toISOString()
      .slice(0, 10);
    return (
      <details
        open={!!(ev.end && (ev.end < ev.start || ev.endDay > 0)) || !!selected}
      >
        <summary>
          {label} day ·{" "}
          {selected === 0
            ? "Event day"
            : selected === 1
              ? "Following day"
              : date}
          {d[day] == null ? " (estimated)" : ""}
        </summary>
        <label>
          {label} date
          <input
            type="date"
            value={date}
            onChange={(ev) => {
              const v = ev.target.value;
              set(
                day,
                v ? Math.round((Date.parse(v) - start) / 86400000) : undefined,
              );
            }}
          />
        </label>
        <div className="row">
          <B onClick={() => set(day, 0)}>Event day</B>
          <B onClick={() => set(day, 1)}>Following day</B>
          <B onClick={() => set(day, undefined)}>Auto</B>
        </div>
        <small>
          {ev.zone || "Device time zone · confirm older dates"} · Dates move
          with the event.
        </small>
      </details>
    );
  }
  async function submit() {
    if (!(person ? d.name : d.title)?.trim())
      return invalid(
        person
          ? "Name or unique nickname"
          : event
            ? "Event name"
            : "Wish title",
        person
          ? "Enter a name or nickname."
          : event
            ? "Enter an event name."
            : "Enter a wish title.",
      );
    if (event) {
      if (batchStatus.busy && edit && e.mode !== d.mode)
        return notify("Finish importing before changing storage.");
      if (!d.date) return invalid("Date", "Choose the event date.");
      if (
        d.end &&
        d.endDay != null &&
        (d.endDay < 0 ||
          (d.start && at(d, d.end, d.endDay) < at(d, d.start, 0)))
      )
        return notify("Choose an end after the start.");
      if (!edit) return create(d, "Plan");
      if (
        e.mode === "Temporary" &&
        d.mode === "Complete" &&
        !confirm(
          "Save " +
            (
              e.photos.reduce((s, p) => s + (p.file?.size || 0), 0) / 1e6
            ).toFixed(1) +
            " MB of originals plus previews here?",
        )
      )
        return;
      if (
        await commit((x) => {
          for (let k of [
            "title",
            "type",
            "date",
            "start",
            "end",
            "endDay",
            "location",
            "description",
            "notes",
            "status",
            "mode",
          ])
            x[k] = d[k];
          if (e.mode === "Temporary" && d.mode === "Previews")
            for (let p of x.photos) p.file = null;
        })
      )
        close();
      return;
    }
    if (
      person &&
      e.people.some(
        (p) =>
          p.id !== d.id &&
          p.name.trim().toLowerCase() === d.name.trim().toLowerCase(),
      )
    )
      return invalid(
        "Name or unique nickname",
        "Use a unique name, like Arun (class).",
      );
    if (
      person &&
      d.arrive &&
      d.leave &&
      at(e, d.leave, d.leaveDay) < at(e, d.arrive, d.arriveDay)
    )
      return notify("Departure is before arrival. Check both dates.");
    if (!person && d.kind === "Pair" && d.need.length !== 2)
      return notify("Choose two people for a pair.");
    if (
      !person &&
      (!Number.isInteger(+d.target) ||
        d.target < 1 ||
        d.need.some(
          (i) =>
            d.exclude.includes(i) ||
            !find(e.people, i) ||
            find(e.people, i).state === states[5],
        ))
    )
      return notify("Check the target and required people.");
    if (
      opt &&
      !confirm(
        "Clear their profile, tags and affected confirmations? Review any photos of them separately.",
      )
    )
      return;
    let result = await commit(
      (x) => {
        let row = { ...d };
        if (person) {
          if (!row.portrait) row.second = null;
          if (
            edit &&
            (old.portrait !== row.portrait || old.second !== row.second)
          )
            for (let p of x.photos) {
              delete p.guesses;
              delete p.faces;
              delete p.ambiguous;
              delete p.scan;
            }
          if (row.me) x.people.forEach((p) => (p.me = false));
          if (opt) {
            strip(x);
            row.portrait = null;
            row.second = null;
            row.camera = false;
          }
        } else {
          row.target = +row.target;
          row.blockedIdentity = false;
          if (
            row.seconds &&
            !(Number(row.seconds) > 0 && Number.isFinite(Number(row.seconds)))
          )
            throw Error("Enter a positive time.");
          if (
            edit &&
            [
              "kind",
              "need",
              "exclude",
              "exact",
              "pose",
              "location",
              "time",
              "instructions",
              "link",
              "ref",
            ].some(
              (k) =>
                JSON.stringify(old[k]) !== JSON.stringify(d[k]) ||
                (k === "ref" && old.ref !== d.ref),
            )
          ) {
            row.accept = [];
            row.manual = 0;
            row.records = [];
            row.separate = [];
            row.links = [];
            row.hints = [];
            row.pick = null;
            for (let r of x.requests) if (r.wid === row.id) r.taken = false;
          }
        }
        if (edit) x[list][x[list].findIndex((v) => v.id === row.id)] = row;
        else x[list].push(row);
      },
      { forget: opt },
    );
    if (result) close();
  }
  return (
    <Modal
      title={
        event
          ? edit
            ? "Event details"
            : "Plan an Event"
          : person
            ? edit
              ? "Edit person"
              : "Add person"
            : edit
              ? "Edit wish"
              : "Add wish"
      }
    >
      {event ? (
        <>
          {fields(
            [
              ["title", "Event name"],
              ["type", "Event type", null, types],
              ["date", "Date"],
            ].map((a) => (a[0] === "date" ? [...a, "date"] : a)),
          )}
          <details open={edit}>
            <summary>Time, place and notes</summary>
            <div className="row">
              {fields([
                ["start", "Starts", "time"],
                ["end", "Ends", "time"],
              ])}
            </div>
            {fields([
              ["location", "Location"],
              ["description", "Description"],
              ["notes", "Private notes", "area"],
            ])}
            {calendar("end", "End")}
          </details>
          {edit &&
            fields([
              ["status", "Status", null, ["Active", "Completed", "Archived"]],
            ])}
          {(!edit || e.mode === "Temporary") &&
            fields([
              [
                "mode",
                "Storage on this device",
                null,
                ["Temporary", "Previews", "Complete"],
              ],
            ])}
          <p>
            {d.mode === "Temporary"
              ? "Temporary sessions disappear on refresh or close."
              : d.mode === "Previews"
                ? "Save details and smaller copies here. Reselect originals to export."
                : "Store full copies on this device. You’ll see the size before importing."}{" "}
            Browser storage can be cleared. Keep a backup.
          </p>
        </>
      ) : person ? (
        <>
          {fields([
            ["name", "Name or unique nickname"],
            ["group", "Group"],
            ["state", "Availability", null, states],
          ])}
          <div className="row">
            {fields([
              ["arrive", "Arrival", "time"],
              ["leave", "Departure", "time"],
            ])}
          </div>
          {calendar("arrive", "Arrival")} {calendar("leave", "Departure")}
          {fields([["preference", "Photo preferences"]])}
          <Tick value={d.me} set={(v) => set("me", v)}>
            This is me
          </Tick>
          <Tick value={d.camera} set={(v) => set("camera", v)}>
            Usually takes the photos
          </Tick>
        </>
      ) : (
        <>
          {d.blockedIdentity && (
            <p className="urgent">
              A person was removed. Choose who belongs in this photo before
              saving.
            </p>
          )}
          {fields([["title", "Wish title"]])}
          <Field
            label="Priority"
            options={priorities}
            value={priorities[d.priority]}
            set={(v) => set("priority", priorities.indexOf(v))}
          />
          <h3>Who should be in it?</h3>
          {e.people.length ? (
            <Tags
              value={d.need}
              people={e.people}
              set={(v) => set("need", v)}
            />
          ) : (
            <p>You can add people in Plan later.</p>
          )}
          {d.need
            .filter(
              (i) =>
                !find(e.people, i) || find(e.people, i).state === states[5],
            )
            .map((i) => (
              <B key={i} onClick={() => set("need", toggle(d.need, i))}>
                Remove unavailable person
              </B>
            ))}
          <Tick value={d.exact} set={(v) => set("exact", v)}>
            {d.need.length === 2 ? "Just the two of us" : "Only these people"}
          </Tick>
          <small>
            {d.exact
              ? "No other people can appear."
              : "Together, with anyone else."}
          </small>
          {fields([
            ["kind", "Photo type", null, kinds],
            ["target", "How many?", "number"],
          ])}
          <details>
            <summary>Exclusions, pose and timing</summary>
            <p>Leave out</p>
            {d.exclude
              .filter(
                (i) =>
                  !find(e.people, i) || find(e.people, i).state === states[5],
              )
              .map((i) => (
                <B key={i} onClick={() => set("exclude", toggle(d.exclude, i))}>
                  Remove unavailable exclusion
                </B>
              ))}
            <Tags
              people={e.people}
              value={d.exclude}
              set={(v) => set("exclude", v)}
            />
            {fields([
              ["pose", "Pose or original order"],
              ["location", "Location"],
              ["time", "Preferred time", "time"],
              ["deadline", "Finish by", "time"],
              ["seconds", "Estimated seconds", "number"],
              ["instructions", "Instructions"],
              ["link", "Inspiration link", "url"],
              ["notes", "Private notes", "area"],
            ])}
            {calendar("deadline", "Deadline")}
          </details>
          {edit && (
            <small>
              Changing the requirements resets manual confirmations.
            </small>
          )}
        </>
      )}
      {person && !opt && (
        <small>
          Optional for name suggestions. With permission, use a well-lit solo
          portrait of an adult. Add a second angle if available.
        </small>
      )}
      {!event && !opt && (
        <div className="row">
          {d[photoKey] && (
            <>
              <Img file={d[photoKey]} />
              <B onClick={() => set(photoKey, null)}>Remove image</B>
            </>
          )}
          <Pick
            action={async (f) => {
              try {
                set(photoKey, await resize(f, 900));
              } catch {
                notify("Cannot open this image");
              }
            }}
          >
            {person ? "Profile photo" : "Reference photo"}
          </Pick>
        </div>
      )}
      {person && !opt && d.portrait && (
        <div className="row">
          {d.second ? (
            <>
              <Img file={d.second} />
              <B onClick={() => set("second", null)}>Remove second reference</B>
            </>
          ) : (
            <Pick
              action={async (f) => {
                try {
                  set("second", await resize(f, 900));
                } catch {
                  notify("Cannot open photo");
                }
              }}
            >
              Add another reference
            </Pick>
          )}
        </div>
      )}
      <div className="row space">
        <B look="primary" onClick={submit}>
          {edit
            ? "Save changes"
            : event
              ? "Create event"
              : person
                ? "Save person"
                : "Save wish"}
        </B>
        {edit && (
          <>
            <B
              look="danger"
              onClick={async () => {
                if (
                  !confirm(
                    event
                      ? "Permanently delete this event and all local copies?"
                      : person
                        ? "Remove tags and profile? Affected wishes will need review."
                        : "Delete wish and its requests?",
                  )
                )
                  return;
                let ok = await commit(
                  (x) => {
                    if (!event) {
                      if (person) strip(x, true);
                      else
                        x.requests = x.requests.filter((r) => r.wid !== d.id);
                      x[list] = x[list].filter((v) => v.id !== d.id);
                    }
                  },
                  { remove: event, forget: event || person },
                );
                if (ok) event ? go("Home", null) : close();
              }}
            >
              Delete
            </B>
            {event && (
              <B
                onClick={() =>
                  create({ ...plan(e), title: e.title + " copy" }, "Plan")
                }
              >
                Duplicate plan
              </B>
            )}
          </>
        )}
      </div>
    </Modal>
  );
}
export function Ideas() {
  let { e, m, commit, close } = useApp(),
    [f, F] = useState("All"),
    [offset, O] = useState(0);
  let list = suggest(e, m.fast).filter(
    (a) =>
      f === "All" ||
      a.category === f ||
      (f === "Saved" && e.saved.includes(a.title)),
  );
  return (
    <Modal title="Photo ideas">
      <Field
        label="Inspiration"
        options={[
          "All",
          "Saved",
          ...new Set(suggest(e, m.fast).map((i) => i.category)),
        ]}
        value={f}
        set={(v) => {
          F(v);
          O(0);
        }}
      />
      {!list.length && <p>No more ideas here.</p>}
      {[...list.slice(offset), ...list.slice(0, offset)]
        .slice(0, 3)
        .map((a) => (
          <article key={a.title}>
            <small>{a.category}</small>
            <h3>{a.title}</h3>
            <div className="row">
              {["Add wish", "Already taken", "Save", "Dismiss"].map((t) => (
                <B
                  key={t}
                  onClick={() =>
                    commit((x) => {
                      if (t === "Save") x.saved = toggle(x.saved, a.title);
                      else if (t === "Dismiss") x.dismissed.push(a.title);
                      else
                        x.wishes.push({
                          ...wish(a.title),
                          ...a,
                          manual: +(t === "Already taken"),
                        });
                    })
                  }
                >
                  {t === "Save" && e.saved.includes(a.title) ? "Unsave" : t}
                </B>
              ))}
            </div>
          </article>
        ))}
      {list.length > 3 && (
        <B onClick={() => O((offset + 3) % list.length)}>Other ideas</B>
      )}
    </Modal>
  );
}
