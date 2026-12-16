// 앱 껍데기만 저장(오프라인에서도 열리게). 학원 데이터(Supabase 요청)는 절대 저장하지 않음.
const V = "tw-app-v10";
const SHELL = ["./", "index.html", "style.css", "app.js", "config.js", "sw-register.js", "manifest.webmanifest", "icon-192.png", "icon-512.png", "apple-touch-icon.png"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return; // Supabase·글꼴 등은 그대로 통과
  // 새 버전 먼저, 안 되면 저장본
  e.respondWith(fetch(e.request).then((r) => { const cp = r.clone(); if (r.ok) caches.open(V).then((c) => c.put(e.request, cp)); return r; })
    .catch(() => caches.match(e.request).then((m) => m || caches.match("index.html"))));
});
