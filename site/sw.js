// Service worker do Catálogo Paulo Gama.
// Pré-carrega o casco público (HTML, CSS, fontes, logos, ícones e o grafo estático de JS).
// Módulos pesados da gestão (fiado/ e system/today.js) entram no cache sob demanda.
// Os CSVs em /data/ não passam pelo cache: sempre vão à rede (o cache dos dados fica no localStorage).
const CACHE_VERSION = 'v15';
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
  'js/bag.js',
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
  'js/share/art.js',
  'js/share/caption.js',
  'js/share/share.js',
  'js/system/nav.js',
  'js/views/detail.js',
  'js/views/home.js',
  'js/views/list.js',
  'js/views/page.js',
  'js/views/stories.js'
];

const isStaticMedia = url => /\/(img|fonts)\//.test(url.pathname) || /\.(woff2|png|jpe?g|webp|svg)$/i.test(url.pathname);
const isImmutableMedia = url => /\.woff2$/i.test(url.pathname) || /\/img\/items\/[^/]+-\d+\.(jpe?g|webp|png)$/i.test(url.pathname);

function cacheKeyFor(req, url) {
  // Evita gravar entradas separadas para navegações com querystring (ex.: ?vendedor=...).
  if (req.mode === 'navigate' && url.search) return new Request('index.html');
  return req;
}

function storeInCache(key, res) {
  if (!res || !res.ok) return Promise.resolve();
  const copy = res.clone();
  return caches.open(CACHE_NAME).then(cache => cache.put(key, copy)).catch(() => {});
}

async function fetchAndCache(req, key, signal) {
  const res = await fetch(req, signal ? { signal } : undefined);
  if (res.ok) await storeInCache(key, res);
  return res;
}

function fetchWithTimeout(req, key, ms) {
  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = setTimeout(() => controller?.abort(), ms);
  return fetchAndCache(req, key, controller?.signal).finally(() => clearTimeout(timer));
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

  // Planilha (CSV) e páginas de prévia/redirect (/p/<id>/): rede sempre, sem cache.
  if (url.pathname.includes('/data/') || url.pathname.endsWith('.csv') || url.pathname.includes('/p/')) return;

  const key = cacheKeyFor(req, url);

  // Fontes e fotos versionadas por timestamp: imutáveis, cache primeiro sem revalidar no 4G.
  if (isImmutableMedia(url)) {
    event.respondWith(
      caches.match(key).then(hit => hit || fetchAndCache(req, key))
    );
    return;
  }

  // Logos e fotos sem timestamp: responde do cache na hora e atualiza em segundo plano com waitUntil.
  if (isStaticMedia(url)) {
    event.respondWith(
      caches.match(key).then(hit => {
        const net = fetchAndCache(req, key).catch(() => hit || Response.error());
        if (hit) {
          event.waitUntil(net);
          return hit;
        }
        return net;
      })
    );
    return;
  }

  // HTML, CSS e JS: rede primeiro com limite curto e AbortController para evitar resposta atrasada/versão mista.
  event.respondWith(
    fetchWithTimeout(req, key, NETWORK_TIMEOUT_MS)
      .catch(() => caches.match(key).then(hit => hit || (req.mode === 'navigate' ? caches.match('index.html') : Response.error())))
  );
});
