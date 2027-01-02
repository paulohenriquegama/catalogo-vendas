# Regras do projeto Catálogo de Vendas

Leia isto antes de qualquer etapa. Este arquivo é curto de propósito.

## Idioma e estilo
- Conversa, comentários de commit e textos visíveis no site em português do Brasil.
- Código, nomes de arquivos e identificadores em inglês.
- Textos do site e documentos: não usar travessão (—) no corpo do texto; prefira vírgula, ponto, dois-pontos ou parênteses.

## Economia de tokens (obrigatório)
- Trabalhe **somente na etapa pedida**. Leia apenas: este arquivo, a ficha da etapa em `docs/etapas/` e as seções da `docs/ESPECIFICACAO.md` que a ficha indicar. Não leia o resto da pasta "por garantia".
- Não releia arquivos que você acabou de escrever. Não gere resumos longos no chat.
- Nada de frameworks, bundlers ou `npm install` sem que a ficha peça. O projeto é HTML + CSS + JavaScript puro (ES modules), sem etapa de build.
- Se algo na ficha estiver ambíguo, pergunte uma vez, de forma objetiva, em vez de explorar o projeto inteiro.

## Arquitetura (resumo; detalhes em `docs/ESPECIFICACAO.md`)
- Site estático em `site/`, publicado pelo GitHub Pages.
- Dados ficam nos CSVs em `site/data/` (`livros.csv`, `produtos.csv`, `config.csv`) versionados no GitHub; o site guarda cópia em cache local (`localStorage`).
- Duas marcas, um só código: o `<body>` usa `data-brand="home"` (base neutra) e os blocos internos trocam de tema com `data-brand="ci"` (Cristão Integral) ou `data-brand="techthe"` (Tech The), usando variáveis CSS definidas em `site/css/tokens.css`.
- Rotas por hash: `#/`, `#/livros`, `#/produtos`, `#/livros/<id>`, `#/produtos/<id>`.

## Dados
- O site grava edições direto no GitHub (modo vendedor). Antes de alterar `site/data/` ou `site/img/items/`, rode `git pull`.

## Ao terminar uma etapa
1. Conferir os critérios de aceite da ficha.
2. Acrescentar **no máximo 5 linhas** em `docs/STATUS.md`: data, etapa, o que ficou pronto, o que ficou pendente.
3. Se houver git, fazer um commit com a mensagem `E0X: <resumo>`.
