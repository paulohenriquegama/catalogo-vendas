// Telas do fiado (E11, §5.11.6): Painel (#/admin), Cliente (#/admin/cliente/<id>) e PIN.
// Redesenha no evento `fiadochange`. Nunca põe nome de cliente em document.title nem na URL (só o id).
import { esc } from '../util.js';
import { getToken, setToken } from '../admin/github.js';
import { toast } from '../share/share.js';
import { isAdmin, temPin, criarPin, entrar, esqueciPin } from './access.js';
import { fmtMoney } from './money.js';
import { ICON_SEARCH } from '../views/page.js';
import { textoCobranca, urlWhatsApp, quandoVence } from './export.js';
import {
  dmy, FORMAS, avisosEstoque, openNovaVenda, openPagamento, openEditarCliente, openCancelar, openConfig, openExportar,
} from './forms.js';
import * as L from './ledger.js';

let desenhar = null;
let busca = '', filtro = 'aberto'; // lembrados enquanto a gestão está aberta

function ouvir() {
  if (desenhar) window.removeEventListener('fiadochange', desenhar);
  desenhar = null;
}

const SITUACAO = { paga: 'Paga', parcial: 'Parcial', aberto: 'Em aberto', cancelada: 'Cancelada' };
const selo = (txt, tipo = '') => `<span class="pill${tipo ? ' pill-' + tipo : ''}">${esc(txt)}</span>`;

function textoStatus(st) {
  const partes = [];
  if (st.sincronizando) partes.push('Sincronizando...');
  if (st.pendentes) partes.push(`${st.pendentes} ${st.pendentes === 1 ? 'alteração aguardando' : 'alterações aguardando'} envio`);
  if (st.erro) partes.push(st.erro);
  if (st.rejeitadas.length) partes.push(`${st.rejeitadas.length} ${st.rejeitadas.length === 1 ? 'alteração descartada' : 'alterações descartadas'}: ${st.rejeitadas[0].motivo}`);
  if (!partes.length) partes.push(st.semCache ? 'Sem dados ainda.' : `Atualizado${st.ultimaSync ? ' em ' + dmy(st.ultimaSync.slice(0, 10)) + ' às ' + st.ultimaSync.slice(11, 16) : ''}.`);
  return partes.join(' · ');
}

/** `getCatalog` devolve o catálogo já carregado (ou null); lido na hora da busca, pois pode chegar depois da tela. */
export function renderAdmin(root, clienteId = '', getCatalog = () => null) {
  ouvir();
  if (!isAdmin()) return renderPin(root);
  L.carregar();
  root.innerHTML = `<div class="sy fiado" id="adm">
    <header class="sy-head">
      ${clienteId ? '<a class="pg-crumb fi-crumb" href="#/admin/fiado">← Fiado</a>' : '<h1 class="sy-hello">Fiado</h1>'}
      <p class="sy-sync"><span data-status role="status"></span> <button type="button" class="sy-link fi-sync" data-acao="sync">Sincronizar</button></p>
    </header>
    <div data-avisos></div>
    <div data-corpo>${clienteId ? '' : painelBase()}</div>
  </div>`;
  const adm = root.querySelector('#adm'), $ = s => adm.querySelector(s);

  const pintar = () => {
    if (!location.hash.startsWith('#/admin') || !adm.isConnected) { ouvir(); return; }
    const st = L.status(), db = L.db();
    $('[data-status]').textContent = textoStatus(st);
    $('[data-status]').classList.toggle('warn', !!(st.pendentes || st.erro));
    $('[data-avisos]').innerHTML = avisosEstoque.map((a, n) => `<div class="fi-aviso" role="alert"><p>${esc(a)}</p><button type="button" class="btn btn-secondary" data-acao="dispensar" data-n="${n}">Dispensar</button></div>`).join('');
    if (clienteId) $('[data-corpo]').innerHTML = htmlCliente(db, clienteId);
    else {
      const ul = $('[data-lista]');
      $('[data-resumo]').innerHTML = htmlResumo(db); ul.innerHTML = htmlLista(db);
      ul.classList.toggle('enter', !ul.dataset.drawn); ul.dataset.drawn = '1'; // escalonado só na 1ª pintura (busca e filtro não repetem)
    }
  };
  desenhar = pintar;
  window.addEventListener('fiadochange', pintar);

  if (!clienteId) {
    const campo = $('[data-busca]');
    campo.value = busca;
    campo.addEventListener('input', () => { busca = campo.value; pintar(); });
    adm.querySelectorAll('[data-filtro]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.filtro === filtro)));
  }

  adm.addEventListener('click', e => {
    const b = e.target.closest('[data-acao], [data-filtro]');
    if (!b) return;
    if (b.dataset.filtro) {
      filtro = b.dataset.filtro;
      adm.querySelectorAll('[data-filtro]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      pintar(); return;
    }
    const { acao, tipo, id } = b.dataset;
    if (acao === 'sync') L.sincronizar();
    else if (acao === 'dispensar') { avisosEstoque.splice(Number(b.dataset.n), 1); pintar(); }
    else if (acao === 'venda') openNovaVenda({ clienteId, getCatalog });
    else if (acao === 'pagamento') openPagamento(clienteId);
    else if (acao === 'editar') openEditarCliente(clienteId);
    else if (acao === 'cancelar') openCancelar(tipo, id);
    else if (acao === 'config') openConfig();
    else if (acao === 'exportar') openExportar();
    else if (acao === 'cobrar') cobrar(clienteId);
  });

  pintar();
  L.sincronizar();
}

// ---------- Painel ----------

const painelBase = () => `
  <div class="sy-fiado" data-resumo></div>
  <div class="fi-acts"><button type="button" class="btn btn-primary" data-acao="venda">Nova venda fiado</button></div>
  <div class="pg-search fi-busca"><label class="sr-only" for="fi-q">Buscar cliente</label>${ICON_SEARCH}
    <input id="fi-q" type="search" data-busca placeholder="Buscar cliente pelo nome" autocomplete="off"></div>
  <div class="chips fiado-filtros" role="group" aria-label="Filtro">
    <button type="button" class="chip" data-filtro="aberto" aria-pressed="true">Em aberto</button>
    <button type="button" class="chip" data-filtro="quitados" aria-pressed="false">Quitados</button>
    <button type="button" class="chip" data-filtro="todos" aria-pressed="false">Todos</button>
  </div>
  <ul class="fi-clientes" data-lista></ul>
  <details class="fi-mais"><summary>Mais opções</summary>
    <div class="fi-mais-acts"><button type="button" class="btn btn-secondary" data-acao="exportar">Exportar planilha</button>
    <button type="button" class="btn btn-secondary" data-acao="config">Configurações</button></div></details>`;

/** Menor data de vencimento entre as vendas que casam com o filtro (AAAA-MM-DD), ou ''. */
const primeiraData = (db, id, vencida) => L.situacaoVendas(db, id).filter(s => s.falta > 0 && s.vencida === vencida && s.venda.vencimento).map(s => s.venda.vencimento).sort()[0] || '';

function htmlResumo(db) {
  const r = L.resumo(db), aVencer = Math.max(0, r.aReceber - r.vencido);
  return `<div class="sy-money">
      <p class="sy-num${r.vencido ? ' sy-num-venc' : ''}"><span>Já venceu</span><strong>${fmtMoney(r.vencido)}</strong></p>
      <p class="sy-num"><span>A vencer</span><strong>${fmtMoney(aVencer)}</strong></p>
    </div>
    <p class="sy-calm">${r.clientesDevendo ? `${r.clientesDevendo} ${r.clientesDevendo === 1 ? 'cliente deve' : 'clientes devem'} no total, ${fmtMoney(r.aReceber)} a receber.` : 'Ninguém está devendo no momento.'}</p>`;
}

function htmlLista(db) {
  const lista = L.listaClientes(db, filtro, busca);
  if (!lista.length) {
    const vazio = busca ? 'Nenhum cliente com esse nome.' : filtro === 'aberto' ? 'Ninguém está devendo no momento.' : 'Nenhum cliente por aqui.';
    return `<li class="fi-vazio">${vazio}</li>`;
  }
  return lista.map(l => {
    const desde = l.vencido ? primeiraData(db, l.cliente.id, true) : '';
    const apoio = l.vencido ? `<small class="fi-venc">${fmtMoney(l.valorVencido)} vencido${desde ? ' desde ' + dmy(desde) : ''}</small>`
      : `<small>${l.maisAntiga ? 'Compra em aberto desde ' + dmy(l.maisAntiga) : 'Sem dívida'}</small>`;
    return `<li><a class="fi-row${l.vencido ? ' fi-row-venc' : ''}" href="#/admin/cliente/${encodeURIComponent(l.cliente.id)}">
    <span class="fi-avatar" aria-hidden="true">${esc(iniciais(l.cliente.nome))}</span>
    <span class="fi-nome"><strong>${esc(l.cliente.nome)}</strong>${apoio}</span>
    <span class="fi-valor"><strong>${fmtMoney(l.saldo)}</strong>${l.vencido ? selo('vencido', 'venc') : ''}</span></a></li>`;
  }).join('');
}

// ---------- Cliente ----------

/** "86900000001" vira "(86) 90000-0001". Se não reconhecer o formato, devolve como veio. */
export function formatarTelefone(t) {
  let n = String(t ?? '').replace(/\D/g, '');
  if ((n.length === 12 || n.length === 13) && n.startsWith('55')) n = n.slice(2);
  if (n.length === 11) return `(${n.slice(0, 2)}) ${n.slice(2, 7)}-${n.slice(7)}`;
  if (n.length === 10) return `(${n.slice(0, 2)}) ${n.slice(2, 6)}-${n.slice(6)}`;
  return String(t ?? '');
}

function htmlCliente(db, id) {
  const c = db.clientes.find(x => x.id === id);
  if (!c) return '<p class="notice">Cliente não encontrado. Se acabou de criar, aguarde a sincronização.</p>';
  const saldo = L.saldoCliente(db, id);
  const sit = L.situacaoVendas(db, id);
  const vencido = sit.filter(s => s.vencida).reduce((t, s) => t + s.falta, 0);
  const aVencer = Math.max(0, saldo - vencido);
  const desde = primeiraData(db, id, true), quando = quandoVence(sit.filter(s => s.falta > 0 && !s.vencida).map(s => s.venda.vencimento || ''));
  const vendas = sit.map(s => ({ data: s.venda.data, criado: s.venda.criado, html: cartaVenda(s) }));
  const pagos = db.pagamentos.filter(p => p.cliente === id).map(p => ({ data: p.data, criado: p.criado, html: cartaPagamento(p) }));
  const hist = [...vendas, ...pagos].sort((a, b) => (b.data + b.criado).localeCompare(a.data + a.criado));
  const contato = [c.telefone ? formatarTelefone(c.telefone) : 'Sem telefone cadastrado', c.obs].filter(Boolean).map(esc).join(' · ');
  const saldoHtml = saldo > 0
    ? `<div class="sy-money">
        <p class="sy-num${vencido ? ' sy-num-venc' : ''}"><span>Já venceu</span><strong>${fmtMoney(vencido)}</strong>${vencido && desde ? `<em>desde ${dmy(desde)}</em>` : ''}</p>
        <p class="sy-num"><span>A vencer</span><strong>${fmtMoney(aVencer)}</strong>${aVencer ? `<em>${quando || 'sem prazo'}</em>` : ''}</p>
      </div>
      <p class="fi-total">Deve no total <strong>${fmtMoney(saldo)}</strong></p>`
    : `<div class="fi-quitado"><strong>Quitado</strong><span>Este cliente não deve nada agora.</span></div>`;
  return `<h1 class="sy-hello fi-h1">${esc(c.nome)}</h1>
    <p class="sy-sync fi-contato">${contato}</p>
    <section class="sy-fiado fi-saldo" aria-label="Saldo">${saldoHtml}</section>
    <div class="fi-acts">
      <button type="button" class="btn btn-primary" data-acao="pagamento">Registrar pagamento</button>
      <button type="button" class="btn btn-secondary" data-acao="venda">Nova venda</button>
      <button type="button" class="btn btn-secondary" data-acao="cobrar" aria-label="Cobrar no WhatsApp">Cobrar</button>
      <button type="button" class="fi-edit" data-acao="editar">Editar cliente</button>
    </div>
    <h2 class="sy-sub">Histórico</h2>
    <ul class="fi-hist">${hist.map(h => h.html).join('') || '<li class="fi-vazio">Sem movimentos ainda.</li>'}</ul>`;
}

function cartaVenda({ venda: v, pago, falta, situacao, vencida }) {
  const cancel = v.cancelada;
  return `<li class="fi-carta${cancel ? ' fi-cancelado' : ''}">
    <div class="fi-carta-topo"><strong>Venda · ${dmy(v.data)}</strong>
      <span class="fi-selos">${selo(SITUACAO[situacao], situacao)}${vencida ? selo('vencida', 'venc') : ''}</span></div>
    <ul class="fi-itens">${v.itens.map(i => `<li>${i.qtd}x ${esc(i.nome)} <span class="muted">· ${fmtMoney(i.preco)}</span></li>`).join('')}</ul>
    <p class="fi-valores"><span>Total <strong>${fmtMoney(v.total)}</strong></span>${cancel ? '' : `<span>Pago ${fmtMoney(pago)}</span><span>Falta <strong>${fmtMoney(falta)}</strong></span>`}</p>
    ${v.vencimento && !cancel ? `<p class="fi-nota${vencida ? ' fi-venc' : ''}">${vencida ? 'Venceu' : 'Vence'} em ${dmy(v.vencimento)}</p>` : ''}
    ${v.obs ? `<p class="fi-nota">${esc(v.obs)}</p>` : ''}
    ${cancel ? `<p class="fi-nota">Cancelada em ${dmy(cancel.em.slice(0, 10))}: ${esc(cancel.motivo)}</p>`
      : `<button type="button" class="btn-text-danger" data-acao="cancelar" data-tipo="venda" data-id="${esc(v.id)}">Cancelar venda</button>`}</li>`;
}

function cartaPagamento(p) {
  const cancel = p.cancelado;
  return `<li class="fi-carta fi-carta-pag${cancel ? ' fi-cancelado' : ''}">
    <div class="fi-carta-topo"><strong>Pagamento · ${dmy(p.data)}</strong><span class="fi-selos">${cancel ? selo('Cancelado', 'cancelada') : selo(FORMAS[p.forma] || 'Outro', 'ok')}</span></div>
    <p class="fi-valores"><span>Valor <strong>${fmtMoney(p.valor)}</strong></span></p>
    ${p.obs ? `<p class="fi-nota">${esc(p.obs)}</p>` : ''}
    ${cancel ? `<p class="fi-nota">Cancelado em ${dmy(cancel.em.slice(0, 10))}: ${esc(cancel.motivo)}</p>`
      : `<button type="button" class="btn-text-danger" data-acao="cancelar" data-tipo="pagamento" data-id="${esc(p.id)}">Cancelar pagamento</button>`}</li>`;
}

// ---------- Cobrança ----------

/** Abre o WhatsApp com o texto pronto. Sem telefone, copia o texto. Chamado direto do toque (sem await antes do window.open). */
function cobrar(clienteId) {
  const db = L.db(), c = db.clientes.find(x => x.id === clienteId);
  const texto = textoCobranca(db, clienteId);
  if (!c) return;
  if (!texto) { toast('Este cliente não tem saldo em aberto.'); return; }
  const url = urlWhatsApp(c.telefone, texto);
  if (url) { window.open(url, '_blank', 'noopener'); return; }
  const copiado = () => toast('Sem telefone cadastrado. Texto copiado, é só colar.');
  const falhou = () => { prompt('Sem telefone cadastrado. Copie o texto:', texto); };
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(texto).then(copiado, falhou); else falhou();
}

// ---------- PIN (único conteúdo mostrado enquanto bloqueado) ----------

function renderPin(root) {
  const primeiro = !temPin(), semChave = !getToken();
  const ajudaChave = '<small>É a chave de acesso do GitHub, a mesma usada para editar itens. Se ainda não tem, abra a edição de um item no catálogo: lá está o passo a passo.</small>';
  root.innerHTML = `<div class="sy fiado fiado-pin"><header class="sy-head"><a class="pg-crumb fi-crumb" href="#/">← Catálogo</a><h1 class="sy-hello">Gestão do fiado</h1>
      <p class="sy-sync">${primeiro ? 'Crie um PIN para proteger as contas neste aparelho.' : 'Digite o PIN para entrar.'}</p></header>
    <form id="f-pin" class="edit-form fiado-form fi-card">
      ${semChave ? `<label>Chave do GitHub<input name="chave" type="password" autocomplete="off" required>${ajudaChave}</label>` : ''}
      <label>${primeiro ? 'PIN (4 a 6 números)' : 'PIN'}<input name="pin" type="password" inputmode="numeric" pattern="\\d{4,6}" maxlength="6" autocomplete="off" required></label>
      ${primeiro ? '<label>Repita o PIN<input name="pin2" type="password" inputmode="numeric" pattern="\\d{4,6}" maxlength="6" autocomplete="off" required></label>' : ''}
      <p class="notice" id="adm-msg" role="alert" hidden></p>
      <button class="btn btn-primary btn-block" type="submit">${primeiro ? 'Criar PIN' : 'Entrar'}</button>
    </form>
    ${primeiro ? '' : `<details class="fi-mais fiado-esqueci"><summary>Esqueci o PIN</summary><form id="f-esqueci" class="edit-form fiado-form fi-card">
      <label>Chave do GitHub (cole de novo)<input name="chave" type="password" autocomplete="off" required></label>
      <label>PIN novo<input name="pin" type="password" inputmode="numeric" pattern="\\d{4,6}" maxlength="6" autocomplete="off" required></label>
      <p class="notice" id="esq-msg" role="alert" hidden></p>
      <button class="btn btn-secondary btn-block" type="submit">Criar novo PIN</button></form></details>`}</div>`;
  const msg = (t, id = '#adm-msg') => { const m = root.querySelector(id); if (!m) return; m.textContent = t; m.hidden = !t; };
  const volta = () => window.dispatchEvent(new HashChangeEvent('hashchange'));
  root.querySelector('#f-pin').addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.target;
    try {
      if (primeiro && f.pin.value !== f.pin2.value) { msg('Os dois PINs não são iguais. Digite de novo.'); return; }
      if (f.chave?.value.trim()) setToken(f.chave.value.trim());
      if (primeiro) await criarPin(f.pin.value);
      else if (!await entrar(f.pin.value)) { msg('PIN incorreto.'); return; }
      volta();
    } catch (err) { msg(err.message); }
  });
  root.querySelector('#f-esqueci')?.addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.target;
    msg('Conferindo a chave...', '#esq-msg');
    try { await esqueciPin(f.chave.value, f.pin.value); volta(); } catch (err) { msg(err.message, '#esq-msg'); }
  });
}

/** Iniciais para o avatar (primeira e última palavra do nome). */
function iniciais(nome) {
  const p = String(nome || '').trim().split(/\s+/).filter(Boolean);
  return ((p[0] || '')[0] || '').toUpperCase() + (p.length > 1 ? (p[p.length - 1][0] || '').toUpperCase() : '');
}
