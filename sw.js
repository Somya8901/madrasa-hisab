// মাদ্রাসা হিসাব — অফলাইন সহায়ক (Service Worker)
const V = 'madrasa-hisab-v10';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // বাংলা ফন্ট: একবার নেট থেকে আনলে পরে অফলাইনেও থাকবে
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open(V).then(async c => {
      const hit = await c.match(req);
      if (hit) return hit;
      try { const res = await fetch(req); c.put(req, res.clone()); return res; } catch (_) { return new Response('', { status: 504 }); }
    }));
    return;
  }
  if (url.origin !== location.origin) return;
  // অ্যাপের ফাইল: জমা রাখা কপি থেকে সঙ্গে সঙ্গে খুলবে, নতুনটা পেছনে এনে রাখবে (পরের বার থেকে চলবে)
  e.respondWith(caches.open(V).then(async c => {
    const hit = (await c.match(req)) || (req.mode === 'navigate' ? await c.match('./index.html') : null);
    const net = fetch(req, { cache: 'no-cache' }).then(res => { if (res.ok) c.put(req, res.clone()); return res; });
    if (hit) { net.catch(() => {}); return hit; }
    return net.catch(() => new Response('', { status: 504 }));
  }));
});
