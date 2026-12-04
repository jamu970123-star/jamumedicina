/* JAMUMEDICINA – service worker: funciona offline */
const CACHE = 'jamumedicina-v30';
const ARQS = ['./', 'index.html', 'style.css', 'icones.js', 'app.js', 'modulos.js', 'modulos2.js', 'manifest.webmanifest', 'icon.svg', 'logo-mini.svg', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png',
  ...['medicamentos','interacoes','antimicrobianos','protocolos','procedimentos','flashcards','noticias','crescimento','anvisa_registros','anvisa_precos','cardiologia','diagnapp','prescricoes','exames','cid10','vacinas','checklists','diretrizes','doses_ped','scores','manifest'].map(n => 'data/' + n + '.json')];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  if (r.cache === 'no-store') return; // botão Atualizar sempre vai à rede
  // rede primeiro (para receber versões novas), cache como reserva offline
  e.respondWith(fetch(r).then(res => { const cp = res.clone(); if (res.ok) caches.open(CACHE).then(c => c.put(r, cp)); return res; })
    .catch(() => caches.match(r, {ignoreSearch: true})));
});
