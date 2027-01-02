// Foto ampliada: clicar (ou tocar) na foto do item abre a imagem grande na tela inteira.
// Com múltiplas fotos, permite navegar com setas, botões Anterior/Próxima e atalhos ArrowLeft/ArrowRight.
import { backGuard } from './backguard.js';

export function attachZoom(box, { images = null, getIndex = () => 0 } = {}) {
  const img = box?.querySelector('img');
  if (!img) return;
  box.classList.add('zoomable');
  box.tabIndex = 0;
  box.setAttribute('role', 'button');
  box.setAttribute('aria-label', 'Ampliar foto');

  function open() {
    if (document.querySelector('.lightbox')) return;
    const list = images?.length ? images : [img.currentSrc || img.src];
    let idx = Math.max(0, Math.min(list.length - 1, getIndex()));
    const many = list.length > 1;
    const ov = document.createElement('div');
    ov.className = 'lightbox';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-label', many ? 'Galeria ampliada. Use as setas para navegar ou Esc para fechar.' : 'Foto ampliada. Clique ou aperte Esc para fechar.');
    ov.innerHTML = `<img src="${list[idx]}" alt="${img.alt.replace(/"/g, '&quot;')}">
      <button type="button" class="lightbox-close" aria-label="Fechar">✕</button>
      ${many ? `<button type="button" class="lightbox-nav lightbox-prev" aria-label="Foto anterior">‹</button>
      <button type="button" class="lightbox-nav lightbox-next" aria-label="Próxima foto">›</button>
      <span class="lightbox-count" aria-live="polite">${idx + 1} / ${list.length}</span>` : ''}`;
    const lbImg = ov.querySelector('img');
    const count = ov.querySelector('.lightbox-count');
    const go = d => {
      idx = (idx + d + list.length) % list.length;
      lbImg.src = list[idx];
      if (count) count.textContent = `${idx + 1} / ${list.length}`;
    };
    const guard = backGuard(() => close());
    const start = location.hash;
    const onHash = () => { if (location.hash !== start) guard.abandon(); close(); };
    const close = () => {
      ov.remove();
      document.removeEventListener('keydown', onKey, true);
      window.removeEventListener('hashchange', onHash);
      document.body.classList.remove('lightbox-open');
      box.focus({ preventScroll: true });
      guard.release();
    };
    const onKey = e => {
      if (e.key === 'Escape' || e.key.toLowerCase() === 's') { e.preventDefault(); close(); }
      else if (many && e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
      else if (many && e.key === 'ArrowRight') { e.preventDefault(); go(1); }
    };
    ov.addEventListener('click', e => {
      if (e.target.closest('.lightbox-prev')) { e.stopPropagation(); go(-1); return; }
      if (e.target.closest('.lightbox-next')) { e.stopPropagation(); go(1); return; }
      close();
    });
    document.addEventListener('keydown', onKey, true);
    window.addEventListener('hashchange', onHash);
    document.body.classList.add('lightbox-open');
    document.body.appendChild(ov);
    ov.querySelector('.lightbox-close').focus();
  }
  box.addEventListener('click', open);
  box.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
}
