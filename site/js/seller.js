// Modo vendedor (§5.7): ativa com ?vendedor=<codigo> ou pelo link "Área do vendedor"; o selo liga e desliga.
// Não é segurança: só mantém a tela do cliente limpa.
import { SELLER_CODE } from './config.js';

const KEY = 'seller';

// '1' = ligado; '0' = desligado neste aparelho do vendedor (o selo continua para voltar).
function readState() {
  try { return localStorage.getItem(KEY); } catch { return null; }
}

export function isSeller() {
  return readState() === '1';
}

function setSeller(on) {
  try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* armazenamento bloqueado */ }
}

const rerender = () => window.dispatchEvent(new HashChangeEvent('hashchange'));

/** Lê ?vendedor= do hash (#/?vendedor=...) ou da URL, grava e limpa o código da barra de endereço. */
export function checkSellerParam() {
  const [path, query = ''] = location.hash.split('?');
  const hp = new URLSearchParams(query), sp = new URLSearchParams(location.search);
  const code = hp.get('vendedor') ?? sp.get('vendedor');
  if (code === null) return;
  if (code === SELLER_CODE) setSeller(true);
  hp.delete('vendedor'); sp.delete('vendedor');
  const qs = sp.toString(), hq = hp.toString();
  history.replaceState(null, '', `${location.pathname}${qs ? '?' + qs : ''}${path || '#/'}${hq ? '?' + hq : ''}`);
}

/** Pede o código e liga o modo vendedor (para quem ainda não tem o selo no aparelho). */
export function askSellerCode() {
  const code = prompt('Código do vendedor:');
  if (code === null) return;
  if (code.trim() !== SELLER_CODE) { alert('Código incorreto.'); return; }
  setSeller(true);
  rerender();
}

/** Selo que alterna entre modo vendedor e modo cliente. Cliente comum não vê nada. */
export function renderSellerBadge() {
  let b = document.getElementById('seller-badge');
  if (readState() === null) { b?.remove(); return; }
  if (!b) {
    b = document.createElement('button');
    b.id = 'seller-badge';
    b.type = 'button';
    b.className = 'seller-badge';
    b.addEventListener('click', () => { setSeller(!isSeller()); rerender(); });
    document.body.appendChild(b);
  }
  b.textContent = isSeller() ? 'Modo vendedor ✕' : 'Voltar ao modo vendedor';
  b.title = isSeller() ? 'Toque para ver como o cliente' : 'Toque para postar no Status e enviar para grupos';
}
