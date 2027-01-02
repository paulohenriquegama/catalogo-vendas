// Telas "Hoje" (#/admin) e "Divulgar" (#/admin/divulgar) do sistema do Paulo (DESIGN.md).
// Nomes de cliente só aparecem dentro da tela; nunca no título da aba nem na URL (só o id).
import { esc, brl } from '../util.js';
import { fmtMoney } from '../fiado/money.js';
import { dmy } from '../fiado/forms.js';
import * as L from '../fiado/ledger.js';
import * as V from '../vendas/ledger.js';
import { contarEstoque } from './stock.js';
import { shareItem } from '../share/share.js';
import { pickToday } from '../views/home.js';
import { AREAS } from '../layout.js';

let ouvinte = null;
const parar = () => {
  if (ouvinte) {
    window.removeEventListener('fiadochange', ouvinte);
    window.removeEventListener('vendaschange', ouvinte);
  }
  ouvinte = null;
};

function saudacao(d = new Date()) {
  const h = d.getHours();
  return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
}
function dataLonga(d = new Date()) {
  const s = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).format(d);
  return s.charAt(0).toUpperCase() + s.slice(1);
}
const primeiroNome = cfg => (cfg?.nome_vendedor || 'Paulo').split(' ')[0];

function textoSync(st) {
  if (st.semCache && st.erro) return '';
  if (st.sincronizando) return 'Buscando as novidades do fiado…';
  if (st.erro) return `Sem conexão com o GitHub agora. ${st.pendentes ? `${st.pendentes} ${st.pendentes === 1 ? 'alteração espera' : 'alterações esperam'} para ser enviadas.` : 'Mostrando a última cópia.'}`;
  if (st.pendentes) return `${st.pendentes} ${st.pendentes === 1 ? 'alteração espera' : 'alterações esperam'} para ser enviadas.`;
  return st.ultimaSync ? `Fiado atualizado em ${dmy(st.ultimaSync.slice(0, 10))} às ${st.ultimaSync.slice(11, 16)}.` : '';
}

/** Data de vencimento mais antiga entre as vendas vencidas do cliente. */
function vencidoDesde(db, id) {
  return L.situacaoVendas(db, id).filter(s => s.vencida).map(s => s.venda.vencimento).sort()[0] || '';
}

function fiadoHTML(db, st) {
  if (st.semCache && st.sincronizando) return `<div class="sy-sk" aria-busy="true"><span></span><span></span><span class="short"></span></div>`;
  if (st.semCache && st.erro) return `<div class="sy-empty" role="alert"><p><strong>Não foi possível buscar o fiado.</strong> Confira a internet e tente de novo.</p>
    <button type="button" class="sy-btn" data-acao="sync">Tentar de novo</button></div>`;
  if (!db.clientes.length) return `<div class="sy-empty"><p><strong>Nenhuma venda fiado ainda.</strong> Quando alguém levar e pagar depois, registre aqui para não esquecer.</p>
    <button type="button" class="sy-btn" data-acao="venda">Registrar a primeira venda</button></div>`;
  const r = L.resumo(db), aVencer = Math.max(0, r.aReceber - r.vencido);
  const cobrar = L.listaClientes(db, 'aberto', '').filter(l => l.vencido).slice(0, 4);
  return `<div class="sy-money">
      <p class="sy-num${r.vencido ? ' sy-num-venc' : ''}"><span>Já venceu</span><strong>${fmtMoney(r.vencido)}</strong></p>
      <p class="sy-num"><span>A vencer</span><strong>${fmtMoney(aVencer)}</strong></p>
    </div>
    <h3 class="sy-sub">${cobrar.length ? 'Para cobrar' : 'Ninguém com conta vencida'}</h3>
    ${cobrar.length ? `<ul class="sy-list">${cobrar.map(l => {
      const desde = vencidoDesde(db, l.cliente.id);
      return `<li><a class="sy-row" href="#/admin/cliente/${encodeURIComponent(l.cliente.id)}">
        <span class="sy-row-text"><strong>${esc(l.cliente.nome)}</strong><small>${fmtMoney(l.valorVencido)} vencido${desde ? ' desde ' + dmy(desde) : ''}</small></span>
        <span class="sy-row-go">Ver</span></a></li>`;
    }).join('')}</ul>` : `<p class="sy-calm">${r.clientesDevendo ? `${r.clientesDevendo} ${r.clientesDevendo === 1 ? 'cliente deve' : 'clientes devem'}, mas ainda dentro do prazo.` : 'Ninguém está devendo no momento.'}</p>`}`;
}

function postHTML(today) {
  return `<section class="sy-post" aria-labelledby="post-h">
    <div class="sy-post-head"><h2 id="post-h">Divulgar hoje</h2><span class="sy-pill">Disparo automático em estudo</span></div>
    ${today.length ? `<ul class="sy-post-items">${today.map(it => `<li><img src="${esc(it.imagem)}" alt="${esc(it.nome)}" loading="lazy"></li>`).join('')}</ul>
      <div class="sy-post-foot"><p>${today.length} destaques de hoje, com a arte pronta para o Status ou os grupos.</p>
      <a class="sy-post-go" href="#/admin/divulgar">Preparar</a></div>` : '<p>O catálogo ainda não carregou. Tente de novo em instantes.</p>'}
  </section>`;
}

/** view: 'hoje' | 'divulgar'. `getCatalog` devolve o catálogo carregado (ou null). */
export function renderToday(root, { view = 'hoje', getCatalog = () => null } = {}) {
  parar();
  const catalog = getCatalog();
  const today = catalog ? pickToday(catalog) : [];
  if (view === 'divulgar') return renderDivulgar(root, catalog, today);

  L.carregar();
  V.carregar();
  const est = contarEstoque(catalog);
  root.innerHTML = `<div class="sy" id="sys">
    <header class="sy-head">
      <p class="sy-date">${esc(dataLonga())}</p>
      <h1 class="sy-hello">${saudacao()}, ${esc(primeiroNome(catalog?.config))}</h1>
      <p class="sy-sync" role="status" data-sync></p>
    </header>
    <div class="sy-grid">
      ${postHTML(today)}
      <section class="sy-fiado" aria-labelledby="fiado-h">
        <div class="sy-sec-head"><h2 id="fiado-h">Fiado</h2><a class="sy-link" href="#/admin/fiado">Ver todos</a></div>
        <div data-fiado></div>
      </section>
      <section class="sy-fiado" aria-labelledby="vendas-h">
        <div class="sy-sec-head"><h2 id="vendas-h">Vendas à vista</h2><a class="sy-link" href="#/admin/vendas">Abrir</a></div>
        <div data-vendas></div>
      </section>
      <section class="sy-fiado" aria-labelledby="estoque-h">
        <div class="sy-sec-head"><h2 id="estoque-h">Estoque</h2><a class="sy-link" href="#/admin/estoque">Ajustar</a></div>
        <div class="sy-money">
          <p class="sy-num${est.acabando ? ' sy-num-venc' : ''}"><span>Acabando (1)</span><strong>${est.acabando}</strong></p>
          <p class="sy-num"><span>Esgotados</span><strong>${est.zerado}</strong></p>
        </div>
        <p class="sy-calm">${est.semControle} ${est.semControle === 1 ? 'item sem controle de estoque.' : 'itens sem controle de estoque.'}</p>
      </section>
    </div>
  </div>`;
  const sys = root.querySelector('#sys');
  const pintar = () => {
    if (!sys.isConnected) { parar(); return; }
    const st = L.status();
    const rvHoje = V.resumoVendas(V.db(), 'hoje');
    const rvMes = V.resumoVendas(V.db(), 'mes');
    sys.querySelector('[data-sync]').textContent = textoSync(st);
    sys.querySelector('[data-fiado]').innerHTML = fiadoHTML(L.db(), st);
    sys.querySelector('[data-vendas]').innerHTML = `<div class="sy-money">
        <p class="sy-num"><span>Hoje</span><strong>${fmtMoney(rvHoje.total)}</strong></p>
        <p class="sy-num"><span>Este mês</span><strong>${fmtMoney(rvMes.total)}</strong></p>
      </div>
      <p class="sy-calm">${rvMes.qtd} ${rvMes.qtd === 1 ? 'venda à vista registrada' : 'vendas à vista registradas'} neste mês.</p>`;
  };
  ouvinte = pintar;
  window.addEventListener('fiadochange', pintar);
  window.addEventListener('vendaschange', pintar);
  sys.addEventListener('click', e => {
    const b = e.target.closest('[data-acao]');
    if (!b) return;
    if (b.dataset.acao === 'sync') L.sincronizar();
    if (b.dataset.acao === 'venda') document.querySelector('#system-nav .sy-sell')?.click();
  });
  pintar();
  L.sincronizar();
  V.sincronizar();
}

function renderDivulgar(root, catalog, today) {
  const cfg = catalog?.config || {};
  const outros = catalog ? ['livros', 'produtos'].flatMap(a => catalog[a]).filter(i => !today.includes(i)) : [];
  const linha = it => `<li class="sy-item" data-brand="${AREAS[it.area].brand}">
      <img src="${esc(it.imagem)}" alt="" loading="lazy">
      <span class="sy-item-text"><strong>${esc(it.nome)}</strong><small>${brl(it.preco_promo || it.preco)}${it.preco_promo ? ' no Pix' : ''}</small></span>
      <span class="sy-item-acts">
        <button type="button" class="sy-chip" data-art="status" data-id="${esc(it.id)}" data-area="${it.area}">Status</button>
        <button type="button" class="sy-chip" data-art="group" data-id="${esc(it.id)}" data-area="${it.area}">Grupo</button>
      </span></li>`;
  root.innerHTML = `<div class="sy" id="sys">
    <header class="sy-head"><h1 class="sy-hello">Divulgar</h1>
      <p class="sy-lead">Toque em Status ou Grupo: a arte é feita na hora, com a legenda pronta para colar.</p></header>
    <section class="sy-auto"><h2>Disparo automático diário</h2>
      <p>Programar um horário para postar sozinho no Status e nos grupos ainda está em estudo. Até lá, prepare aqui e poste com um toque.</p></section>
    ${catalog ? `<h2 class="sy-sub">Destaques de hoje</h2><ul class="sy-items">${today.map(linha).join('')}</ul>
      <details class="sy-more"><summary>Todos os itens (${outros.length})</summary><ul class="sy-items">${outros.map(linha).join('')}</ul></details>`
      : '<p class="sy-calm">O catálogo ainda não carregou. Tente de novo em instantes.</p>'}
  </div>`;
  root.querySelector('#sys').addEventListener('click', e => {
    const b = e.target.closest('[data-art]');
    if (!b || !catalog) return;
    const item = catalog[b.dataset.area].find(i => i.id === b.dataset.id);
    if (item) shareItem(item, b.dataset.area, b.dataset.art, cfg);
  });
}
