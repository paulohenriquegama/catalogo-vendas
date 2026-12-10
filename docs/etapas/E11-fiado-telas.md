# E11 · Fiado: telas, venda pelo catálogo e cobrança

**Modelo:** Sonnet 5.5 · **Esforço:** médio · **Sessão nova:** sim · **Depois de:** E10 aprovada

## Ler
- `CLAUDE.md`
- `docs/ESPECIFICACAO.md`: §5.11.4, §5.11.6, §5.11.7
- Só o comentário do topo de `site/js/fiado/ledger.js` e de `site/js/fiado/access.js` (API pública)
- `site/js/admin/editor.js` (apenas `openDialog` e o formulário, para reaproveitar), `site/js/views/detail.js`, `site/css/components.css`

## Fazer
1. `site/js/fiado/views.js`: substituir a tela provisória da E10 pelo **Painel** e pela tela do **Cliente** da §5.11.6, redesenhando no evento `fiadochange`.
2. `site/js/fiado/forms.js`: diálogos **Nova venda** (busca de cliente ou novo; busca de itens nas duas áreas, inclusive esgotados; item avulso; quantidade e preço editáveis; entrada; vencimento; "Baixar do estoque"), **Registrar pagamento**, **Editar cliente**, **Cancelar** (com motivo) e **Configurações** (chave Pix, prazo padrão, trocar PIN, sair). Reaproveitar `openDialog` (exportar do editor) em vez de copiar.
3. Baixa de estoque depois da venda com `saveItem` (§5.11.7), com aviso se falhar.
4. No detalhe do item, com `isAdmin()`, botão "Vender fiado" abrindo a Nova venda com o item escolhido.
5. "Cobrar no WhatsApp" com o modelo da §5.11.7 (copiar o texto quando não houver telefone).
6. "Exportar planilha": dois CSVs (vendas e pagamentos) com `;` e vírgula decimal, com BOM UTF-8 para o Excel abrir os acentos.
7. Estilos em `components.css` (prefixo `.fiado-`), sem tocar nos tokens das marcas. Testar em 375 px e 1280 px.

## Critérios de aceite
- [ ] Venda fiado a partir do detalhe de um produto, com entrada, aparece no painel com o saldo certo.
- [ ] Pagamento parcial muda a venda para "parcial"; pagamento do restante, para "paga" e o cliente sai de "Em aberto".
- [ ] Venda vencida aparece no topo com selo.
- [ ] Mensagem de cobrança abre no WhatsApp com itens, datas, saldo e Pix.
- [ ] CSV abre no Excel com acentos e valores corretos.
- [ ] Nenhum botão de fiado aparece com o selo em "ver como o cliente".
- [ ] Paulo aprova as telas no celular.

## Prompt para colar
```
Execute a Etapa 11 do projeto, seguindo exatamente docs/etapas/E11-fiado-telas.md.
Leia apenas o que a ficha indica e registre em docs/STATUS.md ao final.
```
