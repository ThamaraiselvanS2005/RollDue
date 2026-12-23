import { Logo, tone } from "./branding";
import React from "react";
import {
  Img,
  B,
  Pick,
  Tick,
  Modal,
  find,
  names,
  useApp,
  useState,
  useEffect,
  useRef,
  Tags,
} from "./ui";
import { getModel, install } from "./model";
import { withdraw } from "./evidence";

import { model, wipe } from "./storage";
import { states } from "./engine";
let promptInstall,
  update = false;
window.addEventListener("beforeinstallprompt", (ev) => {
  ev.preventDefault();
  promptInstall = ev;
});
if (
  location.protocol !== "file:" &&
  import.meta.env.PROD &&
  "serviceWorker" in navigator
)
  navigator.serviceWorker
    .register("./sw.js")
    .then((r) => {
      update = !!r.waiting;
      r.onupdatefound = () => {
        let w = r.installing;
        if (w)
          w.onstatechange = () => {
            if (w.state === "installed" && navigator.serviceWorker.controller)
              update = true;
          };
      };
    })
    .catch(() => {});
export function Preferences() {
  let [bytes, Bytes] = useState(0);
  useEffect(() => {
    model()
      .then((f) => Bytes(f?.size || 0))
      .catch(() => {});
  }, []);
  let { dark, theme, restoreBackup, notify, imports, events, commit } =
      useApp(),
    [space, S] = useState();
  useEffect(() => {
    navigator.storage
      ?.estimate?.()
      .then(S)
      .catch(() => {});
  }, []);
  return (
    <Modal title="Settings">
      <B onClick={theme}>{dark ? "Light" : "Dark"} theme</B>
      <h3>Storage & privacy</h3>
      <p>
        {space &&
          (space.usage / 1e6).toFixed(1) +
            " MB used of about " +
            Math.round(space.quota / 1e6) +
            " MB. "}
        {space?.quota > 0 && (
          <strong>
            {Math.max(0, Math.floor((space.quota - space.usage) / 1e6))} MB
            estimated free for this origin.{" "}
            {space.usage > space.quota * 0.85
              ? "Space is low. Export a backup now."
              : ""}
          </strong>
        )}{" "}
        Saving is local to this browser. Clearing site data or running low on
        space can erase events. Other devices don’t sync.
      </p>
      <details>
        <summary>Saved event usage</summary>
        <p>Recognition download · {(bytes / 1e6).toFixed(1)} MB</p>
        {events
          .filter((o) => o.mode !== "Temporary")
          .map((o) => (
            <article key={o.id}>
              <strong>{o.title}</strong>
              <p>
                {(
                  o.photos.reduce((n, p) => n + (p.file?.size || 0), 0) / 1e6
                ).toFixed(1)}{" "}
                MB originals ·{" "}
                {(
                  o.photos.reduce(
                    (n, p) => n + (p.thumb?.size || 0) + (p.preview?.size || 0),
                    0,
                  ) / 1e6
                ).toFixed(1)}{" "}
                MB previews
              </p>
              {o.photos.some((p) => p.file) && (
                <B
                  onClick={() => {
                    if (
                      confirm(
                        "Remove all stored originals from this event and use previews going forward? Save a backup first. Device originals are untouched.",
                      )
                    )
                      commit(
                        (x) => {
                          x.mode = "Previews";
                          for (let p of x.photos) p.file = null;
                        },
                        { target: o.id, forget: true },
                      );
                  }}
                  disabled={imports.busy}
                >
                  Keep previews only
                </B>
              )}
            </article>
          ))}
      </details>
      <div className="row">
        <B
          onClick={async () =>
            notify(
              (await navigator.storage?.persist?.())
                ? "Persistent storage granted"
                : "Storage protection unavailable",
            )
          }
        >
          Request persistent storage
        </B>
        <Pick action={restoreBackup} accept=".zip,.json">
          Restore backup
        </Pick>
      </div>
      <p>
        Only selected photos and camera captures are processed. No account,
        analytics or photo uploads. Revoke camera access in your browser’s site
        settings. No background reminders. Remove a person’s profile or opt them
        out in Plan. Remove photos containing them separately.
      </p>
      <B
        look="danger"
        disabled={imports.busy}
        onClick={async () => {
          if (
            confirm(
              "Clear every event, local copy, model and preference? Close other tabs first. This cannot be undone.",
            )
          ) {
            try {
              await wipe();
              try {
                localStorage.removeItem(
                  location.hostname.endsWith(".github.io")
                    ? "rolldue.theme"
                    : "theme",
                );
              } catch {}
              if (typeof BroadcastChannel !== "undefined")
                new BroadcastChannel("rolldue-reset").postMessage("cleared");
              location.reload();
            } catch {
              notify("Clear site data in browser settings.");
            }
          }
        }}
      >
        Clear all personal data
      </B>
      <h3>Install RollDue</h3>
      {promptInstall ? (
        <B
          onClick={() => {
            promptInstall.prompt();
            promptInstall = null;
          }}
        >
          Install app
        </B>
      ) : (
        <p>
          On Android, open the secure site in Chrome and choose Install app or
          Add to Home screen from the menu. On desktop, use the browser install
          icon if available.
        </p>
      )}
      {update && (
        <p>
          Update ready. Save temporary work, then close all RollDue tabs and
          reopen.
        </p>
      )}
      <h3>Help & about</h3>
      <Logo dark={dark} />
      <p>
        Plan the photos you want. Add pictures in Check, then open each one and
        confirm everyone present. Confirm any specific moment separately. Mark
        photos held by friends on the wish. Open Memories to collect and export.
      </p>
      <p>
        RollDue · Local photo companion · MIT licensed code. Check only covers
        the photos you choose.
      </p>
    </Modal>
  );
}
export function Recognition() {
  let { e, commit, notify, open } = useApp(),
    [installed, I] = useState(false),
    [consent, C] = useState(false),
    [ids, T] = useState([]),
    [status, S] = useState(""),
    [busy, D] = useState(false),
    cancel = useRef(false),
    controller = useRef(),
    [downloading, transfer] = useState(false);
  useEffect(() => {
    model()
      .then((f) => I(!!f))
      .catch(() => S("Storage unavailable. Manual tags still work."));
    return () => {
      cancel.current = true;
      controller.current?.abort();
    };
  }, []);
  if (location.protocol === "file:" && import.meta.env.MODE !== "portable")
    return (
      <Modal title="Face review">
        Open the full local app from the project ZIP to load vision models.
        Manual review is available here.
      </Modal>
    );
  let people = e.people.filter((p) => p.state !== states[5]),
    pending = e.photos.filter((p) => p.preview && !p.review);
  const [runId, setRun] = useState(null);
  async function scan() {
    const run = crypto.randomUUID();
    setRun(run);
    C(false);
    cancel.current = false;
    D(true);
    S("Opening local models…");
    try {
      let v = await import("./vision"),
        file = ids.length ? await model() : null;
      if (ids.length && !file) throw Error();
      await v.load(file);
      let refs = [];
      for (let id of ids) {
        let person = find(people, id);
        for (let portrait of [person.portrait, person.second].filter(Boolean)) {
          if (cancel.current) return;
          try {
            refs.push([id, await v.reference(portrait)]);
          } catch {
            return S(
              "Use a well-lit solo photo with a larger face for " + person.name,
            );
          }
        }
      }
      let results = [];
      for (let [i, p] of pending.entries()) {
        if (cancel.current) break;
        S("Scanning " + (i + 1) + " of " + pending.length);
        await new Promise((resolve) => setTimeout(resolve, 0));
        if (cancel.current) break;
        let r = refs.length
          ? await v.predict(p.preview, refs)
          : { faces: (await v.detect(p.preview)).faces.length, guesses: [] };
        if (cancel.current) break;
        results.push([p.id, r]);
        if (results.length >= 10 || i === pending.length - 1) {
          if (
            !(await commit(
              (x) => {
                if (
                  cancel.current ||
                  x.people.some((u) => u.state === states[5])
                )
                  return;
                for (let [id, data] of results) {
                  let q = find(x.photos, id);
                  if (q && !q.review)
                    Object.assign(q, { ambiguous: 0, ...data, scan: run });
                }
              },
              { quiet: true },
            ))
          )
            return S("Save failed. Check storage before retrying.");
          results = [];
        }
      }
      S(
        cancel.current
          ? "Stopped"
          : "Review each result. Missing faces and incorrect names are possible.",
      );
    } catch {
      S(
        "Could not run the models. Check the files, browser memory and offline setup. Use manual tags instead.",
      );
    } finally {
      D(false);
    }
  }
  return (
    <Modal title="Face review">
      <p>
        Detection counts visible faces. Optional matching compares only selected
        adults’ profile photos on this device. No automatic tags. Vectors stay
        in memory during the scan. Counts and suggested names stay with this
        event until cleared or reviewed.
      </p>
      {!installed ? (
        <>
          <p>
            One-time download for name suggestions. Photos stay on your device.
            The download contacts OpenCV on GitHub without pictures, names or
            cookies. Your network address is visible to the host.
          </p>
          <B
            disabled={busy || downloading}
            onClick={async () => {
              if (
                !confirm(
                  "Download the 38.7 MB SFace model for local use? Confirm that your use is permitted. The model folder has Apache 2.0 terms. See Models in the project before commercial use.",
                )
              )
                return;
              S("Downloading · 0%");
              transfer(true);
              controller.current = new AbortController();
              try {
                await getModel(controller.current.signal, (n) =>
                  S(
                    n === 100
                      ? "Verifying model · 100%"
                      : "Downloading · " + n + "%",
                  ),
                );
                I(true);
                S("Ready for offline matching");
              } catch (err) {
                S(
                  err.name === "AbortError"
                    ? "Download stopped. You can retry anytime."
                    : "Download or verification failed. " +
                        (err.name === "QuotaExceededError"
                          ? "Free storage and retry."
                          : err.name === "TypeError"
                            ? "Check your connection or whether this network blocks GitHub. Retry on another network or use a local model."
                            : "Check the model and storage space, then retry or use a local file."),
                );
              } finally {
                transfer(false);
              }
            }}
          >
            Enable name suggestions · 38.7 MB
          </B>
          {downloading && (
            <progress
              aria-label="Model transfer"
              value={parseInt(status.split("·")[1]) || 0}
              max="100"
            />
          )}
          {downloading && (
            <B onClick={() => controller.current.abort()}>Cancel download</B>
          )}
          <details>
            <summary>Use a local model file</summary>
            <p>OpenCV Zoo · face_recognition_sface_2021dec.onnx</p>
            <Pick
              disabled={busy || downloading}
              accept=".onnx"
              action={async (f) => {
                try {
                  await install(f);
                  I(true);
                  S("Verified and ready");
                } catch {
                  S("File not recognised or storage full.");
                }
              }}
            >
              Install local model
            </Pick>
          </details>
        </>
      ) : (
        <>
          <small>On-device name matching · Ready offline</small>
          <B
            disabled={busy}
            onClick={async () => {
              await model(null);
              I(false);
              T([]);
              C(false);
              await (await import("./vision")).dispose();
            }}
          >
            Remove model
          </B>
        </>
      )}
      {installed && (
        <>
          <p>
            Select consenting adults to match this time. Add solo profiles in
            Plan first.
          </p>
          <Tags
            people={people.filter((p) => p.portrait)}
            value={ids}
            set={(v) => {
              if (busy) return;
              setRun(null);
              T(v);
              C(false);
            }}
          />
        </>
      )}
      <Tick
        value={consent}
        set={(v) => {
          if (!busy) C(v);
        }}
      >
        I have permission from all pictured adults for this scan and any
        selected matching. No minors or opted-out people are included.
      </Tick>
      <div className="row">
        <B
          look="primary"
          disabled={
            busy ||
            downloading ||
            !consent ||
            !pending.length ||
            people.length !== e.people.length
          }
          onClick={scan}
        >
          {ids.length ? "Suggest names" : "Detect faces"} ({pending.length})
        </B>
        {busy && <B onClick={() => (cancel.current = true)}>Cancel</B>}
        <B
          disabled={busy}
          onClick={async () => {
            if (
              !confirm(
                "Clear all event profiles, scan results and tags from suggestions? Other manual tags remain.",
              )
            )
              return;
            if (!(await commit((x) => withdraw(x), { forget: true }))) return;
            T([]);
            C(false);
            S("Cleared event profiles, scan results and assisted tags.");
          }}
        >
          Withdraw and clear results
        </B>
      </div>
      {people.length !== e.people.length && (
        <p>Manual review only for events with opt-outs.</p>
      )}
      <p role="status" className={tone(status)}>
        {status}
      </p>
      {pending
        .filter((p) => p.faces != null)
        .map((p) => (
          <B key={p.id} look="wide" onClick={() => open("view", { id: p.id })}>
            <Img file={p.thumb} alt={p.name} />
            {p.name} · {p.faces} detected ·{" "}
            {names(e, p.guesses || []) || "Unnamed"}
            {p.ambiguous > 0 ? " · Check unknowns" : ""}
          </B>
        ))}
      {runId && pending.some((p) => p.scan === runId && p.guesses?.length) && (
        <B
          disabled={busy}
          onClick={() => {
            if (
              confirm(
                "Have you checked every suggested name? Confirm these tags with extras marked uncertain.",
              )
            )
              commit((x) =>
                x.photos.forEach((p) => {
                  if (p.scan === runId && !p.review && p.guesses?.length) {
                    p.tags = p.guesses;
                    p.assisted = [...p.guesses];
                    p.composition = "uncertain";
                    p.review = true;
                    p.extra = true;
                    delete p.guesses;
                    delete p.faces;
                    delete p.ambiguous;
                    delete p.scan;
                  }
                }),
              );
          }}
        >
          Confirm reviewed suggestions
        </B>
      )}
    </Modal>
  );
}
