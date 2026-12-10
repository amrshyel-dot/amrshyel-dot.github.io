/* Service worker for the German-learning app (offline support).
   Cache-first with a background refresh, so the app opens with no connection
   and picks up a new upload the next time there is one. */
var CACHE_NAME = "de-app-v4";
var CORE = ["./", "./index.html", "./index.html.txt", "./v3.js", "./v4.js"];

self.addEventListener("install", function (event) {
  event.waitUntil(
    (async function () {
      var cache = await caches.open(CACHE_NAME);
      for (var i = 0; i < CORE.length; i++) {
        try {
          var req = new Request(CORE[i], { cache: "reload" });
          var res = await fetch(req);
          if (res && (res.ok || res.type === "opaque")) await cache.put(req, res.clone());
        } catch (e) {
          /* one missing file must not fail the whole install */
        }
      }
      try { await self.skipWaiting(); } catch (e) {}
    })()
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    (async function () {
      try {
        var keys = await caches.keys();
        for (var i = 0; i < keys.length; i++) {
          if (keys[i] !== CACHE_NAME) await caches.delete(keys[i]);
        }
      } catch (e) {}
      try { await self.clients.claim(); } catch (e) {}
    })()
  );
});

async function fromCacheFirst(request) {
  var cache = await caches.open(CACHE_NAME);
  var cached = null;
  try { cached = await cache.match(request, { ignoreSearch: true }); } catch (e) {}

  var refresh = fetch(request)
    .then(function (response) {
      if (response && response.ok && response.type === "basic") {
        cache.put(request, response.clone()).catch(function () {});
      }
      return response;
    })
    .catch(function () { return null; });

  if (cached) {
    refresh.catch(function () {});
    return cached;
  }

  var fresh = await refresh;
  if (fresh) return fresh;

  if (request.mode === "navigate") {
    try {
      var shell = (await cache.match("./index.html")) || (await cache.match("./"));
      if (shell) return shell;
    } catch (e) {}
  }
  return new Response("", { status: 503, statusText: "offline" });
}

self.addEventListener("fetch", function (event) {
  var request = event.request;
  if (!request || request.method !== "GET") return;
  var url;
  try { url = new URL(request.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;
  if (url.pathname.indexOf("/sw.js") === 0) return;
  event.respondWith(fromCacheFirst(request));
});
