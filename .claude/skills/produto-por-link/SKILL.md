---
name: produto-por-link
description: Cadastra um produto no catálogo Tech The a partir de um link de anúncio (Mercado Livre, Amazon, AliExpress) e gera o kit de anúncio da OLX (até 6 imagens e olx.txt). Use quando o Paulo disser "cadastra este produto: <link>, R$ X, novo" ou "refaz o kit do P0xx com as fotos de <pasta>".
---

# Produto por link (E9)

(Instalar copiando este arquivo para `.claude/skills/produto-por-link/SKILL.md`.)

Só produtos (marca Tech The). O anúncio de origem é **só referência**. Leia apenas `CLAUDE.md` e, se precisar, `docs/etapas/E9-cadastro-por-link.md`. Textos em pt-BR, sem travessão no corpo.

## Entrada
"cadastra este produto: <link>, R$ <preço>, <estado>" (preço promocional e estado opcionais). **Preço e estado vêm só do Paulo**, nunca do anúncio. Sem preço: a linha entra com `ativo=nao` e o kit sai sem preço. Estado "novo" só se ele confirmar.

## Passos
1. **Ler o anúncio** pelo navegador do app (`mcp__Claude_Browser__*`: `navigate`, depois `get_page_text`/`read_page`; rolar a página se a ficha técnica não aparecer). Colher: título, marca, ficha técnica, descrição, fotos (URLs das imagens grandes).
   - **Plano B:** se houver captcha, login, bloqueio ou página vazia, **pare e avise** em uma frase. Nunca resolva captcha. Peça ao Paulo para colar o texto do anúncio e/ou mandar prints e fotos, e siga a partir daí. Não trave tentando de novo.
2. **Baixar as fotos** (até 4) para `kits/<id>/origem/` com `curl` (pedir permissão se necessário). Só fotos do produto; ignorar banners. Se o Paulo mandou fotos próprias, usar só essas.
3. **Próximo id:** último `P0xx` de `site/data/produtos.csv` + 1.
4. **Escrever o texto próprio:**
   - Palavras próprias, tom Tech The (objetivo, comercial, sem exagero). **Nunca copiar** trechos da descrição do anúncio.
   - **Não inventar** especificação: só entra o que estava na fonte. Dado duvidoso ou ausente (voltagem, versão, bateria, garantia) vai para `conferir`.
   - Não citar a loja de origem nem o link.
   - Categoria: usar uma já existente em `produtos.csv` (hoje: Eletrônicos); propor nova só se nenhuma servir.
   - Título até **90 caracteres**.
5. **Montar o JSON** em `kits/<id>/dados.json`:
   `nome, titulo, marca, estado, preco, preco_promo, selo, caracteristicas (4 a 6 itens curtos), descricao, categoria_olx, conferir (lista)`. Preço no formato `"40,00"`. `selo`: curto e verdadeiro ("Novo", "Lacrado"; "Bluetooth 5.3" só se constar na fonte).
6. **Gerar o kit:**
   ```bash
   python3 tools/kit/make_kit.py <id> <pasta-de-fotos> kits/<id>/dados.json
   ```
   Cria `kits/<id>/01-capa.jpg` ... (no máx. 6, 1200 x 900), `olx.txt` e `site/img/items/<id>.jpg` (maior lado 1200, JPG 82). A primeira foto (ordem alfabética) é capa e foto do site.
7. **Acrescentar a linha** em `site/data/produtos.csv` (colunas: `id,ativo,nome,marca_produto,categoria,estado,preco,preco_promo,descricao,variacoes,imagem,destaque,ordem`; `imagem=<id>.jpg`; `ordem` = última + 10; `ativo=nao` se sem preço).
8. **Gravar `kits/<id>/referencia.md`:** link de origem, data, dados brutos lidos (preço do anúncio só como informação) e a lista "conferir". Não vai para o site.
9. **Conferir** uma imagem do kit (legível no celular) e o `olx.txt` (título ≤ 90). Commit só da linha do CSV e de `site/img/items/<id>.jpg`: `E06: cadastra produto <id> (<nome>)`. `kits/` não é versionado nem publicado.

## Refazer o kit com fotos próprias
```bash
python3 tools/kit/make_kit.py <id> <pasta-com-fotos-do-Paulo> kits/<id>/dados.json
```
Reaproveita o `dados.json`; troca também `site/img/items/<id>.jpg` pela primeira foto (commitar depois).

## Foto de terceiros (aviso)
Fotos de anúncio têm dono e a OLX pede fotos reais do item. Use as de referência só como rascunho; com o produto em mãos, refaça o kit com fotos próprias. Foto oficial do fabricante é aceitável.

## Postagem
Na OLX é **manual** (colar `olx.txt`, enviar as imagens na ordem). Nunca automatizar o site da OLX. Status e feed usam o botão de compartilhar do site (`art.js`).

## Padrões provisórios (perguntas abertas ao Paulo; não bloqueiam)
- Categoria OLX mais usada: assumir **Eletrônicos e celulares**.
- Contato externo na descrição da OLX: **não** incluir.
- Preço na imagem da ficha: **não**, só no texto do `olx.txt`.
