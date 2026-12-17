// Acesso à gestão de fiado (§5.11.2): PIN, bloqueio por inatividade e saída.
// isAdmin() = modo vendedor ligado + PIN desbloqueado nesta sessão (até 15 min sem uso) + chave do GitHub presente.
// O PIN protege contra quem pegar o celular; a proteção dos dados em si é o repositório privado.
import { isSeller } from '../seller.js';
import { getToken, setToken, checkRepo, explainError } from '../admin/github.js';
import { FIADO } from '../config.js';

const KEY_PIN = 'fiado-pin';          // localStorage: { sal, hash }
const KEY_UNLOCK = 'fiado-unlock';    // sessionStorage: carimbo (ms) do último uso
const KEY_CACHE = 'fiado-cache', KEY_FILA = 'fiado-fila';
export const INATIVIDADE_MS = 15 * 60 * 1000;

const ls = {
  get: k => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* bloqueado */ } },
  del: k => { try { localStorage.removeItem(k); } catch { /* bloqueado */ } },
};
const ss = {
  get: k => { try { return sessionStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { sessionStorage.setItem(k, v); } catch { /* bloqueado */ } },
  del: k => { try { sessionStorage.removeItem(k); } catch { /* bloqueado */ } },
};

const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
const hashPin = async (pin, sal) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${sal}:${pin}`)));
const pinValido = pin => /^\d{4,6}$/.test(pin);

export const temPin = () => { try { return !!JSON.parse(ls.get(KEY_PIN))?.hash; } catch { return false; } };

async function gravarPin(pin) {
  if (!pinValido(pin)) throw new Error('O PIN deve ter de 4 a 6 números.');
  const sal = hex(crypto.getRandomValues(new Uint8Array(16)));
  ls.set(KEY_PIN, JSON.stringify({ sal, hash: await hashPin(pin, sal) }));
}

/** Confere o PIN digitado, sem desbloquear. */
export async function conferirPin(pin) {
  try {
    const { sal, hash } = JSON.parse(ls.get(KEY_PIN));
    return pinValido(pin) && await hashPin(pin, sal) === hash;
  } catch { return false; }
}

/** Primeiro acesso: cria o PIN e já desbloqueia. */
export async function criarPin(pin) {
  if (temPin()) throw new Error('Já existe um PIN neste aparelho.');
  await gravarPin(pin);
  desbloquear();
}

/** Desbloqueia se o PIN estiver certo. Devolve true/false. */
export async function entrar(pin) {
  if (!await conferirPin(pin)) return false;
  desbloquear();
  return true;
}

export async function trocarPin(atual, novo) {
  if (!await conferirPin(atual)) throw new Error('PIN atual incorreto.');
  await gravarPin(novo);
}

/**
 * "Esqueci o PIN": cola a chave do GitHub de novo (precisa enxergar o catalogo-fiado) e cria um PIN novo.
 * Se a chave não serve, a chave anterior volta e o PIN antigo continua valendo.
 */
export async function esqueciPin(chave, novoPin) {
  if (!pinValido(novoPin)) throw new Error('O PIN deve ter de 4 a 6 números.');
  const anterior = getToken();
  setToken(chave.trim());
  try { await checkRepo(FIADO); } catch (err) { setToken(anterior); throw new Error(explainError(err)); }
  await gravarPin(novoPin);
  desbloquear();
}

// ---- sessão ----

const agora = () => Date.now();
const expirou = () => { const t = Number(ss.get(KEY_UNLOCK)); return !t || agora() - t > INATIVIDADE_MS; };
let vigia = null;

function desbloquear() { ss.set(KEY_UNLOCK, String(agora())); armar(); }

// Qualquer toque ou tecla conta como uso; sem uso por 15 min, bloqueia e redesenha.
function armar() {
  if (vigia) return;
  const uso = () => { if (ss.get(KEY_UNLOCK) && !expirou()) ss.set(KEY_UNLOCK, String(agora())); };
  document.addEventListener('pointerdown', uso, true);
  document.addEventListener('keydown', uso, true);
  vigia = setInterval(() => {
    if (ss.get(KEY_UNLOCK) && expirou()) { bloquear(); window.dispatchEvent(new HashChangeEvent('hashchange')); }
  }, 30000);
}

/** Bloqueia a gestão (não apaga dados do aparelho). */
export function bloquear() { ss.del(KEY_UNLOCK); }

/**
 * Pode ver e mexer no fiado agora? Sem o selo do vendedor, bloqueia e devolve false
 * (tocar no selo para "ver como o cliente" tranca a gestão).
 */
export function isAdmin() {
  if (!isSeller()) { bloquear(); return false; }
  if (!getToken()) return false;
  if (expirou()) { bloquear(); return false; }
  armar(); // página recarregada dentro da sessão: volta a contar o uso
  return true;
}

/**
 * Sai da gestão: bloqueia e apaga a cópia local (cache e fila). Se houver alterações ainda não enviadas,
 * só bloqueia e devolve { apagado: false, pendentes } para a tela avisar; com forcar=true apaga assim mesmo.
 */
export function sair({ forcar = false } = {}) {
  let pendentes = 0;
  try { pendentes = JSON.parse(ls.get(KEY_FILA) || '[]').length; } catch { /* fila ilegível */ }
  bloquear();
  if (pendentes && !forcar) return { apagado: false, pendentes };
  ls.del(KEY_CACHE); ls.del(KEY_FILA);
  window.dispatchEvent(new CustomEvent('fiadosair'));
  return { apagado: true, pendentes };
}
