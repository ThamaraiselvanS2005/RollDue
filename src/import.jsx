import { demo } from "./demo";
import React from "react";
import { B, useState, useRef, find } from "./ui";
import { processImage } from "./process";
export function useImport({ e, commit, notify, eventsRef, open, close }) {
  let [status, S] = useState(),
    active = useRef(false),
    stop = useRef(false);
  async function run(files, opts = {}) {
    if (demo)
      return notify(
        "This sample uses a fictional photo. Exit demo to import your own.",
      );
    if (active.current) return notify("Another batch is running.");
    let target = e.id,
      size = files.reduce((s, f) => s + f.size, 0),
      space = await navigator.storage?.estimate?.().catch(() => null);
    let previewsOnly = false;
    if (
      e.mode === "Complete" &&
      space &&
      space.quota - space.usage < size + files.length * 350000
    ) {
      if (
        !confirm(
          "Space is low. Save only previews for this batch? Cancel to choose fewer photos.",
        )
      )
        return;
      previewsOnly = true;
    }
    if (
      !previewsOnly &&
      e.mode === "Complete" &&
      !confirm(
        "Save up to " +
          (size / 1e6).toFixed(2) +
          " MB of originals plus previews on this device?",
      )
    )
      return;
    if (
      e.mode !== "Temporary" &&
      space &&
      space.quota - space.usage <
        (!previewsOnly && e.mode === "Complete" ? size : 0) +
          files.length * 350000 &&
      !confirm("Storage is low. Try saving in small batches?")
    )
      return;
    if (active.current) return;
    active.current = true;
    S({ done: 0, total: files.length });
    stop.current = false;
    let known = new Set(
      e.photos.filter((p) => p.preview && p.thumb).map((p) => p.id),
    );
    // Preserve user selection order for the first shot. Prioritise newer files during an urgent check.
    if (history.state?.page === "Check" && files.length > 2)
      files = [
        files[0],
        ...files.slice(1).sort((a, b) => b.lastModified - a.lastModified),
      ];
    const lanes =
      files.length >= 8 &&
      (navigator.hardwareConcurrency || 4) >= 4 &&
      (navigator.deviceMemory || 4) >= 4 &&
      !files.some((f) => f.size > 4000000)
        ? 2
        : 1;
    const workers = [];
    let storeReselected,
      failed = [],
      done = 0,
      dups = 0,
      batch = [],
      last;
    try {
      async function lane() {
        let worker;
        try {
          if (import.meta.env.MODE === "portable") {
            const path = URL.createObjectURL(
              await (await fetch("__WORKER_URI__")).blob(),
            );
            try {
              worker = new Worker(path);
            } finally {
              setTimeout(() => URL.revokeObjectURL(path), 5000);
            }
          } else if (location.protocol !== "file:")
            worker = new Worker(new URL("./worker.js", import.meta.url), {
              type: "module",
            });
        } catch {}
        worker?.postMessage({ known: [...known] });

        if (worker) workers.push(worker);
        return async (file) => {
          if (!worker) return processImage(file, known).catch(() => null);
          return new Promise((resolve) => {
            worker.onmessage = (ev) => resolve(ev.data);
            worker.onerror = () => {
              worker.terminate();
              worker = null;
              resolve(null);
            };
            worker.postMessage(file);
          });
        };
      }
      const pool = await Promise.all(Array.from({ length: lanes }, lane));
      const start = (i) => pool[i % lanes](files[i]).catch(() => null);
      let pending = pool.map((_, i) => start(i)),
        lastUpdate = 0;
      for (let i = 0; i < files.length && !stop.current; i++) {
        let file = files[i];
        if (performance.now() - lastUpdate > 200 || i === 0) {
          S({ done, total: files.length });
          lastUpdate = performance.now();
        }
        try {
          let p = await pending[i % lanes];
          if (i + lanes < files.length && !stop.current)
            pending[i % lanes] = start(i + lanes);
          if (!p) throw Error();
          p.file =
            (!previewsOnly && e.mode !== "Previews") ||
            (opts.camera &&
              confirm(
                "Keep the full camera file in this event? Cancel keeps only the preview.",
              ))
              ? file
              : null;
          p.mime = file.type;
          batch.push({ p, file });
        } catch {
          failed.push(file);
        }
        done++;
        if (
          i === 0 ||
          batch.length >=
            (files.length > 300 && lanes === 2
              ? 36
              : files.length > 80
                ? 24
                : 12) ||
          i === files.length - 1 ||
          stop.current
        ) {
          if (!batch.length) continue;
          const stagedLast = batch.at(-1).p.id;
          let stagedDuplicates = 0;
          let ok = await commit(
            (x) => {
              if (x.mode !== e.mode)
                throw Error(
                  "Storage mode changed. Retry the remaining photos.",
                );
              const index = new Map(x.photos.map((q) => [q.id, q]));
              for (let { p, file } of batch) {
                let q = index.get(p.id);
                if (q) {
                  stagedDuplicates++;
                  if (!p.duplicate) {
                    q.thumb = p.thumb;
                    q.preview = p.preview;
                  }
                  if (
                    !q.file &&
                    !previewsOnly &&
                    ((!previewsOnly && e.mode !== "Previews") ||
                      (storeReselected ??= confirm(
                        "Store reselected originals from this batch in the event?",
                      )))
                  )
                    q.file = file;
                  q.mime = p.mime;
                } else {
                  if (p.duplicate)
                    throw Error("Photo changed. Retry the batch.");
                  x.photos.push(p);
                  index.set(p.id, p);
                  q = p;
                }
                q.sources = [...new Set([...q.sources, file.name])];
              }
            },
            { target, quiet: true },
          );
          if (!ok) {
            failed.push(...batch.map((a) => a.file), ...files.slice(i + 1));
            break;
          }
          dups += stagedDuplicates;
          last = stagedLast;
          batch = [];
        }
      }
    } finally {
      workers.forEach((w) => w.terminate());
      active.current = false;
      S({
        cancelled: stop.current,
        done,
        total: files.length,
        failed,
        opts,
        target,
        dups,
        finished: true,
      });
      if (
        last &&
        files.length === 1 &&
        (opts.wid || opts.camera) &&
        find(eventsRef.current, target)?.photos.some((p) => p.id === last) &&
        history.state?.id === target
      )
        open("view", { id: last, ...opts, camera: false });
    }
  }
  let progress = status && (
    <div
      role="status"
      className={
        "row panel " +
        (status.finished
          ? status.failed.length
            ? "error"
            : status.cancelled
              ? ""
              : "success"
          : "")
      }
    >
      {status.finished ? (
        <>
          {status.cancelled ? "Stopped · " : ""}
          {status.done}/{status.total} processed · {status.dups}{" "}
          {status.dups === 1 ? "duplicate" : "duplicates"} ·{" "}
          {status.failed.length} failed
          {status.failed.length > 0 && status.target === e?.id && (
            <>
              <small>
                Check format and space.{" "}
                {status.failed
                  .slice(0, 3)
                  .map((f) => f.name)
                  .join(", ")}
              </small>
              <B onClick={() => run(status.failed, status.opts)}>Retry</B>
            </>
          )}
          <B onClick={() => S(null)}>Dismiss</B>
        </>
      ) : (
        <>
          <progress
            aria-label="Importing photos"
            value={status.done}
            max={status.total}
          />
          {status.done} of {status.total}
          <B onClick={() => (stop.current = true)}>Cancel</B>
        </>
      )}
    </div>
  );
  return { run, progress, busy: active.current };
}
