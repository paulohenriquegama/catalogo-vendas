// Sacola leve ("Quero vários"): lista de interesses salva no aparelho, sem pagamento no site.
// Gera uma única mensagem no WhatsApp com todos os itens escolhidos.
import { esc, brl, WA_ICON } from './util.js';
import { itemUrl } from './whatsapp.js';
import { toast } from './share/share.js';
import { backGuard } from './backguard.js';

const KEY = 'bag:v1';

function read() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(raw) ? raw.filter(i => i && i.id && i.area && i.qty > 0) : [];
  } catch { return []; }
}
function write(list) {
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* armazenamento bloqueado */ }
  window.dispatchEvent(new Event('bagchange'));
}

export const getBag = () => read();
export const bagCount = () => read().reduce((s, i) => s + (Number(i.qty) || 0), 0);

export function addToBag(item, area) {
  const list = read();
  const hit = list.find(x => x.id === item.id && x.area === area);
  const max = item.estoque !== null && item.estoque !== undefined ? item.estoque : Infinity;
  if (hit) {
    if (hit.qty >= max) { toast(`Já está no máximo disponível (${max}).`); return false; }
    hit.qty += 1;
  } else {
    list.push({
      id: item.id,
      area,
      nome: item.nome,
      preco: Number(item.preco),
      preco_promo: item.preco_promo ? Number(item.preco_promo) : null,
      imagem: String(item.imagem || '').startsWith('data:') ? '' : (item.imagem || ''),
      max: Number.isFinite(max) ? max : null,
      qty: 1,
    });
  }
  write(list);
  toast('Adicionado à sua lista.');
  return true;
}

export function setBagQty(id, area, qty) {
  const list = read();
  const idx = list.findIndex(x => x.id === id && x.area === area);
  if (idx < 0) return;
  const max = list[idx].max ?? Infinity;
  if (qty <= 0) list.splice(idx, 1);
  else list[idx].qty = Math.min(max, qty);
  write(list);
}

export function clearBag() {
  write([]);
}

export function bagTotals(list = read()) {
  let pix = 0, cartao = 0, hasPix = false;
  for (const i of list) {
    const pCartao = Number(i.preco) || 0;
    const pPix = i.preco_promo ? Number(i.preco_promo) : pCartao;
    if (i.preco_promo) hasPix = true;
    cartao += pCartao * i.qty;
    pix += pPix * i.qty;
  }
  return { pix, cartao, hasPix };
}

export function buildBagMessage(config = {}, list = read()) {
  const { pix, cartao, hasPix } = bagTotals(list);
  const lines = [
    'Olá, Paulo! Vi no catálogo e tenho interesse nestes itens:',
    '',
    ...list.map(i => {
      const emoji = i.area === 'livros' ? '📖' : '🛍️';
      const unit = i.preco_promo ? `${brl(i.preco_promo)} no Pix / ${brl(i.preco)} no cartão` : brl(i.preco);
      return `${i.qty}x ${emoji} ${i.nome} (${unit})\n${itemUrl(i, config)}`;
    }),
    '',
    hasPix
      ? `Total estimado: ${brl(pix)} no Pix ou ${brl(cartao)} no cartão`
      : `Total estimado: ${brl(cartao)}`,
  ];
  return lines.join('\n');
}

export function openBagModal(config = {}) {
  if (document.querySelector('.bag-modal')) return;
  const dlg = document.createElement('dialog');
  dlg.className = 'share-modal bag-modal';
  dlg.setAttribute('aria-label', 'Sua lista de interesses');
  document.body.appendChild(dlg);

  const guard = backGuard(() => close());
  const start = location.hash;
  const onHash = () => { if (location.hash !== start) guard.abandon(); close(); };
  function close() {
    window.removeEventListener('hashchange', onHash);
    dlg.close();
    dlg.remove();
    guard.release();
  }

  function render() {
    const list = read();
    if (!list.length) {
      dlg.innerHTML = `<div class="share-head"><strong class="dlg-title">Sua lista</strong>
        <button type="button" class="share-close" data-close aria-label="Fechar">✕</button></div>
        <p class="muted">Sua lista está vazia. Toque em “+ Lista” em um livro ou produto para pedir vários de uma vez.</p>`;
      return;
    }
    const { pix, cartao, hasPix } = bagTotals(list);
    const waUrl = `https://wa.me/${config.whatsapp || ''}?text=${encodeURIComponent(buildBagMessage(config, list))}`;
    dlg.innerHTML = `<div class="share-head"><strong class="dlg-title">Sua lista (${bagCount()})</strong>
      <button type="button" class="share-close" data-close aria-label="Fechar">✕</button></div>
      <ul class="bag-list">${list.map(i => `<li class="bag-item">
        <div class="bag-item-info">
          <strong>${esc(i.nome)}</strong>
          <small>${i.preco_promo ? `${brl(i.preco_promo)} no Pix · ${brl(i.preco)} no cartão` : brl(i.preco)}</small>
        </div>
        <div class="bag-item-qty">
          <button type="button" class="btn btn-secondary" data-dec="${esc(i.area)}:${esc(i.id)}" aria-label="Diminuir quantidade">−</button>
          <span>${i.qty}</span>
          <button type="button" class="btn btn-secondary" data-inc="${esc(i.area)}:${esc(i.id)}" aria-label="Aumentar quantidade">+</button>
        </div>
      </li>`).join('')}</ul>
      <div class="bag-total">
        <span>Total estimado</span>
        <strong>${hasPix ? `${brl(pix)} <small>no Pix</small>` : brl(cartao)}</strong>
        ${hasPix ? `<p class="bag-total-alt">ou ${brl(cartao)} no cartão</p>` : ''}
      </div>
      <div class="share-actions">
        <a class="vt-want bag-send" href="${esc(waUrl)}" target="_blank" rel="noopener">${WA_ICON}Pedir tudo no WhatsApp</a>
        <button type="button" class="btn btn-secondary btn-block" data-clear>Limpar lista</button>
      </div>`;
  }

  dlg.addEventListener('click', e => {
    if (e.target === dlg || e.target.closest('[data-close]')) { close(); return; }
    const dec = e.target.closest('[data-dec]');
    if (dec) {
      const [area, id] = dec.dataset.dec.split(':');
      const cur = read().find(x => x.area === area && x.id === id);
      if (cur) { setBagQty(id, area, cur.qty - 1); render(); }
      return;
    }
    const inc = e.target.closest('[data-inc]');
    if (inc) {
      const [area, id] = inc.dataset.inc.split(':');
      const cur = read().find(x => x.area === area && x.id === id);
      if (cur) {
        if (cur.max !== null && cur.qty >= cur.max) toast(`Máximo disponível: ${cur.max}.`);
        else { setBagQty(id, area, cur.qty + 1); render(); }
      }
      return;
    }
    if (e.target.closest('[data-clear]')) { clearBag(); render(); }
  });
  dlg.addEventListener('cancel', e => { e.preventDefault(); close(); });
  dlg.addEventListener('close', () => { if (dlg.isConnected) close(); });
  window.addEventListener('hashchange', onHash);
  render();
  dlg.showModal();
}

let currentConfig = {};
let wired = false;

export function syncBagFab(config = {}, { hidden = false } = {}) {
  currentConfig = config || currentConfig;
  let btn = document.getElementById('bag-fab');
  const count = bagCount();
  if (hidden || count === 0) {
    btn?.remove();
    return;
  }
  if (!btn) {
    btn = document.createElement('button');
    btn.id = 'bag-fab';
    btn.type = 'button';
    btn.className = 'bag-fab';
    btn.addEventListener('click', () => openBagModal(currentConfig));
    document.body.appendChild(btn);
  }
  btn.innerHTML = `<span>Minha lista</span><strong>${count}</strong>`;
  btn.setAttribute('aria-label', `Abrir lista com ${count} ${count === 1 ? 'item' : 'itens'}`);
  if (!wired) {
    wired = true;
    window.addEventListener('bagchange', () => syncBagFab(currentConfig, { hidden: document.body.dataset.area === 'admin' }));
  }
}
