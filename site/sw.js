// Service worker do Catálogo Paulo Gama.
// Pré-carrega o casco do site (HTML, CSS, JS, fontes, logos e ícones) para abrir rápido e offline.
// Os CSVs em /data/ não passam pelo cache: sempre vão à rede (o cache dos dados fica no localStorage).
const CACHE_VERSION = 'v10';
const CACHE_NAME = `catalogo-${CACHE_VERSION}`;
const NETWORK_TIMEOUT_MS = 2500;
const SHELL = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/tokens.css',
  'css/base.css',
  'css/components.css',
  'css/showcase.css',
  'css/pages.css',
  'css/system.css',
  'fonts/Archivo.woff2',
  'fonts/CormorantGaramond.woff2',
  'fonts/Inter.woff2',
  'fonts/SourceSans3.woff2',
  'img/icon-192.png',
  'img/icon-512.png',
  'img/apple-touch-icon.png',
  'img/brand/ci-logo-claro.webp',
  'img/brand/ci-logo-escuro.webp',
  'img/brand/favicon-32.png',
  'img/brand/tt-letras.webp',
  'img/brand/tt-nome.webp',
  'img/brand/tt-simbolo.webp',
  'js/app.js',
  'js/backguard.js',
  'js/config.js',
  'js/data.js',
  'js/layout.js',
  'js/seller.js',
  'js/util.js',
  'js/whatsapp.js',
  'js/zoom.js',
  'js/admin/editor.js',
  'js/admin/github.js',
  'js/fiado/access.js',
  'js/fiado/export.js',
  'js/fiado/forms.js',
  'js/fiado/ledger.js',
  'js/fiado/money.js',
  'js/fiado/views.js',
  'js/share/art.js',
  'js/share/caption.js',
  'js/share/share.js',
  'js/system/nav.js',
  'js/system/today.js',
  'js/views/detail.js',
  'js/views/home.js',
  'js/views/list.js',
  'js/views/page.js',
  'js/views/stories.js'
];

const isStaticMedia = url => /\/(img|fonts)\//.test(url.pathname) || /\.(woff2|png|jpe?g|webp|svg)$/i.test(url.pathname);

async function fetchAndCache(req) {
  const res = await fetch(req);
  if (res.ok) {
    const copy = res.clone();
    caches.open(CACHE_NAME).then(cache => cache.put(req, copy));
  }
  return res;
}

function fetchWithTimeout(req, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), ms);
    fetchAndCache(req).then(
      res => { clearTimeout(timer); resolve(res); },
      err => { clearTimeout(timer); reject(err); }
    );
  });
}

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // inclui api.github.com (fiado e edições): nunca passa pelo cache

  // Planilha (CSV): rede sempre, sem cache.
  if (url.pathname.includes('/data/') || url.pathname.endsWith('.csv')) return;

  // Fontes, logos e fotos: responde do cache na hora e atualiza em segundo plano.
  // Fotos trocadas no modo vendedor recebem nome novo com timestamp, evitando imagem antiga presa.
  if (isStaticMedia(url)) {
    event.respondWith(
      caches.match(req).then(hit => {
        const net = fetchAndCache(req).catch(() => hit || Response.error());
        return hit || net;
      })
    );
    return;
  }

  // HTML, CSS e JS: rede primeiro com limite curto; em 4G ruim ou offline, cai rápido no cache.
  event.respondWith(
    fetchWithTimeout(req, NETWORK_TIMEOUT_MS)
      .catch(() => caches.match(req).then(hit => hit || (req.mode === 'navigate' ? caches.match('index.html') : Response.error())))
  );
});
