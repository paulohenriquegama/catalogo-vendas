# Plano de design para funções futuras

Escrito em 18/12/2026, ao fim da Etapa 6 da Fábrica de Design. Cores, fontes, espaços e medidas estão no `DESIGN.md`. Aqui ficam as decisões de uso, sem repetir valores. O que o produto precisa fazer está no `PRODUCT.md`.

Regra de ouro: **função nova entra num padrão que já existe**. Se não couber, a tela é mostrada ao Paulo antes de ser construída, e o componente novo entra no `DESIGN.md` antes do uso.

## Padrões de tela

| Padrão | Para que serve | Tela que já usa | Partes obrigatórias |
|---|---|---|---|
| Vitrine | Mostrar o que há de melhor hoje e levar ao item | Início do catálogo (`#/`) | Topo da casa com busca, destaque do dia com "Quero este" visível sem rolar, estantes por marca |
| Lista de cartões | Percorrer muitos itens, filtrar e achar | `#/livros`, `#/produtos` | Topo das páginas internas, faixa da marca, filtros, grade de cartões de item, estado vazio e estado de erro |
| Página de item | Decidir e chamar o Paulo | `#/livros/<id>`, `#/produtos/<id>` | Palco com foto inteira, título e preço com nome, cartão de informações, barra de compra, ferramentas do vendedor só para ele |
| Painel do dia | Dizer ao Paulo o que fazer hoje | Aba Hoje (`#/admin`) | Cartões empilhados (um por assunto), o mais urgente primeiro, cada cartão com uma ação e os quatro estados (carregando, sem internet, vazio, em dia) |
| Lista e ficha | Achar uma pessoa ou coisa e ver o histórico dela | Fiado e ficha do cliente (`#/admin/fiado`, `#/admin/cliente/<id>`) | Lista com linha de resumo e selo de situação, ficha com números no alto, ações em ordem de uso, histórico que não apaga |
| Fila de ações | Percorrer itens e executar a mesma ação em cada um | Aba Divulgar (`#/admin/divulgar`) | Uma linha por item, botões de ação do lado, resultado visível (arte pronta, enviado) |
| Formulário em janela | Criar ou mudar um registro sem sair da tela | Nova venda, pagamento, editar cliente, configurações | Janela com título, rodapé colado com erro, total e botão principal, aviso de descarte, Voltar do celular fecha só a janela |
| Estado da tela | Dizer a verdade quando não há dado | Todas | Frase que diz o que houve e o que fazer, botão "Tentar de novo". Nunca "0 itens" nem "não encontrado" sem saber |

## Componentes disponíveis

Os valores de cada um estão no `DESIGN.md`, na seção "Components". A coluna "Onde" é só para achar o código.

| Componente (seção do `DESIGN.md`) | Quando usar | Quando não usar | Onde está no código |
|---|---|---|---|
| Botão "Quero este" | Única ação de compra do cliente | No sistema do Paulo | `views/detail.js`, `views/stories.js` |
| Botão secundário | Ação ao lado da principal ("Detalhes", "Ver", "Cobrar") | Como ação principal da tela | `components.css`, `system.css` |
| Botão principal do sistema | A ação que conclui o formulário ou a tela | Mais de um por tela | `system.css`, `fiado/forms.js` |
| Filtros | Escolher entre poucas opções (categoria, período) | Mais de uns 8 valores: use campo de busca | `views/list.js` |
| Destaques do dia | Só no início do catálogo | Em qualquer outra tela: é a assinatura da casa e não deve se repetir | `views/stories.js`, `views/home.js` |
| Preço com nome | Todo preço mostrado ao cliente ou na legenda | Valores do fiado (lá o preço é um valor único em centavos) | `util.js` (`priceHTML`, `priceText`) |
| Estante | Início do catálogo, uma por marca | Dentro do sistema | `views/home.js` |
| Cartão do disparo | Tela Hoje: o que divulgar hoje | Para outro tipo de divulgação | `system/today.js` |
| Cartão do fiado | Tela Hoje: dois números e quem cobrar | Para dinheiro que não seja fiado | `system/today.js` |
| Campos | Todo campo de formulário | Campos sem rótulo visível | `components.css`, `fiado/forms.js` |
| Barra de abas e botão "Vender" | Navegação do sistema (5 posições) | Mais de 5 posições | `system/nav.js` |
| Topo das páginas internas | Toda página interna do catálogo | Dentro do sistema | `views/page.js` |
| Faixa da marca | Alto de uma lista do catálogo | Página de item | `views/page.js`, `pages.css` |
| Cartão de item | Qualquer item mostrado em grade | Linha de cliente ou outra pessoa | `views/list.js`, `pages.css` |
| Página do item, Barra de compra, Cartão de informações | Detalhe de um livro ou produto | Outro tipo de registro | `views/detail.js` |
| Faixa do vendedor, Ferramentas do vendedor | Só para o Paulo, no catálogo | Nunca para o cliente | `seller.js`, `views/detail.js` |
| Estado da tela | Falta de dado, erro, sem internet, item que saiu | Mensagem de sucesso (use o aviso rápido) | `views/page.js` (`stateBlock`) |
| Janela, Rodapé da janela, Aviso de descarte | Formulário curto ou médio sobre a tela | Leitura longa (use página) | `admin/editor.js`, `backguard.js` |
| Selo de situação | Estado de uma coisa: vencido, pago, em aberto, cancelado | Enfeite ou categoria | `system.css`, `fiado/views.js` |
| Linha de cliente, Ficha do cliente | Pessoa com valor e histórico | Itens (ver "Componentes que as funções previstas vão pedir") | `fiado/views.js` |
| Ícones | Sempre | Ícone sozinho, sem texto, em ação importante | `system/nav.js` |

## Navegação

**Catálogo público.** Duas portas (Livros e Produtos) e o nome da casa que volta ao início. Função nova para o cliente não ganha menu: entra dentro da página do item, na estante ou no rodapé. Mais de duas áreas de venda pedem rever o topo (a troca "Livros | Produtos" é de duas metades).

**Sistema do Paulo.** A barra de abas tem 5 posições (Hoje, Fiado, Vender, Catálogo, Divulgar) e **não aguenta uma sexta**: no celular de 360 px, cinco posições dividem a largura e sobra pouco para cada rótulo. Regras:

1. Função nova nasce como **cartão na tela Hoje**, que leva a uma tela dentro da aba mais próxima (por exemplo, estoque dentro de Catálogo, resumo de vendas dentro de Hoje).
2. Só ganha aba própria se trocar uma das cinco. Quem decide é o Paulo, com a tela mostrada antes.
3. Toda tela nova mostra onde a pessoa está (aba ativa) e como voltar, inclusive pelo botão do celular.
4. Telas largas (a partir de 1024 px) ganham a barra em coluna lateral; a lista de seis ou mais itens cabe ali, mas a regra do celular manda.

## Funções previstas pelo Paulo

Respondido em 18/12/2026. O Paulo ainda não sabe se alguma novidade será usada pelo cliente; por isso o plano trata tudo como **sistema do Paulo** e marca onde o cliente entraria.

| Função | Parte | Padrão de tela | Componentes novos | Dúvidas |
|---|---|---|---|---|
| Disparo diário programado (Status e grupos) | Sistema | Painel do dia (cartão do disparo, já existe) + Fila de ações (Divulgar) + Formulário em janela para a agenda | Agenda do disparo (itens, horário, destinos); estado do envio por item (agendado, enviado, não enviou) com Selo de situação | Viabilidade técnica (ver abaixo). O Paulo quer automático de verdade |
| Controle de estoque | Sistema | Lista e ficha: lista de itens com estoque, filtros "Acabando" e "Sem estoque", ficha do item com ajuste | Linha de item (como a de cliente, com foto pequena e quantidade); ajuste de quantidade com botões de 44 px | O estoque já existe na planilha e baixa sozinho na venda fiado. Venda à vista baixa? Qual número é "acabando"? |
| Reservas e pedidos | Sistema (cliente talvez depois) | Lista e ficha, mais um selo "Reservado" no item | Linha de reserva (item, quem separou, até quando); selo "Reservado" no cartão de item | Reserva tira do estoque disponível? Prazo para expirar? Se o cliente puder pedir, entra em "Fora do escopo" hoje (carrinho e conta de cliente) |
| Resumo de vendas | Sistema | Painel do dia (cartão com números) + tela de detalhe | Cartão de resumo (números grandes por período e por marca); seletor de período (usa Filtros) | Hoje só a venda fiado é registrada. Para somar tudo, é preciso registrar também a venda à vista. Gráfico só se os números sozinhos não bastarem (usar a skill `dataviz`) |
| Plataforma de cursos do Cristão Integral | Outro projeto | Não entra neste catálogo | Nenhum aqui | Ver "Fora deste plano" |

### Disparo diário: onde a viabilidade está

Pesquisa curta de 18/12/2026, **preliminar e não conclusiva**:

- O site é estático e não roda nada sozinho. Para disparar sem o Paulo tocar, algo precisaria rodar fora dele, em um horário (um serviço agendado). Isso muda a regra "sem servidor" do `CLAUDE.md` e precisa de decisão do Paulo.
- A documentação oficial do WhatsApp Business tem uma API de grupos (para contas comerciais oficiais, grupos só por convite), e a própria documentação da Meta lista o limite de 8 participantes por grupo (conferido de novo em 20/12/2026; antes só havia relato de comunidade). Não achei nada oficial sobre postar no Status por API.
- O WhatsApp diz em sua ajuda que o uso de aplicativos não oficiais e de mensagens automáticas viola os Termos de Serviço e pode suspender ou banir o número.
- Fontes: [Groups API (Meta)](https://developers.facebook.com/documentation/business-messaging/whatsapp/groups/), [uso responsável do WhatsApp](https://faq.whatsapp.com/361005896189245/), [diretrizes de mensagens](https://www.whatsapp.com/legal/messaging-guidelines?lang=en), [relato de comunidade sobre o limite de 8 pessoas](https://developers.facebook.com/community/threads/1084199161066371/).

**O que isso pede do desenho.** A tela é feita em três degraus, e cada degrau só aparece quando existe de verdade (o selo "Disparo automático em estudo" só muda aí):

1. **Fila do dia (já existe):** a arte e a legenda prontas, um toque para postar.
2. **Aviso no horário:** o celular avisa e abre a tela com a arte pronta. Sem risco para o número.
3. **Automático:** só se uma pesquisa de verdade (a fazer, fora da Fábrica) mostrar um caminho que não arrisque o número do Paulo. A tela precisa dizer, sem rodeio, o que foi enviado, o que falhou e como postar na mão.

### Componentes que as funções previstas vão pedir

Nenhum ainda está no `DESIGN.md`. **Cada um entra lá antes de ser usado.**

| Componente | Para qual função | Parte do `DESIGN.md` que ele deve herdar |
|---|---|---|
| Agenda do disparo | Disparo | Campos, Janela, Botão principal do sistema |
| Estado do envio | Disparo | Selo de situação |
| Linha de item | Estoque, reservas | Linha de cliente, Cartão de item (foto inteira sobre o tapete) |
| Ajuste de quantidade | Estoque | Campos, área de toque de 44 px |
| Cartão de resumo | Resumo de vendas | Cartão do fiado (dois números lado a lado) |
| Seletor de período | Resumo de vendas | Filtros |
| Selo "Reservado" no cartão de item | Reservas | Selo de situação |

## Dados e privacidade nas funções novas

- Tudo o que tiver **nome de cliente** (reservas, pedidos, vendas à vista com comprador) fica no repositório privado, como o fiado. Nunca no repositório público, no endereço, no título da aba nem no histórico de alterações.
- Valores em centavos, datas em dd/mm/aaaa, nada é apagado (cancela e mantém o registro).
- Uma informação tem uma só fonte: o estoque mora no cadastro, não dentro de foto nem de texto copiado.

## Fora deste plano

- **Plataforma de cursos do Cristão Integral** (teologia, educação cristã clássica e aconselhamento bíblico). O Paulo ainda não idealizou e quer começar em futuro próximo. É um produto à parte: precisa de conta de aluno, aulas, cursos e talvez pagamento, o que hoje está em "Fora do escopo" do `PRODUCT.md`. Recomendação: rodar a Fábrica de Design **do zero** (modo criar), usando como ponto de partida só a identidade da marca Cristão Integral que já está no `DESIGN.md` (cores, logo, fontes). Não encaixar dentro deste catálogo.
- Pagamento no site, carrinho, conta de cliente, mais de um vendedor, juros no fiado, cobrança automática, envio para outras cidades (já em `PRODUCT.md`).

## Conferência para cada função nova

- [ ] Usa um padrão de tela existente, ou o motivo do novo está escrito.
- [ ] Só usa valores do `DESIGN.md`.
- [ ] Componente novo foi registrado no `DESIGN.md` antes do uso.
- [ ] Tem os estados vazio, carregando, erro e sem internet.
- [ ] Nada digitado se perde ao fechar, voltar ou errar.
- [ ] Ação sem volta pede confirmação e diz o que será apagado.
- [ ] Funciona em 360 px, com uma mão e só com o teclado.
- [ ] Aguenta nome longo, lista vazia e número enorme.
- [ ] Textos em português claro, sem nada inventado.
- [ ] Testada com dados fictícios.
- [ ] Mantém o botão Voltar do celular fechando só a janela, e o endereço das telas antigas continua abrindo.
- [ ] Preço sempre com nome ("no Pix", "no cartão"); nada chamado de promoção sem ser.
- [ ] Nada se mexe sozinho além do destaque do início, e tudo para com "reduzir movimento".
- [ ] Não cria sexta aba; se precisar, o Paulo decide qual sai.
- [ ] Dado de pessoa vai para o repositório privado e não aparece em endereço, título ou histórico público.
- [ ] Foi medido (contraste, toque, estouro lateral) com `conferir-design` e o detector, e o relatório diz o que não foi testado (celular real, leitor de tela).
