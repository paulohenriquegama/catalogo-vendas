// Lê e grava os dados do catálogo direto no repositório (API do GitHub).
// A chave de acesso é colada pelo vendedor e fica só no localStorage do aparelho dele.
import { GITHUB } from '../config.js';
import { parseCSV } from '../data.js';

const KEY = 'gh-token';
const apiBase = r => `https://api.github.com/repos/${r.owner}/${r.repo}`;

export const getToken = () => { try { return localStorage.getItem(KEY) || ''; } catch { return ''; } };
export const setToken = t => { try { t ? localStorage.setItem(KEY, t) : localStorage.removeItem(KEY); } catch { /* armazenamento bloqueado */ } };

// `repo` = { owner, repo, branch }; sem ele, o repositório do catálogo (comportamento original).
async function api(path, { method = 'GET', body, raw = false, repo = GITHUB } = {}) {
  const res = await fetch(apiBase(repo) + path, {
    method,
    cache: 'no-store',
    headers: {
      Accept: raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json',
      Authorization: `Bearer ${getToken()}`,
    },
    body: body && JSON.stringify(body),
  });
  if (!res.ok) {
    const err = new Error(`GitHub: HTTP ${res.status}`);
    err.status = res.status;
    err.repo = repo.repo;
    throw err;
  }
  return raw ? res.text() : res.json();
}

/** Mensagem em português para mostrar ao vendedor. */
export function explainError(err) {
  if (err.status === 401) return 'A chave de acesso é inválida ou venceu. Troque a chave.';
  // Repositório privado fora da chave: o GitHub responde 404, não 403.
  if (err.status === 404 && err.repo && err.repo !== GITHUB.repo) return `A chave não inclui o repositório ${err.repo}. Edite a chave no GitHub e acrescente esse repositório (Contents: Read and write).`;
  if (err.status === 403 || err.status === 404) return 'A chave não tem permissão de escrita neste repositório (Contents: Read and write).';
  if (err.status === 409 || err.status === 422) return 'O catálogo mudou enquanto você editava. Toque em Salvar de novo.';
  if (!err.status) return err instanceof TypeError || err.message === 'Failed to fetch' || err.message === 'Load failed' ? 'Sem conexão. Tente de novo.' : err.message;
  return `Não foi possível falar com o GitHub (erro ${err.status}).`;
}

/** Divide o CSV em registros, mantendo o texto original de cada um (aspas podem conter quebras de linha). */
export function splitRecords(text) {
  const out = [];
  let q = false, start = 0;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '"') q = !q;
    else if (text[i] === '\n' && !q) { out.push(text.slice(start, i + 1)); start = i + 1; }
  }
  if (start < text.length) out.push(text.slice(start));
  return out;
}

const quote = v => /[",\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;

function locate(csv, id) {
  const records = splitRecords(csv);
  const head = parseCSV(records[0] || '')[0]?.map(h => h.trim().toLowerCase()) || [];
  const idCol = head.indexOf('id');
  for (let i = 1; i < records.length; i++) {
    const cells = parseCSV(records[i])[0];
    if (cells && cells[idCol]?.trim() === id) {
      return { records, head, i, row: Object.fromEntries(head.map((h, c) => [h, cells[c] ?? ''])) };
    }
  }
  throw new Error(`O item ${id} não está mais na planilha.`);
}

/** Devolve o CSV com só a linha do item alterada; as outras ficam idênticas. */
export function updateCSV(csv, id, changes) {
  const { records, head, i, row } = locate(csv, id);
  const missing = Object.keys(changes).filter(k => !head.includes(k));
  if (missing.length) throw new Error(`Coluna ausente na planilha: ${missing.join(', ')}`);
  const eol = records[i].match(/\r?\n$/)?.[0] || '';
  records[i] = head.map(h => quote(String(changes[h] ?? row[h]))).join(',') + eol;
  return records.join('');
}

const csvPath = area => `site/data/${area}.csv`;
const readFile = (path, ref) => api(`/contents/${path}?ref=${ref}`, { raw: true });

/** Linha atual do item no repositório (mais nova que a do site publicado). */
export async function readRow(area, id) {
  return locate(await readFile(csvPath(area), GITHUB.branch), id).row;
}

/** Grava as alterações (e a foto, se houver) em um único commit. */
export async function saveItem(area, id, changes, photoBase64) {
  const head = (await api(`/git/ref/heads/${GITHUB.branch}`)).object.sha;
  const baseTree = (await api(`/git/commits/${head}`)).tree.sha;
  const tree = [];
  const all = { ...changes };
  if (photoBase64) {
    all.imagem = `${id}-${Date.now()}.jpg`; // nome novo: o celular do cliente não mostra a foto antiga do cache
    const blob = await api('/git/blobs', { method: 'POST', body: { content: photoBase64, encoding: 'base64' } });
    tree.push({ path: `site/img/items/${all.imagem}`, mode: '100644', type: 'blob', sha: blob.sha });
  }
  const csv = updateCSV(await readFile(csvPath(area), head), id, all);
  tree.push({ path: csvPath(area), mode: '100644', type: 'blob', content: csv });
  const newTree = await api('/git/trees', { method: 'POST', body: { base_tree: baseTree, tree } });
  const commit = await api('/git/commits', { method: 'POST', body: { message: `Edita ${id} pelo site`, tree: newTree.sha, parents: [head] } });
  // Sem force: se alguém gravou no meio, o GitHub recusa em vez de sobrescrever.
  await api(`/git/refs/heads/${GITHUB.branch}`, { method: 'PATCH', body: { sha: commit.sha } });
  return all;
}

// ---- JSON em outro repositório (fiado, §5.11) ----

const toBase64 = text => {
  const bytes = new TextEncoder().encode(text); // UTF-8 correto para acentos
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
};
const fromBase64 = b64 => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, '')), c => c.charCodeAt(0)));

/** Confere se a chave enxerga o repositório (404 = a chave não o inclui). Lança o erro do GitHub. */
export const checkRepo = repo => api('', { repo });

/**
 * Lê um JSON do repositório. Devolve { data, sha }.
 * Arquivo inexistente (repositório acessível): { data: null, sha: null }.
 */
export async function readJSON(repo, path) {
  let meta;
  try {
    meta = await api(`/contents/${path}?ref=${repo.branch}`, { repo });
  } catch (err) {
    if (err.status !== 404) throw err;
    await checkRepo(repo); // 404 aqui = a chave não inclui o repositório (lança); senão só falta o arquivo
    return { data: null, sha: null };
  }
  const text = meta.content && meta.encoding === 'base64'
    ? fromBase64(meta.content)
    : await api(`/contents/${path}?ref=${repo.branch}`, { repo, raw: true }); // arquivos acima de 1 MB não vêm em base64
  return { data: JSON.parse(text), sha: meta.sha };
}

/**
 * Grava um JSON (um commit). `sha` = versão lida (null para criar o arquivo).
 * Se o arquivo mudou, o GitHub responde 409 ou 422 e nada é sobrescrito. Devolve { sha } novo.
 */
export async function writeJSON(repo, path, data, sha, message) {
  const body = { message, content: toBase64(JSON.stringify(data, null, 2) + '\n'), branch: repo.branch };
  if (sha) body.sha = sha;
  const res = await api(`/contents/${path}`, { method: 'PUT', body, repo });
  return { sha: res.content.sha };
}
