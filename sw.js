/* Ringue de Luta — service worker.
   Pra instalar como app e abrir offline, este arquivo precisa ficar
   na RAIZ do site publicado (ao lado do index.html), porque o escopo
   de um service worker é a pasta onde ele está. O jogo só registra
   se encontrar sw.js na raiz; sem ele, funciona normal no navegador.
   Página: sempre rede primeiro (nunca serve versão velha do jogo).
   Arquivos de assets/: cache primeiro (modelo, ícones), com rede
   de reserva. */
var CACHE = "ringue-luta-v5";
self.addEventListener("install", function (e) { self.skipWaiting(); });
self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        return k === CACHE ? null : caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});
self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  var isPage = req.mode === "navigate" || /\.html?$/.test(url.pathname) ||
    url.pathname.endsWith("/");
  if (isPage) {
    e.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); });
        return res;
      }).catch(function () { return caches.match(req); })
    );
    return;
  }
  e.respondWith(
    caches.match(req).then(function (hit) {
      var net = fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () { return hit; });
      return hit || net;
    })
  );
});
