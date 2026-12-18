# Fábrica de Design: Catálogo de Vendas

## Onde estamos

- **Etapa:** 3, Tela-chave, construída em 18/12/2026: o início do catálogo (site) e a tela "Hoje" do sistema. **Parada B aprovada pelo Paulo em 18/12/2026.** `DESIGN.md` atualizado com o que está no código e conferido (29 pares, 0 pontos a ver).
- **Próximo passo:** Etapa 4, demais telas, numa conversa nova (`/fabrica-design continuar`). Ordem sugerida: lista e detalhe do catálogo, depois fiado e ficha do cliente, depois formulários e a arte de compartilhar.
- **Modo:** Criar ou redesenhar, em projeto existente.
- **Ramo:** `claude/redesenho-catalogo-e5cfb3` (worktree). Nada enviado ao GitHub.
- **Atualizado em:** 18/12/2026.

## Como foi avaliado

- Versão: a mais recente, com o polimento que só existe no checkout principal, copiada para uma pasta temporária.
- 4 larguras (360, 390, 768 e 1280 px), duas marcas, modo vendedor e gestão.
- Navegador isolado e sem internet, GitHub simulado e clientes inventados. Nenhum dado real do fiado foi lido.
- **Não conferido:** iPhone e Android de verdade, teclado do celular aberto sobre os formulários, folha de compartilhamento real, leitor de tela, navegador interno do WhatsApp.
- Prints: `/Users/paulohenriquegama/Library/Application Support/Claude/side-session-notes/local_7b57f51a-8e04-45c8-8a75-5ce52d6da18a/catalogo-diagnostico/` (numerados de 01 a 17, citados abaixo como P01 a P17). O robô que tira os prints está na mesma pasta.

Os números de linha são da versão com o polimento.

## O polimento sem commit

No checkout principal, ramo `e11-fiado-telas`, há **duas** camadas que ainda não estão no GitHub:

1. O commit `74f6aea` (movimento), feito mas não enviado.
2. Cinco arquivos alterados e sem commit: `docs/STATUS.md`, `site/css/components.css`, `site/css/tokens.css`, `site/js/fiado/views.js`, `site/sw.js`.

**Resolvido em 18/12/2026:** as duas camadas foram guardadas no ramo do redesenho, nos commits `0476dad` (movimento) e `9e008fd` (raio, sombras, selos e gestão). O checkout principal não foi tocado. O redesenho parte delas e pode trocar o que não servir.

## Inventário das telas

| Área | Tela | Endereço | Código |
|---|---|---|---|
| Site | Início dividido | `#/` | `site/js/views/home.js` |
| Site | Lista com busca e categorias (2 marcas) | `#/livros`, `#/produtos` | `site/js/views/list.js` |
| Site | Detalhe, "Veja também", foto ampliada | `#/livros/<id>` | `site/js/views/detail.js`, `site/js/zoom.js` |
| Site | Item não encontrado, busca vazia, sem rede | | `detail.js:18`, `list.js:55` |
| Vendedor | Entrada por código e selo | janela do navegador | `site/js/seller.js` |
| Vendedor | Arte, legenda e compartilhar | janela | `site/js/share/` |
| Vendedor | Editar item e guardar a chave | janela | `site/js/admin/editor.js` |
| Gestão | PIN e esqueci o PIN | `#/admin` | `site/js/fiado/views.js:198` |
| Gestão | Painel | `#/admin` | `views.js:98` |
| Gestão | Cliente e histórico | `#/admin/cliente/<id>` | `views.js:136` |
| Gestão | Nova venda, pagamento, editar cliente, cancelar, configurações, exportar | janelas | `site/js/fiado/forms.js` |

## O que funciona e deve ficar

- O caminho item, "Quero este", WhatsApp, com mensagem pronta.
- Cada marca com cor e letra próprias, trocadas por variáveis (`data-brand`). É uma boa base técnica para o redesenho.
- Artes de Status e grupo: legíveis, com preço em destaque (P14, P15).
- Busca sem acento e filtros guardados no endereço, então a lista filtrada pode ser enviada.
- Fiado: contas em centavos, histórico que não apaga, fila sem internet, vencidos no topo.
- Textos de erro em português claro. Nenhuma tela estoura na largura, e quase todas as áreas de toque têm 44 px.
- Contraste do texto comum dentro do padrão nas telas medidas (exceções em L1 e L2).

## Diagnóstico

### Graves: podem custar venda, dinheiro ou confiança

**G1. O site informa preço, pagamento e entrega de forma incompleta ou contraditória.** (P17, P05)
- P010, P011 e P012 mostram na foto "à vista no Pix" e "em até 3x no cartão". O site mostra só "de R$ 99,00 por R$ 90,00", como se fosse desconto para todos. O `STATUS.md` registra o preço menor como preço do Pix em P002, P004, P010, P011 e P012.
- O site diz "Pagamento: Pix ou dinheiro". A foto oferece cartão.
- O site diz "Entrega somente em mãos". As fotos de P008 a P012 dizem "Envio rápido para todo o Brasil".
- Não existe campo para preço no Pix, então ele é gravado como promoção. O mesmo valor vai para a arte, a legenda e o pedido do cliente.
- **No fiado, a venda sugere o preço menor**, que é o do Pix à vista (`forms.js:16`). Em P002, são R$ 15,00 a menos por unidade.
- Código: `site/js/util.js:6`, `site/js/share/caption.js` (`formatPrice`), `site/data/config.csv`.

**G2. "Vencido" e a cobrança tratam a dívida inteira como atrasada.** (P09, P12)
- Cliente de teste com R$ 70,00 vencidos e R$ 90,00 a vencer aparece como "R$ 160,00 VENCIDO". A tela do cliente inteira fica vermelha, e o WhatsApp cobra R$ 160,00, sem separar o que ainda está no prazo.
- A regra de cálculo está certa (`ledger.js` já separa `valorVencido`). A tela e a mensagem é que não usam essa informação.
- Código: `views.js:131`, `views.js:147`, `export.js:50`.

**G3. Uma venda preenchida some sem aviso.**
- Com item no carrinho, tocar no ✕ ou usar Esc descarta tudo, sem perguntar. Reabrir começa do zero.
- O botão Voltar do celular fecha a janela **e** sai da tela que estava atrás. Testado em nova venda e em pagamento. Esse caminho é comum no Android.
- Código: `site/js/admin/editor.js:47` a `50` (janela usada por todos os formulários).

**G4. O selo "Modo vendedor ✕" fica por cima do conteúdo e derruba a gestão.** (P07, P09, P13)
- Cobre nome de cliente, preço no detalhe, parte do "Quero este" e o botão "Postar no Status".
- O ✕ parece "fechar este aviso". Um toque dentro da gestão tranca o fiado, volta ao início e exige o PIN de novo.
- Código: `components.css:118`, `seller.js:44`.

**G5. Com internet ruim, o site afirma coisas falsas.** (P16)
- Primeira visita com rede lenta: tela vazia, sem nenhum sinal de carregamento, até os dados chegarem (`app.js:69`).
- Primeira visita sem rede: o início diz "0 itens", a lista diz "Nada encontrado para essa busca" e um link válido diz "Item não encontrado, pode ter saído do catálogo". Quem recebeu o link conclui que o produto acabou.
- Código: `home.js:16`, `detail.js:18`, `list.js:55`. Não há botão "Tentar de novo".

### Médios: atrapalham todos os dias

**M1. O botão "Quero este" nasce fora da primeira tela.** (P03) Na altura útil de um celular comum (360 x 640 e 390 x 664), aparece inteiro em 0 e em 1 dos 31 itens. Cabeçalho, voltar, foto, título grande, marca e selos vêm antes dele, e ele não acompanha a rolagem. Código: `detail.js:38` a `46`.

**M2. O início não mostra nada à venda.** (P01, P06) São dois painéis de cor com logo. Quem chega precisa escolher uma marca que não conhece antes de ver foto ou preço. No computador, são dois grandes vazios.

**M3. As páginas de livro não ajudam a decidir.** (P02) 12 de 13 livros não têm descrição. A página mostra capa, preço e botões, depois o endereço. Também não há sumário, editora nem nota do Paulo. É falta de conteúdo, e o layout não disfarça nem convida a preencher.

**M4. As fotos não formam um conjunto.** (P02, P04) Convivem fundo branco, foto caseira, cartaz com texto miúdo e montagem com preço. Sete itens trazem texto ou preço dentro da imagem (L014, L015, P008 a P012): quando o preço muda no cadastro, a foto continua com o antigo. Fotos estreitas sobram em caixas quadradas, e a capa de L014, na horizontal, fica num vão de 2 por 3.

**M5. Muita coisa com o mesmo peso.** (P07, P09)
- No detalhe, o Paulo vê 6 botões empilhados, e o maior é "Quero este", que serve ao cliente e não a ele.
- No cliente do fiado, "Registrar pagamento" e "Nova venda" têm o mesmo destaque, "Cobrar" fica em terceiro, e cada item do histórico traz um "Cancelar" bem visível.
- No painel, "Exportar" e "Configurações", de uso raro, vêm antes da lista de devedores.

**M6. Nova venda é um formulário comprido dentro de uma janela.** (P10) Cerca de 1.260 px de altura com dois itens, em tela de 844 px. O total rola para fora da vista, a data vem antes dos itens e o botão Salvar fica no fim. "Item avulso" perdeu a seta que indica que abre.

**M7. A navegação não conta onde a pessoa está.**
- O detalhe tem três saídas no topo ("Início", "Produtos" no cabeçalho e "← Livros" logo abaixo).
- "← Produtos" volta para a lista inteira e perde a categoria escolhida (testado: "Fones de ouvido" virou "18 itens"). Código: `detail.js:38`.
- A gestão só é alcançada por um link pequeno no rodapé do início (`home.js:28`). De dentro de um item não há caminho até ela.
- A entrada do vendedor usa a janela cinza do navegador (`seller.js:36`).

**M8. Depois de salvar, o preço antigo volta.** Ao recarregar antes de o site publicar (1 a 2 minutos), a edição parece perdida (testado). Já estava anotado no `STATUS.md` como pendência. Código: `data.js:112`.

**M9. O visual foi crescendo em camadas.** 78 dos 241 seletores de `components.css` aparecem mais de uma vez, e o último polimento refaz por cima o que vinha antes. Há até 11 tamanhos de letra numa mesma tela, vários quase iguais. As cores de erro e de sucesso existem só no tema da gestão. Não há uma regra escrita, e cada função nova pede mais uma camada. É o motivo principal para o plano de design.

### Leves

- **L1.** O selo "Oferta" tem contraste baixo: 3,28 em produtos e 2,40 em livros, quando o mínimo é 4,5. A causa é ordem no CSS (`components.css:67` perde para a linha 76).
- **L2.** Selos com 10,6 px, pequenos demais. Vendas canceladas com contraste de 3,07.
- **L3.** "Novo" aparece nos 32 itens e não informa nada. Também pode ser lido como lançamento.
- **L4.** Entre 13 e 16 títulos cortados nos cartões, conforme a largura.
- **L5.** Telefone sem formatação (5586900000001). Valores quebram em duas linhas no painel em 360 e 390 px ("R$" em cima, número embaixo).
- **L6.** O logo da Tech The é uma imagem ampliada, com bordas serrilhadas. Falta o arquivo original em vetor.
- **L7.** A criação do PIN não pede confirmação e não explica o que é a "Chave do GitHub" nem como obtê-la, embora o editor explique. Essa tela também ficou sem a faixa escura das demais.
- **L8.** O leitor de tela não é avisado da troca de tela (o foco volta ao início da página), e as janelas abrem com o foco no ✕.
- **L9.** Texto de exemplo cortado nas buscas em 360 px. Logo do cabeçalho 12 px fora do centro no computador.
- **L10.** Na arte do Status, foto com texto miúdo fica ilegível, e o preço sai duas vezes (P14).
- **L11.** `docs/IDENTIDADE.md` e a especificação já não descrevem o visual atual.

## O que não é só visual

O redesenho não resolve sozinho: descrições dos livros (M3), fotos sem preço impresso (M4), campo para preço no Pix e condições de pagamento (G1), dívida vencida separada na cobrança (G2). São decisões e conteúdo do Paulo, ou regra do sistema. Precisam entrar no plano, senão a tela nova repete o problema.

## Etapa 2: as direções (18/12/2026)

Página: `.fabrica/direcoes.html` (pasta ignorada pelo git). Prints: `.fabrica/prints/direcoes-1280.png` e `folha-360.png`. Mesmo conteúdo real nas três; fiado e nomes de cliente marcados como EXEMPLO; disparo programado marcado como FUTURO.

| Direção | Ideia | Primeira tela | Sistema | Risco |
|---|---|---|---|---|
| 1. Encarte da semana | Folheto de ofertas do bairro (a mais conhecida) | Faixa amarela, oferta grande, grade de etiquetas com livros e produtos misturados | "Caixa do dia": números grandes e 4 botões | Cara de supermercado; os livros perdem a sobriedade |
| 2. Hoje no catálogo | O catálogo fala a língua do Status do WhatsApp | Bolinhas de destaques, um destaque que troca a cada 5 s com "Quero este" visível, estante de livros abaixo | Tela "Hoje": disparo do dia, fiado vencido e a vencer, botão "Vender" ao polegar, 5 abas | Depende de boas fotos e de escolher destaques; movimento precisa de pausa |
| 3. Boletim da semana | Publicação semanal do Paulo, calma e editorial | Cabeçalho de jornal, leitura da semana com nota do Paulo, outros achados | "Caderneta": uma frase resume o fiado, lista em venceu e no prazo | Pede texto que ainda não existe (12 de 13 livros sem descrição); poucos itens por tela |

**Escolhida pelo Paulo em 18/12/2026: Direção 2.** Era também a recomendação. Responde ao "movimento e vida" sem extravagância, une livros, produtos e fiado num só lugar, deixa o "Quero este" visível sem rolar (problema medido no diagnóstico) e já dá lugar natural ao disparo diário. Cada item mantém a cor e o logo da sua marca sobre uma "casa" neutra do Paulo.

Conferências feitas: detector da Impeccable (letras abaixo de 11 px corrigidas; ficaram avisos aceitos: faixa que corre na Direção 1, sobrancelhas acima de títulos, cartão dentro de cartão no sistema da Direção 2, que são escolhas de maquete); contraste de 19 pares de cor, todos de 4,73:1 para cima; sem rolagem lateral em 360 px.

## Etapa 3: tela-chave (18/12/2026)

Esboço sem cor: `.fabrica/esboco.html` (print `esboco.png`). Telas reais no ramo, sem commit:

- **Início do catálogo (`#/`):** destaques do dia em formato de Status (troca a cada 5 s, pausa no botão ou segurando o dedo, laterais voltam e avançam, arrastar troca, parado com "reduzir movimento"), estantes de livros e de produtos, busca nos dois catálogos, contato e condições. Estados: carregando (esqueleto), erro sem cópia, catálogo vazio, busca sem resultado.
- **Sistema (`#/admin`):** tela Hoje (divulgar hoje, fiado separado em já venceu e a vencer, quem cobrar), barra de abas Hoje, Fiado, Vender, Catálogo e Divulgar (vira coluna em tela larga), e a tela Divulgar com Status e Grupo por item. Estados: fiado carregando, sem internet, vazio e em dia. Fiado e cliente continuam com a tela antiga, agora dentro das abas (`#/admin/fiado`).
- **No site todo:** preço com nome ("no Pix" e "no cartão") na lista, no detalhe, na mensagem do "Quero este" e na legenda; selo "Oferta" retirado; campo do editor renomeado para "Preço no Pix"; letras só Cormorant Garamond e Inter; selo do vendedor escondido dentro do sistema (resolve o G4 ali).

Medido nesta conversa (navegador isolado, sem internet externa, GitHub simulado, clientes fictícios):
- "Quero este" do destaque termina a 588 px numa tela de 360x640, sem rolar.
- Sem rolagem lateral em 360, 390, 768 e 1280 px.
- Troca automática depois de 5 s, pausa mantida, e parado com "reduzir movimento".
- Fiado do exemplo: R$ 2.566,00 já vencido e R$ 180,00 a vencer, conferidos à mão contra os dados.
- Roteiro curto: abrir como cliente, entrar como vendedor pelo link, salvar uma venda (enviada ao GitHub simulado) e salvar outra sem internet (fica na fila, com aviso). Nenhum erro no console.
- Detector da Impeccable: sobraram só as sombras e o fundo do botão de pausa, que não estão nos valores do `DESIGN.md`.

Prints em `.fabrica/prints/`: `folha-inicio-celular.png`, `folha-hoje-celular.png`, `folha-tablet-768.png`, `tela-inicio-1280.png`, `tela-hoje-1280.png`.

## Decisões

| Data | Decisão | Quem |
|---|---|---|
| 17/12/2026 | Redesenhar a aplicação por completo e deixar um plano de design para funções futuras | Paulo |
| 17/12/2026 | Catálogo público tratado como site; vendedor e fiado, como sistema | Plano da fábrica |
| 17/12/2026 | Princípios da Apple sempre; aparência da Apple só se o Paulo escolher | Plano da fábrica |
| 18/12/2026 | O que incomoda: "simplista, simplório", falta de propriedade. Quer algo equilibrado, com movimento e vida, interessante ao abrir | Paulo |
| 18/12/2026 | Logos e cores das marcas ficam, desde que o conjunto fique harmônico. Fontes podem mudar | Paulo |
| 18/12/2026 | Polimento guardado em commit no ramo do redesenho; fica o que valer a pena | Paulo e fábrica |
| 18/12/2026 | Preço menor é o do Pix; o maior é o do cartão de crédito, a partir de 3x. Sem envio para outras cidades | Paulo |
| 18/12/2026 | Objetivo: um pequeno ecossistema que une livros, produtos e fiado, além do catálogo | Paulo |
| 18/12/2026 | Parada A: segue a Direção 2, "Hoje no catálogo" | Paulo |
| 18/12/2026 | Letras: só Cormorant Garamond e Inter; Archivo e Source Sans 3 saem (regra de duas famílias e menos arquivo para baixar). Confirmar ao ver a tela-chave | Fábrica, a confirmar na Parada B |
| 18/12/2026 | Telas-chave: início do catálogo e tela Hoje do sistema | Fábrica (proposta aceita com o "continuar") |
| 18/12/2026 | Destaques do dia: os itens marcados como destaque; com menos de 4, completa com os próximos da ordem | Paulo, na Parada B |
| 18/12/2026 | Tela-chave aprovada (início do catálogo e tela Hoje), com Cormorant Garamond e Inter como únicas letras | Paulo, na Parada B |
| 18/12/2026 | Entra no plano: disparo diário programado de produtos no Status e em grupos do WhatsApp (viabilidade a pesquisar) | Paulo |

## Perguntas ao Paulo

Respondidas em 18/12/2026 (ver Decisões). Pergunta aberta: qual direção seguir, ou o que misturar.

## Pendências

- [x] Respostas do Paulo às quatro perguntas.
- [x] Escolha da direção (Parada A): Direção 2.
- [ ] Verificador do Google para o `DESIGN.md`: não rodou, porque ainda não foi autorizado nem instalado. O `conferir-design` passou: 29 pares de componente e 4 pares citados no texto, sem referência quebrada.
- [ ] Arquivo extra da Impeccable (`.impeccable/design.json`) não foi escrito; só é útil para o painel dela.
- [x] Layout em telas largas provado na tela-chave (768 e 1280 px).
- [x] Parada B: aprovada em 18/12/2026.
- [x] `DESIGN.md` atualizado com o aprovado (palco, telas largas, véus do palco, preço com nome, cartões do disparo e do fiado).
- [ ] Guardar a etapa 3 num commit, quando o Paulo pedir. Nada foi enviado ao GitHub.
- [ ] Conteúdo do Paulo: só 2 itens estão marcados como destaque (L001 e P001); o ideal é marcar de 4 a 6. A condição de pagamento na planilha diz "Pix ou dinheiro" e não fala do cartão.
- [ ] Etapa 4: lista, detalhe, telas do fiado e do cliente, formulários (G3, digitado que se perde), arte de compartilhar (ainda mostra "de/por" no preço), estados de erro da lista e do detalhe (G5).
- [ ] Pesquisar a viabilidade do disparo programado: o site é estático e não roda nada sozinho; o WhatsApp limita automação de Status e de grupos. Nada foi pesquisado ainda.
- [ ] Trocar "Envio rápido para todo o Brasil" nas fotos P008 a P012 (conteúdo, não tela).
- [ ] Decidir se o endereço residencial completo e o CEP continuam públicos no site (`site/data/config.csv`). Já constava como decisão pendente no `STATUS.md`.
- [ ] Paulo testar no celular dele, com dados fictícios: nova venda com o teclado aberto, botão Voltar e compartilhamento.
- [ ] Conseguir o logo da Tech The em vetor, se a identidade ficar.
- [ ] Não testado: celular de verdade (iPhone e Android), toque real (segurar e arrastar o destaque foram feitos só por código), leitor de tela, navegador interno do WhatsApp, folha de compartilhamento real, teclado do celular aberto sobre a nova venda. Os prints do sistema foram tirados com o robô isolado do diagnóstico, porque o `navegador` da fábrica não consegue ligar o GitHub simulado antes de a página abrir.
