#!/usr/bin/env node
// Pacote do dia: gera as artes (Status e Grupo) e as legendas dos destaques, usando o mesmo código do site.
// Não toca no WhatsApp. Saída: pacotes/AAAA-MM-DD/ (fora do git).
//
// Uso:
//   node tools/pacote/pacote.mjs                    # destaques de hoje, Status e Grupo
//   node tools/pacote/pacote.mjs --ids P002,L014    # itens escolhidos
//   node tools/pacote/pacote.mjs --formatos status  # só um formato (status, group)
//   node tools/pacote/pacote.mjs --saida /pasta     # outra pasta de saída
//
// Precisa de Node 18+ e do playwright-core (vem junto do playwright-cli). Para outro caminho: PLAYWRIGHT_CORE=/caminho.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SITE = path.join(ROOT, 'site');

const arg = (nome, padrao = '') => {
  const i = process.argv.indexOf(`--${nome}`);
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : padrao;
};
const ids = arg('ids').split(',').map(s => s.trim()).filter(Boolean);
const formatos = arg('formatos', 'status,group').split(',').map(s => s.trim()).filter(Boolean);
if (!formatos.length || formatos.some(f => !['status', 'group'].includes(f))) { console.error('Erro: --formatos aceita status e group (separados por vírgula).'); process.exit(1); }
const hoje = new Date().toLocaleDateString('sv-SE'); // AAAA-MM-DD no fuso local
const saida = path.resolve(arg('saida', path.join(ROOT, 'pacotes', hoje)));

function acharPlaywright() {
  const candidatos = [
    process.env.PLAYWRIGHT_CORE,
    path.join(os.homedir(), '.local/lib/node_modules/@playwright/cli/node_modules/playwright-core'),
    '/opt/homebrew/lib/node_modules/playwright-core',
    '/usr/local/lib/node_modules/playwright-core',
  ].filter(Boolean);
  const require = createRequire(import.meta.url);
  for (const c of candidatos) { try { return require(c); } catch { /* tenta o próximo */ } }
  try { return require('playwright-core'); } catch { /* sem sorte */ }
  throw new Error('playwright-core não encontrado. Instale o playwright-cli ou defina PLAYWRIGHT_CORE.');
}

/** Se a versão esperada do Chromium não estiver instalada, usa outra do cache do Playwright (ou PLAYWRIGHT_CHROMIUM). */
function chromiumDeReserva() {
  if (process.env.PLAYWRIGHT_CHROMIUM) return process.env.PLAYWRIGHT_CHROMIUM;
  const cache = path.join(os.homedir(), 'Library/Caches/ms-playwright');
  let pastas = [];
  try { pastas = fs.readdirSync(cache).filter(n => n.startsWith('chromium_headless_shell-')).sort().reverse(); } catch { /* sem cache */ }
  for (const p of pastas) {
    const dir = path.join(cache, p);
    for (const sub of fs.readdirSync(dir)) {
      const exe = path.join(dir, sub, 'chrome-headless-shell');
      if (fs.existsSync(exe)) return exe;
    }
  }
  return null;
}

async function abrirNavegador(chromium) {
  try { return await chromium.launch(); } catch (err) {
    const exe = chromiumDeReserva();
    if (!exe) throw err;
    return chromium.launch({ executablePath: exe });
  }
}

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.csv': 'text/csv; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2', '.ico': 'image/x-icon',
};

/** Servidor local só de leitura, restrito à pasta site/. */
function servir() {
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const arq = path.normalize(path.join(SITE, rel === '/' ? 'index.html' : rel));
    if (!arq.startsWith(SITE + path.sep) && arq !== SITE) { res.writeHead(403).end(); return; }
    fs.readFile(arq, (err, buf) => {
      if (err) { res.writeHead(404).end('não encontrado'); return; }
      res.writeHead(200, { 'content-type': MIME[path.extname(arq)] || 'application/octet-stream', 'cache-control': 'no-store' }).end(buf);
    });
  });
  return new Promise(ok => server.listen(0, '127.0.0.1', () => ok(server)));
}

const slug = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40).replace(/-$/, '');

async function main() {
  const { chromium } = acharPlaywright();
  const server = await servir();
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await abrirNavegador(chromium);
  try {
    const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 1280, height: 900 } });
    const page = await ctx.newPage();
    page.on('pageerror', e => console.warn('[página]', e.message));
    await page.goto(`${base}/index.html`, { waitUntil: 'load' });

    const itens = await page.evaluate(async ({ ids, formatos }) => {
      const { loadCatalog, onlyInStock } = await import('/js/data.js');
      const { pickToday } = await import('/js/views/home.js');
      const { renderArt } = await import('/js/share/art.js');
      const { buildCaption } = await import('/js/share/caption.js');
      const bruto = await loadCatalog();
      if (bruto.error) throw new Error(`Catálogo não carregou: ${bruto.error}`);
      const catalogo = onlyInStock(bruto);
      let lista;
      if (ids.length) {
        const todos = [...catalogo.livros, ...catalogo.produtos];
        lista = ids.map(id => {
          const it = todos.find(i => i.id === id);
          if (!it) throw new Error(`Item "${id}" não existe ou está sem estoque.`);
          return it;
        });
      } else lista = pickToday(catalogo);
      const b64 = blob => new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.readAsDataURL(blob); });
      const saida = [];
      for (const it of lista) {
        const artes = {};
        for (const f of formatos) artes[f] = await b64(await renderArt(it, it.area, f));
        saida.push({ id: it.id, area: it.area, nome: it.nome, legenda: buildCaption(it, it.area, catalogo.config), artes });
      }
      return saida;
    }, { ids, formatos });

    fs.mkdirSync(saida, { recursive: true });
    // Limpa o pacote anterior desta pasta: rodar duas vezes no mesmo dia não pode misturar itens.
    for (const nome of fs.readdirSync(saida)) {
      if (/^\d{2}-.+\.(png|txt)$/.test(nome) || nome === 'indice.txt' || nome === 'manifest.json') fs.rmSync(path.join(saida, nome));
    }
    const indice = [`Pacote do dia ${hoje}`, ''];
    const manifesto = { data: hoje, gerado_em: new Date().toISOString(), itens: [] };
    itens.forEach((it, n) => {
      const pref = `${String(n + 1).padStart(2, '0')}-${it.id}-${slug(it.nome) || 'item'}`;
      const arquivos = {};
      for (const [f, b64] of Object.entries(it.artes)) {
        const nomeArq = `${pref}-${f === 'group' ? 'grupo' : f}.png`;
        fs.writeFileSync(path.join(saida, nomeArq), Buffer.from(b64, 'base64'));
        arquivos[f] = nomeArq;
      }
      const nomeLeg = `${pref}-legenda.txt`;
      fs.writeFileSync(path.join(saida, nomeLeg), it.legenda + '\n');
      manifesto.itens.push({ ordem: n + 1, id: it.id, area: it.area, nome: it.nome, ...arquivos, legenda: nomeLeg });
      indice.push(`${n + 1}. ${it.id} · ${it.nome}`);
    });
    fs.writeFileSync(path.join(saida, 'indice.txt'), indice.join('\n') + '\n');
    fs.writeFileSync(path.join(saida, 'manifest.json'), JSON.stringify(manifesto, null, 2) + '\n');
    console.log(`${itens.length} itens em ${saida}`);
    itens.forEach((it, n) => console.log(`  ${n + 1}. ${it.id}  ${it.nome}`));
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch(err => { console.error('Erro:', String(err.message).split('\n')[0].replace(/^page.evaluate: Error: /, '')); process.exit(1); });
