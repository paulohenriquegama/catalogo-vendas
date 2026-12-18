---
name: "Catálogo de Vendas do Paulo"
description: "Hoje no catálogo: a vitrine diária do Paulo, com livros, produtos e fiado num só lugar."
colors:
  paper: "#F6F4F0"
  surface: "#FFFFFF"
  ink: "#2A2623"
  muted: "#6A645E"
  line: "#E2DED8"
  ci-green: "#1A3C34"
  ci-on-green: "#F3F0E6"
  ci-gold: "#B08840"
  ci-gold-deep: "#8A6A2C"
  ci-gold-light: "#C99F5E"
  ci-cream: "#FBF8F1"
  tt-orange: "#CC3608"
  tt-ember: "#FF8A4C"
  tt-yellow: "#FFC72F"
  tt-night: "#1C1410"
  tt-sand: "#E6D5C8"
  tt-cream: "#FFF8F2"
  danger: "#A32A1E"
  danger-soft: "#FBEAE7"
  ok: "#1F6B4F"
  ok-soft: "#E5F2EC"
  on-dark: "#FFFFFF"
typography:
  display:
    fontFamily: "Cormorant Garamond, Georgia, serif"
    fontSize: "2rem"
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: "-0.01em"
  headline:
    fontFamily: "Cormorant Garamond, Georgia, serif"
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "-0.01em"
  book-title:
    fontFamily: "Cormorant Garamond, Georgia, serif"
    fontSize: "1.3125rem"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "0em"
  title:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "-0.005em"
  price:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-0.02em"
    fontFeature: "\"tnum\" 1"
  body:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "0em"
  small:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: 1.45
    letterSpacing: "0.01em"
  card-title:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "-0.005em"
  product-heading:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.01em"
  price-compact:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.02em"
    fontFeature: "\"tnum\" 1"
  label:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "0.6875rem"
    fontWeight: 700
    lineHeight: 1.4
    letterSpacing: "0.08em"
rounded:
  cover: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "20px"
  pill: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
  xxl: "32px"
components:
  button-want-tt:
    backgroundColor: "{colors.tt-orange}"
    textColor: "{colors.on-dark}"
    typography: "{typography.title}"
    rounded: "{rounded.md}"
    padding: "0 20px"
    height: "48px"
  button-want-ci:
    backgroundColor: "{colors.ci-green}"
    textColor: "{colors.on-dark}"
    typography: "{typography.title}"
    rounded: "{rounded.md}"
    padding: "0 20px"
    height: "48px"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "48px"
  button-primary-system:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.on-dark}"
    typography: "{typography.title}"
    rounded: "{rounded.md}"
    padding: "0 20px"
    height: "48px"
  chip-filter:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.small}"
    rounded: "{rounded.pill}"
    padding: "0 14px"
    height: "44px"
  chip-filter-active:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.on-dark}"
    typography: "{typography.small}"
    rounded: "{rounded.pill}"
    padding: "0 14px"
    height: "44px"
  story-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.xl}"
  story-stage-tt:
    backgroundColor: "{colors.tt-night}"
    textColor: "{colors.tt-sand}"
    height: "250px"
  story-stage-ci:
    backgroundColor: "{colors.ci-green}"
    textColor: "{colors.ci-on-green}"
    height: "250px"
  price-tt:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.tt-orange}"
    typography: "{typography.price}"
  price-ci:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ci-green}"
    typography: "{typography.price}"
  price-condition:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.muted}"
    typography: "{typography.small}"
  story-ring-label:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.small}"
    size: "62px"
  shelf-ci:
    backgroundColor: "{colors.ci-green}"
    textColor: "{colors.ci-on-green}"
    padding: "16px 0 16px 16px"
  shelf-ci-title:
    backgroundColor: "{colors.ci-green}"
    textColor: "{colors.ci-gold-light}"
    typography: "{typography.headline}"
  shelf-tt:
    backgroundColor: "{colors.tt-night}"
    textColor: "{colors.tt-cream}"
    padding: "16px 0 16px 16px"
  shelf-tt-title:
    backgroundColor: "{colors.tt-night}"
    textColor: "{colors.tt-yellow}"
    typography: "{typography.headline}"
  brand-label-ci:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ci-gold-deep}"
    typography: "{typography.label}"
  dispatch-card:
    backgroundColor: "{colors.tt-night}"
    textColor: "{colors.tt-sand}"
    rounded: "{rounded.lg}"
    padding: "14px"
  pill-scheduled:
    backgroundColor: "{colors.tt-yellow}"
    textColor: "{colors.tt-night}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "1px 8px"
  system-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "14px"
  money-overdue:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.danger}"
    typography: "{typography.price}"
  alert-overdue:
    backgroundColor: "{colors.danger-soft}"
    textColor: "{colors.danger}"
    rounded: "{rounded.md}"
    padding: "12px 14px"
  alert-ok:
    backgroundColor: "{colors.ok-soft}"
    textColor: "{colors.ok}"
    rounded: "{rounded.md}"
    padding: "12px 14px"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "0 14px"
    height: "48px"
  tab-bar:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.muted}"
    typography: "{typography.small}"
    height: "70px"
  tab-bar-active:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.small}"
  fab-sell:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.on-dark}"
    rounded: "{rounded.pill}"
    size: "56px"
  page-top:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.headline}"
    padding: "12px 16px 6px"
  switch-area:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.small}"
    rounded: "{rounded.pill}"
    height: "44px"
  switch-area-active:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.on-dark}"
    typography: "{typography.small}"
    rounded: "{rounded.pill}"
  area-band-ci:
    backgroundColor: "{colors.ci-green}"
    textColor: "{colors.ci-on-green}"
    padding: "16px"
  area-band-ci-title:
    backgroundColor: "{colors.ci-green}"
    textColor: "{colors.ci-gold-light}"
    typography: "{typography.headline}"
  area-band-tt:
    backgroundColor: "{colors.tt-night}"
    textColor: "{colors.tt-cream}"
    padding: "16px"
  area-band-tt-title:
    backgroundColor: "{colors.tt-night}"
    textColor: "{colors.tt-yellow}"
    typography: "{typography.headline}"
  item-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.card-title}"
    rounded: "{rounded.lg}"
  item-card-title-ci:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.book-title}"
  item-card-price-ci:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ci-green}"
    typography: "{typography.price-compact}"
  item-card-price-tt:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.tt-orange}"
    typography: "{typography.price-compact}"
  item-mat:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.muted}"
    typography: "{typography.small}"
  item-kicker-ci:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ci-gold-deep}"
    typography: "{typography.label}"
  item-kicker-tt:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.tt-orange}"
    typography: "{typography.label}"
  buy-bar:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.price}"
    height: "72px"
  info-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.lg}"
    padding: "4px 14px"
  info-card-label:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.muted}"
    typography: "{typography.label}"
  seller-strip:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.on-dark}"
    typography: "{typography.small}"
    height: "44px"
  seller-panel:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.lg}"
    padding: "12px 14px"
  state-block:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.muted}"
    typography: "{typography.body}"
  dialog:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.xl}"
  dialog-title:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.headline}"
  dialog-foot:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.title}"
  discard-confirm:
    backgroundColor: "{colors.danger-soft}"
    textColor: "{colors.danger}"
    typography: "{typography.title}"
    rounded: "{rounded.lg}"
    padding: "16px"
  pill-status-danger:
    backgroundColor: "{colors.danger-soft}"
    textColor: "{colors.danger}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "1px 8px"
  pill-status-ok:
    backgroundColor: "{colors.ok-soft}"
    textColor: "{colors.ok}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "1px 8px"
  pill-status-neutral:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.muted}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "1px 8px"
  money-due:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.price}"
  client-row:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.title}"
    rounded: "{rounded.lg}"
    padding: "12px 14px"
  history-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.lg}"
    padding: "14px"
  button-text-danger:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.danger}"
    typography: "{typography.small}"
    height: "44px"
  page:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
---

# Design System: Catálogo de Vendas do Paulo

Direção escolhida pelo Paulo em 18/12/2026 (Direção 2 da Parada A). A tela-chave (início do catálogo e tela Hoje do sistema) foi aprovada pelo Paulo na Parada B, em 18/12/2026, e os valores abaixo são os que estão no código. Os componentes das páginas internas, das janelas e do fiado (a partir de "Topo das páginas internas") entraram na Etapa 4, em 18/12/2026, e aguardam a revisão do Paulo. Componente novo entra aqui antes de ser usado. Quem usa, o que vende e o que não pode se perder está no `PRODUCT.md`.

## Overview

**Creative North Star: "Hoje no catálogo"**

O catálogo fala a língua que o cliente e o Paulo já usam todo dia: o Status do WhatsApp. Cada dia tem seus destaques. Eles passam sozinhos, um de cada vez, com a foto grande, o preço com o nome de cada condição e o botão "Quero este" sempre à vista. Logo abaixo, cada marca tem a sua estante. O cliente sente movimento ao abrir, mas nunca perde o que está lendo.

A base é a "casa" do Paulo: papel claro e tinta escura, neutros e calmos. As marcas entram com os itens. Um livro chega com o verde e o ouro do Cristão Integral; um produto chega com o preto e o laranja da Tech The. Assim as duas identidades convivem sem brigar, e o conjunto tem dono. Do lado do Paulo, o sistema abre na tela "Hoje": o que divulgar, quem cobrar e um botão "Vender" ao alcance do polegar.

O que esta direção recusa: cara de folheto de supermercado (preço gritando em todo canto), a vitrine genérica de grade igual de cartões, e o movimento que distrai (carrossel sem pausa, coisas pulando enquanto se lê).

**Key Characteristics:**
- Destaques do dia em formato de Status, com troca automática e pausa ao toque.
- Casa neutra; a cor da marca vem com o item.
- Preço sempre com nome: "no Pix" e "no cartão".
- Estantes por marca, deslizando na horizontal.
- Sistema com a tela "Hoje" e barra de abas embaixo, para uma mão só.

## Colors

Uma casa neutra de papel e tinta, e duas paletas de marca que só aparecem junto dos seus itens.

### Primary
- **Tinta da casa** (#2A2623): texto principal, botão principal do sistema, aba ativa, botão "Vender".
- **Papel da casa** (#F6F4F0): fundo de todas as telas.
- **Folha** (#FFFFFF): cartões, campos, barra de abas.

### Secondary
- **Verde Cristão Integral** (#1A3C34): fundo do palco e da estante dos livros, botão "Quero este" e preço dos livros.
- **Ouro claro** (#C99F5E): títulos sobre o verde.
- **Ouro escuro** (#8A6A2C): rótulos de livro sobre fundo claro e o anel dos destaques de livro.
- **Ouro da marca** (#B08840): só em áreas decorativas grandes. Não serve para texto nem para indicar estado sobre o papel (2,96:1).
- **Texto sobre o verde** (#F3F0E6).

### Tertiary
- **Laranja Tech The** (#CC3608): botão "Quero este" e preço dos produtos, anel dos destaques de produto.
- **Noite Tech The** (#1C1410): fundo do palco e da estante dos produtos, cartão do disparo.
- **Amarelo Tech The** (#FFC72F): títulos sobre a noite e o selo "Programado".
- **Brasa** (#FF8A4C): destaque de texto sobre a noite.
- **Areia** (#E6D5C8): texto corrido sobre a noite.

### Neutral
- **Cinza de apoio** (#6A645E): datas, autor, condição de preço, rótulos de aba.
- **Linha** (#E2DED8): divisórias e bordas de cartão.
- **Vencido** (#A32A1E) sobre **fundo de alerta** (#FBEAE7): só para dinheiro que já venceu e erros.
- **Em dia** (#1F6B4F) sobre **fundo de confirmação** (#E5F2EC): pagamento registrado e ações concluídas.

### Named Rules
**The Casa Neutra Rule.** A tela é da casa; a cor é do item. Laranja e verde nunca dividem o mesmo componente. Uma tela pode ter as duas marcas, cada uma no seu bloco.

**The Vencido é Vencido Rule.** O vermelho aparece só no valor que já venceu. O que ainda vai vencer fica em tinta, separado, com a data.

## Typography

**Fonte de título:** Cormorant Garamond (Georgia como reserva). É a voz da casa e dos livros: nome da casa, saudação, títulos de estante e títulos de livro.

**Fonte de texto:** Inter (system-ui como reserva). Faz todo o resto: título de produto, preço, botões, formulários e números do fiado.

São só duas famílias. Archivo e Source Sans 3 saem do site, o que também deixa menos arquivos para baixar. O caráter da Tech The fica no logo, nas cores e no peso dos preços.

### Hierarchy
- **Display** (Cormorant 600, 32px, 1.1, -0.01em): título de página do sistema ("Bom dia, Paulo") e título do livro na página do item.
- **Headline** (Cormorant 600, 24px, 1.15, -0.01em): nome da casa no topo e títulos das estantes.
- **Book title** (Cormorant 600, 21px, 1.15): título de livro no destaque e nos cartões.
- **Title** (Inter 600, 17px, 1.3): título de produto, títulos de cartão do sistema e texto de botão.
- **Price** (Inter 700, 24px, 1.1, -0.02em, algarismos de mesma largura): preço principal e valores do fiado.
- **Body** (Inter 400, 16px, 1.5): texto corrido, campos e descrições. No máximo 65 caracteres por linha.
- **Small** (Inter 400, 13px, 1.45, 0.01em): autor, datas, condição de preço, legenda dos destaques e rótulos de aba.
- **Label** (Inter 700, 11px, 1.4, 0.08em, maiúsculas): "no Pix", nome da marca acima do título, selos. Nunca abaixo de 11px.

### Named Rules
**The Preço com Nome Rule.** Todo preço diz o que é. O menor vem como "no Pix"; o maior, como "no cartão". Item com um só preço não leva rótulo. "Promoção" é outra coisa, só para preço que caiu para todos.

## Layout

Celular primeiro, a partir de 360px de largura.

- **Margens:** 16px nas laterais (lg). O cartão de destaque usa 12px (md) para ganhar largura.
- **Ritmo vertical:** múltiplos de 4px (xs 4, sm 8, md 12, lg 16, xl 24, xxl 32). Entre blocos da página, 24px.
- **Início do catálogo, de cima para baixo:** topo com o nome da casa e a busca, fila de destaques em bolinhas (62px), destaque do dia (palco de 180 a 250px, conforme a altura da tela, mais o corpo com preço e botões), estante do Cristão Integral e estante da Tech The.
- **Regra de dobra:** a 360x640 o botão "Quero este" do destaque precisa aparecer sem rolar. Se não couber, o palco diminui, nunca o botão.
- **Estantes:** rolagem horizontal; capas de 80x120px com 10px entre elas. A última capa aparece cortada, para mostrar que há mais.
- **Sistema:** barra de abas fixa embaixo (70px, mais a margem segura do iPhone) com Hoje, Fiado, Vender (botão central de 56px), Catálogo e Divulgar. O conteúdo deixa 78px livres no fim para não ficar sob a barra.
- **Telas largas (aprovadas):** de 768px em diante, o destaque fica numa coluna de 360px à esquerda e as duas estantes empilhadas à direita, com largura máxima de 1180px; de 1100px em diante, a coluna do destaque cresce para 420px e o palco para 300px. A busca vira um campo aberto no topo. No sistema, de 900px em diante, o cartão do disparo e o do fiado ficam lado a lado; de 1024px em diante, a barra de abas vira uma coluna lateral de 96px.

## Elevation & Depth

Quase plano. A profundidade vem do contraste entre papel e folha e de sombras macias em poucos lugares.

**Shadow Vocabulary:**
- **Cartão em repouso** (`0 1px 2px rgba(0,0,0,.08), 0 12px 24px -16px rgba(0,0,0,.4)`): destaque do dia e cartões do sistema.
- **Foto em destaque** (`0 14px 28px -12px rgba(0,0,0,.6)`): foto do item sobre o palco escuro.
- **Capa na estante** (`0 6px 12px -6px rgba(0,0,0,.6)`): capas e fotos nas estantes.
- **Botão flutuante** (`0 8px 16px -8px rgba(0,0,0,.6)`): só o botão "Vender".

**Véus sobre o palco escuro** (não são cores de texto): barrinhas de progresso em branco a 35% (`rgba(255,255,255,.35)`), com a parte cheia em branco; fundo do botão de pausa em preto a 35% (`rgba(0,0,0,.35)`), para o ícone branco aparecer sobre qualquer foto.

### Named Rules
**The Movimento com Freio Rule.** Só uma coisa se move sozinha por tela: o destaque do dia (5 segundos por item, com as barrinhas de progresso). O botão de pausa no canto pausa e segue; segurar o dedo pausa enquanto segura; tocar na lateral esquerda volta e na direita avança; arrastar para o lado troca. A troca também para quando o destaque sai da tela ou o app vai para segundo plano. Com "reduzir movimento" ligado no celular, nada se move: o destaque começa pausado e troca só pelo toque. Ao abrir, as estantes deslizam uma vez (até 1,1s, curva `cubic-bezier(.23, 1, .32, 1)`). A foto do destaque pode "respirar" de leve, no máximo 4px. Nada se move por baixo de um texto que a pessoa está lendo.

## Shapes

Cantos suaves que crescem com o tamanho da peça.

- **Capa de livro** (4px): capas reais, quase retas, como livro de verdade.
- **Miniaturas** (8px): fotos pequenas no sistema.
- **Botões e campos** (12px).
- **Cartões do sistema** (16px).
- **Destaque do dia** (20px): a peça mais importante da tela.
- **Bolinhas dos destaques, selos e filtros** (999px).
- **Bordas:** 1px na cor Linha nos cartões; 1,5px nos botões secundários e filtros. Anel dos destaques com 2,5px: laranja nos produtos, ouro escuro nos livros, Linha nos já vistos.

## Components

### Botão "Quero este"
A ação mais importante do catálogo. Fundo da marca do item (laranja nos produtos, verde nos livros), texto branco, ícone de conversa, 48px de altura, cantos de 12px. Ocupa a largura que sobra ao lado do botão "Detalhes". Ao tocar, escurece de leve e encolhe para 98%. Foco com anel de 3px na cor da tinta, afastado 2px. Abre o WhatsApp com a mensagem do item.

### Botão secundário
Folha com borda de 1,5px na Linha, texto em tinta, 48px. Usado em "Detalhes", "Ver", "Cobrar".

### Botão principal do sistema
Tinta com texto branco, 48px. Salvar venda, registrar pagamento. Desativado: 40% de opacidade e sem resposta ao toque, sempre com o motivo escrito ao lado.

### Filtros
Pílulas de 40px de altura (área de toque de 44px com a margem). Ativa: tinta com texto branco. Inativa: folha com borda.

### Destaques do dia (assinatura)
Fila de bolinhas de 62px com a foto e uma legenda curta embaixo, rolando na horizontal. Abaixo, o cartão de destaque: barrinhas de progresso no alto, palco escuro da marca com a foto e o logo da marca no alto, logo abaixo das barrinhas (como no Status, para não cobrir a foto), e o corpo em folha com título, preço com nome, condição em cinza e os botões. Tocar numa bolinha leva ao destaque dela. Os itens são os marcados como destaque na planilha (até 6), alternando livros e produtos; com menos de 4, completa com os próximos da ordem.

### Preço com nome
Preço do Pix grande, seguido do selo "no Pix" (Inter 11px, negrito, maiúsculas, espaçado, na cor do texto). Embaixo, em cinza e 13px: "ou R$ X no cartão". Sem preço de cartão, só o valor. Na mensagem do WhatsApp e na legenda: "R$ Y no Pix ou R$ X no cartão".

### Estante
Faixa inteira na cor da marca, título em Cormorant à esquerda, "Ver os 13" à direita, capas rolando na horizontal. Uma por marca.

### Cartão do disparo
Fundo noite, texto em areia, selo amarelo "Disparo automático em estudo", miniaturas de 48x60px dos itens do dia, uma frase curta e o botão "Preparar", que leva à tela Divulgar. Lá cada item tem os botões "Status" e "Grupo", que montam a arte e a legenda na hora. O disparo programado é função futura: o selo só muda quando ele existir de verdade.

### Cartão do fiado
Folha com dois números lado a lado: "Já venceu" em vermelho e "A vencer" em tinta. Abaixo, "Para cobrar": até 4 clientes com valor vencido, o nome numa linha (cortado com reticências) e "R$ X vencido desde dd/mm/aaaa" em vermelho, com o botão "Ver" que abre a ficha. Estados: esqueleto ao carregar, "Tentar de novo" sem internet, "Registrar a primeira venda" quando vazio e uma frase tranquila quando ninguém está atrasado.

### Campos
48px de altura, folha, borda de 1,5px na Linha, rótulo sempre visível acima. Foco: borda em tinta. Erro: borda e mensagem em vermelho logo abaixo do campo, dizendo como corrigir.

### Barra de abas e botão "Vender"
Folha, 5 posições, ícone de linha de 20px com rótulo de 13px. Ativa em tinta e negrito. O "Vender" é um círculo de 56px em tinta, subindo 26px acima da barra.

### Topo das páginas internas
Nome da casa em Cormorant (leva ao início), com a troca "Livros | Produtos" à direita: uma pílula de duas metades, cada uma com 44px de altura; a metade da página atual fica em tinta com texto branco. Não há mais cabeçalho colorido nem "← Início": o nome da casa já volta ao início.

### Faixa da marca
Faixa na cor da marca no alto da lista (verde ou noite), com o logo e o título da área em Cormorant (ouro claro nos livros, amarelo na Tech The), igual à estante do início. No celular vai de borda a borda; de 768px em diante vira cartão de 16px de raio dentro da largura de 1180px.

### Cartão de item
Folha, borda de 1px na Linha, 16px de raio, sombra de cartão em repouso. A foto fica sobre um fundo de papel ("tapete") e é sempre mostrada inteira, sem cortar: capa de livro em 2 por 3 com cantos de 4px, foto de produto em quadrado com cantos de 8px. Assim fotos de formatos diferentes convivem. Abaixo: título (Cormorant 21px nos livros, Inter 15px negrito nos produtos, até 3 linhas), autor ou marca em cinza, e o preço com nome em tamanho compacto (18px) na cor da marca. O cartão leva `data-brand`: a cor vem com o item. Não leva selo "Novo" (todo item é novo) nem "Destaque"; só "Seminovo" e "Usado" ganham selo, e o estoque aparece só para o vendedor. Grade: 2 colunas no celular, 3 a partir de 768px, 4 a partir de 1024px.

### Página do item
Palco na cor da marca com a foto inteira e o logo no alto (como o destaque do início), tocar na foto amplia. Abaixo: a linha de etiqueta ("LIVRO" ou "PRODUTO" e a categoria, na cor de texto da marca), o título (Display em Cormorant nos livros, Product heading em Inter nos produtos), autor ou marca, selos de estado, opções, descrição (no máximo 65 caracteres por linha) e o cartão de informações. De 768px em diante, palco à esquerda (380px) e informações à direita.

### Barra de compra
O botão "Quero este" nunca fica fora da primeira tela. No celular, uma barra fixa embaixo (72px, folha, linha no alto) mostra o preço com nome à esquerda e o "Quero este" na cor da marca à direita; a página ganha 96px livres no fim. De 768px em diante a barra deixa de ser fixa e vira um cartão dentro da coluna de informações, com o botão na largura toda. Mensagens rápidas (toast) sobem para não ficar sob a barra.

### Cartão de informações
Folha com borda, 16px de raio. Uma linha por assunto, separadas por linha fina: rótulo em Label cinza ("Entrega", "Retirada", "Pagamento") e o texto em Body. O texto vem da planilha; nada é inventado aqui.

### Faixa do vendedor
No alto de toda página pública, só para o vendedor: tira de tinta de 44px com "Modo vendedor" à esquerda e, à direita, "Sistema" e "Ver como cliente". Rola junto com a página (não fica fixa, para nunca cobrir preço ou botão). No modo cliente vira "Você está vendo como cliente" com "Voltar ao modo vendedor". Some dentro do sistema. Substitui o selo flutuante, que cobria conteúdo.

### Ferramentas do vendedor
Cartão recolhível na página do item, com borda tracejada para dizer "só você vê". Dentro, uma ação principal em tinta ("Postar no Status") e as outras em secundário, duas por linha: "Enviar para grupo", "Editar item e estoque", "Vender fiado".

### Estado da tela
Bloco simples sobre o papel: título em Display, uma frase que diz o que houve e o que fazer, e os botões "Tentar de novo" (tinta) e "Falar com o Paulo". Três casos, cada um com a sua frase: sem internet e sem cópia ("Não foi possível abrir"), catálogo vazio ("Ainda não há itens") e item inexistente ("Este item saiu do catálogo"). A tela nunca afirma o que não sabe: sem internet não é "0 itens" nem "Nada encontrado".

### Janela (diálogo)
Folha, 20px de raio, sombra funda, largura máxima de 520px e nunca maior que a tela menos 24px. Título em Cormorant 24px, botão de fechar de 44px. Rola por dentro; o título fica no alto e o rodapé fica colado embaixo.

### Rodapé da janela
Faixa de folha colada embaixo da janela, com linha no alto: a mensagem de erro, o total quando houver (Nova venda) e o botão principal. Assim "Salvar" e o total nunca saem da vista, por mais comprido que seja o formulário.

### Aviso de descarte
Se a pessoa digitou alguma coisa e tenta sair (✕, Esc ou botão Voltar do celular; tocar fora da janela não fecha nada), a janela não fecha: aparece um bloco por cima, em fundo de alerta, com "Descartar o que você digitou?", a frase "Se sair agora, o que você preencheu se perde." e dois botões, "Continuar editando" (principal, recebe o foco) e "Descartar". Sem nada digitado, a janela fecha direto. O botão Voltar do celular fecha só a janela e não sai da tela que está atrás.

### Selo de situação
Pílula de Label. Vencido: texto vermelho sobre fundo de alerta. Pago ou concluído: verde sobre fundo de confirmação. Em aberto, parcial e cancelado: cinza com borda. O texto diz o estado; a cor só reforça.

### Linha de cliente
Cartão de folha com iniciais em círculo, nome (cortado com reticências), uma linha de apoio e, à direita, o saldo e o selo. Quem tem conta vencida mostra "R$ X vencido desde dd/mm/aaaa" em vermelho e vem primeiro na lista.

### Ficha do cliente
Alto: nome em Display e telefone formatado ("(86) 90000-0001"). Em seguida, o saldo dividido em dois números lado a lado: "Já venceu" (vermelho, só se houver) e "A vencer" (tinta, com a data mais próxima), e embaixo "Deve no total". Ações em ordem de uso: "Registrar pagamento" (principal), "Nova venda" e "Cobrar no WhatsApp" (secundários) e "Editar cliente" (texto). Cada item do histórico é um cartão de folha; "Cancelar" é um botão de texto vermelho pequeno no fim do cartão, nunca um botão cheio. A mensagem de cobrança cita só o que já venceu e, à parte, o que ainda vai vencer.

### Ícones
Traço de 1,8px, cantos arredondados, 20px, sempre na cor do texto ao lado.

## Do's and Don'ts

### Do:
- **Do** mostrar o "Quero este" sem rolar no destaque, a 360x640.
- **Do** escrever "no Pix" e "no cartão" junto de cada preço, quando houver dois.
- **Do** dar a cada item a cor da sua marca e manter a casa em papel (#F6F4F0) e tinta (#2A2623).
- **Do** pausar o destaque ao toque e parar todo movimento com "reduzir movimento" ligado.
- **Do** separar no fiado o que já venceu do que ainda vai vencer, com data.
- **Do** manter toda área de toque com 44px ou mais.
- **Do** marcar como PENDENTE o que falta (descrição, nota do Paulo) e como EXEMPLO os dados de teste.

### Don't:
- **Don't** usar laranja e verde no mesmo componente.
- **Don't** usar o ouro da marca (#B08840) em texto ou como único sinal de estado sobre fundo claro.
- **Don't** pôr mais de uma coisa se mexendo sozinha na mesma tela.
- **Don't** usar letra abaixo de 11px nem maiúsculas sem espaçamento de 0,06em ou mais.
- **Don't** usar uma terceira família de letra.
- **Don't** chamar de "promoção" o preço do Pix.
- **Don't** prometer envio para outras cidades: a entrega é em mãos ou retirada.
