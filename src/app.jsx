import { restoreMessage } from "./restoreErrors";
import { demo, example } from "./demo";
import { translate as t } from "./messages";
import groupPortrait from "./illustrations/RollDue-03-Group-Portrait.webp";
import { draft } from "./database";
import { migrate } from "./evidence";
import { Resume } from "./resume";
import React from "react";
import { createRoot } from "react-dom/client";
import {
  House,
  NotebookTabs,
  ScanLine,
  Images,
  Settings,
  Undo2,
  ShieldCheck,
  CalendarDays,
  Search,
  FolderOpen,
} from "lucide-react";
import {
  Context,
  useApp,
  useEffect,
  useRef,
  useState,
  B,
  Img,
  Field,
  Pick,
  Plus,
  ArrowRight,
  ChevronRight,
  find,
  Modal,
} from "./ui";
import { fresh, coverage, day } from "./engine";
import { read, save, restore } from "./storage";
import { Plan, Editor, Ideas } from "./plan";
import { Checkup, Request, Collect } from "./check";
import { Gallery, Viewer, CameraView, Export } from "./photos";
import { Preferences, Recognition } from "./settings";
import { useImport } from "./import";
import { Logo, tone } from "./branding";
import "./style.css";
const nav = {
  Home: House,
  Plan: NotebookTabs,
  Check: ScanLine,
  Memories: Images,
};
const dialogs = {
  event: Editor,
  person: Editor,
  wish: Editor,
  ideas: Ideas,
  settings: Preferences,
  request: Request,
  view: Viewer,
  camera: CameraView,
  export: Export,
  recognition: Recognition,
  choose: Choose,
};
function App() {
  let [events, setEvents] = useState([]),
    [exportsByEvent, markExport] = useState({}),
    [ready, loaded] = useState(false),
    [route, setRoute] = useState({ page: "Home" }),
    [message, msg] = useState(""),
    [undo, U] = useState(),
    [now, time] = useState(Date.now()),
    [online, net] = useState(navigator.onLine),
    [dark, D] = useState(
      safeTheme() === "dark" ||
        (!safeTheme() && matchMedia("(prefers-color-scheme:dark)").matches),
    );
  let eventsRef = useRef([]),
    chain = useRef(Promise.resolve()),
    timer = useRef();
  function notify(s) {
    clearTimeout(timer.current);
    msg(s);
    timer.current = setTimeout(() => msg(""), 4500);
  }
  function update(a) {
    eventsRef.current = a;
    setEvents(a);
  }
  useEffect(() => {
    (demo ? example() : read())
      .then((a) => {
        if (demo) move({ id: a[0].id, page: "Plan" }, true);
        update(a.sort((a, b) => b.updated - a.updated));
        loaded(true);
      })
      .catch(() => {
        loaded(true);
        if (demo)
          return notify(
            "Demo could not load. Try resetting in a current browser.",
          );
        notify("Storage unavailable. Choose Temporary.");
      });
    window.onpopstate = (ev) => setRoute(ev.state || { page: "Home" });
    const tick = () => {
      time(Date.now());
      net(navigator.onLine);
    };
    document.onvisibilitychange = window.onoffline = window.ononline = tick;
    let iv = setInterval(tick, 5000);
    if (!demo && typeof BroadcastChannel !== "undefined") {
      let ch = new BroadcastChannel("rolldue-reset");
      ch.onmessage = () => {
        update(eventsRef.current.filter((x) => x.mode === "Temporary"));
        U(null);
        move({ page: "Home" }, true);
        notify("Saved data cleared in another tab.");
      };
      return () => {
        ch.close();
        clearInterval(iv);
      };
    }
    return () => clearInterval(iv);
  }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    document.querySelector('meta[name="theme-color"]').content =
      getComputedStyle(document.documentElement)
        .getPropertyValue("--brand")
        .trim();
  }, [dark]);
  let { id, page, modal: m } = route,
    e = find(events, id),
    Dialog = dialogs[m?.type];
  function move(r, replace = false) {
    history[replace ? "replaceState" : "pushState"](
      r,
      "",
      location.pathname + (demo ? "?demo=1" : ""),
    );
    setRoute(r);
    if (!r.modal) scrollTo(0, 0);
  }
  function go(page, id = e?.id, section) {
    if (demo && page === "Home") {
      location.assign(location.pathname);
      return;
    }
    if (page !== "Home" && !id) return open("choose", { page });
    move({ page, id, section }, !!m);
  }
  function open(type, props = {}) {
    if (demo && ["settings", "event", "recognition", "camera"].includes(type))
      return notify("Exit demo to use this feature.");
    msg("");
    move({ ...route, modal: { type, ...props } }, !!m);
  }
  function close() {
    if (m) history.back();
  }
  function commit(
    fn,
    {
      target = id,
      newEvent,
      remove = false,
      forget = false,
      quiet = false,
    } = {},
  ) {
    let run = async () => {
      let old = find(eventsRef.current, target);
      if (!old && !newEvent) throw Error("Event no longer available");
      let next = draft(newEvent || old);
      fn?.(next);
      migrate(next);
      next.updated = Date.now();
      if (demo) {
        if (newEvent || remove || next.mode !== "Temporary")
          throw Error("Exit demo to save events.");
      } else await save(next, remove);
      update([
        ...(remove ? [] : [next]),
        ...eventsRef.current.filter((o) => o.id !== next.id),
      ]);
      U(
        forget || remove || newEvent || quiet || old?.mode !== next.mode
          ? null
          : old,
      );
      return next;
    };
    let task = chain.current.then(run);
    chain.current = task.catch((err) =>
      notify(
        err.name === "QuotaExceededError"
          ? "Storage full. Previous changes are safe."
          : err.message,
      ),
    );
    return task.catch(() => null);
  }
  async function create(data, dest) {
    let result = await commit(null, { newEvent: data });
    if (result) go(dest, data.id);
  }
  async function quick(dest) {
    return create(
      {
        ...fresh(dest === "Check" ? "Quick check" : "My memories"),
        mode: "Temporary",
        type: "Custom",
      },
      dest,
    );
  }
  let imports = useImport({ e, commit, notify, eventsRef, open, close });
  async function restoreBackup(file) {
    try {
      let data = await restore(file);
      if (
        confirm(
          (eventsRef.current.some(
            (x) => x.title === data.title && x.date === data.date,
          )
            ? "Same name and date found. This may duplicate an event. "
            : "") +
            "Existing events will be kept. Restore a separate event in " +
            data.mode +
            " mode? Only open your own backups." +
            (data.mode === "Temporary"
              ? " This copy disappears on reload."
              : ""),
        )
      )
        await create(data, "Plan");
    } catch (error) {
      notify(restoreMessage(error));
    }
  }
  let ctx = {
    exported: (event) =>
      markExport((prev) => ({
        ...prev,
        [event.id]: {
          revision: event.rev,
          updated: event.updated,
          at: new Date().toLocaleString(),
        },
      })),
    backupNote:
      e &&
      exportsByEvent[id] &&
      exportsByEvent[id].revision === e.rev &&
      exportsByEvent[id].updated === e.updated
        ? "ZIP prepared " + exportsByEvent[id].at + " · verify the saved file."
        : exportsByEvent[id]
          ? "Changed since last ZIP. Export again."
          : "No current ZIP verified. Back up before clearing site data.",
    message,
    e,
    events,
    route,
    m,
    now,
    notify,
    go,
    open,
    close,
    commit,
    create,
    quick,
    eventsRef,
    imports,
    dark,
    theme: () => {
      try {
        localStorage[
          location.hostname.endsWith(".github.io") ? "rolldue.theme" : "theme"
        ] = dark ? "light" : "dark";
      } catch {}
      D(!dark);
    },
    restoreBackup,
    undo,
    performUndo: async () => {
      if (
        undo &&
        (await commit(
          (x) => {
            if (undo.id !== id || (x.rev && x.rev !== (undo.rev || 0) + 1))
              throw Error("This change is no longer current.");
            let rev = x.rev;
            for (let k of Object.keys(x)) delete x[k];
            Object.assign(x, undo, { rev });
          },
          { target: undo.id, forget: true },
        ))
      )
        notify("Change undone");
    },
  };
  return (
    <Context.Provider value={ctx}>
      <header>
        <div className="wrap row between">
          <B aria-label="RollDue" look="logo" onClick={() => go("Home")}>
            <Logo dark={dark} compact />
          </B>
          <nav>
            {Object.entries(nav).map(([k, I]) => (
              <B
                key={k}
                icon={I}
                aria-current={page === k ? "page" : undefined}
                onClick={() => go(k)}
              >
                {k}
              </B>
            ))}
          </nav>
          <div className="row">
            {undo && undo.id === e?.id && (
              <B
                title="Undo last change"
                icon={Undo2}
                onClick={ctx.performUndo}
              />
            )}
            {!demo && (
              <B
                title="Settings"
                icon={Settings}
                onClick={() => open("settings")}
              />
            )}
          </div>
        </div>
      </header>
      <main className="wrap">
        {demo && (
          <section className="demoGuide">
            <div>
              <strong>Demo · Fictional event</strong>
              {page === "Plan" && <small>{t("guide")}</small>}
            </div>
            <div className="row">
              <B onClick={() => location.reload()}>{t("reset")}</B>
              <B onClick={() => location.assign(location.pathname)}>
                {t("exit")}
              </B>
            </div>
          </section>
        )}
        {!online && <p>Offline · Your local tools are available.</p>}
        {imports.progress}
        {!ready ? (
          <div role="status" className="loading">
            <Logo dark={dark} symbolOnly />
            Opening your events…
          </div>
        ) : page === "Home" ? (
          <Home />
        ) : !e ? (
          <B onClick={() => go("Home")}>Return home</B>
        ) : (
          <div
            className={"page " + page}
            key={e.id + page + (route.section || "")}
          >
            <div className="row between pageHead">
              <div>
                <small>
                  {e.date} · {e.status} ·{" "}
                  {demo
                    ? "Demo"
                    : e.mode === "Temporary"
                      ? "Temporary · lost on reload"
                      : e.mode}
                </small>
                <h1>{e.title}</h1>
              </div>
              <div className="row">
                {!demo && (
                  <B onClick={() => open("event", { edit: true })}>
                    Event details
                  </B>
                )}
                {page === "Plan" && e.status === "Active" && (
                  <B look="primary" icon={ScanLine} onClick={() => go("Check")}>
                    Check Before Leaving
                  </B>
                )}
              </div>
            </div>
            {e.missingMedia && (
              <p role="alert">
                Some local files are missing. Reimport the originals or restore
                a backup.
              </p>
            )}
            {page === "Plan" ? (
              <Plan />
            ) : page === "Check" ? (
              <Checkup />
            ) : (
              <Gallery />
            )}
          </div>
        )}
        {demo && ready && e && (
          <aside className="demoFeedback" aria-label="Demo feedback">
            <strong>Was the next step clear?</strong>
            <p>
              {page === "Plan"
                ? "Can you find out which friend is leaving soon?"
                : page === "Check"
                  ? "Try 1 min. Which photo would you take first?"
                  : "Which photo is still with a friend? Which one arrived outside RollDue?"}
            </p>
            {online ? (
              <a
                href="https://github.com/ThamaraiselvanS2005/RollDue/issues/new?template=demo.md"
                target="_blank"
                rel="noopener noreferrer"
              >
                Give demo feedback on GitHub (new tab)
              </a>
            ) : (
              <p>Reconnect to give feedback on GitHub.</p>
            )}
            <small>
              GitHub issues are public. Use the fictional example only. Leave
              out personal details and photos.
            </small>
          </aside>
        )}
      </main>
      {Dialog &&
        (!m.edit || e) &&
        (![
          "person",
          "wish",
          "request",
          "view",
          "camera",
          "export",
          "recognition",
          "ideas",
        ].includes(m.type) ||
          e) && <Dialog key={m.type + m.id} />}{" "}
      {message && !m && (
        <div className={"toast " + tone(message)} role="status">
          {message}
        </div>
      )}
    </Context.Provider>
  );
}
function Choose() {
  let { events, m, go, open, quick } = useApp();
  return (
    <Modal title={m.page}>
      <B
        look="primary"
        icon={Plus}
        onClick={() => (m.page === "Plan" ? open("event") : quick(m.page))}
      >
        {m.page === "Plan" ? "Plan an event" : "New temporary session"}
      </B>
      {events.map((o) => (
        <B look="wide" key={o.id} onClick={() => go(m.page, o.id)}>
          {o.title} · {o.date}
        </B>
      ))}
    </Modal>
  );
}
function Home() {
  let { events, open, quick, go, restoreBackup } = useApp(),
    [q, Q] = useState(""),
    [filter, F] = useState("All events");
  const searchToggle = useRef();
  let active = events.find((o) => o.status === "Active"),
    list = events.filter(
      (o) =>
        (filter === "All events" || filter === o.status) &&
        o.title.toLowerCase().includes(q.trim().toLowerCase()),
    );
  const tryDemo = (
    <B
      look="demoLink"
      onClick={() => {
        const url = location.pathname + "?demo=1";
        if (events.some((x) => x.mode === "Temporary"))
          window.open(url, "_blank", "noopener");
        else location.assign(url);
      }}
    >
      {t("demo")}
    </B>
  );
  let actions = [
    [
      CalendarDays,
      "Plan an Event",
      "Choose people and photo wishes",
      () => open("event"),
    ],
    [
      ScanLine,
      "Check Photos Now",
      "Find the shots you still need",
      () =>
        events.length ? open("choose", { page: "Check" }) : quick("Check"),
    ],
    [
      Images,
      "Organise Memories",
      "Review, collect and save favourites",
      () =>
        events.length
          ? open("choose", { page: "Memories" })
          : quick("Memories"),
    ],
  ];
  return (
    <>
      {events.length ? (
        <Resume event={active || events[0]} />
      ) : (
        <>
          <section className="hero">
            <div>
              <small>YOUR PHOTO COMPANION</small>
              <h1>
                Keep everyone
                <br />
                in the picture.
              </h1>
              <p>Know which photos you still need before everyone leaves.</p>
              <B look="primary" onClick={() => open("event")}>
                Plan an Event
                <ArrowRight size={18} />
              </B>
              {tryDemo}
            </div>
            <img
              className="groupPortrait"
              width="508"
              height="508"
              src={groupPortrait}
              alt=""
              fetchPriority="high"
            />
          </section>
          <div className="actions">
            {actions.slice(1).map(([I, t, sub, fn]) => (
              <B key={t} onClick={fn}>
                <span className="badge">
                  <I />
                </span>
                <div>
                  {t}
                  <small>{sub}</small>
                </div>
                <ChevronRight size={18} />
              </B>
            ))}
          </div>
        </>
      )}
      <div className="row between">
        <h2>Your events</h2>
        <Pick
          icon={FolderOpen}
          look="plain"
          action={restoreBackup}
          accept=".json,.zip"
        >
          Import plan or backup
        </Pick>
      </div>
      {events.length > 0 && tryDemo}{" "}
      {events.length > 0 && (
        <details>
          <summary ref={searchToggle}>Search and filter</summary>
          <div className="row">
            <Field label="Search events" value={q} set={Q} />
            <Field
              label="Show"
              value={filter}
              set={F}
              options={["All events", "Active", "Completed", "Archived"]}
            />
          </div>
        </details>
      )}
      {events.length > 0 && (q || filter !== "All events") && (
        <div className="row between">
          <span role="status">
            {list.length} of {events.length} events shown
          </span>
          <B
            look="plain"
            onClick={() => {
              searchToggle.current?.focus();
              Q("");
              F("All events");
            }}
          >
            Clear filters
          </B>
        </div>
      )}
      {!list.length ? (
        <div className="empty">
          <CalendarDays />
          <div>
            <strong>
              {events.length ? "No matching events" : "No events yet"}
            </strong>
            <small>
              {events.length
                ? "Try another filter."
                : "Your plans and photo checks will appear here."}
            </small>
          </div>
        </div>
      ) : (
        list.map((o) => (
          <B
            look="wide"
            key={o.id}
            onClick={() =>
              go(o.status === "Active" ? "Plan" : "Memories", o.id)
            }
          >
            {find(o.photos, o.cover)?.thumb ? (
              <Img file={find(o.photos, o.cover).thumb} />
            ) : (
              <CalendarDays />
            )}
            <span>
              {o.title}
              <small>
                {o.date} ·{" "}
                <span className={o.status === "Completed" ? "success" : ""}>
                  {o.status}
                </span>{" "}
                · {o.mode} · {o.requests.filter((r) => !r.received).length} to
                collect
              </small>
            </span>
            <ChevronRight />
          </B>
        ))
      )}
      <footer>
        <ShieldCheck size={17} />
        Private by default · Photos stay on this device
      </footer>
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);

function safeTheme() {
  try {
    return localStorage[
      location.hostname.endsWith(".github.io") ? "rolldue.theme" : "theme"
    ];
  } catch {
    return null;
  }
}
