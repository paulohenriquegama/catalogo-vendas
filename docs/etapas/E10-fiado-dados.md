# E10 · Fiado: dados, acesso e gravação

**Modelo:** Opus 5.5 · **Esforço:** médio · **Sessão nova:** sim · **Depois de:** E07 (edição pelo vendedor) e das pendências do Paulo abaixo

## Antes de começar (Paulo)
- [ ] Repositório privado `catalogo-fiado` criado no GitHub (ou autorizar o Claude a criar com `gh repo create paulohenriquegama/catalogo-fiado --private`).
- [ ] Chave fine-grained do modo vendedor editada para incluir `catalogo-fiado` (Contents: Read and write). Mesma chave, sem trocar no celular.

## Ler
- `CLAUDE.md`
- `docs/ESPECIFICACAO.md`: §5.7, §5.9 (Edição pelo vendedor), §5.11 inteira
- `site/js/config.js`, `site/js/seller.js`, `site/js/app.js`, `site/js/admin/github.js`, `site/sw.js`

## Fazer
1. `config.js`: `FIADO = { owner: 'paulohenriquegama', repo: 'catalogo-fiado', branch: 'main', path: 'fiado.json' }`.
2. `github.js`: generalizar `api()` para aceitar o repositório (sem mudar o comportamento atual do catálogo). Acrescentar `readJSON(repo, path)` → `{ data, sha }` e `writeJSON(repo, path, data, sha, message)` (PUT em `/contents`, conteúdo em base64 UTF-8 correto para acentos). `explainError` com mensagem para 404 no repositório privado ("a chave não inclui o catalogo-fiado").
3. `site/js/fiado/money.js`: centavos ↔ texto (`readMoney("1.234,50")` → 123450; `fmtMoney(123450)` → "R$ 1.234,50"), reaproveitando a lógica de `readPrice` do editor.
4. `site/js/fiado/ledger.js` (núcleo, sem DOM):
   - `novoId(letra)`, `aplicar(db, op)` pura e idempotente para as 7 operações da §5.11.5, com validação (cliente existe, valor > 0, pagamento não passa do saldo).
   - Cálculos da §5.11.4: `saldoCliente`, `situacaoVendas` (distribuição da mais antiga para a mais nova), `resumo(db, hoje)` (a receber, clientes devendo, vencido), `listaClientes(db, filtro, busca)`.
   - Fila e sincronização: `carregar()` (cache + fila aplicada), `registrar(op)` (aplica na tela, põe na fila, tenta enviar), `sincronizar()` (lê com sha, reaplica a fila, grava, repete até 3 vezes em 409/422, limpa a fila), evento `fiadochange` para as telas redesenharem.
   - `fiado.json` inexistente no repositório: criar com o modelo vazio da §5.11.3.
   - Comentário no topo listando a API pública (a E11 lê só isso).
5. `site/js/fiado/access.js`: PIN (criar, conferir, trocar, "esqueci" com a chave), `isAdmin()`, bloqueio por 15 min sem uso, `sair()` apaga `fiado-cache`, `fiado-fila` e o desbloqueio. Desligar o selo do vendedor bloqueia a gestão.
6. `app.js`: rota `#/admin` e `#/admin/cliente/<id>` com uma tela provisória (resumo em texto e lista simples), só para provar leitura e gravação. Fora de `isAdmin()`, pede o PIN; sem modo vendedor, volta para `#/`.
7. Home: link "Gestão" no rodapé só com o modo vendedor ligado.
8. `sw.js`: confirmar que `api.github.com` não passa pelo cache; subir `CACHE_VERSION`.
9. `site/dev/fiado-test.html` (fora do git): testes com `fetch` simulado: centavos, saldo e situação com pagamentos parciais em várias vendas, cancelamentos, idempotência, conflito 409 com nova tentativa, fila sem internet e envio depois.

## Não fazer
- Telas finais, cobrança, exportação e baixa de estoque (E11).
- Nenhum dado de cliente em `catalogo-vendas`, nem nos testes que forem para o git.

## Critérios de aceite
- [ ] Todos os testes de `fiado-test.html` passam.
- [ ] Com a chave real: criar cliente, venda com entrada e pagamento pela tela provisória gera 3 commits em `catalogo-fiado` e nada em `catalogo-vendas`.
- [ ] Sem internet (DevTools offline): operação fica na fila, aviso aparece e é enviada ao voltar.
- [ ] Sem PIN ou com o selo desligado, `#/admin` não mostra nada.
- [ ] `/code-review low` sem achados importantes.

## Prompt para colar
```
Execute a Etapa 10 do projeto, seguindo exatamente docs/etapas/E10-fiado-dados.md.
Leia apenas o que a ficha indica e registre em docs/STATUS.md ao final.
```
