// Peças compartilhadas das páginas internas (lista e detalhe): topo, estados, rodapé e lembrança da última lista.
import { WHATSAPP_GREETING } from '../config.js';
import { esc, WA_ICON } from '../util.js';
import { AREAS } from '../layout.js';

export const ICON_SEARCH = '<svg class="vt-ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/></svg>';

export const waGeneral = config => config.whatsapp ? `https://wa.me/${config.whatsapp}?text=${encodeURIComponent(WHATSAPP_GREETING)}` : '';

/** Topo: nome da casa (volta ao início) e a troca entre Livros e Produtos. */
export function pageTop(area = '') {
  return `<header class="vt-top pg-top">
    <a class="vt-house" href="#/"><span class="vt-name">Paulo Gama</span><span class="vt-sub">livros e produtos</span></a>
    <nav class="pg-switch" aria-label="Catálogos">${Object.entries(AREAS).map(([k, a]) =>
      `<a href="#/${k}"${k === area ? ' aria-current="page"' : ''}>${esc(a.title)}</a>`).join('')}</nav>
  </header>`;
}

/** Estado da tela: diz o que houve e o que fazer. Nunca afirma o que não sabe. */
export function stateBlock({ title, text, retry = false, config = {}, role = '', more = '' }) {
  const wa = waGeneral(config);
  return `<section class="vt-state"${role ? ` role="${role}"` : ''}>
    <h1>${esc(title)}</h1>
    <p>${esc(text)}</p>
    <div class="vt-foot-acts">
      ${retry ? '<button type="button" class="vt-retry" data-retry>Tentar de novo</button>' : ''}${more}
      ${wa ? `<a class="vt-foot-wa" href="${esc(wa)}" target="_blank" rel="noopener">${WA_ICON}Falar com o Paulo</a>` : ''}
      <a class="vt-foot-link" href="#/">Voltar ao início</a>
    </div>
  </section>`;
}

export const wireRetry = root => root.querySelector('[data-retry]')?.addEventListener('click', () => location.reload());

/** Esqueleto enquanto o catálogo chega (primeira visita, sem cópia no aparelho). */
export function renderPageLoading(root, area = '') {
  root.innerHTML = `<div class="pg vt-loading" aria-busy="true">${pageTop(area)}
    <p class="sr-only" role="status">Carregando o catálogo…</p>
    <div class="pg-wrap pg-skeleton"><span class="vt-sk-line"></span><span class="vt-sk-line short"></span>
      <div class="pg-grid">${'<div class="pg-card pg-card-sk"><span class="pg-cover ratio-livros"></span><span class="vt-sk-line"></span><span class="vt-sk-line short"></span></div>'.repeat(4)}</div></div>
  </div>`;
}

/** Rodapé com o contato. */
export function pageFooter(config) {
  const wa = waGeneral(config);
  return wa ? `<footer class="vt-footer pg-footer"><div class="vt-foot-acts"><a class="vt-foot-wa" href="${esc(wa)}" target="_blank" rel="noopener">${WA_ICON}Falar com o Paulo</a></div></footer>` : '';
}

// A lista que a pessoa estava vendo (com busca e categoria) volta quando ela sai de um item.
const KEY = 'ultima-lista';
export function rememberList(area, hash) {
  try { const m = JSON.parse(sessionStorage.getItem(KEY) || '{}'); m[area] = hash; sessionStorage.setItem(KEY, JSON.stringify(m)); } catch { /* armazenamento bloqueado */ }
}
export function lastList(area) {
  try { return JSON.parse(sessionStorage.getItem(KEY) || '{}')[area] || `#/${area}`; } catch { return `#/${area}`; }
}
