// Gera páginas estáticas leves em site/p/<id>/index.html com meta tags Open Graph por item.
// Roda no GitHub Actions antes do deploy (sem dependências e sem alterar o repositório).
import fs from 'node:fs';
import path from 'node:path';
import { parseCSV, parsePrice } from '../../site/js/data.js';
import { esc, priceText, estadoLabel } from '../../site/js/util.js';
import { shortText } from '../../site/js/share/caption.js';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'site/p');

const read = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const toObjects = rows => {
  if (!rows.length) return [];
  const head = rows[0].map(h => h.trim().toLowerCase());
  return rows.slice(1).map(r => Object.fromEntries(head.map((h, i) => [h, (r[i] ?? '').trim()])));
};

const config = Object.fromEntries(toObjects(parseCSV(read('site/data/config.csv'))).map(r => [r.chave, r.valor]));
const base = (config.url_site || 'https://paulohenriquegama.github.io/catalogo-vendas/').replace(/#.*$/, '').replace(/\/?$/, '/');
const siteName = `Catálogo ${config.nome_vendedor || 'Paulo Gama'}`;

function buildPage(area, raw) {
  const nameKey = area === 'livros' ? 'titulo' : 'nome';
  const preco = parsePrice(raw.preco);
  if (!raw.id || !raw[nameKey] || preco === null || (raw.ativo || '').toLowerCase() !== 'sim') return null;
  const promo = parsePrice(raw.preco_promo);
  const item = {
    ...raw,
    area,
    nome: raw[nameKey],
    preco,
    preco_promo: promo !== null && promo < preco ? promo : null,
  };
  const brand = area === 'livros' ? 'Cristão Integral' : 'Tech The';
  const target = `../../#/${area}/${encodeURIComponent(item.id)}`;
  const ogUrl = `${base}p/${encodeURIComponent(item.id)}/`;
  const image = item.imagem
    ? (/^https?:/i.test(item.imagem) ? item.imagem : `${base}img/items/${encodeURIComponent(item.imagem)}`)
    : `${base}img/og-v2.jpg`;
  const parts = [priceText(item)];
  if (item.estado) parts.push(estadoLabel(item.estado));
  if (item.autor) parts.push(item.autor);
  else if (item.marca_produto) parts.push(item.marca_produto);
  if (item.descricao) parts.push(shortText(item.descricao, 110));
  const desc = parts.join(' · ');

  return {
    id: item.id,
    html: `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(item.nome)} · ${esc(siteName)}</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:type" content="product">
<meta property="og:site_name" content="${esc(siteName)}">
<meta property="og:title" content="${esc(item.nome)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(ogUrl)}">
<meta property="og:image" content="${esc(image)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(item.nome)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${esc(image)}">
<meta http-equiv="refresh" content="0; url=${esc(target)}">
<script>location.replace(${JSON.stringify(target)});</script>
</head>
<body style="font-family:system-ui,sans-serif;padding:24px;text-align:center">
<p>Abrindo <strong>${esc(item.nome)}</strong> (${esc(brand)})…</p>
<p><a href="${esc(target)}">Toque aqui se não abrir automaticamente.</a></p>
</body>
</html>
`,
  };
}

fs.rmSync(OUT_DIR, { recursive: true, force: true });
fs.mkdirSync(OUT_DIR, { recursive: true });

let count = 0;
for (const area of ['livros', 'produtos']) {
  for (const row of toObjects(parseCSV(read(`site/data/${area}.csv`)))) {
    const page = buildPage(area, row);
    if (!page) continue;
    const dir = path.join(OUT_DIR, page.id);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'), page.html);
    count++;
  }
}

console.log(`OG pages geradas: ${count} em site/p/<id>/index.html`);
