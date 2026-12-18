# Fábrica de Design: Catálogo de Vendas

## Onde estamos

- **Etapa:** 7, Lições, **feita em 18/12/2026**. Todas as etapas da Fábrica estão concluídas (nada commitado, exceto a Etapa 3 no commit `678599d`). O teste no celular continua pendente.
- **Próximo passo:** o Paulo testar no celular dele (lista no fim da seção da Etapa 5) e decidir as pendências de conteúdo e de regra. Depois, quando ele pedir, commit das Etapas 4 a 7.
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

## Etapa 4: demais telas (18/12/2026)

Prints em `.fabrica/prints/` (prefixo `e4-`). Tudo no ramo, sem commit. Componentes novos entraram no `DESIGN.md` antes do uso (de "Topo das páginas internas" até "Ficha do cliente").

**Lista e detalhe do catálogo** (`list.js`, `detail.js`, `page.js`, `pages.css`):
- Topo da casa com troca Livros | Produtos, faixa da marca, cartão de item com foto inteira sobre "tapete" (as fotos de formatos diferentes convivem, M4), selo "Novo" some, "Oferta" e "Destaque" saem do cartão (L1, L3).
- Barra de compra fixa no celular: "Quero este" aparece sem rolar em 360x740 (M1). Em tela larga vira cartão na coluna.
- G5: sem internet e sem cópia, lista e item dizem "Não foi possível abrir" com "Tentar de novo", nunca "0 itens" nem "Item não encontrado". Esqueleto de carregamento nas páginas internas. Item inexistente tem texto próprio.
- M7: o "← Livros" volta para a lista que a pessoa estava vendo (busca e categoria guardadas). O selo flutuante do vendedor virou uma faixa no alto, que não cobre nada (G4). Ela leva ao Sistema (o botão "Sistema" saiu do início do catálogo e foi para a faixa).
- Ferramentas do vendedor numa caixa recolhível, com "Postar no Status" como ação principal (M5). Item sem descrição mostra um convite ao vendedor (M3), nada para o cliente.

**Fiado e ficha do cliente** (`views.js`, `export.js`, `system.css`):
- G2: a ficha separa "Já venceu" (vermelho) de "A vencer" (com a data), e a mensagem de cobrança cita só o vencido, com o que ainda está no prazo à parte. Conferido com o cliente de teste: R$ 70,00 vencidos e R$ 90,00 a vencer.
- M5: ações em ordem de uso (pagar, vender, cobrar, editar); "Cancelar" virou texto vermelho pequeno; Exportar e Configurações foram para "Mais opções" no fim do painel.
- L5: telefone formatado. L7: criação do PIN pede repetição e explica a chave do GitHub.

**Janelas e formulários** (`editor.js`, `backguard.js`, `forms.js`, `components.css`):
- G3: com algo digitado, ✕, Esc e o Voltar do celular perguntam "Descartar o que você digitou?". Sem digitar, fecha direto. O Voltar fecha só a janela e não sai da tela de trás (testado nova venda e pagamento; valor digitado volta intacto depois de "Continuar editando"). Vale também para a janela da arte.
- M6: título e rodapé colados, com total e "Salvar venda" sempre à vista; data foi para depois dos itens. Campos com rótulo acima, 48 px, erro no rodapé.

**Arte de compartilhar** (`art.js`): preço com nome ("R$ 120,00 no Pix" e "ou R$ 135,00 no cartão"), sem "de/por" riscado. Conferido em Status e Grupo com o P002. A foto cede cerca de 100 px nos itens com dois preços, para o texto caber.

Medido nesta conversa (navegador isolado, sem internet externa, GitHub simulado, clientes inventados): sem rolagem lateral em 360, 768 e 1280 px; nenhum erro no console; roteiro curto (salvar venda, salvar sem internet e ficar na fila) passou; sem estouro lateral nas janelas; `conferir-design` com 60 pares e 0 pontos a ver. O detector da Impeccable só avisou de sombras, 2 cores de véu e tamanhos de letra (corrigidos os de 14 e 22 px).

**Não testado:** celular de verdade, teclado aberto sobre os formulários, botão Voltar físico do Android e gesto do iPhone (testado só por `history.back()`), leitor de tela, folha de compartilhamento real, data em formato brasileiro (o robô usa o formato americano), o Hoje/Divulgar do sistema com a faixa nova (só conferi que a faixa some lá).

## Etapa 5: revisar e provar (18/12/2026)

Prints em `.fabrica/prints/` (prefixo `e5-`: `e5-<tela>-<largura>.png` das 10 telas em 360, 768 e 1280 px; `e5-c-*` dos cliques; `e5-x-*` dos dados extremos). Tudo no ramo, sem commit. Navegador isolado e sem internet, GitHub simulado, clientes inventados; nenhum dado real do fiado foi lido.

**Como foi feita:** detector da Impeccable, `conferir-design`, auditoria automática de todas as telas (alvo de toque, nome acessível, imagem sem texto alternativo, id repetido, título principal, estouro lateral), foco do teclado (Tab, 6 telas), clique em tudo (menus, busca, filtros, voltar, fechar, formulários, nova venda, pagamento, cancelar, cobrança, configurações, PIN, arte, foto ampliada, sem internet), dados extremos (nome sem espaços, 1.234.567,89, `<script>`, emoji, sem foto, 12 categorias) e textos. Segunda opinião do Gemini (`gemini-4-neon-high`, só leitura, `diff` do que estava sem commit): 15 apontamentos na rodada 1, cada um conferido no código ou no navegador antes de entrar aqui. Esta revisão foi feita numa conversa só, sem agentes extras.

**Corrigido na rodada 1 (provado no navegador depois):**
- Foco do teclado invisível no seletor Livros | Produtos e na foto do item (anel da cor do fundo, razão 1:1 e 1,2:1), e na foto ampliada. Anel branco em fundo escuro.
- Barra de compra do celular cobria o botão "Falar com o Paulo" no fim da página do item (o espaço estava no lugar errado). Agora há folga no fim da página.
- Filtros (chips) com 40 px de altura de toque, agora 44 px (também no `DESIGN.md`).
- Janela de formulário perdia o que foi digitado quando o navegador a fechava por conta própria (Esc ou Voltar duas vezes seguidas): agora reabre e pergunta. O foco volta ao campo depois de "Continuar editando". A chave digitada na primeira tela não gera mais o falso "Descartar?". Mesma limpeza na janela da arte.
- Foto ampliada: o Voltar do celular saía da página do item. Agora fecha só a foto, como as outras janelas.
- Erro de programa ao tocar em "Produtos" no esqueleto de carregamento, antes de o catálogo chegar. Agora mostra o esqueleto da tela pedida.
- Nome de produto sem espaços (código de modelo) alargava a página do item além da tela. Quebra de linha onde precisa.
- "Esqueci o PIN": a mensagem de erro aparecia dentro do formulário de entrada, acima. Agora aparece junto do próprio formulário.
- Cobrança e ficha do cliente: com várias datas a vencer, o texto dizia "que vence em <data mais próxima>" para o total. Agora diz "o primeiro vence em" (nenhum valor mudou).
- Aviso "alteração aguardando envio" perdeu o destaque no polimento (a classe existia sem estilo). Voltou a destacar em vermelho.
- Aviso rápido (toast) ficava por cima da barra de abas e do botão Vender no sistema.
- `DESIGN.md` dizia que tocar fora da janela também pergunta; na verdade não faz nada (mais seguro). Texto corrigido.

**Descartado depois de conferir:** nada do Gemini foi descartado por inteiro. Ajustes de gravidade: o do cache do service worker ficou em "plausível, baixa" (o site já busca na rede primeiro); o do `hashchange` com janela aberta ficou em "raro".

**O que o Gemini não viu e foi achado nos testes:** o aviso rápido por cima da barra de abas do sistema, o estouro da página do item com nome sem espaços, e o erro de programa de verdade no esqueleto (o Gemini viu a causa, a prova veio do navegador).

**Rodada 2 (Gemini de novo, `diff`, só as correções):** 9 apontamentos, nenhum alto. Corrigidos 8, todos pequenos: janela que fecha sozinha sem mudar o endereço (bloqueio por inatividade de 15 minutos) deixava uma entrada sobrando no histórico, na janela, na foto ampliada e na arte; foto ampliada podia abrir duas vezes; esqueleto deixava a rolagem antiga e, em endereço desconhecido, a tela em branco; sair da gestão enquanto ela carregava podia desenhá-la por cima do catálogo; a chave digitada na tela de chave ainda gerava o falso "Descartar?" se fechasse durante o carregamento; erro de programa se a pessoa saísse da tela do PIN enquanto ele conferia a chave; foco voltava ao ✕ quando a janela era reaberta; o aviso rápido da página do item não somava a área segura do iPhone. O que sobrou virou pendência (abaixo). O alerta "a pasta mudou" que o script mostrou na rodada 2 foi por edições minhas durante a execução (`share.js` e este arquivo); o Gemini não tocou em nenhum arquivo (`ARQUIVOS_TOCADOS_PELO_GEMINI: 0`).

**Gemini:** modelo `gemini-4-neon-high` (esforço high) nas duas rodadas, modos `diff` (alvo `uncommitted`), sem `--web`. Cota semanal restante: 23% antes, 21% depois da rodada 1, 20% depois da rodada 2 (renova em 20/12/2026 às 01:57 UTC). Limite de 5 horas: 88%, 83% e 79%. Tokens: rodada 1, 167 mil de entrada e 45 mil de saída; rodada 2, 151 mil e 43 mil.

**Lista do que não podia se perder (conferida):** caminho item, "Quero este" e WhatsApp com mensagem pronta e preço com nome (ok); cada marca com cor e letra próprias (ok); artes de Status e Grupo legíveis com preço em destaque (ok, vistas no navegador); busca sem acento ("coracao" acha 3 livros) e filtros guardados no endereço (ok, inclusive ao voltar do item); fiado com contas em centavos, histórico que não apaga (cancelar mantém o registro), fila sem internet e vencidos no topo (ok); textos de erro em português claro (ok); nenhuma tela estoura em 360, 768 e 1280 px (ok); detector da Impeccable sem achado novo.

## Etapa 6: plano para o futuro (18/12/2026)

Escrito `PLANO-DESIGN-FUTURO.md`: 8 padrões de tela, componentes disponíveis (apontando para as seções do `DESIGN.md`, sem repetir valores), navegação (a barra do sistema aguenta 5 abas; função nova nasce como cartão em Hoje), funções previstas, componentes novos que elas vão pedir (nenhum está no `DESIGN.md` ainda) e lista de conferência de 16 itens. Perguntas ao Paulo respondidas em 18/12/2026 (ver Decisões). Nada foi inventado: o roteiro de funções é o que ele marcou.

Pesquisa curta de viabilidade do disparo (preliminar): sem servidor o site não dispara sozinho; a API de grupos do WhatsApp Business existe só para contas comerciais oficiais e não achei nada oficial sobre Status; a ajuda do WhatsApp diz que automação e aplicativos não oficiais violam os Termos e podem banir o número. O desenho prevê três degraus (fila do dia, aviso no horário, automático), e o selo "em estudo" só muda quando o degrau existir.

**Não testado:** nada do plano foi construído nem visto em tela. A pesquisa do disparo foi só de busca na web, sem teste. Nenhum código do `site/` foi alterado nesta etapa.

## Etapa 7: lições (18/12/2026)

Material fraco: nas Etapas 3 a 5 o Paulo aprovou sem pedir correção de visual; as únicas falas dele sobre gosto são três decisões de 18/12. Foram propostas 3 regras, cada uma com a origem, e o Paulo disse "sim" às três. Gravadas em `~/.claude/skills/fabrica-design/gosto-do-paulo.md`:
- Visual: não gosta de visual simplista ou simplório; quer equilibrado, com movimento e vida e algo interessante logo ao abrir (origem: "simplista, simplório", ao começar o redesenho).
- Visual: num redesenho, logos e cores de marcas que já existem ficam, se o conjunto ficar harmônico; fontes podem mudar (origem: resposta sobre a identidade das duas marcas; pode ser específica deste projeto).
- Forma de trabalhar: na revisão final aceita segunda opinião de outra IA, só leitura, com cada apontamento conferido (origem: autorização do Gemini na Etapa 5; só uma ocorrência, a mais fraca).

**Deixado de fora de propósito:** a escolha da Direção 2 (foi a recomendação da fábrica, não prova de gosto); Cormorant Garamond e Inter (proposta da fábrica, aprovada junto com a tela); preço com nome "no Pix" e "no cartão", destaques do dia e disparo sem arriscar o número (regras deste projeto, ficam no `DESIGN.md` e no plano). Nenhum código do `site/` foi alterado.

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
| 18/12/2026 | Etapa 4: faixa do vendedor no alto (não mais selo flutuante) e botão "Sistema" movido do início para ela; selo "Novo" só aparece em seminovo e usado | Fábrica; aprovado junto com a Etapa 4 |
| 18/12/2026 | Etapa 4 aprovada (lista, detalhe, fiado, cliente, formulários, arte de compartilhar, estados de erro) | Paulo |
| 18/12/2026 | Etapa 5 com segunda opinião do Gemini, modelo `gemini-4-neon-high`, só leitura | Paulo |
| 18/12/2026 | Etapa 5: `CACHE_VERSION` do `sw.js` ficou em v9 (o site busca na rede primeiro; sem arquivo novo na lista de pré-cache) | Fábrica |
| 18/12/2026 | Tocar fora de uma janela de formulário não fecha nada (mais seguro); `DESIGN.md` corrigido | Fábrica |
| 18/12/2026 | Entra no plano: disparo diário programado de produtos no Status e em grupos do WhatsApp (viabilidade a pesquisar) | Paulo |
| 18/12/2026 | Funções previstas: controle de estoque, reservas e pedidos, resumo de vendas, além do disparo diário. Disparo: o Paulo quer automático de verdade (a pesquisar, sem arriscar o número) | Paulo |
| 18/12/2026 | Se o cliente vai usar alguma função nova: ainda não sabe. O plano trata tudo como sistema do Paulo e marca onde o cliente entraria | Paulo |
| 18/12/2026 | Plataforma de cursos do Cristão Integral (teologia, educação cristã clássica, aconselhamento bíblico): projeto futuro, à parte deste catálogo. Rodar a Fábrica do zero quando começar | Paulo e fábrica |
| 18/12/2026 | Barra de abas do sistema com 5 posições no máximo; função nova entra como cartão em Hoje | Fábrica (a confirmar com o Paulo) |
| 18/12/2026 | Etapa 7: aprovou gravar as 3 regras de gosto propostas em `gosto-do-paulo.md` (2 em Visual, 1 em Forma de trabalhar) | Paulo |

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
- [x] Etapa 4: lista, detalhe, fiado, cliente, formulários (G3), arte de compartilhar e estados de erro (G5), construídos em 18/12/2026. Aprovada pelo Paulo em 18/12/2026. Falta testar no celular.
- [ ] Preço na foto: P008 a P012 e L014/L015 têm preço dentro da imagem (M4). O cartão e a página mostram o preço certo, mas a foto continua com o antigo.
- [ ] Escolher se "Voltar ao início" e o rodapé de contato nas páginas internas ficam assim.
- [ ] Disparo programado: pesquisa curta feita em 18/12/2026 (preliminar, ver Etapa 6). Falta a pesquisa de verdade e a decisão do Paulo sobre rodar algo fora do site estático e o risco ao número.
- [ ] Trocar "Envio rápido para todo o Brasil" nas fotos P008 a P012 (conteúdo, não tela).
- [ ] Decidir se o endereço residencial completo e o CEP continuam públicos no site (`site/data/config.csv`). Já constava como decisão pendente no `STATUS.md`.
- [ ] Paulo testar no celular dele, com dados fictícios: nova venda com o teclado aberto, botão Voltar e compartilhamento.
- [ ] Conseguir o logo da Tech The em vetor, se a identidade ficar.
- [ ] Não testado: celular de verdade (iPhone e Android), toque real (segurar e arrastar o destaque foram feitos só por código), leitor de tela, navegador interno do WhatsApp, folha de compartilhamento real, teclado do celular aberto sobre a nova venda. Os prints do sistema foram tirados com o robô isolado do diagnóstico, porque o `navegador` da fábrica não consegue ligar o GitHub simulado antes de a página abrir.
- [x] Etapa 5: revisar e provar, duas rodadas, em 18/12/2026 (relatório acima).
- [ ] Etapa 5, pendência (Gemini, plausível, baixa): o pré-cache do `sw.js` só guarda `index.html` e ícones. Quem abre o site com internet e fica sem ela antes de abrir outra tela pode ver o site em branco até voltar a rede. Já era assim antes. Solução: listar CSS, JS e fontes no pré-cache (cuidado: um 404 numa linha derruba a instalação).
- [ ] Etapa 5, pendência: janela "Configurações do fiado" tem dois formulários (configurações e trocar PIN) e salvar um fecha a janela e descarta o que foi digitado no outro, sem aviso. O botão Salvar fica fixo no meio da janela.
- [ ] Etapa 5, pendência (rara): fechar uma janela e abrir outra no mesmo instante, antes de o navegador processar o Voltar da primeira, pode fechar a nova sozinha. Pelo toque não deve acontecer.
- [ ] Etapa 5, pendência (testar em iPhone e Firefox): onde o Voltar passa por `popstate`, a entrada recolocada no histórico não vem de um toque e o navegador pode pulá-la num segundo Voltar seguido. No Chrome (CloseWatcher) o caso está coberto.
- [ ] Etapa 5, limpeza (sem efeito para quem usa): CSS e código sem uso (`.fiado-busca`, `.fld`, `.fiado-itens`, `.vt-system`, `areaHeader` em `layout.js`, `ratio-stage-*`). Não há testes automatizados; `quandoVence`, `textoCobranca`, `formatarTelefone` e `backGuard` seriam os primeiros candidatos (`node --test`, sem dependências).
- [ ] Etapa 5, leves: link "Ver no mapa" tem 20 px de altura (está no meio de uma frase); foto ampliada não prende o Tab dentro dela; o título do destaque tem link de 42 px (o botão "Detalhes" faz o mesmo); números do Cormorant em estilo antigo ("Item 10" parece "ıo") em títulos de livros, é gosto do Paulo; anel de foco branco dos botões do destaque sobre foto branca não foi medido.
- [ ] Etapa 5, conteúdo e decisões do Paulo: o fiado sugere o preço do Pix (preço menor) ao vender fiado; a prévia do link no WhatsApp é a mesma para todos os itens (o site usa endereço com `#`, e só a tag do início existe), então quem recebe o link do item vê o cartão genérico; o rodapé diz "Pix ou dinheiro" e "Entrega somente em mãos" (planilha), enquanto algumas fotos falam de cartão e envio.
- [ ] Etapa 5, aceitos do detector da Impeccable (não são erro): fundo creme da casa, Inter, véus e sombras pretas translúcidas, raio de 6 px e ✕ de 1,2 rem da foto ampliada, e a faixa vermelha à esquerda da linha de cliente vencido (junto da palavra "vencido").
- [ ] Etapa 5, não testado: celular de verdade (iPhone e Android), toque real, botão Voltar físico, teclado aberto sobre os formulários, leitor de tela, navegador interno do WhatsApp, folha de compartilhamento real, data em formato brasileiro, e o robô usou o Chrome sem cookies com GitHub simulado (o `navegador` da fábrica não injeta o simulado antes da página abrir).
- [x] Etapa 6: plano de design para o futuro escrito em 18/12/2026.
- [ ] Etapa 6, a confirmar com o Paulo: a regra de 5 abas e a ideia de estoque dentro de Catálogo e resumo dentro de Hoje; se venda à vista passa a ser registrada (necessário para o resumo de vendas); se reserva tira do estoque disponível e quanto tempo dura; qual número é "acabando".
- [x] Etapa 7: Lições feita em 18/12/2026; 3 regras gravadas em `gosto-do-paulo.md` com o "sim" do Paulo.
