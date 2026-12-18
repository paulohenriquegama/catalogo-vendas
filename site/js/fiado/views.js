// Telas do fiado (E11, §5.11.6): Painel (#/admin), Cliente (#/admin/cliente/<id>) e PIN.
// Redesenha no evento `fiadochange`. Nunca põe nome de cliente em document.title nem na URL (só o id).
import { esc } from '../util.js';
import { getToken, setToken } from '../admin/github.js';
import { toast } from '../share/share.js';
import { isAdmin, temPin, criarPin, entrar, esqueciPin } from './access.js';
import { fmtMoney } from './money.js';
import { textoCobranca, urlWhatsApp } from './export.js';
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
const selo = (txt, tipo = '') => `<span class="fiado-selo${tipo ? ' fiado-selo-' + tipo : ''}">${esc(txt)}</span>`;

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
  root.innerHTML = `<div class="container fiado" id="adm">
    <p class="fiado-topo">${clienteId ? '<a class="crumb" href="#/admin">← Painel</a>' : '<a class="crumb" href="#/">← Catálogo</a>'}
      <button type="button" class="btn btn-secondary" data-acao="sync">Sincronizar</button></p>
    <p class="fiado-status" data-status role="status"></p>
    <div data-avisos></div>
    <div data-corpo>${clienteId ? '' : painelBase()}</div>
  </div>`;
  const adm = root.querySelector('#adm'), $ = s => adm.querySelector(s);

  const pintar = () => {
    if (!location.hash.startsWith('#/admin') || !adm.isConnected) { ouvir(); return; }
    const st = L.status(), db = L.db();
    $('[data-status]').textContent = textoStatus(st);
    $('[data-status]').classList.toggle('warn', !!(st.pendentes || st.erro));
    $('[data-avisos]').innerHTML = avisosEstoque.map((a, n) => `<p class="notice fiado-aviso" role="alert">${esc(a)} <button type="button" class="btn btn-secondary" data-acao="dispensar" data-n="${n}">Dispensar</button></p>`).join('');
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
  <h1 class="fiado-titulo">Gestão do fiado</h1>
  <div class="fiado-resumo" data-resumo></div>
  <div class="fiado-acoes">
    <button type="button" class="btn btn-primary" data-acao="venda">Nova venda fiado</button>
    <button type="button" class="btn btn-secondary" data-acao="exportar">Exportar planilha</button>
    <button type="button" class="btn btn-secondary" data-acao="config">Configurações</button>
  </div>
  <input type="search" class="fiado-busca" data-busca placeholder="Buscar cliente pelo nome" autocomplete="off" aria-label="Buscar cliente">
  <div class="chips fiado-filtros" role="group" aria-label="Filtro">
    <button type="button" class="chip" data-filtro="aberto" aria-pressed="true">Em aberto</button>
    <button type="button" class="chip" data-filtro="quitados" aria-pressed="false">Quitados</button>
    <button type="button" class="chip" data-filtro="todos" aria-pressed="false">Todos</button>
  </div>
  <ul class="fiado-clientes" data-lista></ul>`;

function htmlResumo(db) {
  const r = L.resumo(db);
  return `<div class="fiado-card"><span>A receber</span><strong>${fmtMoney(r.aReceber)}</strong></div>
    <div class="fiado-card"><span>Clientes devendo</span><strong>${r.clientesDevendo}</strong></div>
    <div class="fiado-card${r.vencido ? ' fiado-card-venc' : ''}"><span>Vencido</span><strong>${fmtMoney(r.vencido)}</strong></div>`;
}

function htmlLista(db) {
  const lista = L.listaClientes(db, filtro, busca);
  if (!lista.length) {
    const vazio = busca ? 'Nenhum cliente com esse nome.' : filtro === 'aberto' ? 'Ninguém está devendo no momento.' : 'Nenhum cliente por aqui.';
    return `<li class="empty">${vazio}</li>`;
  }
  return lista.map(l => `<li><a class="fiado-linha${l.vencido ? ' fiado-linha-venc' : ''}" href="#/admin/cliente/${encodeURIComponent(l.cliente.id)}">
    <span class="fiado-avatar" aria-hidden="true">${esc(iniciais(l.cliente.nome))}</span>
    <span class="fiado-nome"><strong>${esc(l.cliente.nome)}</strong>
      <small>${l.maisAntiga ? 'Compra em aberto desde ' + dmy(l.maisAntiga) : 'Sem dívida'}</small></span>
    <span class="fiado-valor">${l.vencido ? selo('vencido', 'venc') : ''}<strong>${fmtMoney(l.saldo)}</strong></span></a></li>`).join('');
}

// ---------- Cliente ----------

function htmlCliente(db, id) {
  const c = db.clientes.find(x => x.id === id);
  if (!c) return '<p class="notice">Cliente não encontrado. Se acabou de criar, aguarde a sincronização.</p>';
  const saldo = L.saldoCliente(db, id);
  const venc = L.situacaoVendas(db, id).some(s => s.vencida);
  const vendas = L.situacaoVendas(db, id).map(s => ({ data: s.venda.data, criado: s.venda.criado, html: cartaVenda(s) }));
  const pagos = db.pagamentos.filter(p => p.cliente === id).map(p => ({ data: p.data, criado: p.criado, html: cartaPagamento(p) }));
  const hist = [...vendas, ...pagos].sort((a, b) => (b.data + b.criado).localeCompare(a.data + a.criado));
  return `<h1 class="fiado-titulo">${esc(c.nome)}</h1>
    ${c.telefone ? `<p class="muted">Telefone: ${esc(c.telefone)}</p>` : '<p class="muted">Sem telefone cadastrado.</p>'}
    ${c.obs ? `<p class="muted">${esc(c.obs)}</p>` : ''}
    <div class="fiado-saldo${saldo > 0 ? '' : ' fiado-saldo-ok'}"><span>${saldo > 0 ? 'Saldo em aberto' : 'Quitado'}</span><strong>${fmtMoney(saldo)}</strong>${venc ? selo('vencido', 'venc') : ''}</div>
    <div class="fiado-acoes">
      <button type="button" class="btn btn-primary" data-acao="pagamento">Registrar pagamento</button>
      <button type="button" class="btn btn-primary" data-acao="venda">Nova venda</button>
      <button type="button" class="btn btn-secondary" data-acao="cobrar">Cobrar no WhatsApp</button>
      <button type="button" class="btn btn-secondary" data-acao="editar">Editar cliente</button>
    </div>
    <h2 class="fiado-sub-titulo">Histórico</h2>
    <ul class="fiado-historico">${hist.map(h => h.html).join('') || '<li class="empty">Sem movimentos ainda.</li>'}</ul>`;
}

function cartaVenda({ venda: v, pago, falta, situacao, vencida }) {
  const cancel = v.cancelada;
  return `<li class="fiado-carta${cancel ? ' fiado-cancelado' : ''}">
    <div class="fiado-carta-topo"><strong>Venda · ${dmy(v.data)}</strong>
      <span>${selo(SITUACAO[situacao], situacao)}${vencida ? ' ' + selo('vencida', 'venc') : ''}</span></div>
    <ul class="fiado-itens">${v.itens.map(i => `<li>${i.qtd}x ${esc(i.nome)} <span class="muted">· ${fmtMoney(i.preco)}</span></li>`).join('')}</ul>
    <p class="fiado-linha-valores"><span>Total <strong>${fmtMoney(v.total)}</strong></span>${cancel ? '' : `<span>Pago ${fmtMoney(pago)}</span><span>Falta ${fmtMoney(falta)}</span>`}</p>
    ${v.vencimento ? `<p class="muted">Vence em ${dmy(v.vencimento)}</p>` : ''}
    ${v.obs ? `<p class="muted">${esc(v.obs)}</p>` : ''}
    ${cancel ? `<p class="muted">Cancelada em ${dmy(cancel.em.slice(0, 10))}: ${esc(cancel.motivo)}</p>`
      : `<button type="button" class="btn btn-secondary" data-acao="cancelar" data-tipo="venda" data-id="${esc(v.id)}">Cancelar venda</button>`}</li>`;
}

function cartaPagamento(p) {
  const cancel = p.cancelado;
  return `<li class="fiado-carta fiado-carta-pag${cancel ? ' fiado-cancelado' : ''}">
    <div class="fiado-carta-topo"><strong>Pagamento · ${dmy(p.data)}</strong>${cancel ? selo('Cancelado', 'cancelada') : selo(FORMAS[p.forma] || 'Outro', 'ok')}</div>
    <p class="fiado-linha-valores"><span>Valor <strong>${fmtMoney(p.valor)}</strong></span></p>
    ${p.obs ? `<p class="muted">${esc(p.obs)}</p>` : ''}
    ${cancel ? `<p class="muted">Cancelado em ${dmy(cancel.em.slice(0, 10))}: ${esc(cancel.motivo)}</p>`
      : `<button type="button" class="btn btn-secondary" data-acao="cancelar" data-tipo="pagamento" data-id="${esc(p.id)}">Cancelar pagamento</button>`}</li>`;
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
  root.innerHTML = `<div class="container fiado fiado-pin"><p><a class="crumb" href="#/">← Catálogo</a></p><h1 class="fiado-titulo">Gestão do fiado</h1>
    <form id="f-pin" class="edit-form fiado-form">
      <h2>${primeiro ? 'Crie um PIN de 4 a 6 números' : 'Digite o PIN'}</h2>
      ${semChave ? '<label>Chave do GitHub<input name="chave" type="password" autocomplete="off" required></label>' : ''}
      <label>PIN<input name="pin" type="password" inputmode="numeric" pattern="\\d{4,6}" maxlength="6" autocomplete="off" required></label>
      <button class="btn btn-primary btn-block" type="submit">${primeiro ? 'Criar PIN' : 'Entrar'}</button>
    </form>
    ${primeiro ? '' : `<details class="fiado-esqueci"><summary>Esqueci o PIN</summary><form id="f-esqueci" class="edit-form fiado-form">
      <label>Chave do GitHub (cole de novo)<input name="chave" type="password" autocomplete="off" required></label>
      <label>PIN novo<input name="pin" type="password" inputmode="numeric" pattern="\\d{4,6}" maxlength="6" autocomplete="off" required></label>
      <button class="btn btn-secondary btn-block" type="submit">Criar novo PIN</button></form></details>`}
    <p class="fiado-msg" id="adm-msg" role="alert"></p></div>`;
  const msg = t => { root.querySelector('#adm-msg').textContent = t; };
  const volta = () => window.dispatchEvent(new HashChangeEvent('hashchange'));
  root.querySelector('#f-pin').addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.target;
    try {
      if (f.chave?.value.trim()) setToken(f.chave.value.trim());
      if (primeiro) await criarPin(f.pin.value);
      else if (!await entrar(f.pin.value)) { msg('PIN incorreto.'); return; }
      volta();
    } catch (err) { msg(err.message); }
  });
  root.querySelector('#f-esqueci')?.addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.target;
    msg('Conferindo a chave...');
    try { await esqueciPin(f.chave.value, f.pin.value); volta(); } catch (err) { msg(err.message); }
  });
}

/** Iniciais para o avatar (primeira e última palavra do nome). */
function iniciais(nome) {
  const p = String(nome || '').trim().split(/\s+/).filter(Boolean);
  return ((p[0] || '')[0] || '').toUpperCase() + (p.length > 1 ? (p[p.length - 1][0] || '').toUpperCase() : '');
}
