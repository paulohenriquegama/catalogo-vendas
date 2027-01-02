---
name: livro-por-isbn
description: Cadastra ou completa um livro no catálogo Cristão Integral (`site/data/livros.csv`) a partir de título, ISBN ou foto da capa, otimizando a imagem para o site. Use quando o Paulo disser "cadastra este livro: ...", "completa os dados do L0xx" ou enviar fotos de livros para o catálogo.
---

# Livro por ISBN ou capa (Cristão Integral)

Só livros (marca **Cristão Integral**). Leia `CLAUDE.md` antes de alterar dados. Textos em pt-BR, tom sóbrio, editorial e pastoral, sem travessão no corpo.

## Entrada
"cadastra este livro: <título, ISBN ou foto>, R$ <preço cartão> [, R$ <preço Pix>], <estado> [, estoque N]".
- **Preço, estado e estoque vêm só do Paulo.**
- Regra de preço (`PRODUCT.md`): **`preco`** é o valor no **cartão de crédito** (maior); **`preco_promo`** é o valor no **Pix** (menor, opcional). Não é promoção.
- Sem preço: a linha entra com `ativo=nao`.

## Passos
1. **Atualizar o repositório:** rodar `git pull` antes de ler ou editar `site/data/livros.csv`.
2. **Identificar a obra:** conferir título completo, subtítulo, autor e editora usando o ISBN, a foto da capa/contracapa ou busca na web (fontes públicas da editora/Amazon). Se algum dado não for confirmado (editora, edição, sinopse), não invente: liste em "conferir".
3. **Próximo id (novo livro):** olhar o maior número de `L0xx` em `site/data/livros.csv` e somar 1 (nunca reaproveitar ids removidos, como `L012` ou `L013`). Para completar livro já cadastrado, manter o `id` existente.
4. **Escrever descrição curta (1 a 3 frases):**
   - Palavras próprias, sóbria, clara e fiel ao tema da obra.
   - Evitar clichês de marketing exagerado e não copiar sinopse integral de terceiros.
   - Dizer para quem o livro ajuda (ex.: estudo pessoal, aconselhamento, família, igreja).
5. **Categoria:** usar uma já existente em `livros.csv` (hoje: `Aconselhamento`, `Vida Cristã`). Propor nova só se nenhuma servir.
6. **Imagem de capa:**
   - Salvar em `site/img/items/<id>.jpg` (maior lado até 1200 px, JPG qualidade ~82, proporção vertical de capa).
   - Se o livro já existir e trocar a foto pelo site, prefira `<id>-<timestamp>.jpg` ou remova a foto antiga para não deixar arquivo órfão.
7. **Gravar em `site/data/livros.csv`** com todas as **15 colunas**:
   `id,ativo,titulo,autor,editora,categoria,estado,preco,preco_promo,descricao,imagem,destaque,ordem,estoque,fotos`
   - `fotos` = até 3 fotos extras separadas por `|` (opcional, vazio se só capa)
   - `ordem` = maior `ordem` atual + 10 (para livro novo).
   - `preco` / `preco_promo` no formato `"79,00"`, sem `"R$"`.
   - `estoque` = inteiro informado pelo Paulo, ou vazio se sem controle.
   - Usar aspas quando o campo contiver vírgula ou aspas.
8. **Conferir e registrar:**
   - Rodar `node tools/check/auditar.mjs`.
   - Confirmar que a prévia da capa ficou legível e não há arquivos órfãos.
   - Commit somente do CSV e da(s) imagem(ns): `E06: cadastra livro <id> (<título>)` (ou `E06: atualiza livro <id>`).
