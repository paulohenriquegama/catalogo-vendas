// Tela de cadastro e edição do vendedor: campos rápidos no topo e opções avançadas recolhidas.
import { esc } from '../util.js';
import { parsePrice, categoriasDe, sortItems, saveCachedCatalog } from '../data.js';
import { toast } from '../share/share.js';
import { backGuard } from '../backguard.js';
import { getToken, setToken, readRow, saveItem, createItem, explainError } from './github.js';

const TOKEN_URL = 'https://github.com/settings/personal-access-tokens/new';

/** Aceita "135", "135,50", "1.234,50" e "135.50". Devolve número, '' (vazio) ou null (inválido). */
export function readPrice(v) {
  let t = v.replace(/R\$|\s/g, '');
  if (!t) return '';
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
  return /^\d+(\.\d{1,2})?$/.test(t) && Number(t) > 0 ? Number(t) : null;
}
const writePrice = n => n === '' ? '' : n.toFixed(2).replace('.', ',');

/** Reduz a foto para no máximo 1200 px em JPEG. */
export async function shrinkPhoto(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const k = Math.min(1, 1200 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k);
    c.height = Math.round(img.naturalHeight * k);
    const g = c.getContext('2d');
    g.fillStyle = '#fff';
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', .82);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Janela de formulário. Com `guard`, o que a pessoa digitou não se perde sem ela decidir:
 * ✕, Esc e o Voltar do celular perguntam antes de descartar (DESIGN.md › Aviso de descarte).
 * `close()` fecha na hora (depois de salvar) e devolve uma promessa que resolve quando o histórico assentou.
 */
export function openDialog(title, { guard = false } = {}) {
  const dlg = document.createElement('dialog');
  dlg.className = 'share-modal edit-modal';
  dlg.setAttribute('aria-label', title);
  dlg.innerHTML = `<div class="share-head"><strong class="dlg-title">${esc(title)}</strong>
    <button type="button" class="share-close" data-close aria-label="Fechar">✕</button></div><div class="edit-body"></div>`;
  document.body.appendChild(dlg);
  let dirty = false, closing = null;
  const bg = backGuard(() => requestClose());
  const start = location.hash;
  const hc = () => { if (location.hash !== start) bg.abandon(); close(); };
  function close() {
    if (closing) return closing;
    window.removeEventListener('hashchange', hc);
    dlg.close(); dlg.remove();
    return (closing = bg.release());
  }
  function ask() {
    const aberto = dlg.querySelector('.dlg-ask');
    if (aberto) { aberto.querySelector('[data-keep]')?.focus(); return; }
    const prev = document.activeElement;
    const box = document.createElement('div');
    box.className = 'dlg-ask';
    box.setAttribute('role', 'alertdialog');
    box.setAttribute('aria-labelledby', 'dlg-ask-t');
    box.innerHTML = `<div class="dlg-ask-card"><strong id="dlg-ask-t">Descartar o que você digitou?</strong>
      <p>Se sair agora, o que você preencheu se perde.</p>
      <button type="button" class="btn btn-primary btn-block" data-keep>Continuar editando</button>
      <button type="button" class="btn btn-secondary btn-block" data-drop>Descartar</button></div>`;
    dlg.querySelector('.share-head').after(box);
    const body = dlg.querySelector('.edit-body');
    body.inert = true;
    box.querySelector('[data-keep]').addEventListener('click', () => {
      box.remove(); body.inert = false;
      if (prev && prev !== document.body && prev.isConnected && dlg.contains(prev)) prev.focus();
    });
    box.querySelector('[data-drop]').addEventListener('click', () => { dirty = false; close(); });
    box.querySelector('[data-keep]').focus();
  }
  function requestClose() {
    if (guard && dirty) { bg.rearm(); ask(); return Promise.resolve(); }
    return close();
  }
  const touch = () => { dirty = true; };
  dlg.addEventListener('input', touch);
  dlg.addEventListener('change', touch);
  dlg.addEventListener('click', e => { if (e.target.closest('.edit-body button[type="button"]')) touch(); });
  dlg.querySelector('[data-close]').addEventListener('click', requestClose);
  dlg.addEventListener('cancel', e => { e.preventDefault(); requestClose(); });
  dlg.addEventListener('close', () => {
    if (closing || !dlg.isConnected) return;
    if (guard && dirty) { dlg.showModal(); bg.rearm(); ask(); } else close();
  });
  window.addEventListener('hashchange', hc);
  dlg.showModal();
  return { body: dlg.querySelector('.edit-body'), close, requestClose, dlg, clean: () => { dirty = false; } };
}

/** Pede a chave de acesso (uma vez por aparelho). */
function showTokenForm(ui, message, next) {
  const { body } = ui;
  body.innerHTML = `
    ${message ? `<p class="notice">${esc(message)}</p>` : ''}
    <p>Para salvar alterações, este aparelho precisa de uma chave de acesso do GitHub. Faça uma vez:</p>
    <ol class="edit-steps">
      <li>Abra <a href="${TOKEN_URL}" target="_blank" rel="noopener">criar chave no GitHub</a>.</li>
      <li>Em <em>Repository access</em>, escolha <em>Only select repositories</em> e marque <em>catalogo-vendas</em>.</li>
      <li>Em <em>Permissions</em>, adicione <em>Contents</em> com <em>Read and write</em>.</li>
      <li>Gere, copie e cole abaixo. Não envie essa chave a ninguém.</li>
    </ol>
    <form class="edit-form">
      <label>Chave de acesso<input name="token" type="password" autocomplete="off" required></label>
      <button class="btn btn-primary btn-block">Guardar neste aparelho</button>
    </form>`;
  body.querySelector('form').addEventListener('submit', e => {
    e.preventDefault();
    setToken(e.target.token.value.trim());
    ui.clean();
    next();
  });
}

function emptyRow(area) {
  const base = {
    ativo: 'sim',
    categoria: '',
    estado: 'novo',
    preco: '',
    preco_promo: '',
    descricao: '',
    imagem: '',
    destaque: '',
    ordem: '',
    estoque: '',
  };
  return area === 'livros'
    ? { ...base, titulo: '', autor: '', editora: '' }
    : { ...base, nome: '', marca_produto: '', variacoes: '' };
}

function renderItemForm({ item, area, catalog, ui, row, isNew, onSaved }) {
  ui.clean();
  const nameKey = area === 'livros' ? 'titulo' : 'nome';
  const cats = categoriasDe(catalog[area]);
  const estadoVal = (row.estado || 'novo').toLowerCase();
  const extraFields = area === 'livros'
    ? `<label>Autor<input name="autor" value="${esc(row.autor || '')}"></label>
       <label>Editora<input name="editora" value="${esc(row.editora || '')}"></label>`
    : `<label>Marca<input name="marca_produto" value="${esc(row.marca_produto || '')}"></label>
       <label>Variações (opcional)<input name="variacoes" value="${esc(row.variacoes || '')}" placeholder="Ex.: Preto, Branco"></label>`;

  ui.body.innerHTML = `
    <form class="edit-form" novalidate>
      <fieldset class="stock">
        <legend>Estoque</legend>
        <div class="stepper">
          <button type="button" class="btn btn-secondary" data-step="-1" aria-label="Diminuir estoque">−</button>
          <input name="estoque" inputmode="numeric" value="${esc(row.estoque || '')}" placeholder="sem controle" aria-label="Quantidade em estoque">
          <button type="button" class="btn btn-secondary" data-step="1" aria-label="Aumentar estoque">+</button>
        </div>
        <small>Com 0, some para o cliente. Com 1, marca última unidade. Vazio: sem controle.</small>
      </fieldset>
      <div class="edit-photo">${!isNew && item?.imagem ? `<img src="${esc(item.imagem)}" alt="">` : ''}</div>
      <label>${isNew ? 'Foto de capa' : 'Trocar foto de capa'}<input name="foto" type="file" accept="image/*"></label>
      <div class="edit-extras" data-extras></div>
      <label>Fotos extras (até 3)<input name="fotos_extras" type="file" accept="image/*" multiple></label>
      <label>${area === 'livros' ? 'Título' : 'Nome'}<input name="nome" value="${esc(row[nameKey] || '')}"></label>
      <div class="edit-row">
        <label>Preço cartão (R$)<input name="preco" inputmode="decimal" value="${esc(row.preco || '')}"></label>
        <label>Preço no Pix (R$, opcional)<input name="preco_promo" inputmode="decimal" value="${esc(row.preco_promo || '')}"></label>
      </div>
      <label>Categoria<input name="categoria" list="edit-cats" value="${esc(row.categoria || '')}"></label>
      <datalist id="edit-cats">${cats.map(c => `<option value="${esc(c)}">`).join('')}</datalist>
      <label>Descrição<textarea name="descricao" rows="5">${esc(row.descricao || '')}</textarea></label>
      <details class="edit-more"${isNew ? ' open' : ''}>
        <summary>Mais opções</summary>
        <div class="edit-more-body">
          <div class="edit-checks">
            <label class="edit-check"><input type="checkbox" name="ativo"${(row.ativo || 'sim').toLowerCase() === 'sim' ? ' checked' : ''}><span>Visível para clientes</span></label>
            <label class="edit-check"><input type="checkbox" name="destaque"${(row.destaque || '').toLowerCase() === 'sim' ? ' checked' : ''}><span>Destaque do dia</span></label>
          </div>
          <div class="edit-row">
            <label>Estado<select name="estado">
              <option value="novo"${estadoVal === 'novo' ? ' selected' : ''}>Novo</option>
              <option value="seminovo"${estadoVal === 'seminovo' ? ' selected' : ''}>Seminovo</option>
              <option value="usado"${estadoVal === 'usado' ? ' selected' : ''}>Usado</option>
            </select></label>
            <label>Ordem<input name="ordem" inputmode="numeric" value="${esc(row.ordem || '')}" placeholder="automática"></label>
          </div>
          ${extraFields}
        </div>
      </details>
      <button type="button" class="edit-forget" data-forget>Remover a chave deste aparelho</button>
      <div class="dlg-foot"><p class="notice" data-error role="alert" hidden></p>
        <button class="btn btn-primary btn-block" data-save>${isNew ? 'Cadastrar item' : 'Salvar'}</button></div>
    </form>`;

  const form = ui.body.querySelector('form');
  const f = form.elements;
  const error = form.querySelector('[data-error]');
  const save = form.querySelector('[data-save]');
  const extrasBox = form.querySelector('[data-extras]');
  let photo = '';
  let keepFotos = String(row.fotos || '').split('|').map(s => s.trim()).filter(Boolean).slice(0, 3);
  const newExtras = []; // [{ dataUrl, b64 }]
  let extrasChanged = false;
  const fail = msg => { error.textContent = msg; error.hidden = false; error.scrollIntoView({ block: 'nearest' }); };
  const renderExtras = () => {
    const items = [
      ...keepFotos.map((name, i) => ({ src: /^https?:/i.test(name) ? name : `img/items/${name}`, kind: 'keep', i })),
      ...newExtras.map((e, i) => ({ src: e.dataUrl, kind: 'new', i })),
    ];
    extrasBox.innerHTML = items.map(x => `<div class="edit-extra"><img src="${esc(x.src)}" alt="Foto extra"><button type="button" data-rm-kind="${x.kind}" data-rm-idx="${x.i}" aria-label="Remover foto extra">✕</button></div>`).join('');
  };
  renderExtras();

  form.addEventListener('click', e => {
    const step = e.target.closest('[data-step]');
    if (step) f.estoque.value = Math.max(0, (parseInt(f.estoque.value, 10) || 0) + Number(step.dataset.step));
    const rm = e.target.closest('[data-rm-kind]');
    if (rm) {
      const idx = Number(rm.dataset.rmIdx);
      if (rm.dataset.rmKind === 'keep') keepFotos.splice(idx, 1);
      else newExtras.splice(idx, 1);
      extrasChanged = true;
      renderExtras();
    }
    if (e.target.closest('[data-forget]')) { setToken(''); ui.close(); toast('Chave removida deste aparelho.'); }
  });

  f.foto.addEventListener('change', async () => {
    photo = ''; error.hidden = true; save.disabled = true;
    try {
      if (f.foto.files[0]) {
        photo = await shrinkPhoto(f.foto.files[0]);
        form.querySelector('.edit-photo').innerHTML = `<img src="${photo}" alt="Nova foto">`;
      }
    } catch { fail('Não consegui abrir essa foto. Tente outra, em JPG ou PNG.'); }
    save.disabled = false;
  });

  f.fotos_extras.addEventListener('change', async () => {
    error.hidden = true;
    const avail = Math.max(0, 3 - (keepFotos.length + newExtras.length));
    const files = [...(f.fotos_extras.files || [])].slice(0, avail);
    if (!files.length) {
      if ((f.fotos_extras.files || []).length) fail('Limite de 3 fotos extras atingido. Remova uma para adicionar outra.');
      f.fotos_extras.value = '';
      return;
    }
    save.disabled = true;
    try {
      for (const file of files) {
        const dataUrl = await shrinkPhoto(file);
        newExtras.push({ dataUrl, b64: dataUrl.split(',')[1] });
        extrasChanged = true;
      }
      renderExtras();
    } catch { fail('Não consegui abrir uma das fotos extras. Tente em JPG ou PNG.'); }
    f.fotos_extras.value = '';
    save.disabled = false;
  });

  form.addEventListener('submit', async e => {
    e.preventDefault();
    error.hidden = true;
    const nome = f.nome.value.trim();
    const preco = readPrice(f.preco.value);
    const promo = readPrice(f.preco_promo.value);
    const estoque = f.estoque.value.trim();
    const ordem = f.ordem.value.trim();
    if (!nome) return fail(area === 'livros' ? 'O título não pode ficar vazio.' : 'O nome não pode ficar vazio.');
    if (!preco) return fail('Confira o preço.');
    if (promo === null || (promo !== '' && promo >= preco)) return fail('O preço no Pix deve ficar vazio ou ser menor que o preço no cartão.');
    if (!/^\d*$/.test(estoque)) return fail('Estoque: use um número inteiro ou deixe vazio.');
    if (!/^\d*$/.test(ordem)) return fail('Ordem: use um número inteiro ou deixe vazio.');

    const next = {
      [nameKey]: nome,
      ativo: f.ativo.checked ? 'sim' : 'nao',
      destaque: f.destaque.checked ? 'sim' : '',
      estado: f.estado.value,
      preco: writePrice(preco),
      preco_promo: writePrice(promo),
      categoria: f.categoria.value.trim(),
      estoque,
      ordem,
      descricao: f.descricao.value.replace(/\r\n/g, '\n').trim(),
      ...(area === 'livros'
        ? { autor: f.autor.value.trim(), editora: f.editora.value.trim() }
        : { marca_produto: f.marca_produto.value.trim(), variacoes: f.variacoes.value.trim() }),
    };

    const changes = isNew
      ? next
      : Object.fromEntries(Object.entries(next).filter(([k, v]) => v !== (row[k] ?? '')));
    if (!isNew && !Object.keys(changes).length && !photo && !extrasChanged) return ui.close();

    save.disabled = true; save.textContent = 'Salvando…';
    try {
      const extraPhotos = newExtras.map(e => e.b64);
      if (isNew) {
        const created = await createItem(area, next, photo.split(',')[1], { extraPhotos });
        const capa = photo || (created.imagem ? `img/items/${created.imagem}` : '');
        const extrasList = String(created.fotos || '').split('|').map(s => s.trim()).filter(Boolean).map(n => `img/items/${n}`);
        const newItem = {
          ...created,
          area,
          ativo: created.ativo === 'sim',
          nome: created[nameKey],
          preco: parsePrice(created.preco),
          preco_promo: parsePrice(created.preco_promo),
          imagem: capa,
          imagens: [capa, ...extrasList].filter(Boolean),
          _imagemArquivo: created.imagem || '',
          destaque: created.destaque === 'sim',
          estoque: created.estoque === '' ? null : Number(created.estoque),
          ordem: created.ordem !== '' && !isNaN(+created.ordem) ? +created.ordem : Infinity,
        };
        catalog[area].push(newItem);
        sortItems(catalog[area]);
        catalog.categorias[area] = categoriasDe(catalog[area]);
        saveCachedCatalog(catalog);
        ui.close();
        onSaved(newItem);
        toast(`Cadastrado como ${created.id}. Os clientes veem em 1 a 2 minutos.`);
      } else {
        const saved = await saveItem(area, item.id, changes, photo.split(',')[1], {
          extraPhotos,
          keepFotos: extrasChanged ? keepFotos : null,
        });
        const capa = photo || item.imagem || '';
        const fotosStr = saved.fotos !== undefined ? saved.fotos : (row.fotos || '');
        const extrasDisplay = [
          ...keepFotos.map(n => (/^https?:/i.test(n) ? n : `img/items/${n}`)),
          ...newExtras.map(e => e.dataUrl),
        ];
        Object.assign(item, {
          ...next,
          nome,
          ativo: next.ativo === 'sim',
          destaque: next.destaque === 'sim',
          preco: parsePrice(next.preco),
          preco_promo: parsePrice(next.preco_promo),
          estoque: estoque === '' ? null : Number(estoque),
          ordem: ordem !== '' && !isNaN(+ordem) ? +ordem : Infinity,
          fotos: fotosStr,
          imagens: [capa, ...extrasDisplay].filter(Boolean),
          ...(photo ? { imagem: photo } : {}),
        });
        if (saved.imagem) item._imagemArquivo = saved.imagem;
        sortItems(catalog[area]);
        catalog.categorias[area] = categoriasDe(catalog[area]);
        saveCachedCatalog(catalog);
        ui.close();
        onSaved(item);
        toast('Salvo. Os clientes veem a mudança em 1 a 2 minutos.');
      }
    } catch (err) {
      save.disabled = false; save.textContent = isNew ? 'Cadastrar item' : 'Salvar';
      fail(explainError(err));
    }
  });
}

/** Abre a edição de um item existente. onSaved() é chamado depois de gravar, para redesenhar a tela. */
export function openEditor(item, area, catalog, onSaved) {
  const ui = openDialog('Editar item', { guard: true });
  async function load() {
    if (!getToken()) return showTokenForm(ui, '', load);
    ui.body.innerHTML = '<p class="muted">Carregando…</p>';
    try {
      const row = await readRow(area, item.id);
      if (ui.dlg.isConnected) renderItemForm({ item, area, catalog, ui, row, isNew: false, onSaved });
    } catch (err) {
      if (err.status === 401 || err.status === 403 || err.status === 404) return showTokenForm(ui, explainError(err), load);
      ui.body.innerHTML = `<p class="notice">${esc(explainError(err))}</p>`;
    }
  }
  load();
}

/** Abre o cadastro de um novo livro ou produto direto pelo celular. */
export function openNewItem(area, catalog, onSaved) {
  const ui = openDialog(area === 'livros' ? 'Novo livro' : 'Novo produto', { guard: true });
  function start() {
    if (!getToken()) return showTokenForm(ui, '', start);
    renderItemForm({ item: null, area, catalog, ui, row: emptyRow(area), isNew: true, onSaved });
  }
  start();
}
