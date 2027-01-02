// Registro de vendas à vista no repositório PRIVADO catalogo-fiado (vendas.json).
// Separado de fiado.json para manter compatibilidade com fiado v1.
import { VENDAS } from '../config.js';
import { readJSON, writeJSON, explainError } from '../admin/github.js';

const KEY_CACHE = 'vendas:cache:v1';
const KEY_FILA = 'vendas:fila:v1';
const TENTATIVAS = 3;

const lerLS = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } };
const gravarLS = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* cheio ou bloqueado */ } };
const vazio = () => ({ versao: 1, vendas: [] });

export function hojeISO(d = new Date()) {
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
export function agoraISO(d = new Date()) {
  const p = n => String(n).padStart(2, '0');
  return `${hojeISO(d)}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}
export function novoIdVenda(d = new Date()) {
  return `AV-${d.getTime().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function normalizar(data) {
  if (!data || typeof data !== 'object') return vazio();
  return { versao: 1, vendas: Array.isArray(data.vendas) ? data.vendas : [] };
}

export function aplicarOp(db, op) {
  const next = { versao: 1, vendas: db.vendas.slice() };
  if (op.tipo === 'venda') {
    if (next.vendas.some(v => v.id === op.venda.id)) return db;
    next.vendas.push(op.venda);
    return next;
  }
  if (op.tipo === 'cancelar') {
    const idx = next.vendas.findIndex(v => v.id === op.id);
    if (idx < 0) return db;
    next.vendas[idx] = { ...next.vendas[idx], cancelada: true, motivo_cancelamento: op.motivo || 'Cancelada', cancelada_em: op.em || agoraISO() };
    return next;
  }
  return db;
}

export function resumoVendas(db, periodo = 'mes', hoje = hojeISO()) {
  const mes = hoje.slice(0, 7);
  const d7 = new Date(`${hoje}T12:00:00`);
  d7.setDate(d7.getDate() - 6);
  const lim7 = hojeISO(d7);

  const ativas = (db?.vendas || []).filter(v => !v.cancelada);
  const filtro = ativas.filter(v => {
    const d = String(v.data || '');
    if (periodo === 'hoje') return d === hoje;
    if (periodo === '7d') return d >= lim7 && d <= hoje;
    if (periodo === 'mes') return d.startsWith(mes);
    return true;
  });

  let total = 0, livros = 0, produtos = 0, avulso = 0;
  const pag = { pix: 0, cartao: 0, dinheiro: 0 };
  for (const v of filtro) {
    total += Number(v.total_centavos) || 0;
    if (pag[v.pagamento] !== undefined) pag[v.pagamento] += Number(v.total_centavos) || 0;
    for (const it of v.itens || []) {
      const sub = (Number(it.unit_centavos) || 0) * (Number(it.qtd) || 1);
      if (it.area === 'livros') livros += sub;
      else if (it.area === 'produtos') produtos += sub;
      else avulso += sub;
    }
  }
  return { qtd: filtro.length, total, livros, produtos, avulso, pag, lista: filtro.sort((a, b) => (b.data + b.criado_em).localeCompare(a.data + a.criado_em)) };
}

let base = null, fila = [], visao = vazio(), rodando = null, repetir = false, ativo = false;
let estado = { sincronizando: false, erro: '', ultimaSync: '', semCache: true };

const avisar = () => window.dispatchEvent(new Event('vendaschange'));
const recalcular = () => {
  let d = base || vazio();
  for (const op of fila) d = aplicarOp(d, op);
  visao = d;
  avisar();
};

export function carregar() {
  if (ativo) return;
  ativo = true;
  const cache = lerLS(KEY_CACHE, null);
  fila = lerLS(KEY_FILA, []);
  if (cache?.db) { base = normalizar(cache.db); estado.semCache = false; estado.ultimaSync = cache.em || ''; }
  else { base = vazio(); estado.semCache = true; }
  recalcular();
}

export const db = () => visao;
export const status = () => ({ ...estado, pendentes: fila.length });

export function registrar(op) {
  carregar();
  fila.push(op);
  gravarLS(KEY_FILA, fila);
  recalcular();
  return sincronizar();
}

export function sincronizar() {
  carregar();
  if (rodando) { repetir = true; return rodando; }
  rodando = (async () => {
    estado.sincronizando = true; avisar();
    let res;
    do { repetir = false; res = await ciclo(); } while (repetir && !res.erro);
    return res;
  })().finally(() => { rodando = null; estado.sincronizando = false; avisar(); });
  return rodando;
}

async function ciclo() {
  for (let tentativa = 1; tentativa <= TENTATIVAS; tentativa++) {
    try {
      const { data, sha } = await readJSON(VENDAS, VENDAS.path);
      const criar = data === null;
      const remoto = criar ? vazio() : normalizar(data);
      const envio = fila.slice();
      let novo = remoto;
      for (const op of envio) novo = aplicarOp(novo, op);
      if (criar || novo !== remoto) {
        await writeJSON(VENDAS, VENDAS.path, novo, sha, envio.length ? `Vendas à vista (${envio.length})` : 'Vendas: criação do arquivo');
      }
      const ids = new Set(envio.map(o => o.op_id || o.id));
      fila = fila.filter(o => !ids.has(o.op_id || o.id));
      base = novo;
      estado = { ...estado, erro: '', semCache: false, ultimaSync: agoraISO() };
      gravarLS(KEY_FILA, fila);
      gravarLS(KEY_CACHE, { db: base, em: estado.ultimaSync });
      recalcular();
      return { enviadas: envio.length, restantes: fila.length };
    } catch (err) {
      if ((err.status === 409 || err.status === 422) && tentativa < TENTATIVAS) continue;
      estado.erro = explainError(err);
      return { enviadas: 0, restantes: fila.length, erro: estado.erro };
    }
  }
}

window.addEventListener('online', () => { if (ativo && fila.length) sincronizar(); });
window.addEventListener('fiadosair', () => { base = null; fila = []; visao = vazio(); ativo = false; estado = { sincronizando: false, erro: '', ultimaSync: '', semCache: true }; });
