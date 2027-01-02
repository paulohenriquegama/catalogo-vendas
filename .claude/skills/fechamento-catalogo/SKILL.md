---
name: fechamento-catalogo
description: Auditoria rápida pré-deploy do Catálogo de Vendas (CSVs, preços Pix/cartão, imagens órfãs ou ausentes, sintaxe JS e caminhos do sw.js). Use antes de fazer merge/push em `main` ou quando o Paulo pedir "confere o catálogo" / "valida antes de publicar".
---

# Fechamento do catálogo

Roda uma checagem rápida e objetiva antes de publicar alterações em `main` (GitHub Pages).

## Passos
1. Rodar o script de auditoria:
   ```bash
   node tools/check/auditar.mjs
   ```
2. Verificar `git status -s` e garantir que:
   - Nenhum arquivo temporário (`pacotes/`, `kits/`, `.DS_Store`) está indo para o commit.
   - O `main` local está alinhado com `origin/main` (`git fetch origin`).
   - Se houve alteração em HTML/CSS/JS público, `CACHE_VERSION` em `site/sw.js` foi incrementado e o `SHELL` cobre os imports estáticos.
3. Registrar resumo curto (no máximo 5 linhas) em `docs/STATUS.md` ao concluir uma etapa.
4. Corrigir qualquer erro reportado pelo script antes de subir para `main`. Avisos de conteúdo (ex.: livros sem descrição, itens sem destaque) apenas informar ao Paulo.
