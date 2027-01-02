// Lista de uma área: faixa da marca, busca, categorias e cartões (DESIGN.md › Faixa da marca, Cartão de item).
import { AREAS } from '../layout.js';
import { esc, norm, priceHTML, estadoNota, ART_ICON, SHARE_ICON } from '../util.js';
import { isSeller } from '../seller.js';
import { shareItem, shareText } from '../share/share.js';
import { buildListMessage } from '../share/caption.js';
import { openNewItem } from '../admin/editor.js';
import { pageTop, pageFooter, stateBlock, wireRetry, rememberList, ICON_SEARCH } from './page.js';

export function attachCoverFallback(root, area) {
  root.querySelectorAll('img[data-cover]').forEach(img => {
    img.addEventListener('error', () => {
      const d = document.createElement('div');
      d.className = 'cover-fallback';
      d.textContent = AREAS[area].title;
      img.replaceWith(d);
    }, { once: true });
  });
}

/** Selos de visibilidade e estoque (Última unidade aparece também para o cliente). */
export function stockBadge(item) {
  const parts = [];
  if (item.estoque === 1) parts.push('<span class="tag tag-last">Última unidade</span>');
  if (isSeller()) {
    if (item.ativo === false) parts.push('<span class="tag tag-out">Oculto</span>');
    if (item.estoque === 0) parts.push('<span class="tag tag-out">Esgotado (oculto)</span>');
    else if (item.estoque !== null && item.estoque !== undefined && item.estoque !== 1) parts.push(`<span class="tag">Estoque: ${item.estoque}</span>`);
  }
  return parts.join('');
}

export function cardHTML(item) {
  const a = AREAS[item.area];
  const by = item.autor || item.marca_produto || '';
  const nota = estadoNota(item.estado);
  const tags = `${nota ? `<span class="tag">${esc(nota)}</span>` : ''}${stockBadge(item)}`;
  return `<a class="pg-card" data-brand="${a.brand}" href="#/${item.area}/${encodeURIComponent(item.id)}">
    <span class="pg-cover ratio-${item.area}">${item.imagem ? `<img data-cover src="${esc(item.imagem)}" alt="" loading="lazy">` : `<span class="cover-fallback">${esc(a.title)}</span>`}</span>
    <span class="pg-card-body">
      <span class="pg-card-title">${esc(item.nome)}</span>
      ${by ? `<span class="pg-by">${esc(by)}</span>` : ''}
      ${tags ? `<span class="pg-tags">${tags}</span>` : ''}
      ${priceHTML(item)}
    </span></a>`;
}

const bandHTML = area => {
  const a = AREAS[area];
  return `<section class="pg-band" data-brand="${a.brand}"><img src="${a.logo}" alt="${esc(a.alt)}"><h1>${esc(a.title)}</h1></section>`;
};

export function renderList(root, { area, params, catalog }) {
  const a = AREAS[area];
  const items = catalog[area];
  const cats = catalog.categorias[area];
  const state = { q: params.get('q') || '', cat: params.get('cat') || '', ord: params.get('ord') || '' };
  rememberList(area, location.hash);

  // Sem internet e sem cópia no aparelho: não é "nada encontrado", é "não consegui abrir".
  if (catalog.error && !items.length) {
    root.innerHTML = `<div class="pg">${pageTop(area)}${bandHTML(area)}${stateBlock({
      title: 'Não foi possível abrir o catálogo',
      text: 'A internet parece fraca ou fora do ar, e este aparelho ainda não tem uma cópia do catálogo. Confira a conexão e tente de novo.',
      retry: true, config: catalog.config, role: 'alert' })}</div>`;
    wireRetry(root);
    return;
  }
  if (!items.length) {
    root.innerHTML = `<div class="pg">${pageTop(area)}${bandHTML(area)}${stateBlock({
      title: `Ainda não há ${a.title.toLowerCase()} disponíveis`,
      text: 'O catálogo está sendo atualizado. Fale com o Paulo pelo WhatsApp para saber o que tem.', config: catalog.config })}</div>`;
    return;
  }

  root.innerHTML = `<div class="pg">
    ${pageTop(area)}
    ${bandHTML(area)}
    <div class="pg-wrap">
      <div class="pg-search"><label class="sr-only" for="q">Buscar em ${esc(a.title.toLowerCase())}</label>${ICON_SEARCH}
        <input id="q" type="search" placeholder="${area === 'livros' ? 'Buscar título ou autor' : 'Buscar nome ou marca'}" value="${esc(state.q)}" autocomplete="off" enterkeyhint="search"></div>
      <div class="chips" id="chips" role="group" aria-label="Categorias"></div>
      <div class="pg-list-bar">
        <p class="pg-count" id="count" role="status" aria-live="polite"></p>
        <label class="pg-sort"><span class="sr-only">Ordenar por</span>
          <select id="sort" aria-label="Ordenar por">
            <option value=""${state.ord === '' ? ' selected' : ''}>Destaques</option>
            <option value="menor"${state.ord === 'menor' ? ' selected' : ''}>Menor preço</option>
            <option value="maior"${state.ord === 'maior' ? ' selected' : ''}>Maior preço</option>
          </select>
        </label>
      </div>
      ${isSeller() ? `<div class="seller-list-acts"><button type="button" class="btn btn-primary" id="new-item">+ Novo ${area === 'livros' ? 'livro' : 'produto'}</button><button type="button" class="btn btn-secondary send-list" id="send-list" hidden></button></div>` : '<button type="button" class="btn btn-primary btn-block send-list" id="send-list" hidden></button>'}
      <div class="pg-grid" id="grid"></div>
      <div class="pg-empty" id="empty" hidden>
        <p><strong>Nada encontrado para essa busca.</strong></p>
        <p>Confira a escrita ou veja tudo de ${esc(a.title.toLowerCase())}.</p>
        <button class="btn btn-secondary" id="clear" type="button">Limpar busca e filtros</button>
      </div>
    </div>
    ${pageFooter(catalog.config)}
  </div>`;

  const $ = s => root.querySelector(s);
  const grid = $('#grid'), chips = $('#chips');
  const seller = isSeller();
  const send = $('#send-list');
  let shown = [];
  send.addEventListener('click', () => shareText(buildListMessage(shown, area, state, catalog.config)));
  $('#new-item')?.addEventListener('click', () => openNewItem(area, catalog, () => renderList(root, { area, params, catalog })));
  grid.addEventListener('click', e => {
    const b = e.target.closest('[data-share-id]'); if (!b) return;
    const item = items.find(i => i.id === b.dataset.shareId);
    if (item) shareItem(item, area, 'status', catalog.config);
  });

  function syncURL(push) {
    const p = new URLSearchParams();
    if (state.q) p.set('q', state.q);
    if (state.cat) p.set('cat', state.cat);
    if (state.ord) p.set('ord', state.ord);
    const qs = p.toString();
    const url = `#/${area}${qs ? '?' + qs : ''}`;
    if (url !== location.hash) history[push ? 'pushState' : 'replaceState'](null, '', url);
    rememberList(area, url);
    window.dispatchEvent(new Event('urlsync'));
  }

  function draw() {
    const all = ['', ...cats];
    if (chips.children.length === all.length) { [...chips.children].forEach((b, i) => b.setAttribute('aria-pressed', String(all[i] === state.cat))); } // atualiza no lugar para a cor poder transitar
    else chips.innerHTML = all.map(c =>
      `<button type="button" class="chip" data-cat="${esc(c)}" aria-pressed="${c === state.cat}">${c ? esc(c) : 'Todas'}</button>`).join('');
    const q = norm(state.q);
    const list = items.filter(i =>
      (!state.cat || i.categoria === state.cat) &&
      (!q || norm([i.nome, i.autor, i.marca_produto, i.categoria].join(' ')).includes(q)));
    const effPrice = i => i.preco_promo || i.preco;
    if (state.ord === 'menor') list.sort((x, y) => effPrice(x) - effPrice(y));
    else if (state.ord === 'maior') list.sort((x, y) => effPrice(y) - effPrice(x));
    grid.innerHTML = seller
      ? list.map(i => `<div class="card-wrap">${cardHTML(i)}${i.ativo === false || i.estoque === 0 ? '' : `<button type="button" class="card-share" data-share-id="${esc(i.id)}" aria-label="Gerar arte de ${esc(i.nome)}" title="Gerar arte para o WhatsApp">${ART_ICON}</button>`}</div>`).join('')
      : list.map(cardHTML).join('');
    grid.classList.toggle('enter', !grid.dataset.drawn); grid.dataset.drawn = '1'; // escalonado so na 1a pintura
    attachCoverFallback(grid, area);
    shown = list;
    const available = list.filter(i => i.ativo !== false && i.estoque !== 0).length;
    send.hidden = !seller || !available;
    send.innerHTML = `${SHARE_ICON} Enviar ${state.cat ? esc(state.cat) : state.q ? 'resultado da busca' : 'lista completa'} (${available})`;
    $('#count').textContent = `${list.length} ${list.length === 1 ? 'item' : 'itens'}${state.cat ? ` em ${state.cat}` : ''}`;
    $('#empty').hidden = list.length > 0;
  }

  $('#q').addEventListener('input', e => { state.q = e.target.value; syncURL(false); draw(); });
  chips.addEventListener('click', e => {
    const b = e.target.closest('.chip'); if (!b) return;
    state.cat = b.dataset.cat; syncURL(true); draw();
  });
  $('#sort').addEventListener('change', e => { state.ord = e.target.value; syncURL(false); draw(); });
  $('#clear').addEventListener('click', () => { state.q = ''; state.cat = ''; state.ord = ''; $('#q').value = ''; $('#sort').value = ''; syncURL(true); draw(); });
  draw();
}
