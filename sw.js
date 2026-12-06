/* RollPay – mode hors ligne */
var CACHE = "rollpay-v1";
var CORE = ["./", "./index.html"];

self.addEventListener("install", function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(CORE); }));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return; /* API carburants, etc. : réseau uniquement */
  var isPage = req.mode === "navigate" || /(^|\/)index\.html$/.test(url.pathname) || url.pathname.slice(-1) === "/";
  e.respondWith(
    fetch(req).then(function (res) {
      if (res && res.ok) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(isPage ? "./index.html" : req, copy); });
      }
      return res;
    }).catch(function () {
      return caches.match(req).then(function (hit) {
        return hit || (isPage ? caches.match("./index.html").then(function (h) { return h || caches.match("./"); }) : Response.error());
      });
    })
  );
});
