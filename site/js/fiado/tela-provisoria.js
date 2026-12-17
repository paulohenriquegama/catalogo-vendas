// Tela PROVISÓRIA da E10: só prova leitura e gravação do fiado. A E11 troca por telas finais.
// Nunca põe nome de cliente em document.title nem na URL (só o id).
import { esc, norm } from '../util.js';
import { getToken, setToken } from '../admin/github.js';
import { isAdmin, temPin, criarPin, entrar, esqueciPin, sair } from './access.js';
import { readMoney, fmtMoney, moneyField } from './money.js';
import * as L from './ledger.js';

const dmy = iso => iso ? iso.split('-').reverse().join('/') : '';
const FORMAS = { pix: 'Pix', dinheiro: 'Dinheiro', cartao: 'Cartão', outro: 'Outro' };
let desenhar = null;

function ouvir() {
  if (desenhar) window.removeEventListener('fiadochange', desenhar);
  desenhar = null;
}

/** `getCatalog` devolve o catálogo já carregado (ou null); lido na hora da busca, pois pode chegar depois da tela. */
export function renderAdmin(root, clienteId = '', getCatalog = () => null) {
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

  $('#adm-forms').innerHTML = clienteId ? formsCliente(L.db().config.prazo_dias) : formNovoCliente();

  // ---- carrinho da Nova venda (itens do catálogo e avulsos) ----
  const carrinho = [];
  const pintarCarrinho = () => {
    const ul = $('#carrinho');
    if (!ul) return;
    ul.innerHTML = carrinho.map((i, n) => `<li><span>${esc(i.nome)}${i.area === 'avulso' ? ' (avulso)' : ''}</span>
      <span><input data-qtd="${n}" value="${i.qtd}" inputmode="numeric" size="2" aria-label="Quantidade" style="width:3.5rem">
      <input data-preco="${n}" value="${esc(moneyField(i.preco))}" inputmode="decimal" aria-label="Preço" style="width:6rem">
      <button type="button" class="btn btn-secondary" data-rm="${n}" aria-label="Tirar">✕</button></span></li>`).join('') || '<li>Nenhum item ainda. Busque no catálogo acima.</li>';
    totalCarrinho();
  };
  const totalCarrinho = () => {
    const t = carrinho.reduce((s, i) => s + (Number.isInteger(i.qtd) && Number.isInteger(i.preco) ? i.qtd * i.preco : 0), 0);
    const el = $('#total'); if (el) el.textContent = fmtMoney(t);
  };
  const adicionar = item => {
    const ja = carrinho.find(i => i.area === item.area && i.id && i.id === item.id);
    if (ja) ja.qtd++; else carrinho.push(item);
    pintarCarrinho();
  };
  const buscar = () => {
    const q = norm($('#busca').value), cat = getCatalog(), ul = $('#resultados');
    if (!q) { ul.innerHTML = ''; return; }
    if (!cat) { ul.innerHTML = '<li>Catálogo ainda carregando...</li>'; return; }
    const achados = ['produtos', 'livros'].flatMap(area => cat[area].map(i => ({ area, i })))
      .filter(({ i }) => norm(i.nome).includes(q) || norm(i.id) === q).slice(0, 8);
    ul.innerHTML = achados.map(({ area, i }) => `<li><span>${esc(i.nome)} · ${fmtMoney(Math.round((i.preco_promo ?? i.preco) * 100))}${i.estoque === 0 ? ' · esgotado' : i.estoque != null ? ` · estoque ${i.estoque}` : ''}</span>
      <button type="button" class="btn btn-primary" data-add="${area}:${esc(i.id)}">Adicionar</button></li>`).join('') || '<li>Nada encontrado.</li>';
  };
  if (clienteId) {
    pintarCarrinho();
    $('#busca').addEventListener('input', buscar);
    $('#busca').addEventListener('keydown', e => { if (e.key === 'Enter') e.preventDefault(); });
    adm.addEventListener('input', e => {
      const n = e.target.dataset;
      if (n.qtd !== undefined) carrinho[n.qtd].qtd = /^\d+$/.test(e.target.value.trim()) ? Number(e.target.value) : NaN;
      else if (n.preco !== undefined) { const v = readMoney(e.target.value); carrinho[n.preco].preco = v === '' ? 0 : (v ?? NaN); }
      else return;
      totalCarrinho();
    });
  }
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
        if (!carrinho.length) throw new Error('Adicione ao menos um item.');
        const ent = readMoney(f.entrada.value);
        if (ent === null) throw new Error('Confira o valor da entrada.');
        registrar(L.Ops.novaVenda({
          cliente: clienteId, vencimento: f.vencimento.value, obs: f.obs.value,
          itens: carrinho.map(i => ({ area: i.area, id: i.id, nome: i.nome, qtd: i.qtd, preco: i.preco })),
          entrada: ent ? { valor: ent, forma: 'pix' } : null,
        }));
        carrinho.length = 0; pintarCarrinho(); $('#resultados').innerHTML = '';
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
    if (b.dataset.add) {
      const [area, id] = b.dataset.add.split(':'), it = getCatalog()?.[area].find(x => x.id === id);
      if (it) adicionar({ area, id: it.id, nome: it.nome, qtd: 1, preco: Math.round((it.preco_promo ?? it.preco) * 100) });
    } else if (b.dataset.rm !== undefined) { carrinho.splice(Number(b.dataset.rm), 1); pintarCarrinho(); }
    else if (b.id === 'add-avulso') {
      const f = b.form, preco = readMoney(f.av_valor.value);
      if (!f.av_nome.value.trim() || !preco) { msg('Item avulso: informe nome e valor.'); return; }
      msg(''); adicionar({ area: 'avulso', nome: f.av_nome.value.trim(), qtd: 1, preco }); f.av_nome.value = f.av_valor.value = '';
    }
    else if (b.id === 'adm-sync') L.sincronizar();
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

const addDias = (iso, n) => { const [a, m, d] = iso.split('-').map(Number); return L.hojeISO(new Date(a, m - 1, d + n)); };

const formsCliente = prazo => `<form id="f-venda"><h2>Nova venda</h2>
  <input id="busca" type="search" placeholder="Buscar produto ou livro do catálogo" autocomplete="off">
  <ul class="adm-list" id="resultados"></ul>
  <ul class="adm-list" id="carrinho"></ul>
  <details><summary>Item avulso (fora do catálogo)</summary>
    <input name="av_nome" placeholder="Nome do item" autocomplete="off"><input name="av_valor" placeholder="Valor (R$)" inputmode="decimal" autocomplete="off">
    <button type="button" class="btn btn-secondary" id="add-avulso">Adicionar avulso</button></details>
  <p>Total: <strong id="total">R$ 0,00</strong></p>
  <input name="entrada" placeholder="Entrada (opcional)" inputmode="decimal" autocomplete="off">
  <label>Vencimento <input name="vencimento" type="date" value="${prazo ? addDias(L.hojeISO(), prazo) : ''}"></label>
  <input name="obs" placeholder="Observação (opcional)" autocomplete="off">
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
