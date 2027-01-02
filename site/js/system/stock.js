// Painel rápido de estoque (#/admin/estoque). Ajuste em lote com botões de 44 px, um commit por área.
import { esc } from '../util.js';
import { AREAS } from '../layout.js';
import { saveCachedCatalog } from '../data.js';
import { saveItemsBatch, readRow, explainError, getToken } from '../admin/github.js';
import { toast } from '../share/share.js';

export function contarEstoque(catalog) {
  const all = catalog ? [...catalog.livros, ...catalog.produtos] : [];
  return {
    acabando: all.filter(i => i.estoque === 1).length,
    zerado: all.filter(i => i.estoque === 0).length,
    semControle: all.filter(i => i.estoque === null || i.estoque === undefined).length,
    total: all.length,
  };
}

export function renderStock(root, getCatalog) {
  const catalog = getCatalog();
  if (!catalog) {
    root.innerHTML = `<div class="sy" id="adm"><p class="sy-calm">O catálogo ainda não carregou.</p></div>`;
    return;
  }
  const drafts = new Map(); // key `${area}:${id}` -> string ('' ou digitos)
  let filter = 'acabando';
  const keyOf = i => `${i.area}:${i.id}`;
  const valOf = i => drafts.has(keyOf(i)) ? drafts.get(keyOf(i)) : (i.estoque === null || i.estoque === undefined ? '' : String(i.estoque));

  function filtered() {
    const all = [...catalog.produtos, ...catalog.livros];
    if (filter === 'acabando') return all.filter(i => i.estoque === 1);
    if (filter === 'zerado') return all.filter(i => i.estoque === 0);
    if (filter === 'sem') return all.filter(i => i.estoque === null || i.estoque === undefined);
    return all;
  }

  function draw() {
    const c = contarEstoque(catalog);
    const list = filtered();
    const pending = drafts.size;
    root.innerHTML = `<div class="sy" id="adm">
      <header class="sy-head">
        <a class="pg-crumb fi-crumb" href="#/admin">← Hoje</a>
        <h1 class="sy-hello">Estoque</h1>
        <p class="sy-lead">Ajuste vários itens de uma vez. “Acabando” é quando resta 1 unidade.</p>
      </header>
      <div class="chips" role="group" aria-label="Filtrar estoque">
        <button type="button" class="chip" data-f="acabando" aria-pressed="${filter === 'acabando'}">Acabando (${c.acabando})</button>
        <button type="button" class="chip" data-f="zerado" aria-pressed="${filter === 'zerado'}">Esgotados (${c.zerado})</button>
        <button type="button" class="chip" data-f="sem" aria-pressed="${filter === 'sem'}">Sem controle (${c.semControle})</button>
        <button type="button" class="chip" data-f="todos" aria-pressed="${filter === 'todos'}">Todos (${c.total})</button>
      </div>
      ${pending ? `<div class="st-bar" role="status"><span>${pending} ${pending === 1 ? 'alteração pendente' : 'alterações pendentes'}</span>
        <div class="st-bar-acts"><button type="button" class="btn btn-secondary" data-discard>Desfazer</button><button type="button" class="btn btn-primary" data-save-all>Salvar tudo</button></div></div>` : ''}
      ${list.length ? `<ul class="st-list">${list.map(it => {
        const k = keyOf(it);
        const v = valOf(it);
        const dirty = drafts.has(k);
        return `<li class="st-item${dirty ? ' st-dirty' : ''}" data-key="${esc(k)}" data-brand="${AREAS[it.area].brand}">
          <span class="st-img">${it.imagem ? `<img src="${esc(it.imagem)}" alt="" loading="lazy">` : ''}</span>
          <span class="st-info"><strong>${esc(it.nome)}</strong><small>${esc(it.id)} · ${esc(AREAS[it.area].title)}${it.ativo === false ? ' · Oculto' : ''}</small></span>
          <span class="st-qty">
            <button type="button" class="btn btn-secondary" data-step="-1" aria-label="Diminuir ${esc(it.nome)}">−</button>
            <input type="text" inputmode="numeric" value="${esc(v)}" placeholder="—" aria-label="Estoque de ${esc(it.nome)}">
            <button type="button" class="btn btn-secondary" data-step="1" aria-label="Aumentar ${esc(it.nome)}">+</button>
          </span>
        </li>`;
      }).join('')}</ul>` : '<p class="fi-vazio">Nenhum item neste filtro.</p>'}
    </div>`;
  }

  root.onclick = async e => {
    const fBtn = e.target.closest('[data-f]');
    if (fBtn) { filter = fBtn.dataset.f; draw(); return; }
    const step = e.target.closest('[data-step]');
    if (step) {
      const li = step.closest('[data-key]');
      const input = li.querySelector('input');
      const cur = /^\d+$/.test(input.value.trim()) ? Number(input.value.trim()) : 0;
      const next = String(Math.max(0, cur + Number(step.dataset.step)));
      input.value = next;
      const k = li.dataset.key;
      const [area, id] = k.split(':');
      const item = catalog[area]?.find(x => x.id === id);
      const orig = item?.estoque === null || item?.estoque === undefined ? '' : String(item.estoque);
      if (next === orig) drafts.delete(k); else drafts.set(k, next);
      draw();
      return;
    }
    if (e.target.closest('[data-discard]')) { drafts.clear(); draw(); return; }
    const saveBtn = e.target.closest('[data-save-all]');
    if (saveBtn) {
      if (!getToken()) { toast('Abra um item e toque em Editar para informar a chave do GitHub.'); return; }
      saveBtn.disabled = true; saveBtn.textContent = 'Salvando…';
      try {
        const byArea = { livros: [], produtos: [] };
        for (const [k, v] of drafts.entries()) {
          if (!/^\d*$/.test(v)) throw new Error('Use apenas números inteiros ou deixe vazio.');
          const [area, id] = k.split(':');
          byArea[area].push({ id, changes: { estoque: v } });
        }
        for (const area of ['livros', 'produtos']) {
          if (byArea[area].length) {
            await saveItemsBatch(area, byArea[area], `Ajusta estoque (${byArea[area].length}) pelo site`);
            for (const { id, changes } of byArea[area]) {
              const it = catalog[area].find(x => x.id === id);
              if (it) it.estoque = changes.estoque === '' ? null : Number(changes.estoque);
            }
          }
        }
        saveCachedCatalog(catalog);
        drafts.clear();
        draw();
        toast('Estoque salvo. Os clientes veem em 1 a 2 minutos.');
      } catch (err) {
        saveBtn.disabled = false; saveBtn.textContent = 'Salvar tudo';
        toast(explainError(err));
      }
    }
  };

  root.oninput = e => {
    const input = e.target.closest('.st-qty input');
    if (!input) return;
    const li = input.closest('[data-key]');
    const k = li.dataset.key;
    const v = input.value.trim();
    const [area, id] = k.split(':');
    const item = catalog[area]?.find(x => x.id === id);
    const orig = item?.estoque === null || item?.estoque === undefined ? '' : String(item.estoque);
    if (v === orig) drafts.delete(k); else drafts.set(k, v);
    li.classList.toggle('st-dirty', drafts.has(k));
  };

  draw();
}

/** Baixa estoque em lote por área (usada pelo fiado e vendas à vista). Devolve nomes que falharam. */
export async function baixarEstoqueEmLote(itens, catalogo) {
  const porArea = new Map();
  for (const i of itens) {
    if (i.area === 'avulso' || !i.id) continue;
    const map = porArea.get(i.area) || new Map();
    map.set(i.id, { ...i, qtd: (map.get(i.id)?.qtd || 0) + Number(i.qtd || 1) });
    porArea.set(i.area, map);
  }
  const falhas = [];
  for (const [area, mapa] of porArea.entries()) {
    const updates = [];
    const nomes = [];
    for (const { id, nome, qtd } of mapa.values()) {
      const it = catalogo?.[area]?.find(x => x.id === id);
      if (!it || it.estoque == null) continue;
      try {
        if (navigator.onLine === false) throw new Error('sem internet');
        const row = await readRow(area, id);
        const atual = String(row.estoque ?? '').trim();
        if (!/^\d+$/.test(atual)) continue;
        const novo = Math.max(0, Number(atual) - qtd);
        if (novo !== Number(atual)) updates.push({ id, changes: { estoque: String(novo) }, novo, it });
        nomes.push(nome);
      } catch { falhas.push(nome); }
    }
    if (updates.length) {
      try {
        await saveItemsBatch(area, updates.map(u => ({ id: u.id, changes: u.changes })), `Baixa estoque (${updates.length}) por venda`);
        for (const u of updates) u.it.estoque = u.novo;
        saveCachedCatalog(catalogo);
      } catch { falhas.push(...nomes); }
    }
  }
  return falhas;
}
