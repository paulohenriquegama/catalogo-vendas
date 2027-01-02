// Detalhe do item (DESIGN.md › Página do item, Barra de compra, Cartão de informações) e "Quero este" (§5.5).
import { AREAS } from '../layout.js';
import { esc, priceHTML, estadoNota, WA_ICON, ART_ICON, SHARE_ICON } from '../util.js';
import { buildWhatsAppOrderUrl, itemUrl } from '../whatsapp.js';
import { attachCoverFallback, stockBadge } from './list.js';
import { shelfHTML } from './home.js';
import { pageTop, pageFooter, stateBlock, wireRetry, lastList } from './page.js';
import { isSeller } from '../seller.js';
import { isAdmin } from '../fiado/access.js';
import { openEditor } from '../admin/editor.js';
import { attachZoom } from '../zoom.js';
import { shareItem, shareReferral, toast } from '../share/share.js';
import { addToBag } from '../bag.js';

export { buildWhatsAppOrderUrl };

export function renderDetail(root, { area, id, catalog, fullCatalog = null }) {
  const a = AREAS[area];
  const item = catalog[area].find(i => i.id === id);
  if (!item) {
    const rawItem = fullCatalog?.[area]?.find(i => i.id === id);
    if (rawItem && rawItem.ativo !== false && rawItem.estoque === 0 && !catalog.error) {
      const msg = `Olá, Paulo! Vi que "${rawItem.nome}" está esgotado no catálogo. Pode me avisar se voltar?\n${itemUrl(rawItem, catalog.config)}`;
      const waWait = catalog.config?.whatsapp ? `https://wa.me/${catalog.config.whatsapp}?text=${encodeURIComponent(msg)}` : '';
      root.innerHTML = `<div class="pg">${pageTop(area)}${stateBlock({
        title: 'Este item está esgotado no momento',
        text: `${rawItem.nome} acabou de sair de estoque. Se quiser, toque abaixo para o Paulo avisar se voltar.`,
        config: catalog.config,
        more: `${waWait ? `<a class="vt-want" href="${esc(waWait)}" target="_blank" rel="noopener">${WA_ICON}Me avise quando chegar</a>` : ''}<a class="vt-more" href="#/${area}">Ver ${esc(a.title.toLowerCase())}</a>`,
      })}</div>`;
      return;
    }
    // Sem internet e sem cópia, não dá para dizer que o item acabou: o link pode ser válido.
    root.innerHTML = `<div class="pg">${pageTop(area)}${catalog.error
      ? stateBlock({ title: 'Não foi possível abrir este item', text: 'A internet parece fraca ou fora do ar, e este aparelho ainda não tem uma cópia do catálogo. O link pode estar certo: confira a conexão e tente de novo.', retry: true, config: catalog.config, role: 'alert' })
      : stateBlock({ title: 'Este item não está mais no catálogo', text: 'Ele pode ter saído ou o link está incompleto. Se o link é novo, tente de novo em instantes. Veja o que há disponível ou fale com o Paulo.', config: catalog.config, more: `<a class="vt-more" href="#/${area}">Ver ${esc(a.title.toLowerCase())}</a>` })}</div>`;
    wireRetry(root);
    return;
  }
  const cfg = catalog.config;
  const mesmos = catalog[area].filter(i => i.id !== id && i.categoria === item.categoria);
  const outros = catalog[area].filter(i => i.id !== id && i.categoria !== item.categoria);
  const veja = [...mesmos, ...outros].filter(i => i.ativo !== false && i.estoque !== 0).slice(0, 8);
  const by = item.autor ? esc(item.autor) + (item.editora ? ' · ' + esc(item.editora) : '') : esc(item.marca_produto || '');
  const nota = estadoNota(item.estado);
  const tags = `${nota ? `<span class="tag">${esc(nota)}</span>` : ''}${stockBadge(item)}`;
  const seller = isSeller();
  const fatos = [
    cfg.texto_entrega && ['Entrega', esc(cfg.texto_entrega)],
    cfg.endereco_retirada && ['Retirada', esc(cfg.endereco_retirada) + (/^https:\/\//.test(cfg.url_mapa || '') ? ` · <a href="${esc(cfg.url_mapa)}" target="_blank" rel="noopener">Ver no mapa</a>` : '')],
    cfg.texto_pagamento && ['Pagamento', esc(cfg.texto_pagamento)],
  ].filter(Boolean);

  const imagens = item.imagens?.length ? item.imagens : (item.imagem ? [item.imagem] : []);
  const thumbsHTML = imagens.length > 1
    ? `<ul class="pg-thumbs" role="group" aria-label="Fotos do item">${imagens.map((src, idx) =>
        `<li><button type="button" class="pg-thumb" data-photo-idx="${idx}" aria-label="Ver foto ${idx + 1} de ${imagens.length}" aria-current="${idx === 0}"><img src="${esc(src)}" alt="" loading="lazy"></button></li>`).join('')}</ul>`
    : '';

  root.innerHTML = `<div class="pg pg-detail-page">
    ${pageTop(area)}
    <article class="pg-detail" data-brand="${a.brand}">
      <a class="pg-crumb" href="${esc(lastList(area))}">← ${esc(a.title)}</a>
      <div class="pg-hero">
        <div class="pg-media">
          <div class="pg-stage ratio-stage-${area}">
            <div class="pg-photo-box">${imagens[0] ? `<img class="pg-photo" data-cover src="${esc(imagens[0])}" alt="${esc(item.nome)}" fetchpriority="high">` : `<div class="cover-fallback">${esc(a.title)}</div>`}</div>
            <img class="vt-logo" src="${a.logo}" alt="${esc(a.alt)}">
          </div>
          ${thumbsHTML}
        </div>
        <div class="pg-info">
          <p class="pg-kicker">${area === 'livros' ? 'Livro' : 'Produto'}${item.categoria ? ' · ' + esc(item.categoria) : ''}</p>
          <h1 class="pg-h1">${esc(item.nome)}</h1>
          ${by ? `<p class="pg-detail-by">${by}</p>` : ''}
          ${tags ? `<p class="pg-tags">${tags}</p>` : ''}
          ${item.variacoes ? `<p class="pg-opts"><strong>Opções:</strong> ${esc(item.variacoes)}</p>` : ''}
          <div class="pg-buy">
            <div class="pg-buy-price">${priceHTML(item)}</div>
            <div class="pg-buy-acts">
              <a class="vt-want" id="want" href="${esc(buildWhatsAppOrderUrl(item, area, cfg))}" target="_blank" rel="noopener">${WA_ICON}Quero este</a>
              ${item.ativo !== false && item.estoque !== 0 ? '<button type="button" class="btn btn-secondary pg-add-bag" data-add-bag title="Adicionar para pedir vários itens juntos">+ Lista</button>' : ''}
            </div>
          </div>
          ${item.descricao ? `<p class="pg-desc">${esc(item.descricao)}</p>` : seller ? '<p class="pg-desc-empty">Este item ainda não tem descrição. Use "Editar item e estoque" nas ferramentas do vendedor para escrever uma.</p>' : ''}
          ${fatos.length ? `<dl class="pg-facts">${fatos.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>` : ''}
          <button type="button" class="pg-share" data-referral>${SHARE_ICON} Indicar a um amigo</button>
          ${seller ? `<details class="pg-seller" open id="seller-actions"><summary>Ferramentas do vendedor <span>só você vê</span></summary><div class="pg-seller-grid">
            ${item.ativo !== false && item.estoque !== 0 ? `<button type="button" class="btn btn-primary btn-block" data-art="status">${ART_ICON} Postar no Status</button><button type="button" class="btn btn-secondary" data-art="group">${ART_ICON} Enviar para grupo</button>` : ''}
            <button type="button" class="btn btn-secondary" data-copy-link>Copiar link</button>
            <button type="button" class="btn btn-secondary" data-edit>Editar item e estoque</button>
            ${isAdmin() && item.ativo !== false ? '<button type="button" class="btn btn-secondary" data-fiado>Vender fiado</button>' : ''}</div></details>` : ''}
        </div>
      </div>
    </article>
    ${veja.length ? shelfHTML(area, veja, { title: 'Veja também', link: `Ver ${catalog[area].length === 1 ? 'o item' : 'os ' + catalog[area].length}`, max: 8 }) : ''}
    ${pageFooter(cfg)}
  </div>`;
  document.body.classList.add('has-buy');
  let activePhoto = 0;
  attachCoverFallback(root, area);
  attachZoom(root.querySelector('.pg-photo-box'), { images: imagens, getIndex: () => activePhoto });
  root.querySelector('.pg-thumbs')?.addEventListener('click', e => {
    const b = e.target.closest('[data-photo-idx]');
    if (!b) return;
    activePhoto = Number(b.dataset.photoIdx);
    const mainImg = root.querySelector('.pg-photo');
    if (mainImg && imagens[activePhoto]) mainImg.src = imagens[activePhoto];
    root.querySelectorAll('.pg-thumb').forEach((btn, idx) => btn.setAttribute('aria-current', String(idx === activePhoto)));
  });
  root.querySelector('.pg-info').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.art) shareItem(item, area, b.dataset.art, cfg);
    else if (b.hasAttribute('data-add-bag')) addToBag(item, area);
    else if (b.hasAttribute('data-copy-link')) {
      const url = itemUrl(item, cfg);
      if (navigator.clipboard?.writeText) navigator.clipboard.writeText(url).then(() => toast('Link copiado.'), () => prompt('Copie o link:', url));
      else prompt('Copie o link:', url);
    }
    else if (b.hasAttribute('data-edit')) openEditor(item, area, catalog, () => renderDetail(root, { area, id, catalog, fullCatalog }));
    else if (b.hasAttribute('data-fiado') && isAdmin()) import('../fiado/forms.js').then(m => m.abrirVendaDoItem(item, area, () => catalog, () => renderDetail(root, { area, id, catalog, fullCatalog })));
    else if (b.hasAttribute('data-referral')) shareReferral(item, area, cfg);
  });
}
