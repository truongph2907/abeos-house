const CACHE = "abeos-shell-20261129a";
const PRECACHE = [
  "./",
  "./index.html",
  "./menu.html",
  "./cart.html",
  "./checkout.html",
  "./orders.html",
  "./order.html",
  "./css/styles.css?v=20261129a",
  "./js/config.js?v=20261129a",
  "./js/data.js?v=20261129a",
  "./js/sheet-format.js?v=20261129a",
  "./js/api.js?v=20261129a",
  "./js/app.js?v=20261129a",
  "./favicon.svg",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./icons/apple-touch-icon.png"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return cache.addAll(PRECACHE);
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (key) {
        return key !== CACHE;
      }).map(function (key) {
        return caches.delete(key);
      }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

function isLiveOnly(url) {
  if (url.pathname.indexOf("/api/") !== -1) return true;
  if (/\.run\.app$/i.test(url.hostname)) return true;
  if (/admin\.html$/i.test(url.pathname)) return true;
  if (/\/js\/admin\.js$/i.test(url.pathname)) return true;
  if (/\/sw\.js$/i.test(url.pathname)) return true;
  return false;
}

function isNavigate(request, url) {
  if (request.mode === "navigate") return true;
  var dest = request.headers.get("Accept") || "";
  if (dest.indexOf("text/html") !== -1) return true;
  if (/\/$/.test(url.pathname) || /\.html$/i.test(url.pathname)) return true;
  return false;
}

function networkFirst(request) {
  return fetch(request).then(function (response) {
    if (response && response.ok) {
      var copy = response.clone();
      caches.open(CACHE).then(function (cache) {
        cache.put(request, copy);
      });
    }
    return response;
  }).catch(function () {
    return caches.match(request).then(function (cached) {
      if (cached) return cached;
      if (request.mode === "navigate") return caches.match("./index.html");
      return Promise.reject(new Error("offline"));
    });
  });
}

function cacheFirst(request) {
  return caches.match(request).then(function (cached) {
    if (cached) return cached;
    return fetch(request).then(function (response) {
      if (response && response.ok) {
        var copy = response.clone();
        caches.open(CACHE).then(function (cache) {
          cache.put(request, copy);
        });
      }
      return response;
    });
  });
}

self.addEventListener("fetch", function (event) {
  var request = event.request;
  if (request.method !== "GET") return;
  var url = new URL(request.url);
  if (isLiveOnly(url)) return;
  if (url.origin !== self.location.origin) return;
  if (isNavigate(request, url)) {
    event.respondWith(networkFirst(request));
    return;
  }
  event.respondWith(cacheFirst(request));
});
