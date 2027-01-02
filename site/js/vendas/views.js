// Telas de vendas à vista (#/admin/vendas): resumo por período, histórico e registro rápido.
// Nome do cliente é opcional (pode ser venda anônima); tudo fica no repo privado catalogo-fiado.
import { esc, norm } from '../util.js';
import { readMoney, fmtMoney } from '../fiado/money.js';
import { dmy } from '../fiado/forms.js';
import { openDialog } from '../admin/editor.js';
import { toast } from '../share/share.js';
import { baixarEstoqueEmLote } from '../system/stock.js';
import * as V from './ledger.js';

const PAG_LABEL = { pix: 'Pix', cartao: 'Cartão', dinheiro: 'Dinheiro' };
let ouvinte = null;
const parar = () => { if (ouvinte) window.removeEventListener('vendaschange', ouvinte); ouvinte = null; };

export function openNovaVendaAVista({ getCatalog = () => null } = {}) {
  const ui = openDialog('Venda à vista', { guard: true });
  const cart = [];
  const catalog = getCatalog();
  const todosItens = catalog ? [...catalog.produtos, ...catalog.livros] : [];

  function drawBody() {
    const pag = ui.body.querySelector('input[name="pagamento"]:checked')?.value || 'pix';
    const total = cart.reduce((s, i) => s + i.unit_centavos * i.qtd, 0);
    const clienteVal = ui.body.querySelector('input[name="cliente_nome"]')?.value || '';
    const notaVal = ui.body.querySelector('input[name="nota"]')?.value || '';
    const dataVal = ui.body.querySelector('input[name="data"]')?.value || V.hojeISO();
    const baixaChecked = ui.body.querySelector('input[name="baixar"]')?.checked ?? true;

    ui.body.innerHTML = `<form class="edit-form" novalidate>
      <label>Data<input type="date" name="data" value="${esc(dataVal)}" required></label>
      <fieldset class="fiado-bloco"><legend>Forma de pagamento</legend>
        <div class="vd-pags">
          ${Object.entries(PAG_LABEL).map(([k, v]) => `<label class="chip-radio"><input type="radio" name="pagamento" value="${k}"${pag === k ? ' checked' : ''}><span>${v}</span></label>`).join('')}
        </div>
      </fieldset>
      <fieldset class="fiado-bloco"><legend>Itens</legend>
        <input type="search" data-busca placeholder="Buscar livro ou produto..." autocomplete="off">
        <ul class="fiado-lista" data-sug></ul>
        ${cart.length ? `<ul class="fiado-itens">${cart.map((it, idx) => `<li class="fiado-item">
          <strong>${esc(it.nome)}</strong>
          <div class="fiado-item-linha">
            <label>Qtd<input type="number" min="1" data-qty="${idx}" value="${it.qtd}"></label>
            <label>Unit. (R$)<input inputmode="decimal" data-unit="${idx}" value="${(it.unit_centavos / 100).toFixed(2).replace('.', ',')}"></label>
            <button type="button" class="btn btn-secondary" data-rm="${idx}" aria-label="Remover">✕</button>
            <span class="fiado-sub">${fmtMoney(it.unit_centavos * it.qtd)}</span>
          </div></li>`).join('')}</ul>` : '<p class="muted">Nenhum item adicionado ainda.</p>'}
        <details class="fiado-avulso"><summary>Item avulso</summary>
          <input type="text" data-av-nome placeholder="Descrição do item">
          <div class="edit-row">
            <input type="text" inputmode="decimal" data-av-preco placeholder="Valor (R$)">
            <button type="button" class="btn btn-secondary" data-av-add>Adicionar</button>
          </div>
        </details>
      </fieldset>
      <label>Cliente (opcional, deixe vazio para venda anônima)<input type="text" name="cliente_nome" value="${esc(clienteVal)}" placeholder="Venda anônima"></label>
      <label>Observação (opcional)<input type="text" name="nota" value="${esc(notaVal)}" placeholder="Ex.: entregue na igreja"></label>
      <label class="fiado-check"><input type="checkbox" name="baixar"${baixaChecked ? ' checked' : ''}><span>Dar baixa no estoque dos itens controlados</span></label>
      <div class="dlg-foot">
        <p class="fiado-total"><span>Total</span><strong>${fmtMoney(total)}</strong></p>
        <p class="notice" data-error role="alert" hidden></p>
        <button class="btn btn-primary btn-block" data-save>Registrar venda</button>
      </div>
    </form>`;

    const sug = ui.body.querySelector('[data-sug]');
    const busca = ui.body.querySelector('[data-busca]');
    const showSug = q => {
      const k = norm(q);
      if (!k) { sug.innerHTML = ''; return; }
      const hits = todosItens.filter(i => norm(`${i.nome} ${i.id} ${i.autor || ''} ${i.marca_produto || ''}`).includes(k)).slice(0, 6);
      sug.innerHTML = hits.length
        ? hits.map(i => `<li><span><strong>${esc(i.nome)}</strong><br><small>${esc(i.id)}</small></span><button type="button" class="btn btn-secondary" data-add-id="${esc(i.area)}:${esc(i.id)}">+</button></li>`).join('')
        : '<li class="muted">Nada encontrado.</li>';
    };
    busca.addEventListener('input', () => showSug(busca.value));

    const form = ui.body.querySelector('form');
    const error = form.querySelector('[data-error]');
    const fail = msg => { error.textContent = msg; error.hidden = false; };

    form.addEventListener('click', e => {
      const add = e.target.closest('[data-add-id]');
      if (add) {
        const [area, id] = add.dataset.addId.split(':');
        const it = catalog?.[area]?.find(x => x.id === id);
        if (it) {
          const curPag = form.querySelector('input[name="pagamento"]:checked')?.value || 'pix';
          const preco = curPag === 'cartao' ? it.preco : (it.preco_promo || it.preco);
          const existing = cart.find(c => c.id === id && c.area === area);
          if (existing) existing.qtd += 1;
          else cart.push({ area, id, nome: it.nome, qtd: 1, unit_centavos: Math.round(preco * 100) });
          drawBody();
        }
        return;
      }
      const rm = e.target.closest('[data-rm]');
      if (rm) { cart.splice(Number(rm.dataset.rm), 1); drawBody(); return; }
      if (e.target.closest('[data-av-add]')) {
        const n = form.querySelector('[data-av-nome]').value.trim();
        const p = readMoney(form.querySelector('[data-av-preco]').value);
        if (!n || !p) { fail('Informe nome e valor do item avulso.'); return; }
        cart.push({ area: 'avulso', id: '', nome: n, qtd: 1, unit_centavos: p });
        drawBody();
      }
    });

    form.addEventListener('change', e => {
      if (e.target.name === 'pagamento') {
        const novoPag = e.target.value;
        for (const c of cart) {
          if (c.area === 'avulso' || !c.id) continue;
          const it = catalog?.[c.area]?.find(x => x.id === c.id);
          if (it) c.unit_centavos = Math.round((novoPag === 'cartao' ? it.preco : (it.preco_promo || it.preco)) * 100);
        }
        drawBody();
        return;
      }
      const q = e.target.closest('[data-qty]');
      if (q) { cart[Number(q.dataset.qty)].qtd = Math.max(1, Number(q.value) || 1); drawBody(); return; }
      const u = e.target.closest('[data-unit]');
      if (u) {
        const val = readMoney(u.value);
        if (val) cart[Number(u.dataset.unit)].unit_centavos = val;
        drawBody();
      }
    });

    form.addEventListener('submit', async e => {
      e.preventDefault();
      error.hidden = true;
      if (!cart.length) { fail('Adicione pelo menos um item.'); return; }
      const saveBtn = form.querySelector('[data-save]');
      const f = form.elements;
      const totalCents = cart.reduce((s, i) => s + i.unit_centavos * i.qtd, 0);
      const op = {
        id: V.novoIdVenda(),
        tipo: 'venda',
        venda: {
          id: V.novoIdVenda(),
          data: f.data.value || V.hojeISO(),
          criado_em: V.agoraISO(),
          cliente_nome: f.cliente_nome.value.trim(),
          pagamento: form.querySelector('input[name="pagamento"]:checked')?.value || 'pix',
          itens: cart.slice(),
          total_centavos: totalCents,
          nota: f.nota.value.trim(),
          cancelada: false,
        },
      };
      saveBtn.disabled = true; saveBtn.textContent = 'Salvando…';
      V.registrar(op);
      ui.clean();
      await ui.close();
      toast('Venda à vista registrada.');
      if (f.baixar.checked) {
        const falhas = await baixarEstoqueEmLote(op.venda.itens, catalog);
        if (falhas.length) toast(`Venda salva, mas falhou baixa de estoque: ${falhas.join(', ')}.`);
      }
    });
  }

  drawBody();
}

export function renderVendas(root, getCatalog) {
  parar();
  V.carregar();
  let periodo = 'mes';

  const pintar = () => {
    const adm = root.querySelector('#adm');
    if (!adm || !adm.isConnected) { parar(); return; }
    const st = V.status();
    const r = V.resumoVendas(V.db(), periodo);
    adm.querySelector('[data-sync]').textContent = st.sincronizando
      ? 'Sincronizando vendas…'
      : st.erro
        ? `Sem conexão (${st.pendentes} pendente(s)). ${st.erro}`
        : st.pendentes ? `${st.pendentes} alteração(ões) na fila.` : st.ultimaSync ? `Atualizado em ${dmy(st.ultimaSync.slice(0, 10))} às ${st.ultimaSync.slice(11, 16)}.` : '';
    adm.querySelector('[data-body]').innerHTML = `
      <div class="chips" role="group" aria-label="Período">
        ${[['hoje', 'Hoje'], ['7d', '7 dias'], ['mes', 'Este mês'], ['tudo', 'Tudo']].map(([k, v]) =>
          `<button type="button" class="chip" data-per="${k}" aria-pressed="${periodo === k}">${v}</button>`).join('')}
      </div>
      <section class="fi-card vd-resumo">
        <div class="sy-money">
          <p class="sy-num"><span>Total vendido</span><strong>${fmtMoney(r.total)}</strong></p>
          <p class="sy-num"><span>Vendas</span><strong>${r.qtd}</strong></p>
        </div>
        <div class="vd-break">
          <span>Livros: <strong>${fmtMoney(r.livros)}</strong></span>
          <span>Produtos: <strong>${fmtMoney(r.produtos)}</strong></span>
          ${r.avulso ? `<span>Avulso: <strong>${fmtMoney(r.avulso)}</strong></span>` : ''}
        </div>
        <div class="vd-break">
          <span>Pix: <strong>${fmtMoney(r.pag.pix)}</strong></span>
          <span>Cartão: <strong>${fmtMoney(r.pag.cartao)}</strong></span>
          <span>Dinheiro: <strong>${fmtMoney(r.pag.dinheiro)}</strong></span>
        </div>
      </section>
      <h2 class="sy-sub">Lançamentos</h2>
      ${r.lista.length ? `<ul class="fi-hist">${r.lista.map(v => `<li class="fi-carta">
        <div class="fi-carta-topo"><strong>${dmy(v.data)}</strong><span class="pill">${esc(PAG_LABEL[v.pagamento] || v.pagamento)}</span></div>
        <p class="fi-nota">${v.cliente_nome ? esc(v.cliente_nome) : 'Venda anônima'}</p>
        <ul class="fi-itens">${(v.itens || []).map(it => `<li>${it.qtd}× ${esc(it.nome)}</li>`).join('')}</ul>
        <p class="fi-valores"><strong>${fmtMoney(v.total_centavos)}</strong></p>
        ${v.nota ? `<p class="fi-nota">${esc(v.nota)}</p>` : ''}
        <button type="button" class="btn-text-danger" data-cancel="${esc(v.id)}">Cancelar venda</button>
      </li>`).join('')}</ul>` : '<p class="fi-vazio">Nenhuma venda à vista neste período.</p>'}`;
  };

  root.innerHTML = `<div class="sy" id="adm">
    <header class="sy-head">
      <a class="pg-crumb fi-crumb" href="#/admin">← Hoje</a>
      <h1 class="sy-hello">Vendas à vista</h1>
      <p class="sy-sync" role="status" data-sync></p>
    </header>
    <button type="button" class="btn btn-primary btn-block" data-nova-vd>+ Registrar venda à vista</button>
    <div data-body></div>
  </div>`;

  ouvinte = pintar;
  window.addEventListener('vendaschange', pintar);
  root.querySelector('#adm').addEventListener('click', e => {
    const p = e.target.closest('[data-per]');
    if (p) { periodo = p.dataset.per; pintar(); return; }
    if (e.target.closest('[data-nova-vd]')) { openNovaVendaAVista({ getCatalog }); return; }
    const cancel = e.target.closest('[data-cancel]');
    if (cancel) {
      const motivo = prompt('Motivo do cancelamento:');
      if (!motivo || !motivo.trim()) return;
      V.registrar({ op_id: V.novoIdVenda(), tipo: 'cancelar', id: cancel.dataset.cancel, em: V.agoraISO(), motivo: motivo.trim() });
      toast('Venda cancelada.');
    }
  });
  pintar();
  V.sincronizar();
}
