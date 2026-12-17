// Service worker do OA Campo: guarda a casca do app (abertura, ícones) para abrir rápido e mostrar
// o aviso de "sem internet". O app em si (Apps Script) sempre vem da rede.
const VERSAO = 'oa-campo-v12';
const CASCA = ['./', 'index.html', 'manifest.webmanifest', 'icones/icone-192.png', 'icones/icone-512.png',
               'icones/icone-maskable-512.png', 'icones/apple-touch-icon.png', 'icones/favicon-32.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSAO).then(c => c.addAll(CASCA)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== VERSAO).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return; // Google: direto da rede
  if (req.mode === 'navigate') {
    // abertura: tenta a rede (pega atualizações), mas se ela demorar mais de 1,5 s (4G fraco) abre a cópia guardada;
    // a resposta da rede, quando chega, atualiza a cópia para a próxima abertura. Sem rede: só a cópia.
    const rede = fetch(req).then(r => { if (r.ok) { const c = r.clone(); caches.open(VERSAO).then(x => x.put('index.html', c)); } return r; });
    e.waitUntil(rede.catch(() => null));
    e.respondWith(caches.match('index.html').then(copia => {
      if (!copia) return rede;
      const espera = new Promise(ok => setTimeout(() => ok(copia), 1500));
      return Promise.race([rede.catch(() => copia), espera]);
    }));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(h => h || fetch(req).then(r => {
    if (r.ok) { const c = r.clone(); caches.open(VERSAO).then(x => x.put(req, c)); }
    return r;
  })));
});
