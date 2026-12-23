import React, { useEffect, useState } from "react";
import { version } from "../package.json";
import { B } from "./ui";

const container =
  import.meta.env.PROD &&
  import.meta.env.MODE !== "portable" &&
  location.protocol !== "file:" &&
  navigator.serviceWorker;
const registration = container
  ? container.register("./sw.js").catch(() => null)
  : null;

export function Updates() {
  const [worker, setWorker] = useState(null);
  const [state, setState] = useState(registration ? "starting" : "unsupported");
  const [checking, setChecking] = useState(false);
  useEffect(() => {
    if (!registration) return;
    const lifetime = new AbortController();
    const options = { signal: lifetime.signal };
    registration.then((r) => {
      if (lifetime.signal.aborted) return;
      if (!r) return setState("failed");
      setWorker(r);
      function watch() {
        const candidate = r.installing;
        if (!candidate)
          return setState(r.waiting ? "waiting" : r.active ? "idle" : "failed");
        setState("installing");
        candidate.addEventListener(
          "statechange",
          () => {
            if (candidate.state === "redundant") setState("failed");
            if (candidate.state === "installed")
              setState(container.controller ? "waiting" : "installing");
            if (candidate.state === "activated") setState("idle");
          },
          options,
        );
      }
      r.addEventListener("updatefound", watch, options);
      watch();
    });
    return () => lifetime.abort();
  }, []);

  async function check() {
    setChecking(true);
    try {
      if (!navigator.onLine) return setState("offline");
      await worker.update();
      setState((current) =>
        worker.waiting
          ? "waiting"
          : worker.installing
            ? "installing"
            : current === "installing"
              ? current
              : "current",
      );
    } catch {
      setState("failed");
    } finally {
      setChecking(false);
    }
  }

  const messages = {
    starting: "Preparing offline access…",
    unsupported: "Automatic updates are unavailable in this copy.",
    idle: "Offline app installed on this browser.",
    installing: "Downloading offline files. Keep RollDue open.",
    waiting:
      "Update ready. Save temporary work, then close all RollDue tabs and app windows and reopen.",
    current: "No new update found.",
    offline: "You’re offline. Reconnect to check for updates.",
    failed:
      "Couldn’t refresh offline files. Check your connection and available space, then try again.",
  };
  return (
    <section aria-label="App updates">
      <h3>RollDue v{version}</h3>
      <p role="status">
        {checking ? "Checking for updates…" : messages[state]}
      </p>
      {worker && state !== "waiting" && (
        <B disabled={checking || state === "installing"} onClick={check}>
          Check for updates
        </B>
      )}
    </section>
  );
}
