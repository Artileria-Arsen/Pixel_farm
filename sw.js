// Service worker для Pixel Farm.
// Стратегія: спершу мережа (завжди свіжа гра), якщо немає інтернету - те, що вже збережено.
// Тому оновлення на GitHub Pages з'являються самі, а гра відкривається й без інтернету.
const CACHE = "pixel-farm-v1";
const CORE = [
  "./", "index.html", "style.css", "manifest.webmanifest",
  "js/01-menu.js", "js/02-data.js", "js/03-render.js", "js/04-ui.js", "js/05-controls.js", "js/06-init-sprites.js",
  "icons/icon-192.png", "icons/icon-512.png"
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;       // шрифти Google та інше - як є
  if (req.headers.has("range")) return;                   // звук/відео з Range - напряму з мережі

  if (/\.(png|jpg|jpeg|webp|gif)$/i.test(url.pathname)) {
    const fresh = fetch(req).then((res) => {
      if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    });
    e.waitUntil(fresh.catch(() => {}));
    e.respondWith(caches.match(req).then((hit) => hit || fresh));
    return;
  }

  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || caches.match(req, { ignoreSearch: true })).then((hit) => hit || (req.mode === "navigate" ? caches.match("index.html") : Response.error())))
  );
});
