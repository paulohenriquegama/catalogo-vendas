---
name: produto-por-link
description: Cadastra um produto no catálogo Tech The a partir de um link de anúncio (Mercado Livre, Amazon, AliExpress) e gera o kit de anúncio da OLX (até 6 imagens e olx.txt). Use quando o Paulo disser "cadastra este produto: <link>, R$ X, novo" ou "refaz o kit do P0xx com as fotos de <pasta>".
---

# Produto por link (Tech The)

Só produtos (marca Tech The). O anúncio de origem é **só referência**. Leia apenas `CLAUDE.md` e, se precisar, `docs/etapas/E9-cadastro-por-link.md`. Textos em pt-BR, sem travessão no corpo.

## Entrada
"cadastra este produto: <link>, R$ <preço cartão> [, R$ <preço Pix>], <estado> [, estoque N]" (preço no Pix, estado e estoque opcionais).
- **Preço, estado e estoque vêm só do Paulo**, nunca do anúncio.
- Regra de preço (`PRODUCT.md`): **`preco`** é o valor no **cartão de crédito** (maior); **`preco_promo`** é o valor no **Pix** (menor, opcional). Não é promoção.
- Sem preço: a linha entra com `ativo=nao` e o kit sai sem preço. Estado "novo" só se ele confirmar.

## Passos
1. **Ler o anúncio** pelo navegador disponível (`mcp__Claude_Browser__*`, subagente `browser` ou ferramentas Chrome DevTools MCP). Rolar se a ficha técnica não aparecer. Colher: título, marca, ficha técnica, descrição e URLs das fotos grandes.
   - **Plano B:** se houver captcha, login, bloqueio ou página vazia, **pare e avise** em uma frase. Nunca resolva captcha. Peça ao Paulo para colar o texto e/ou mandar fotos, e siga a partir daí.
2. **Baixar as fotos** (até 4) para `kits/<id>/origem/` com `curl`. Só fotos do produto; ignorar banners. Se o Paulo mandou fotos próprias, usar só essas.
3. **Próximo id:** rodar `git pull` antes de alterar `site/data/`. Olhar o maior número de `P0xx` em `site/data/produtos.csv` e somar 1 (nunca reaproveitar id removido).
4. **Escrever o texto próprio:**
   - Palavras próprias, tom Tech The (objetivo, comercial, sem exagero). **Nunca copiar** trechos do anúncio.
   - **Não inventar** especificação: só entra o que estava na fonte. Dado duvidoso ou ausente (voltagem, versão, bateria, garantia) vai para `conferir`.
   - Não citar a loja de origem nem o link.
   - Categoria: usar uma já existente em `produtos.csv` (hoje: `Acessórios`, `Câmeras`, `Energia e carregadores`, `Fones de ouvido`, `Smartwatches`, `TV e streaming`). Propor nova só se nenhuma servir.
   - Título até **90 caracteres**.
5. **Montar o JSON** em `kits/<id>/dados.json`:
   `nome, titulo, marca, estado, preco, preco_promo, selo, caracteristicas (4 a 6 itens curtos), descricao, categoria_olx, conferir (lista)`. Preço no formato `"120,00"`. `selo`: curto e verdadeiro ("Novo", "Lacrado"; especificações técnicas só se constarem na fonte).
6. **Gerar o kit:**
   ```bash
   python3 tools/kit/make_kit.py <id> <pasta-de-fotos> kits/<id>/dados.json
   ```
   Cria `kits/<id>/01-capa.jpg` ... (no máx. 6, 1200 x 900), `olx.txt` e `site/img/items/<id>.jpg` (maior lado 1200, JPG 82). A primeira foto (ordem alfabética) é capa e foto do site.
7. **Acrescentar a linha** em `site/data/produtos.csv` com todas as **15 colunas**:
   `id,ativo,nome,marca_produto,categoria,estado,preco,preco_promo,descricao,variacoes,imagem,destaque,ordem,estoque,fotos`
   - `imagem=<id>.jpg`
   - `fotos` = até 3 fotos extras separadas por `|` (opcional, vazio se só capa)
   - `ordem` = maior `ordem` atual + 10
   - `ativo=nao` se sem preço
   - `estoque` = inteiro informado pelo Paulo, ou vazio se sem controle
   - Garantir que a linha anterior termine com quebra de linha antes de anexar.
8. **Gravar `kits/<id>/referencia.md`:** link de origem, data, dados brutos lidos (preço do anúncio só como referência) e a lista "conferir". Não vai para o site.
9. **Conferir:** rodar `node tools/check/auditar.mjs`, revisar uma imagem do kit e o `olx.txt` (título <= 90). Commit só da linha do CSV e de `site/img/items/<id>.jpg`: `E06: cadastra produto <id> (<nome>)`. `kits/` não é versionado nem publicado.

## Refazer o kit com fotos próprias
```bash
python3 tools/kit/make_kit.py <id> <pasta-com-fotos-do-Paulo> kits/<id>/dados.json
```
Reaproveita o `dados.json`; troca também `site/img/items/<id>.jpg` pela primeira foto (commitar depois).

## Foto de terceiros (aviso)
Fotos de anúncio têm dono e a OLX pede fotos reais do item. Use as de referência só como rascunho; com o produto em mãos, refaça o kit com fotos próprias. Foto oficial do fabricante é aceitável.

## Postagem
Na OLX é **manual** (colar `olx.txt`, enviar as imagens na ordem). Nunca automatizar o site da OLX. Status e grupos usam o compartilhamento do site (`art.js`) ou `tools/pacote/postar.mjs`.
