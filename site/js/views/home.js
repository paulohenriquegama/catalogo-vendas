// Início do catálogo: "Hoje no catálogo" (DESIGN.md). Destaques do dia em formato de Status, estantes por marca,
// busca nos dois catálogos e contato. Estados: carregando (renderHomeLoading), erro, vazio e busca sem resultado.
import { esc, norm, brl, priceHTML, WA_ICON } from '../util.js';
import { isSeller, askSellerCode } from '../seller.js';
import { shareText } from '../share/share.js';
import { buildStoreMessage } from '../share/caption.js';
import { buildWhatsAppOrderUrl } from '../whatsapp.js';
import { AREAS } from '../layout.js';
import { mountStories, ICON_PAUSE } from './stories.js';
import { ICON_SEARCH, waGeneral } from './page.js';

const SHELF_MAX = 12;
const TODAY_MIN = 4, TODAY_MAX = 6;

/** Alterna produto e livro para as duas marcas aparecerem nos destaques. */
function interleave(a, b) {
  const out = [];
  for (let i = 0; i < Math.max(a.length, b.length); i++) { if (a[i]) out.push(a[i]); if (b[i]) out.push(b[i]); }
  return out;
}

/** Destaques do dia: só itens ativos e com estoque; se poucos forem destaque, completa com os próximos da ordem. */
export function pickToday(catalog) {
  const disp = list => list.filter(i => i.ativo !== false && i.estoque !== 0);
  const prods = disp(catalog.produtos), livs = disp(catalog.livros);
  const marked = interleave(prods.filter(i => i.destaque), livs.filter(i => i.destaque));
  if (marked.length >= TODAY_MIN) return marked.slice(0, TODAY_MAX);
  const rest = interleave(prods.filter(i => !i.destaque), livs.filter(i => !i.destaque));
  return [...marked, ...rest].slice(0, TODAY_MIN);
}

const brandOf = item => AREAS[item.area].brand;

function storyPrice(item) {
  return item.preco_promo
    ? `<p class="vt-price"><strong>${brl(item.preco_promo)}</strong><span class="vt-price-tag">no Pix</span></p>
       <p class="vt-price-alt">ou ${brl(item.preco)} no cartão</p>`
    : `<p class="vt-price"><strong>${brl(item.preco)}</strong></p>`;
}

function slideHTML(item, n, total, config) {
  const a = AREAS[item.area];
  const href = `#/${item.area}/${encodeURIComponent(item.id)}`;
  const sub = item.autor || item.marca_produto || '';
  return `<article class="vt-slide${n === 0 ? ' on' : ''}" data-brand="${a.brand}" aria-roledescription="destaque" aria-label="${n + 1} de ${total}">
    <div class="vt-stage">
      ${item.imagem ? `<img class="vt-photo" src="${esc(item.imagem)}" alt="" ${n ? 'loading="lazy"' : 'fetchpriority="high"'}>` : `<span class="vt-photo-none">${esc(a.title)}</span>`}
      <img class="vt-logo" src="${a.logo}" alt="${esc(a.alt)}">
    </div>
    <div class="vt-body">
      <h2 class="vt-title"><a href="${href}">${esc(item.nome)}</a></h2>
      ${sub ? `<p class="vt-by">${esc(sub)}</p>` : ''}
      ${storyPrice(item)}
      <div class="vt-acts">
        <a class="vt-want" href="${esc(buildWhatsAppOrderUrl(item, item.area, config))}" target="_blank" rel="noopener">${WA_ICON}Quero este</a>
        <a class="vt-more" href="${href}">Detalhes</a>
      </div>
    </div>
  </article>`;
}

function storiesHTML(today, config) {
  const many = today.length > 1;
  return `<section class="vt-today" aria-label="Destaques de hoje">
    ${many ? `<ul class="vt-rings">${today.map((it, n) => `<li><button type="button" class="vt-ring${n === 0 ? ' seen' : ''}" data-go="${n}" data-brand="${brandOf(it)}" aria-current="${n === 0}">
        <span class="vt-ring-img">${it.imagem ? `<img src="${esc(it.imagem)}" alt="">` : ''}</span><span class="vt-ring-name">${esc(it.nome)}</span></button></li>`).join('')}</ul>` : ''}
    <div class="vt-story">
      ${many ? `<div class="vt-bars" aria-hidden="true">${today.map(() => '<i><b></b></i>').join('')}</div>
      <button type="button" class="vt-pause" aria-pressed="false" aria-label="Pausar destaques">${ICON_PAUSE}</button>
      <button type="button" class="vt-prev" aria-label="Destaque anterior"></button>
      <button type="button" class="vt-next" aria-label="Próximo destaque"></button>` : ''}
      <div class="vt-track">${today.map((it, n) => slideHTML(it, n, today.length, config)).join('')}</div>
    </div>
  </section>`;
}

function tileHTML(item) {
  const href = `#/${item.area}/${encodeURIComponent(item.id)}`;
  return `<li><a class="vt-tile" href="${href}">
    <span class="vt-tile-img">${item.imagem ? `<img src="${esc(item.imagem)}" alt="" loading="lazy">` : ''}</span>
    <span class="vt-tile-name">${esc(item.nome)}</span>
    <span class="vt-tile-price">${brl(item.preco_promo || item.preco)}${item.preco_promo ? ' <small>no Pix</small>' : ''}</span></a></li>`;
}

/** Estante da marca. `title`, `link` e `max` permitem usá-la também como "Veja também" na página do item. */
export function shelfHTML(area, items, { title = AREAS[area].title, link = '', max = SHELF_MAX } = {}) {
  if (!items.length) return '';
  const a = AREAS[area];
  const all = link || `Ver ${items.length === 1 ? 'o item' : `os ${items.length}`}`;
  return `<section class="vt-shelf" data-brand="${a.brand}" aria-labelledby="shelf-${area}">
    <header class="vt-shelf-head">
      <img class="vt-shelf-logo" src="${a.logo}" alt="${esc(a.alt)}">
      <h2 id="shelf-${area}">${esc(title)}</h2>
      <a class="vt-shelf-all" href="#/${area}">${esc(all)}</a>
    </header>
    <ul class="vt-row">${items.slice(0, max).map(tileHTML).join('')}${items.length > max ? `<li><a class="vt-tile vt-tile-more" href="#/${area}">Ver todos os ${items.length}</a></li>` : ''}</ul>
  </section>`;
}

function topHTML() {
  return `<header class="vt-top">
    <a class="vt-house" href="#/"><span class="vt-name">Paulo Gama</span><span class="vt-sub">livros e produtos</span></a>
    <form class="vt-search" role="search" data-search hidden>
      <label class="sr-only" for="vt-q">Buscar livros e produtos</label>
      ${ICON_SEARCH}<input id="vt-q" type="search" placeholder="Buscar livros e produtos" autocomplete="off" enterkeyhint="search">
    </form>
    <button type="button" class="vt-search-btn" aria-label="Buscar livros e produtos" aria-expanded="false" data-search-btn>${ICON_SEARCH}</button>
  </header>`;
}

function footerHTML(catalog) {
  const c = catalog.config, wa = waGeneral(c);
  const cond = [c.texto_entrega, c.texto_pagamento].filter(Boolean).map(esc).join(' ');
  return `<footer class="vt-footer">
    ${cond ? `<p class="vt-cond">${cond}</p>` : ''}
    <div class="vt-foot-acts">
      ${wa ? `<a class="vt-foot-wa" href="${esc(wa)}" target="_blank" rel="noopener">${WA_ICON}Falar com o Paulo</a>` : ''}
      ${isSeller() ? '<button type="button" class="vt-foot-link" data-send-store>Enviar catálogo</button>' : '<button type="button" class="vt-foot-link" data-seller-enter>Área do vendedor</button>'}
    </div>
  </footer>`;
}

/** Esqueleto enquanto o catálogo chega (sem cópia guardada no aparelho). */
export function renderHomeLoading(root) {
  root.innerHTML = `<div class="vt vt-loading" aria-busy="true">
    ${topHTML()}
    <p class="sr-only" role="status">Carregando o catálogo…</p>
    <div class="vt-main"><section class="vt-today">
      <ul class="vt-rings" aria-hidden="true">${'<li><span class="vt-ring"><span class="vt-ring-img"></span></span></li>'.repeat(4)}</ul>
      <div class="vt-story vt-sk"><div class="vt-stage"></div><div class="vt-body"><span class="vt-sk-line"></span><span class="vt-sk-line short"></span><span class="vt-sk-btn"></span></div></div>
    </section></div>
  </div>`;
}

function stateHTML(catalog) {
  const wa = waGeneral(catalog.config);
  const waBtn = wa ? `<a class="vt-foot-wa" href="${esc(wa)}" target="_blank" rel="noopener">${WA_ICON}Falar com o Paulo</a>` : '';
  if (catalog.error) return `<section class="vt-state" role="alert">
      <h1>Não foi possível abrir o catálogo</h1>
      <p>A internet parece fraca ou fora do ar, e este aparelho ainda não tem uma cópia do catálogo. Confira a conexão e tente de novo.</p>
      <div class="vt-foot-acts"><button type="button" class="vt-retry" data-retry>Tentar de novo</button>${waBtn}</div>
    </section>`;
  return `<section class="vt-state">
      <h1>O catálogo está sendo atualizado</h1>
      <p>Não há itens disponíveis agora. Fale com o Paulo pelo WhatsApp para saber o que tem.</p>
      <div class="vt-foot-acts">${waBtn}</div>
    </section>`;
}

function resultsHTML(catalog, q) {
  const k = norm(q);
  const hits = ['livros', 'produtos'].flatMap(area => catalog[area].filter(i =>
    norm([i.nome, i.autor, i.marca_produto, i.categoria, i.editora].filter(Boolean).join(' ')).includes(k)));
  if (!hits.length) return `<div class="vt-noresult"><p>Nada encontrado para “${esc(q)}”.</p>
    <p>Veja todos os <a href="#/livros">livros</a> ou todos os <a href="#/produtos">produtos</a>.</p></div>`;
  return `<p class="vt-count" role="status">${hits.length} ${hits.length === 1 ? 'resultado' : 'resultados'}</p>
    <ul class="vt-hits">${hits.slice(0, 40).map(i => `<li><a class="vt-hit" href="#/${i.area}/${encodeURIComponent(i.id)}" data-brand="${brandOf(i)}">
      <span class="vt-hit-img">${i.imagem ? `<img src="${esc(i.imagem)}" alt="" loading="lazy">` : ''}</span>
      <span class="vt-hit-text"><span class="vt-hit-area">${esc(AREAS[i.area].title)}</span><strong>${esc(i.nome)}</strong>${priceHTML(i)}</span></a></li>`).join('')}</ul>`;
}

let lastQuery = '';

export function renderHome(root, catalog) {
  const total = catalog.livros.length + catalog.produtos.length;
  const today = total ? pickToday(catalog) : [];
  root.innerHTML = `<div class="vt">
    <h1 class="sr-only">Catálogo Paulo Gama: livros e produtos</h1>
    ${topHTML()}
    <div class="vt-results" data-results hidden></div>
    <div class="vt-main" data-main>
      ${total ? storiesHTML(today, catalog.config) + `<div class="vt-shelves">${shelfHTML('livros', catalog.livros.filter(i => i.ativo !== false))}${shelfHTML('produtos', catalog.produtos.filter(i => i.ativo !== false))}</div>` : stateHTML(catalog)}
    </div>
    ${total ? footerHTML(catalog) : ''}
  </div>`;

  if (today.length > 1) mountStories(root.querySelector('.vt-today'));

  // Busca: no celular abre pelo botão; em tela larga fica sempre à vista (CSS).
  const form = root.querySelector('[data-search]'), btn = root.querySelector('[data-search-btn]'), input = root.querySelector('#vt-q');
  const results = root.querySelector('[data-results]'), main = root.querySelector('[data-main]');
  const apply = () => {
    const q = input.value.trim(); lastQuery = input.value;
    results.hidden = !q; main.hidden = !!q;
    results.innerHTML = q ? resultsHTML(catalog, q) : '';
  };
  form.hidden = false;
  form.addEventListener('submit', e => { e.preventDefault(); input.blur(); });
  input.addEventListener('input', apply);
  btn.addEventListener('click', () => {
    const open = root.querySelector('.vt').classList.toggle('vt-searching');
    btn.setAttribute('aria-expanded', String(open));
    if (open) input.focus(); else { input.value = ''; apply(); }
  });
  if (lastQuery) { input.value = lastQuery; root.querySelector('.vt').classList.add('vt-searching'); btn.setAttribute('aria-expanded', 'true'); apply(); }

  root.querySelector('[data-send-store]')?.addEventListener('click', () => shareText(buildStoreMessage(catalog.config)));
  root.querySelector('[data-seller-enter]')?.addEventListener('click', askSellerCode);
  root.querySelector('[data-retry]')?.addEventListener('click', () => location.reload());
}
