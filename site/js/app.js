// Inicialização e roteador por hash:
// #/, #/livros, #/produtos, #/livros/<id>, #/produtos/<id>  (lista aceita ?q=...&cat=...)
// #/admin (Hoje), #/admin/fiado, #/admin/cliente/<id> e #/admin/divulgar: sistema do Paulo
// (só modo vendedor + PIN; código em js/system/ e js/fiado/, carregado sob demanda)
import { loadCatalog, onlyInStock } from './data.js';
import { renderHome, renderHomeLoading } from './views/home.js';
import { renderList } from './views/list.js';
import { renderDetail } from './views/detail.js';
import { AREAS } from './layout.js';
import { checkSellerParam, renderSellerBadge, isSeller } from './seller.js';
import { isAdmin } from './fiado/access.js';
import { renderSystemNav, removeSystemNav } from './system/nav.js';
import { renderPageLoading } from './views/page.js';
import { syncBagFab } from './bag.js';

let catalog = null;
let adminSeq = 0;
const BASE_TITLE = document.title;
const scrolls = new Map(); // posição de rolagem por hash
let lastKey = null;

function parseHash() {
  const [path, query = ''] = location.hash.replace(/^#\/?/, '').split('?');
  const [area, id] = path.split('/');
  return { area, id: id ? decodeURIComponent(id) : '', params: new URLSearchParams(query) };
}

function route() {
  const root = document.getElementById('app');
  checkSellerParam();
  renderSellerBadge();
  if (lastKey !== null) scrolls.set(lastKey, window.scrollY);
  const { area, id, params } = parseHash();
  isAdmin(); // sem o selo do vendedor, tranca a gestão
  document.body.classList.remove('has-buy'); // a barra de compra só existe na página do item
  document.body.dataset.area = area === 'admin' ? 'admin' : '';
  syncBagFab(catalog?.config || {}, { hidden: area === 'admin' || !catalog });
  if (area === 'admin') { routeAdmin(root); return; }
  removeSystemNav();
  adminSeq++; // sair da gestão enquanto ela ainda carrega: a tela da gestão não pode aparecer depois por cima
  // O catálogo ainda não chegou (primeira visita, rede lenta): mostra o esqueleto da tela pedida. Quando chegar, route() roda de novo.
  if (!catalog) {
    if (AREAS[area]) renderPageLoading(root, area); else renderHomeLoading(root);
    lastKey = null; window.scrollTo(0, 0);
    return;
  }
  const view = isSeller() ? catalog : onlyInStock(catalog);
  if (AREAS[area]) {
    document.body.dataset.brand = 'home'; // a casa é neutra; a cor da marca vem com o item (data-brand nos blocos)
    // Título da aba e do histórico. Rotas de gestão (fiado) devem usar título genérico, nunca nome de cliente.
    const found = id && view[area].find(i => i.id === id);
    document.title = `${found ? found.nome : AREAS[area].title} · ${BASE_TITLE}`;
    if (id) renderDetail(root, { area, id, catalog: view, fullCatalog: catalog });
    else renderList(root, { area, params, catalog: view });
  } else {
    document.title = BASE_TITLE;
    document.body.dataset.brand = 'home';
    renderHome(root, view);
  }
  lastKey = location.hash;
  window.scrollTo(0, scrolls.get(location.hash) || 0);
}

function routeAdmin(root) {
  if (!isSeller()) { location.replace('#/'); return; } // sem modo vendedor, volta para a home
  // Título genérico: nunca nome de cliente na aba nem no histórico.
  document.title = `Gestão · ${BASE_TITLE}`;
  document.body.dataset.brand = 'home';
  const [, sub, cid] = location.hash.replace(/^#\/?/, '').split('?')[0].split('/');
  const clienteId = sub === 'cliente' && cid ? decodeURIComponent(cid) : '';
  // A tela já está aberta nesta rota (o catálogo terminou de atualizar): não apaga o que foi digitado.
  if (lastKey === location.hash && isAdmin() && root.querySelector('#adm')) return;
  const seq = ++adminSeq, getCatalog = () => catalog;
  const tela = !isAdmin() ? 'pin' : sub === 'cliente' || sub === 'fiado' ? 'fiado' : sub === 'divulgar' ? 'divulgar' : sub === 'estoque' ? 'estoque' : sub === 'vendas' ? 'vendas' : 'hoje';
  if (tela === 'pin') removeSystemNav();
  Promise.all([
    import('./fiado/views.js'),
    import('./system/today.js'),
    import('./fiado/forms.js'),
    import('./system/stock.js'),
    import('./vendas/views.js'),
  ]).then(([fiado, today, forms, stock, vendas]) => {
    if (seq !== adminSeq) return;
    if (tela === 'pin' || tela === 'fiado') fiado.renderAdmin(root, clienteId, getCatalog);
    else if (tela === 'estoque') stock.renderStock(root, getCatalog);
    else if (tela === 'vendas') vendas.renderVendas(root, getCatalog);
    else today.renderToday(root, { view: tela, getCatalog });
    if (tela !== 'pin') renderSystemNav(tela === 'estoque' || tela === 'vendas' ? 'hoje' : tela, () => forms.openNovaVenda({ clienteId, getCatalog }));
    window.scrollTo(0, 0);
  });
  lastKey = location.hash;
}

// A lista troca a URL sem navegar (busca/filtro): mantém a chave de rolagem em dia.
window.addEventListener('urlsync', () => { lastKey = location.hash; });

window.addEventListener('hashchange', route);
window.addEventListener('scroll', () => { if (lastKey !== null) scrolls.set(lastKey, window.scrollY); }, { passive: true });

// Sem cópia no aparelho, o início mostra o esqueleto enquanto o catálogo chega (antes ficava em branco).
{
  const { area } = parseHash();
  if (!area) renderHomeLoading(document.getElementById('app'));
  else if (AREAS[area]) renderPageLoading(document.getElementById('app'), area);
}
loadCatalog({ onUpdate: c => { catalog = c; route(); } }).then(c => { catalog = c; route(); });

// Service worker: cache do site para abrir rápido (ver sw.js).
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
}
