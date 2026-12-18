// Tela de edição do vendedor: foto, nome, preços, categoria, estoque e descrição.
import { esc } from '../util.js';
import { parsePrice, categoriasDe } from '../data.js';
import { toast } from '../share/share.js';
import { getToken, setToken, readRow, saveItem, explainError } from './github.js';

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
async function shrinkPhoto(file) {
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

export function openDialog(title) {
  const dlg = document.createElement('dialog');
  dlg.className = 'share-modal edit-modal';
  dlg.setAttribute('aria-label', title);
  dlg.innerHTML = `<div class="share-head"><strong>${esc(title)}</strong>
    <button type="button" class="share-close" data-close aria-label="Fechar">✕</button></div><div class="edit-body"></div>`;
  document.body.appendChild(dlg);
  const close = () => { window.removeEventListener('hashchange', close); dlg.close(); dlg.remove(); };
  dlg.querySelector('[data-close]').addEventListener('click', close);
  dlg.addEventListener('cancel', e => { e.preventDefault(); close(); });
  window.addEventListener('hashchange', close); // "voltar" do celular fecha a edição
  dlg.showModal();
  return { body: dlg.querySelector('.edit-body'), close, dlg };
}

/** Pede a chave de acesso (uma vez por aparelho). */
function showTokenForm({ body }, message, next) {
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
    next();
  });
}

/** Abre a edição de um item. onSaved() é chamado depois de gravar, para redesenhar a tela. */
export function openEditor(item, area, catalog, onSaved) {
  const ui = openDialog('Editar item');
  const nameKey = area === 'livros' ? 'titulo' : 'nome';

  async function load() {
    if (!getToken()) return showTokenForm(ui, '', load);
    ui.body.innerHTML = '<p class="muted">Carregando…</p>';
    try {
      const row = await readRow(area, item.id);
      if (ui.dlg.isConnected) showForm(row);
    } catch (err) {
      if (err.status === 401 || err.status === 403 || err.status === 404) return showTokenForm(ui, explainError(err), load);
      ui.body.innerHTML = `<p class="notice">${esc(explainError(err))}</p>`;
    }
  }

  function showForm(row) {
    const cats = categoriasDe(catalog[area]);
    ui.body.innerHTML = `
      <form class="edit-form" novalidate>
        <fieldset class="stock">
          <legend>Estoque</legend>
          <div class="stepper">
            <button type="button" class="btn btn-secondary" data-step="-1" aria-label="Diminuir estoque">−</button>
            <input name="estoque" inputmode="numeric" value="${esc(row.estoque)}" placeholder="sem controle" aria-label="Quantidade em estoque">
            <button type="button" class="btn btn-secondary" data-step="1" aria-label="Aumentar estoque">+</button>
          </div>
          <small>Com 0, o item some para o cliente. Vazio: sem controle.</small>
        </fieldset>
        <div class="edit-photo">${item.imagem ? `<img src="${esc(item.imagem)}" alt="">` : ''}</div>
        <label>Trocar foto<input name="foto" type="file" accept="image/*"></label>
        <label>Nome<input name="nome" value="${esc(row[nameKey])}"></label>
        <div class="edit-row">
          <label>Preço (R$)<input name="preco" inputmode="decimal" value="${esc(row.preco)}"></label>
          <label>Preço no Pix (R$)<input name="preco_promo" inputmode="decimal" value="${esc(row.preco_promo)}"></label>
        </div>
        <label>Categoria<input name="categoria" list="edit-cats" value="${esc(row.categoria)}"></label>
        <datalist id="edit-cats">${cats.map(c => `<option value="${esc(c)}">`).join('')}</datalist>
        <label>Descrição<textarea name="descricao" rows="6">${esc(row.descricao)}</textarea></label>
        <p class="notice" data-error hidden></p>
        <button class="btn btn-primary btn-block" data-save>Salvar</button>
        <button type="button" class="edit-forget" data-forget>Remover a chave deste aparelho</button>
      </form>`;
    const form = ui.body.querySelector('form');
    const f = form.elements;
    const error = form.querySelector('[data-error]');
    const save = form.querySelector('[data-save]');
    let photo = '';
    const fail = msg => { error.textContent = msg; error.hidden = false; error.scrollIntoView({ block: 'nearest' }); };

    form.addEventListener('click', e => {
      const step = e.target.closest('[data-step]');
      if (step) f.estoque.value = Math.max(0, (parseInt(f.estoque.value, 10) || 0) + Number(step.dataset.step));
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

    form.addEventListener('submit', async e => {
      e.preventDefault();
      error.hidden = true;
      const nome = f.nome.value.trim();
      const preco = readPrice(f.preco.value);
      const promo = readPrice(f.preco_promo.value);
      const estoque = f.estoque.value.trim();
      if (!nome) return fail('O nome não pode ficar vazio.');
      if (!preco) return fail('Confira o preço.');
      if (promo === null || (promo !== '' && promo >= preco)) return fail('A promoção deve ficar vazia ou ser menor que o preço.');
      if (!/^\d*$/.test(estoque)) return fail('Estoque: use um número inteiro ou deixe vazio.');

      const next = {
        [nameKey]: nome,
        preco: writePrice(preco),
        preco_promo: writePrice(promo),
        categoria: f.categoria.value.trim(),
        estoque,
        descricao: f.descricao.value.replace(/\r\n/g, '\n').trim(),
      };
      // Só grava o que mudou.
      const changes = Object.fromEntries(Object.entries(next).filter(([k, v]) => v !== (row[k] ?? '')));
      if (!Object.keys(changes).length && !photo) return ui.close();

      save.disabled = true; save.textContent = 'Salvando…';
      try {
        await saveItem(area, item.id, changes, photo.split(',')[1]);
        Object.assign(item, {
          nome, preco: parsePrice(next.preco), preco_promo: parsePrice(next.preco_promo),
          categoria: next.categoria, descricao: next.descricao,
          estoque: estoque === '' ? null : Number(estoque),
          ...(photo ? { imagem: photo } : {}),
        });
        if (item[nameKey] !== undefined) item[nameKey] = nome;
        catalog.categorias[area] = categoriasDe(catalog[area]);
        ui.close();
        onSaved();
        toast('Salvo. Os clientes veem a mudança em 1 a 2 minutos.');
      } catch (err) {
        save.disabled = false; save.textContent = 'Salvar';
        fail(explainError(err));
      }
    });
  }

  load();
}
