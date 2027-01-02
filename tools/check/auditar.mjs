// Auditoria rápida do Catálogo de Vendas (sem dependências externas).
// Uso: node tools/check/auditar.mjs
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { parseCSV, parsePrice } from '../../site/js/data.js';

const ROOT = process.cwd();
const errors = [];
const warnings = [];

const read = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8');

function checkCSV(rel, expectedHead, nameKey) {
  const rows = parseCSV(read(rel));
  if (!rows.length) {
    errors.push(`${rel}: arquivo vazio`);
    return [];
  }
  const head = rows[0].map(h => h.trim().toLowerCase());
  if (head.join(',') !== expectedHead.join(',')) {
    errors.push(`${rel}: cabeçalho esperado "${expectedHead.join(',')}", encontrado "${head.join(',')}"`);
  }
  const ids = new Set();
  const objs = [];
  let semDescricao = 0;
  let semEditora = 0;
  let semEstoque = 0;
  let destaques = 0;

  rows.slice(1).forEach((cells, idx) => {
    const line = idx + 2;
    if (cells.length !== head.length) {
      errors.push(`${rel}:${line}: ${cells.length} colunas (esperado ${head.length})`);
      return;
    }
    const obj = Object.fromEntries(head.map((h, i) => [h, (cells[i] ?? '').trim()]));
    objs.push(obj);
    if (!obj.id) errors.push(`${rel}:${line}: id vazio`);
    else if (ids.has(obj.id)) errors.push(`${rel}:${line}: id duplicado "${obj.id}"`);
    ids.add(obj.id);

    if (!obj[nameKey]) errors.push(`${rel}:${line} (${obj.id}): ${nameKey} vazio`);
    if (obj.ativo !== 'sim' && obj.ativo !== 'nao') warnings.push(`${rel}:${line} (${obj.id}): ativo="${obj.ativo}"`);

    const preco = parsePrice(obj.preco);
    if (obj.ativo === 'sim' && preco === null) errors.push(`${rel}:${line} (${obj.id}): preço inválido "${obj.preco}"`);
    if (obj.preco_promo) {
      const promo = parsePrice(obj.preco_promo);
      if (promo === null) errors.push(`${rel}:${line} (${obj.id}): preco_promo inválido "${obj.preco_promo}"`);
      else if (preco !== null && promo >= preco) errors.push(`${rel}:${line} (${obj.id}): preco_promo (${promo}) >= preco (${preco})`);
    }
    if (obj.estoque && !/^\d+$/.test(obj.estoque)) errors.push(`${rel}:${line} (${obj.id}): estoque inválido "${obj.estoque}"`);

    if (!obj.descricao) semDescricao++;
    if (rel.includes('livros') && !obj.editora) semEditora++;
    if (!obj.estoque) semEstoque++;
    if (obj.destaque === 'sim') destaques++;

    if (obj.imagem && !/^https?:/i.test(obj.imagem)) {
      const imgPath = path.join(ROOT, 'site/img/items', obj.imagem);
      if (!fs.existsSync(imgPath)) errors.push(`${rel}:${line} (${obj.id}): imagem ausente "${obj.imagem}"`);
    }
    if (obj.fotos) {
      for (const f of obj.fotos.split('|').map(s => s.trim()).filter(Boolean)) {
        if (!/^https?:/i.test(f) && !fs.existsSync(path.join(ROOT, 'site/img/items', f))) {
          errors.push(`${rel}:${line} (${obj.id}): foto extra ausente "${f}"`);
        }
      }
    }
  });

  if (semDescricao) warnings.push(`${rel}: ${semDescricao}/${objs.length} itens sem descrição`);
  if (rel.includes('livros') && semEditora) warnings.push(`${rel}: ${semEditora}/${objs.length} livros sem editora`);
  if (semEstoque) warnings.push(`${rel}: ${semEstoque}/${objs.length} itens sem controle de estoque`);
  if (destaques < 2) warnings.push(`${rel}: apenas ${destaques} item marcado como destaque`);
  return objs;
}

const LIVROS_HEAD = ['id', 'ativo', 'titulo', 'autor', 'editora', 'categoria', 'estado', 'preco', 'preco_promo', 'descricao', 'imagem', 'destaque', 'ordem', 'estoque', 'fotos'];
const PRODUTOS_HEAD = ['id', 'ativo', 'nome', 'marca_produto', 'categoria', 'estado', 'preco', 'preco_promo', 'descricao', 'variacoes', 'imagem', 'destaque', 'ordem', 'estoque', 'fotos'];

const livros = checkCSV('site/data/livros.csv', LIVROS_HEAD, 'titulo');
const produtos = checkCSV('site/data/produtos.csv', PRODUTOS_HEAD, 'nome');

// Config CSV
const cfgRows = parseCSV(read('site/data/config.csv'));
if (!cfgRows.length || cfgRows[0].join(',') !== 'chave,valor') {
  errors.push('site/data/config.csv: cabeçalho esperado "chave,valor"');
}

// Imagens órfãs
const usedImages = new Set();
for (const it of [...livros, ...produtos]) {
  if (it.imagem && !/^https?:/i.test(it.imagem)) usedImages.add(it.imagem);
  if (it.fotos) it.fotos.split('|').map(s => s.trim()).filter(f => f && !/^https?:/i.test(f)).forEach(f => usedImages.add(f));
}
const itemsDir = path.join(ROOT, 'site/img/items');
for (const file of fs.readdirSync(itemsDir)) {
  if (file.startsWith('.')) continue;
  if (!usedImages.has(file)) warnings.push(`site/img/items/${file}: imagem não referenciada nos CSVs`);
}

// SHELL do Service Worker
const sw = read('site/sw.js');
const shellMatch = sw.match(/const SHELL = \[([\s\S]*?)\];/);
if (!shellMatch) {
  errors.push('site/sw.js: array SHELL não encontrado');
} else {
  const entries = [...shellMatch[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
  for (const e of entries) {
    if (e === './') continue;
    if (!fs.existsSync(path.join(ROOT, 'site', e))) errors.push(`site/sw.js: arquivo do SHELL não existe "${e}"`);
  }
}

// Sintaxe JS/MJS + checagem de imports/exports nomeados entre módulos ES
function walkJS(dir, out = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (ent.name === 'node_modules' || ent.name.startsWith('.')) continue;
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walkJS(full, out);
    else if (/\.(m?js)$/.test(ent.name)) out.push(full);
  }
  return out;
}
function getExports(src) {
  const names = new Set();
  for (const m of src.matchAll(/export\s+(?:async\s+)?(?:function|const|let|var|class)\s+([A-Za-z0-9_$]+)/g)) names.add(m[1]);
  for (const m of src.matchAll(/export\s*\{([^}]+)\}/g)) {
    for (const part of m[1].split(',')) {
      const clean = part.trim();
      if (!clean) continue;
      const asMatch = clean.match(/\bas\s+([A-Za-z0-9_$]+)$/);
      names.add(asMatch ? asMatch[1] : clean);
    }
  }
  return names;
}
const jsFiles = [path.join(ROOT, 'site/sw.js'), ...walkJS(path.join(ROOT, 'site/js'))];
const exportCache = new Map();
for (const file of jsFiles) {
  try {
    execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
  } catch (err) {
    errors.push(`Erro de sintaxe em ${path.relative(ROOT, file)}: ${err.stderr?.toString().trim() || err.message}`);
  }
  exportCache.set(file, getExports(fs.readFileSync(file, 'utf8')));
}
for (const file of jsFiles) {
  const src = fs.readFileSync(file, 'utf8');
  for (const m of src.matchAll(/import\s*\{([^}]+)\}\s*from\s*['"](\.[^'"]+)['"]/g)) {
    const target = path.resolve(path.dirname(file), m[2]);
    if (!fs.existsSync(target)) { errors.push(`${path.relative(ROOT, file)}: import inexistente "${m[2]}"`); continue; }
    const exps = exportCache.get(target) || new Set();
    for (const part of m[1].split(',')) {
      const clean = part.trim();
      if (!clean) continue;
      const orig = clean.split(/\s+as\s+/)[0].trim();
      if (orig && !exps.has(orig)) errors.push(`${path.relative(ROOT, file)}: "${orig}" não é exportado por "${m[2]}"`);
    }
  }
}

console.log(`Livros: ${livros.length} | Produtos: ${produtos.length} | Arquivos JS checados: ${jsFiles.length}`);
if (warnings.length) {
  console.log(`\nAvisos (${warnings.length}):`);
  warnings.forEach(w => console.log(`  - ${w}`));
}
if (errors.length) {
  console.log(`\nErros (${errors.length}):`);
  errors.forEach(e => console.log(`  ! ${e}`));
  process.exit(1);
}
console.log('\nOK: nenhum erro estrutural encontrado.');
