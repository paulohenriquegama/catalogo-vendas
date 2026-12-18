# Status do projeto

Cada etapa acrescenta no máximo 5 linhas ao terminar.

- 2026-11-12 · Planejamento (Opus 5.5): especificação, plano, fichas E1 a E8 e pendências criados. Aguardando aprovação do Paulo e Etapa 0.
- 2026-11-13 · E1 (Sonnet 5.5): pronto: estrutura de `site/`, logos e favicon, fontes locais, tokens, home dividida, roteador por hash; cores e fontes definidas por mim em `IDENTIDADE.md` a partir dos logos.
- E1 aprovada pelo Paulo em 2026-11-13 (logo Tech The só com letras; rodapé "Catálogo Paulo Gama"). Pendente: número do WhatsApp em `config.js`; contagem de itens ("—") até a E2; sem git, sem commit.
- 2026-11-13 · E2 (Sonnet 5.5): pronto: CSVs modelo e COMO-PUBLICAR.md, `config.js`, `data.js` (parser, validação, cache offline testado), contagem na home, `site/dev/cors-test.html`.
- E2 pendente: teste de imagem do Drive (aguarda ID do Paulo; resultado vai na §5.3); links reais da planilha em `config.js`; trocar `SELLER_CODE` se quiser.
- 2026-11-13 · E3 (Sonnet 5.5): pronto: listagem (busca sem acento, chips, grade, ?q=&cat= na URL), detalhe com "Veja também", "Quero este" (`js/whatsapp.js`), item inexistente, `#seller-actions` vazio para a E4. Testado em 375 e 1280 px, nas duas marcas.
- E3 pendente: aprovação do Paulo; `url_site` fictício na aba config (link do item no WhatsApp); teste do Drive (E2) ainda aguarda link.
- 2026-11-13 · E4 (Opus 5.5): pronto: `share/caption.js`, `share/art.js` (canvas Status 1080x1920 e grupo 1080x1350, capa genérica quando a imagem falha ou suja o canvas), `share/share.js` (modal com prévia e troca de formato, legenda copiada antes do `share`, desktop baixa PNG e abre wa.me), `seller.js` (selo e desativação), ícone rápido nos cards, "Indicar a um amigo", `dev/art-preview.html`. Revisão `/code-review low` sem achados.
- E4 pendente: aprovação visual do Paulo; teste real no Android e no iPhone (pela rede local ou após a E5 com HTTPS). Imagens só pela opção A; Drive (opção B) ainda não testado. Sem git, sem commit.
- E4: artes aprovadas pelo Paulo em 2026-11-13. Continua pendente o teste real no Android e no iPhone.
- 2026-11-13 · E5 (Haiku 5.5): publicado em https://paulohenriquegama.github.io/catalogo-vendas/ (repo público `catalogo-vendas`, deploy via Actions só de `site/`). Pronto: manifest + sw.js (CSVs fora do cache), meta Open Graph com `img/og.jpg` 1200×630, `url_site` atualizado nas duas planilhas, `docs/COMO-USAR.md`, `site/dev/` fora do git e do deploy (.gitignore).
- E5 pendente: conferir prévia no WhatsApp, instalação na tela inicial (Android e iPhone) e teste real de compartilhamento nos dois celulares (E4). Colar `url_site` na aba config da planilha do Google.
- 2026-11-13 · E6 (Haiku 5.5): cadastrados L014 (20 Verdades, R$ 80,00 por R$ 65,00) e L015 (Cria em Mim um Coração Puro, R$ 55,00); fotos em site/img/items/L014.jpg e L015.jpg. Preços de L001 (R$ 79,00) e L002 (R$ 85,00) atualizados. Produtos: mantido só P001, demais removidos.
E6 pendente: commit e push (aguardando aprovação do Paulo); faltam categorias, descrições e fotos de L001 a L013 conferidas pelo Paulo.
- 2026-11-13 · E6: cadastrado P002 (Fone Lenovo XT80 thinkplus, R$ 135,00 por R$ 120,00 no Pix), foto em site/img/items/P002.jpg.
- 2026-11-17 · E6: cadastrado P003 (Filtro de Linha 4 Tomadas e 3 USB-A, R$ 40,00), foto em site/img/items/P003.jpg, com descrição de venda.
- 2026-11-17 · E6: cadastrado P004 (Filtro de Linha 5 Tomadas com 4 USB-A e 1 USB-C, R$ 55,00, Pix R$ 50,00), foto em site/img/items/P004.jpg.
- 2026-12-03 · E9a e E9b: tools/kit/make_kit.py (kit OLX 1200x900, olx.txt, foto do site; testado com P002) e texto da skill em tools/kit/SKILL.produto-por-link.md (a gravação em .claude/skills/produto-por-link/ foi bloqueada por hook; copiar). .gitignore: kits/ fora.
Pendente: E9c (teste com links reais); Paulo responde categoria OLX, contato e preço na ficha (padrões provisórios na skill).
- 2026-12-07 · E07 (Sonnet 5.5): selo agora liga/desliga o modo vendedor e há "Área do vendedor" no rodapé; coluna `estoque` (0 oculta do cliente, "Esgotado" para o vendedor).
  Pendente: publicar (push); decidir se o estoque será editado por botões no próprio site ou pelo CSV.
- 2026-12-07 · E07: "Enviar catálogo" (home) e "Enviar lista" por categoria/busca no modo vendedor, só com itens disponíveis; produtos recategorizados.
  Pendente: publicar (push) e testar o envio no celular.
- 2026-12-08 · E07: editar item no modo vendedor (foto, nome, preços, categoria, estoque com − e +, descrição), gravando direto no GitHub; testado com API simulada.
  Pendente: publicar (push), Paulo criar a chave e testar uma gravação real.
- 2026-12-09 · E06: cadastrados P008 a P012 (Realme Dizo Watch 2 Sports R$ 189; Zeblaze GTS 3 R$ 139; Lenovo RS103 R$ 145 ou R$ 135 no PIX; thinkplus LP5 Pro prata e preto R$ 99 ou R$ 90 no PIX). Fotos dos banners completos em site/img/items/.
  Pendente: Paulo conferir a categoria nova "Smartwatches" e os textos; estoque ficou em branco.
- 2026-12-10 · Planejamento do fiado (Opus 5.5), validado pelo Paulo: §5.11 na especificação, fichas E10 (Opus) e E11 (Sonnet), PLANO atualizado. Dados no repositório privado `catalogo-fiado`.
  Pendente: Paulo criar `catalogo-fiado` e incluí-lo na chave do GitHub; executar E10.
- 2026-12-16 · E07 (Sonnet 5.5): correções da auditoria externa: grade e preço sem estouro a 360 px (`minmax(0,1fr)`), modal e foto ampliada fecham no Voltar, `loadCatalog` só redesenha se a rede trouxe dado diferente, SW com fallback só em navegação (cache v4), selo do vendedor com 44 px e espaço reservado, L012/L013 fora de `site/data/livros.csv`.
  Pendente: commit 2 (layout do detalhe, home, cards, modal); decisões do Paulo: selo "Novo", endereço público (config.csv); edições pendentes no cache fica para a E11.
- 2026-12-16 · E07 (Sonnet 5.5): layout da auditoria: detalhe com "Quero este" acima da descrição e foto limitada a 40dvh no celular, selo "Oferta" nos cards em promoção, título do card em até 4 linhas, `h1` oculto e `text-wrap: balance` na home, prévia do modal menor no computador, `document.title` por rota, hover/active e foco da busca, CSS duplicado removido. Testado a 360, 390 e 1280 px.
  Pendente (decisão do Paulo): selo "Novo" nos cards (muda §5.2), endereço completo público em config.csv, otimizar `tt-letras.webp`; edições pendentes sobre o cache na E11.
- 2026-12-16 · E06: cadastrado P013 (soquete de extensão padrão brasileiro com 3 tomadas, 2 USB e 1 USB-C, R$ 49,00). Foto principal baixada do anúncio do AliExpress e convertida para 960x960 px.
- 2026-12-16 · E07: `tt-letras.webp` recomprimido (1062 px, 122 KB para 960 px, 79 KB, qualidade 80, transparência mantida); conferido lado a lado sobre fundo escuro, sem diferença visível.
- 2026-12-16 · E06: cadastrado P014 (extensão elétrica com 6 tomadas, 4 USB-A e tomada universal, R$ 65,00). Foto de capa enviada pelo Paulo, convertida para 1200 px máximo.
- 2026-12-16 · E06: cadastrado P015 (extensão padrão BR com 5 tomadas, 2 USB, 2 USB-C e interruptor em cada tomada, R$ 65,00). Foto de capa enviada pelo Paulo, convertida para 1200 px máximo.
- 2026-12-16 · E06: cadastrado P016 (guarda-chuva automático dobrável com 12 varetas e proteção UV, categoria nova Acessórios, R$ 45,00). Foto de capa enviada pelo Paulo, convertida para 1200 px máximo.
- 2026-12-16 · E06: cadastrado P017 (kit transmissor e receptor sem fio HDMI 4K com USB-C, alcance de 50 m, R$ 399,00). Imagem de capa enviada pelo Paulo, convertida para 1200 px máximo.
- 2026-12-16 · E06: cadastrado P018 (mouse Baseus sem fio com Bluetooth 3.0/5.0 e 2.4G, 1600 DPI, silencioso, R$ 75,00). Imagem de capa enviada pelo Paulo, convertida para JPG.
- 2026-12-16 · E06: cadastrado P019 (extensor de display sem fio HDMI 1080P 60Hz, alcance de 50 m, Miracast, R$ 399,00). Imagem de capa enviada pelo Paulo, convertida para JPG.
- 2026-12-17 · E10 (Sonnet 5.5): pronto: `FIADO` em `config.js`, `readJSON`/`writeJSON` em `github.js`, `js/fiado/` (`money`, `ledger` com operações idempotentes, fila e sincronização com 409/422, `access` com PIN), rota `#/admin` com tela provisória, link "Gestão" na home, `sw.js` v5. `site/dev/fiado-test.html`: 28 testes passam com GitHub simulado; rotas, PIN, fila offline e selo conferidos no navegador.
  Pendente (Paulo): incluir `catalogo-fiado` na chave do GitHub e fazer o teste com a chave real (3 commits em `catalogo-fiado`, nenhum em `catalogo-vendas`; o primeiro acesso cria `fiado.json`, um commit a mais). A ficha pedia Opus 5.5; esta execução foi com Sonnet 5.5.
- 2026-12-17 · E11 (Sonnet 5.5): pronto: `js/fiado/views.js` (Painel, Cliente e PIN, no lugar da tela provisória), `forms.js` (Nova venda com busca nas duas áreas e avulso, pagamento, editar cliente, cancelar com motivo, configurações, exportar), `export.js` (CSV com `;`, vírgula e BOM; texto de cobrança), baixa de estoque com `saveItem` e aviso, botão "Vender fiado" no detalhe só com `isAdmin()`, estilos `.fiado-*`.
  Conferido no navegador (375 e 1280 px) com GitHub simulado: venda com entrada, parcial, vencida no topo, cobrança, CSV e selo. Pendente (Paulo): aprovar as telas no celular e testar com a chave real (venda de teste e baixa de estoque de verdade).
- 2026-12-17 · Polimento de movimento (Sonnet 5.5, skills emil-design-eng e animate): pronto: curvas `--ease-out`/`--ease-in-out` em `tokens.css`; transições e toque (escala 0,97) em botões, chips e cards; hover só com mouse; entrada suave de diálogos, foto ampliada e rotas; escalonado dos cards só na 1ª pintura; 1º toast agora anima; `prefers-reduced-motion` global; chips atualizados no lugar em `list.js`; cache do `sw.js` v6.
  Pendente (Paulo): testar no celular; saída suave da foto ampliada e animação do `flex-grow` da home ficaram de fora.
- 2026-12-17 · Polimento de design (Sonnet 5.5): pronto: raio de canto único (12 px) e sombras em duas camadas nas duas marcas, títulos de livros 8% maiores, selos em caixa-alta, linha de destaque sob títulos, números tabulares; gestão com faixa escura no topo, cards com avatar de iniciais e cores de estado (`--danger`, `--ok` no tema `home`); movimento também na gestão. Conferido no celular (390 px) com dados inventados.
  Pendente (Paulo): ver no celular real e no desktop (1280 px); a home e o detalhe de produto não foram revisados.
