// Tela PROVISÓRIA da E10: só prova leitura e gravação do fiado. A E11 troca por telas finais.
// Nunca põe nome de cliente em document.title nem na URL (só o id).
import { esc } from '../util.js';
import { getToken, setToken } from '../admin/github.js';
import { isAdmin, temPin, criarPin, entrar, esqueciPin, sair } from './access.js';
import { readMoney, fmtMoney } from './money.js';
import * as L from './ledger.js';

const dmy = iso => iso ? iso.split('-').reverse().join('/') : '';
const FORMAS = { pix: 'Pix', dinheiro: 'Dinheiro', cartao: 'Cartão', outro: 'Outro' };
let desenhar = null;

function ouvir() {
  if (desenhar) window.removeEventListener('fiadochange', desenhar);
  desenhar = null;
}

export function renderAdmin(root, clienteId = '') {
  ouvir();
  if (!isAdmin()) return renderPin(root);
  L.carregar();
  root.innerHTML = '<div class="adm" id="adm"></div>';
  const adm = root.querySelector('#adm');
  adm.innerHTML = `
    <p><a href="#/">← Catálogo</a>${clienteId ? ' · <a href="#/admin">Painel</a>' : ''}</p>
    <h1>Gestão de fiado (provisória)</h1>
    <p class="adm-status" id="adm-status" role="status"></p>
    <div id="adm-dados"></div>
    <p class="adm-msg" id="adm-msg" role="alert"></p>
    <div id="adm-forms"></div>
    <p><button type="button" class="btn btn-secondary" id="adm-sync">Sincronizar agora</button>
       <button type="button" class="btn btn-secondary" id="adm-sair">Sair da gestão</button></p>`;
  const $ = s => adm.querySelector(s);
  const msg = t => { $('#adm-msg').textContent = t || ''; };

  const pintar = () => {
    if (!location.hash.startsWith('#/admin') || !adm.isConnected) { ouvir(); return; }
    const st = L.status(), db = L.db();
    const partes = [];
    if (st.sincronizando) partes.push('Sincronizando...');
    if (st.pendentes) partes.push(`${st.pendentes} ${st.pendentes === 1 ? 'alteração aguardando' : 'alterações aguardando'} envio`);
    if (st.erro) partes.push(st.erro);
    if (st.rejeitadas.length) partes.push(`${st.rejeitadas.length} alteração descartada: ${st.rejeitadas[0].motivo}`);
    if (!partes.length) partes.push(st.semCache ? 'Sem dados ainda.' : `Atualizado${st.ultimaSync ? ' em ' + dmy(st.ultimaSync.slice(0, 10)) + ' ' + st.ultimaSync.slice(11, 16) : ''}.`);
    $('#adm-status').textContent = partes.join(' · ');
    $('#adm-status').classList.toggle('warn', !!(st.pendentes || st.erro));
    $('#adm-dados').innerHTML = clienteId ? htmlCliente(db, clienteId) : htmlPainel(db);
  };
  desenhar = pintar;
  window.addEventListener('fiadochange', pintar);

  $('#adm-forms').innerHTML = clienteId ? formsCliente() : formNovoCliente();
  pintar();
  L.sincronizar();

  const enviar = async fn => {
    try { msg(''); await fn(); } catch (e) { msg(e.message); }
  };
  const registrar = op => { L.registrar(op); return true; }; // a gravação segue em segundo plano

  adm.addEventListener('submit', e => {
    e.preventDefault();
    const f = e.target;
    enviar(() => {
      if (f.id === 'f-cliente') {
        registrar(L.Ops.novoCliente({ nome: f.nome.value, telefone: f.telefone.value }));
      } else if (f.id === 'f-venda') {
        const preco = readMoney(f.valor.value);
        if (!preco) throw new Error('Confira o valor da venda.');
        const ent = readMoney(f.entrada.value);
        if (ent === null) throw new Error('Confira o valor da entrada.');
        registrar(L.Ops.novaVenda({
          cliente: clienteId, vencimento: f.vencimento.value,
          itens: [{ area: 'avulso', nome: f.nome.value, qtd: 1, preco }],
          entrada: ent ? { valor: ent, forma: 'pix' } : null,
        }));
      } else if (f.id === 'f-pagamento') {
        const valor = readMoney(f.valor.value);
        if (!valor) throw new Error('Confira o valor do pagamento.');
        registrar(L.Ops.novoPagamento({ cliente: clienteId, valor, forma: f.forma.value }));
      }
      f.reset();
    });
  });
  adm.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.id === 'adm-sync') L.sincronizar();
    else if (b.id === 'adm-sair') {
      const r = sair();
      if (!r.apagado && r.pendentes && confirm(`Há ${r.pendentes} alterações ainda não enviadas. Sair apaga essas alterações. Sair mesmo assim?`)) sair({ forcar: true });
      else if (!r.apagado && r.pendentes) { msg('Gestão bloqueada. As alterações pendentes continuam no aparelho.'); }
      location.hash = '#/';
    } else if (b.dataset.cancelar) {
      const [tipo, id] = b.dataset.cancelar.split(':');
      const motivo = prompt('Motivo do cancelamento:');
      if (motivo === null) return;
      enviar(() => registrar(tipo === 'venda' ? L.Ops.cancelarVenda(id, motivo) : L.Ops.cancelarPagamento(id, motivo)));
    }
  });
}

function htmlPainel(db) {
  const r = L.resumo(db), lista = L.listaClientes(db, 'todos');
  return `<p>A receber: <strong>${fmtMoney(r.aReceber)}</strong> · Clientes devendo: <strong>${r.clientesDevendo}</strong> · Vencido: <strong>${fmtMoney(r.vencido)}</strong></p>
    <ul class="adm-list">${lista.map(l => `<li><a href="#/admin/cliente/${encodeURIComponent(l.cliente.id)}">${esc(l.cliente.nome)}</a><span>${fmtMoney(l.saldo)}${l.vencido ? ' · vencido' : ''}</span></li>`).join('') || '<li>Nenhum cliente ainda.</li>'}</ul>`;
}

function htmlCliente(db, id) {
  const c = db.clientes.find(x => x.id === id);
  if (!c) return '<p>Cliente não encontrado (se acabou de criar, aguarde a sincronização).</p>';
  const sit = L.situacaoVendas(db, id);
  const vendas = sit.map(s => ({ data: s.venda.data, criado: s.venda.criado, html: `<li><span>${dmy(s.venda.data)} · Venda: ${esc(s.venda.itens.map(i => `${i.qtd}x ${i.nome}`).join(', '))} · ${fmtMoney(s.venda.total)} · ${s.situacao}${s.vencida ? ' (vencida)' : ''}${s.venda.vencimento ? ' · vence ' + dmy(s.venda.vencimento) : ''}</span>${s.venda.cancelada ? '' : `<button type="button" class="btn btn-secondary" data-cancelar="venda:${esc(s.venda.id)}">Cancelar</button>`}</li>` }));
  const pagos = db.pagamentos.filter(p => p.cliente === id).map(p => ({ data: p.data, criado: p.criado, html: `<li><span>${dmy(p.data)} · Pagamento ${FORMAS[p.forma] || ''}: ${fmtMoney(p.valor)}${p.cancelado ? ' · cancelado' : ''}</span>${p.cancelado ? '' : `<button type="button" class="btn btn-secondary" data-cancelar="pagamento:${esc(p.id)}">Cancelar</button>`}</li>` }));
  const hist = [...vendas, ...pagos].sort((a, b) => (a.data + a.criado).localeCompare(b.data + b.criado));
  return `<h2>${esc(c.nome)}</h2><p>Saldo: <strong>${fmtMoney(L.saldoCliente(db, id))}</strong></p><ul class="adm-list">${hist.map(h => h.html).join('') || '<li>Sem movimentos.</li>'}</ul>`;
}

const formNovoCliente = () => `<form id="f-cliente"><h2>Novo cliente</h2>
  <input name="nome" placeholder="Nome" required autocomplete="off"><input name="telefone" placeholder="Telefone (opcional)" inputmode="tel" autocomplete="off">
  <button class="btn btn-primary" type="submit">Salvar cliente</button></form>`;

const formsCliente = () => `<form id="f-venda"><h2>Nova venda</h2>
  <input name="nome" placeholder="O que foi vendido" required autocomplete="off"><input name="valor" placeholder="Valor (R$)" inputmode="decimal" required autocomplete="off">
  <input name="entrada" placeholder="Entrada (opcional)" inputmode="decimal" autocomplete="off"><label>Vencimento (opcional) <input name="vencimento" type="date"></label>
  <button class="btn btn-primary" type="submit">Salvar venda</button></form>
  <form id="f-pagamento"><h2>Registrar pagamento</h2>
  <input name="valor" placeholder="Valor (R$)" inputmode="decimal" required autocomplete="off">
  <select name="forma">${Object.entries(FORMAS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select>
  <button class="btn btn-primary" type="submit">Salvar pagamento</button></form>`;

// ---- PIN (único conteúdo mostrado enquanto bloqueado) ----

function renderPin(root) {
  const primeiro = !temPin(), semChave = !getToken();
  root.innerHTML = `<div class="adm"><p><a href="#/">← Catálogo</a></p><h1>Gestão</h1>
    <form id="f-pin">
      <h2>${primeiro ? 'Crie um PIN de 4 a 6 números' : 'Digite o PIN'}</h2>
      ${semChave ? '<input name="chave" type="password" placeholder="Chave do GitHub" autocomplete="off" required>' : ''}
      <input name="pin" type="password" inputmode="numeric" pattern="\\d{4,6}" maxlength="6" placeholder="PIN" autocomplete="off" required>
      <button class="btn btn-primary" type="submit">${primeiro ? 'Criar PIN' : 'Entrar'}</button>
    </form>
    ${primeiro ? '' : `<details><summary>Esqueci o PIN</summary><form id="f-esqueci">
      <input name="chave" type="password" placeholder="Cole a chave do GitHub de novo" autocomplete="off" required>
      <input name="pin" type="password" inputmode="numeric" pattern="\\d{4,6}" maxlength="6" placeholder="Novo PIN" autocomplete="off" required>
      <button class="btn btn-secondary" type="submit">Criar novo PIN</button></form></details>`}
    <p class="adm-msg" id="adm-msg" role="alert"></p></div>`;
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
