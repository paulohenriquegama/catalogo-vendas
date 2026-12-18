// Foto ampliada: clicar (ou tocar) na foto do item abre a imagem grande na tela inteira.
// Fecha com novo clique/toque, Esc, S ou o Voltar do celular (que fecha só a foto, sem sair da página).
import { backGuard } from './backguard.js';

export function attachZoom(box) {
  const img = box?.querySelector('img');
  if (!img) return;
  box.classList.add('zoomable');
  box.tabIndex = 0;
  box.setAttribute('role', 'button');
  box.setAttribute('aria-label', 'Ampliar foto');

  function open() {
    if (document.querySelector('.lightbox')) return;
    const ov = document.createElement('div');
    ov.className = 'lightbox';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-label', 'Foto ampliada. Clique ou aperte Esc para fechar.');
    ov.innerHTML = `<img src="${img.currentSrc || img.src}" alt="${img.alt.replace(/"/g, '&quot;')}">
      <button type="button" class="lightbox-close" aria-label="Fechar">✕</button>`;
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
    const onKey = e => { if (e.key === 'Escape' || e.key.toLowerCase() === 's') { e.preventDefault(); close(); } };
    ov.addEventListener('click', close);
    document.addEventListener('keydown', onKey, true);
    window.addEventListener('hashchange', onHash);
    document.body.classList.add('lightbox-open');
    document.body.appendChild(ov);
    ov.querySelector('button').focus();
  }
  box.addEventListener('click', open);
  box.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
}
