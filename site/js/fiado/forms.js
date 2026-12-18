// Diálogos do fiado (E11, §5.11.6 e §5.11.7): nova venda, pagamento, editar cliente, cancelar, configurações e exportação.
// Reaproveita o openDialog do editor. Nunca coloca nome de cliente em título de aba nem na URL.
import { esc, norm } from '../util.js';
import { openDialog } from '../admin/editor.js';
import { readRow, saveItem } from '../admin/github.js';
import { toast } from '../share/share.js';
import { readMoney, fmtMoney, moneyField } from './money.js';
import { trocarPin, sair } from './access.js';
import { csvVendas, csvPagamentos, baixarArquivo } from './export.js';
import * as L from './ledger.js';

export const dmy = iso => iso ? iso.split('-').reverse().join('/') : '';
export const FORMAS = { pix: 'Pix', dinheiro: 'Dinheiro', cartao: 'Cartão', outro: 'Outro' };
const opcoesForma = sel => Object.entries(FORMAS).map(([k, v]) => `<option value="${k}"${k === sel ? ' selected' : ''}>${v}</option>`).join('');
const addDias = (iso, n) => { const [a, m, d] = iso.split('-').map(Number); return L.hojeISO(new Date(a, m - 1, d + n)); };
const centavosDe = it => Math.round((it.preco_promo ?? it.preco) * 100);

/** Baixas de estoque que não deram certo (a tela do fiado mostra e o Paulo dispensa). */
export const avisosEstoque = [];
const avisar = () => window.dispatchEvent(new CustomEvent('fiadochange'));

/** Diálogo com um formulário. `aoEnviar(form, ui)` lança Error para mostrar a mensagem e chama ui.close() quando der certo. */
function abrirForm({ titulo, corpo, rodape = '', botao = 'Salvar', aoEnviar }) {
  const ui = openDialog(titulo, { guard: true });
  ui.dlg.classList.add('fiado-modal');
  ui.body.innerHTML = `<form class="edit-form fiado-form" novalidate><div class="dlg-fields">${corpo}</div>
    <div class="dlg-foot"><p class="notice" data-erro role="alert" hidden></p>${rodape}
    <button class="btn btn-primary btn-block" type="submit">${esc(botao)}</button></div></form>`;
  const form = ui.body.querySelector('form'), erro = form.querySelector('[data-erro]');
  const falhar = msg => { erro.textContent = msg; erro.hidden = false; erro.scrollIntoView({ block: 'nearest' }); };
  form.addEventListener('submit', async e => {
    e.preventDefault(); erro.hidden = true;
    try { await aoEnviar(form, ui); } catch (err) { falhar(err.message); }
  });
  // Enter dentro de uma busca não envia o formulário.
  form.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('input[type="search"], [data-qtd], [data-preco]')) e.preventDefault(); });
  return { ui, form, falhar };
}

// ---------- baixa de estoque (§5.11.7) ----------

/**
 * Reduz `estoque` no catalogo-vendas dos itens vendidos que têm estoque numérico.
 * Devolve a lista de nomes que NÃO foram baixados (vazia = tudo certo).
 */
async function baixarEstoque(itens, catalogo) {
  const porItem = new Map();
  for (const i of itens) {
    if (i.area === 'avulso' || !i.id) continue;
    const k = `${i.area}:${i.id}`;
    porItem.set(k, { ...i, qtd: (porItem.get(k)?.qtd || 0) + i.qtd });
  }
  const falhas = [];
  for (const { area, id, nome, qtd } of porItem.values()) {
    const it = catalogo?.[area]?.find(x => x.id === id);
    if (!it || it.estoque == null) continue; // sem controle de estoque: nada a baixar
    try {
      if (navigator.onLine === false) throw new Error('sem internet');
      const row = await readRow(area, id); // o estoque mais novo, não o do site publicado
      const atual = String(row.estoque ?? '').trim();
      if (!/^\d+$/.test(atual)) continue;
      const novo = Math.max(0, Number(atual) - qtd);
      if (novo !== Number(atual)) await saveItem(area, id, { estoque: String(novo) });
      it.estoque = novo;
    } catch { falhas.push(nome); }
  }
  return falhas;
}

// ---------- Nova venda ----------

/**
 * Nova venda fiado (§5.11.6). clienteId: cliente já escolhido (tela do cliente); item/area: item já no carrinho (detalhe).
 * getCatalog() devolve o catálogo carregado (ou null); onBaixa() é chamado se o estoque mudou (para redesenhar o detalhe).
 */
export function openNovaVenda({ clienteId = '', item = null, area = '', getCatalog = () => null, onBaixa = () => {} } = {}) {
  const db0 = L.db(), prazo = db0.config.prazo_dias, hoje = L.hojeISO();
  const cart = [];
  let cliente = clienteId, novo = false, venceMexido = false;
  const nomeFixo = db0.clientes.find(c => c.id === clienteId)?.nome;
  const venc0 = prazo ? addDias(hoje, prazo) : '';

  const { ui, form: f, falhar } = abrirForm({
    titulo: 'Nova venda fiado', botao: 'Salvar venda',
    rodape: '<p class="fiado-total">Total <strong data-total>R$ 0,00</strong></p>',
    corpo: `
    <fieldset class="fiado-bloco"><legend>Cliente</legend>
      ${clienteId ? `<p class="fiado-fixo"><strong>${esc(nomeFixo || 'Cliente')}</strong></p>` : `
      <div class="fiado-escolhido" data-cli-ok hidden><strong data-cli-nome></strong><button type="button" class="btn btn-secondary" data-cli-trocar>Trocar</button></div>
      <div data-cli-busca>
        <input type="search" name="cliente_busca" placeholder="Buscar cliente ou digitar um nome novo" autocomplete="off" aria-label="Cliente">
        <ul class="fiado-lista" data-cli-res></ul>
      </div>
      <div class="fiado-novo" data-cli-novo hidden>
        <label>Nome<input name="novo_nome" autocomplete="off"></label>
        <label>Telefone com DDD (opcional)<input name="novo_tel" inputmode="tel" autocomplete="off" placeholder="86 99999-8888"></label>
      </div>`}
    </fieldset>
    <fieldset class="fiado-bloco"><legend>Itens</legend>
      <input type="search" name="busca" placeholder="Buscar produto ou livro do catálogo" autocomplete="off" aria-label="Buscar item">
      <ul class="fiado-lista" data-resultados></ul>
      <ul class="fiado-lista fiado-carrinho" data-carrinho></ul>
      <details class="fiado-avulso"><summary>Item avulso (fora do catálogo)</summary>
        <label>Nome do item<input name="av_nome" autocomplete="off"></label>
        <label>Valor (R$)<input name="av_valor" inputmode="decimal" autocomplete="off"></label>
        <button type="button" class="btn btn-secondary" data-add-avulso>Adicionar avulso</button>
      </details>
    </fieldset>
    <div class="edit-row">
      <label>Entrada (R$, opcional)<input name="entrada" inputmode="decimal" autocomplete="off"></label>
      <label>Forma<select name="forma">${opcoesForma('pix')}</select></label>
    </div>
    <div class="edit-row">
      <label>Data da venda<input type="date" name="data" value="${hoje}" required></label>
      <label>Vencimento<input type="date" name="vencimento" value="${venc0}"></label>
    </div>
    <label class="fiado-check"><input type="checkbox" name="sem_prazo"${venc0 ? '' : ' checked'}> Sem prazo para pagar</label>
    <label>Observação (opcional)<input name="obs" autocomplete="off"></label>
    <label class="fiado-check" data-estoque-bloco hidden><input type="checkbox" name="baixar" checked> <span>Baixar do estoque <small data-estoque-lista></small></span></label>`,
    aoEnviar: async () => {
      const data = f.data.value;
      if (!data) throw new Error('Informe a data da venda.');
      if (!cart.length) throw new Error('Adicione ao menos um item.');
      for (const i of cart) {
        if (!Number.isInteger(i.qtd) || i.qtd < 1) throw new Error(`Confira a quantidade de "${i.nome}".`);
        if (!Number.isInteger(i.preco) || i.preco < 0) throw new Error(`Confira o preço de "${i.nome}".`);
      }
      const total = cart.reduce((s, i) => s + i.qtd * i.preco, 0);
      const ent = readMoney(f.entrada.value);
      if (ent === null) throw new Error('Confira o valor da entrada.');
      if (ent && ent > total) throw new Error('A entrada não pode ser maior que o total da venda.');
      let cid = cliente, opC = null;
      if (novo) {
        opC = L.Ops.novoCliente({ nome: f.novo_nome.value, telefone: f.novo_tel.value });
        cid = opC.cliente.id;
      } else if (!cid) throw new Error('Escolha o cliente ou cadastre um novo.');
      const itens = cart.map(i => ({ area: i.area, id: i.id, nome: i.nome, qtd: i.qtd, preco: i.preco }));
      const opV = L.Ops.novaVenda({
        cliente: cid, data, vencimento: f.sem_prazo.checked ? '' : f.vencimento.value, itens, obs: f.obs.value,
        entrada: ent ? { valor: ent, forma: f.forma.value } : null,
      });
      // Confere tudo antes de gravar, para não deixar um cliente novo sem a venda.
      let teste = L.db();
      if (opC) teste = L.aplicar(teste, opC);
      L.aplicar(teste, opV);
      const baixar = f.baixar.checked && estoqueAfetado().length > 0;
      if (opC) L.registrar(opC);
      L.registrar(opV); // a gravação no GitHub segue em segundo plano
      ui.close();
      if (!baixar) { toast('Venda registrada.'); return; }
      toast('Venda registrada. Baixando o estoque...');
      const falhas = await baixarEstoque(itens, getCatalog());
      if (falhas.length) {
        avisosEstoque.push(`Estoque não foi baixado: ${falhas.join(', ')}. Ajuste em "Editar item e estoque".`);
        toast('Venda registrada. Estoque não foi baixado.');
      } else toast('Venda registrada e estoque atualizado.');
      avisar(); onBaixa();
    },
  });
  const $ = s => f.querySelector(s);

  // ---- cliente ----
  const clienteTela = () => {
    if (clienteId) return;
    $('[data-cli-ok]').hidden = !(cliente || novo);
    $('[data-cli-busca]').hidden = !!(cliente || novo);
    $('[data-cli-novo]').hidden = !novo;
    $('[data-cli-nome]').textContent = novo ? 'Novo cliente' : (L.db().clientes.find(c => c.id === cliente)?.nome || '');
  };
  const buscarCliente = () => {
    const q = norm(f.cliente_busca.value), ul = $('[data-cli-res]');
    if (!q) { ul.innerHTML = ''; return; }
    const achados = L.db().clientes.filter(c => norm(c.nome).includes(q)).slice(0, 5);
    ul.innerHTML = achados.map(c => `<li><span>${esc(c.nome)}</span><button type="button" class="btn btn-secondary" data-cli="${esc(c.id)}">Escolher</button></li>`).join('')
      + `<li><span>Cadastrar "${esc(f.cliente_busca.value.trim())}" como novo cliente</span><button type="button" class="btn btn-primary" data-cli-criar>Novo</button></li>`;
  };

  // ---- itens ----
  const subtotal = i => Number.isInteger(i.qtd) && Number.isInteger(i.preco) ? i.qtd * i.preco : null;
  const mostrarTotal = () => {
    const ok = cart.every(i => subtotal(i) !== null);
    $('[data-total]').textContent = ok ? fmtMoney(cart.reduce((s, i) => s + subtotal(i), 0)) : 'confira os valores';
    cart.forEach((i, n) => { const el = $(`[data-sub="${n}"]`); if (el) el.textContent = subtotal(i) === null ? '' : fmtMoney(subtotal(i)); });
  };
  const estoqueAfetado = () => cart.filter(i => i.area !== 'avulso' && getCatalog()?.[i.area]?.find(x => x.id === i.id)?.estoque != null);
  const pintarEstoque = () => {
    const afeta = estoqueAfetado();
    $('[data-estoque-bloco]').hidden = !afeta.length;
    $('[data-estoque-lista]').textContent = afeta.length ? `(${afeta.map(i => i.nome).join(', ')})` : '';
  };
  const pintarCarrinho = () => {
    $('[data-carrinho]').innerHTML = cart.map((i, n) => `<li class="fiado-item">
      <strong>${esc(i.nome)}${i.area === 'avulso' ? ' <small>(avulso)</small>' : ''}</strong>
      <div class="fiado-item-linha">
        <label>Qtd<input data-qtd="${n}" value="${i.qtd}" inputmode="numeric" autocomplete="off"></label>
        <label>Preço (R$)<input data-preco="${n}" value="${esc(moneyField(i.preco))}" inputmode="decimal" autocomplete="off"></label>
        <span class="fiado-sub" data-sub="${n}"></span>
        <button type="button" class="btn btn-secondary" data-rm="${n}" aria-label="Tirar ${esc(i.nome)}">✕</button>
      </div></li>`).join('') || '<li class="muted">Nenhum item ainda. Busque no catálogo acima.</li>';
    mostrarTotal(); pintarEstoque();
  };
  const adicionar = it => {
    const ja = it.id && cart.find(i => i.area === it.area && i.id === it.id);
    if (ja) ja.qtd++; else cart.push(it);
    pintarCarrinho();
  };
  const buscarItem = () => {
    const q = norm(f.busca.value), cat = getCatalog(), ul = $('[data-resultados]');
    if (!q) { ul.innerHTML = ''; return; }
    if (!cat) { ul.innerHTML = '<li class="muted">Catálogo ainda carregando...</li>'; return; }
    const achados = ['produtos', 'livros'].flatMap(a => cat[a].map(i => ({ a, i })))
      .filter(({ i }) => norm(i.nome).includes(q) || norm(i.id) === q).slice(0, 8);
    ul.innerHTML = achados.map(({ a, i }) => `<li><span>${esc(i.nome)}<small class="muted"> · ${fmtMoney(centavosDe(i))}${i.estoque === 0 ? ' · esgotado' : i.estoque != null ? ` · estoque ${i.estoque}` : ''}</small></span>
      <button type="button" class="btn btn-primary" data-add="${a}:${esc(i.id)}">Adicionar</button></li>`).join('') || '<li class="muted">Nada encontrado.</li>';
  };

  f.addEventListener('input', e => {
    const t = e.target, d = t.dataset;
    if (t === f.cliente_busca) buscarCliente();
    else if (t === f.busca) buscarItem();
    else if (d.qtd !== undefined) { cart[d.qtd].qtd = /^\d+$/.test(t.value.trim()) ? Number(t.value) : NaN; mostrarTotal(); }
    else if (d.preco !== undefined) {
      const txt = t.value.trim(), v = readMoney(txt);
      cart[d.preco].preco = /^0([.,]0+)?$/.test(txt) ? 0 : (typeof v === 'number' ? v : NaN);
      mostrarTotal();
    } else if (t === f.vencimento) { venceMexido = true; f.sem_prazo.checked = !t.value; }
    else if (t === f.data && !venceMexido && prazo && t.value) f.vencimento.value = addDias(t.value, prazo);
  });
  f.addEventListener('change', e => {
    if (e.target === f.sem_prazo && !f.sem_prazo.checked && !f.vencimento.value) f.vencimento.value = addDias(f.data.value || hoje, prazo || 30);
  });
  f.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (d.cli) { cliente = d.cli; novo = false; clienteTela(); }
    else if (b.hasAttribute('data-cli-criar')) { novo = true; cliente = ''; clienteTela(); f.novo_nome.value = f.cliente_busca.value.trim(); f.novo_tel.focus(); }
    else if (b.hasAttribute('data-cli-trocar')) { cliente = ''; novo = false; f.cliente_busca.value = ''; buscarCliente(); clienteTela(); f.cliente_busca.focus(); }
    else if (d.add) {
      const [a, id] = d.add.split(':'), it = getCatalog()?.[a].find(x => x.id === id);
      if (it) { adicionar({ area: a, id: it.id, nome: it.nome, qtd: 1, preco: centavosDe(it) }); f.busca.value = ''; $('[data-resultados]').innerHTML = ''; }
    } else if (d.rm !== undefined) { cart.splice(Number(d.rm), 1); pintarCarrinho(); }
    else if (b.hasAttribute('data-add-avulso')) {
      const preco = readMoney(f.av_valor.value);
      if (!f.av_nome.value.trim() || !preco) { falhar('Item avulso: informe o nome e o valor.'); return; }
      f.querySelector('[data-erro]').hidden = true;
      adicionar({ area: 'avulso', nome: f.av_nome.value.trim(), qtd: 1, preco });
      f.av_nome.value = f.av_valor.value = '';
    }
  });

  if (item && area) cart.push({ area, id: item.id, nome: item.nome, qtd: 1, preco: centavosDe(item) });
  pintarCarrinho(); clienteTela();
}

/** Do detalhe do item: carrega o fiado do aparelho e abre a Nova venda com o item escolhido. */
export function abrirVendaDoItem(item, area, getCatalog, onBaixa) {
  L.carregar();
  L.sincronizar();
  openNovaVenda({ item, area, getCatalog, onBaixa });
}

// ---------- Registrar pagamento ----------

export function openPagamento(clienteId) {
  const db = L.db(), c = db.clientes.find(x => x.id === clienteId), saldo = L.saldoCliente(db, clienteId);
  if (!c) return;
  if (saldo <= 0) { toast('Este cliente não tem saldo em aberto.'); return; }
  abrirForm({
    titulo: 'Registrar pagamento', botao: 'Salvar pagamento',
    corpo: `<p class="fiado-fixo"><strong>${esc(c.nome)}</strong><br><span class="muted">Saldo em aberto: ${fmtMoney(saldo)}</span></p>
      <label>Valor (R$)<input name="valor" inputmode="decimal" value="${moneyField(saldo)}" autocomplete="off" required></label>
      <div class="edit-row">
        <label>Data<input type="date" name="data" value="${L.hojeISO()}" required></label>
        <label>Forma<select name="forma">${opcoesForma('pix')}</select></label>
      </div>
      <label>Observação (opcional)<input name="obs" autocomplete="off"></label>`,
    aoEnviar: (f, ui) => {
      const valor = readMoney(f.valor.value);
      if (!valor) throw new Error('Confira o valor do pagamento.');
      L.registrar(L.Ops.novoPagamento({ cliente: clienteId, data: f.data.value, valor, forma: f.forma.value, obs: f.obs.value }));
      ui.close(); toast('Pagamento registrado.');
    },
  });
}

// ---------- Editar cliente ----------

export function openEditarCliente(clienteId) {
  const c = L.db().clientes.find(x => x.id === clienteId);
  if (!c) return;
  abrirForm({
    titulo: 'Editar cliente',
    corpo: `<label>Nome<input name="nome" value="${esc(c.nome)}" autocomplete="off" required></label>
      <label>Telefone com DDD<input name="telefone" inputmode="tel" value="${esc(c.telefone)}" autocomplete="off"></label>
      <label>Observação<textarea name="obs" rows="3">${esc(c.obs)}</textarea></label>`,
    aoEnviar: (f, ui) => {
      L.registrar(L.Ops.editarCliente(clienteId, { nome: f.nome.value, telefone: f.telefone.value, obs: f.obs.value }));
      ui.close(); toast('Cliente atualizado.');
    },
  });
}

// ---------- Cancelar venda ou pagamento ----------

export function openCancelar(tipo, id) {
  const db = L.db();
  const reg = tipo === 'venda' ? db.vendas.find(v => v.id === id) : db.pagamentos.find(p => p.id === id);
  if (!reg) return;
  const resumo = tipo === 'venda' ? `Venda de ${dmy(reg.data)}, ${fmtMoney(reg.total)}` : `Pagamento de ${dmy(reg.data)}, ${fmtMoney(reg.valor)}`;
  abrirForm({
    titulo: tipo === 'venda' ? 'Cancelar venda' : 'Cancelar pagamento', botao: 'Confirmar cancelamento',
    corpo: `<p><strong>${esc(resumo)}</strong></p>
      <p class="muted">Nada é apagado: fica no histórico como cancelado, com o motivo.</p>
      <label>Motivo do cancelamento<input name="motivo" autocomplete="off" required></label>`,
    aoEnviar: (f, ui) => {
      L.registrar(tipo === 'venda' ? L.Ops.cancelarVenda(id, f.motivo.value) : L.Ops.cancelarPagamento(id, f.motivo.value));
      ui.close(); toast(tipo === 'venda' ? 'Venda cancelada.' : 'Pagamento cancelado.');
    },
  });
}

// ---------- Configurações ----------

export function sairDaGestao() {
  const r = sair();
  if (!r.apagado && r.pendentes) {
    if (confirm(`Há ${r.pendentes} ${r.pendentes === 1 ? 'alteração ainda não enviada' : 'alterações ainda não enviadas'}. Sair apaga ${r.pendentes === 1 ? 'essa alteração' : 'essas alterações'}. Sair mesmo assim?`)) sair({ forcar: true });
    else toast('Gestão bloqueada. As alterações pendentes continuam neste aparelho.');
  }
  location.hash = '#/';
}

export function openConfig() {
  const cfg = L.db().config;
  const { ui } = abrirForm({
    titulo: 'Configurações do fiado',
    corpo: `<label>Chave Pix (para a mensagem de cobrança)<input name="chave_pix" value="${esc(cfg.chave_pix)}" autocomplete="off"></label>
      <label>Prazo padrão para vencimento (dias, 0 = sem prazo)<input name="prazo" inputmode="numeric" value="${esc(cfg.prazo_dias)}" autocomplete="off"></label>`,
    aoEnviar: (f, dlg) => {
      const txt = f.prazo.value.trim();
      if (!/^\d+$/.test(txt)) throw new Error('O prazo deve ser um número de dias, de 0 a 365.');
      L.registrar(L.Ops.config({ chave_pix: f.chave_pix.value, prazo_dias: Number(txt) }));
      dlg.close(); toast('Configurações salvas.');
    },
  });
  ui.body.insertAdjacentHTML('beforeend', `
    <form class="edit-form fiado-form" data-pin novalidate>
      <strong>Trocar PIN</strong>
      <label>PIN atual<input name="atual" type="password" inputmode="numeric" maxlength="6" autocomplete="off"></label>
      <label>PIN novo (4 a 6 números)<input name="novo" type="password" inputmode="numeric" maxlength="6" autocomplete="off"></label>
      <p class="notice" data-erro role="alert" hidden></p>
      <button class="btn btn-secondary btn-block" type="submit">Trocar PIN</button>
    </form>
    <button type="button" class="btn btn-secondary btn-block" data-sair>Sair da gestão</button>`);
  const pinForm = ui.body.querySelector('[data-pin]');
  pinForm.addEventListener('submit', async e => {
    e.preventDefault();
    const erro = pinForm.querySelector('[data-erro]'); erro.hidden = true;
    try { await trocarPin(pinForm.atual.value, pinForm.novo.value); ui.close(); toast('PIN trocado.'); }
    catch (err) { erro.textContent = err.message; erro.hidden = false; }
  });
  ui.body.querySelector('[data-sair]').addEventListener('click', () => { ui.close().then(sairDaGestao); });
}

// ---------- Exportar planilha ----------

export function openExportar() {
  const ui = openDialog('Exportar planilha');
  ui.dlg.classList.add('fiado-modal');
  ui.body.innerHTML = `<p class="muted">Dois arquivos CSV, prontos para abrir no Excel (separados por ponto e vírgula).</p>
    <button type="button" class="btn btn-primary btn-block" data-csv="vendas">Baixar vendas</button>
    <button type="button" class="btn btn-primary btn-block" data-csv="pagamentos">Baixar pagamentos</button>`;
  ui.body.addEventListener('click', e => {
    const b = e.target.closest('[data-csv]');
    if (!b) return;
    const db = L.db(), dia = L.hojeISO();
    if (b.dataset.csv === 'vendas') baixarArquivo(`fiado-vendas-${dia}.csv`, csvVendas(db));
    else baixarArquivo(`fiado-pagamentos-${dia}.csv`, csvPagamentos(db));
  });
}
