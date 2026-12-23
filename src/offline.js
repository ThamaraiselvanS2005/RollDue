// The build injects a content digest and a sorted, same-origin allowlist.
const prefix = "rd-marigold-" + self.registration.scope + "|";
const key = prefix + "__DIGEST__";
const assets = new Set(
  __ASSETS__.map((path) => new URL(path, self.registration.scope).href),
);
self.oninstall = (event) =>
  event.waitUntil(
    caches
      .open(key)
      .then((cache) =>
        cache.addAll(
          [...assets].map(
            (url) =>
              new Request(url, { cache: "reload", credentials: "same-origin" }),
          ),
        ),
      )
      .catch(async (error) => {
        await caches.delete(key);
        throw error;
      }),
  );
self.onactivate = (event) =>
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((name) => name.startsWith(prefix) && name !== key)
            .map((name) => caches.delete(name)),
        ),
      )
      .then(() => self.clients.claim()),
  );
self.onfetch = (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  // Demo and campaign parameters belong to the page. Never cache their values.
  if (request.mode === "navigate") url.search = "";
  if (!assets.has(url.href)) return;
  event.respondWith(
    caches
      .open(key)
      .then((cache) => cache.match(url.href))
      .then((response) => response || fetch(request)),
  );
};
