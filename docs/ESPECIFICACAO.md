# Especificação do Catálogo

Fonte da verdade do projeto. As fichas de etapa citam as seções por número (ex.: "leia §4 e §6").

---

## §1 Público e uso

| Quem | Uso principal |
|---|---|
| Paulo (vendedor) | Abrir o catálogo no celular, achar um item e, com um clique, gerar a arte e abrir o WhatsApp para postar no Status ou num grupo. |
| Cliente | Recebe um link (do Status, de um grupo ou direto), vê o item, navega pelos demais e toca em "Quero este" para falar com o Paulo. |

Uso esperado: 90% no celular (Android e iPhone). O desktop precisa funcionar, mas é secundário.

---

## §2 Estrutura de pastas

```
Vendas/
├── CLAUDE.md
├── README.md
├── docs/                    # planejamento (não vai para o site)
├── assets/marcas/           # originais de marca (logos em alta, manual)
│   ├── cristao-integral/
│   └── tech-the/
└── site/                    # ÚNICA pasta publicada no GitHub Pages
    ├── index.html
    ├── manifest.webmanifest
    ├── sw.js                # service worker (cache offline simples)
    ├── css/
    │   ├── tokens.css       # variáveis de cor/fonte por marca
    │   ├── base.css         # reset, tipografia, utilitários
    │   └── components.css   # cards, botões, cabeçalho, modal
    ├── js/
    │   ├── app.js           # inicialização e roteador por hash
    │   ├── config.js        # URLs da planilha, número do WhatsApp, textos fixos
    │   ├── data.js          # leitura do CSV, normalização, cache
    │   ├── views/
    │   │   ├── home.js      # página dividida
    │   │   ├── list.js      # listagem com busca e filtro
    │   │   └── detail.js    # detalhe do item
    │   ├── share/
    │   │   ├── art.js       # gera a arte em <canvas>
    │   │   ├── caption.js   # monta a legenda
    │   │   └── share.js     # Web Share API + alternativas
    │   └── seller.js        # "modo vendedor"
    ├── img/
    │   ├── brand/           # logos otimizados para web (SVG/PNG/WebP)
    │   └── items/           # fotos dos itens (se não usar o Drive; ver §5.3)
    └── fonts/               # fontes locais (necessário para o canvas, ver §7.4)
```

Regra: tudo que o site usa fica dentro de `site/`. Nenhum arquivo de `docs/` é carregado pelo site.

---

## §3 Stack técnica

- HTML + CSS + JavaScript puro com ES modules. **Sem build, sem npm, sem framework.** Motivo: publicação direta no GitHub Pages, manutenção barata por qualquer modelo e menos tokens.
- Biblioteca externa permitida: nenhuma no MVP. O CSV é simples o suficiente para um parser próprio de ~40 linhas (com suporte a aspas e quebras de linha dentro de células).
- Compatibilidade mínima: Chrome Android dos últimos 2 anos, Safari iOS 16+, Chrome/Edge/Safari desktop.
- Desempenho: primeira tela útil em menos de 2 s no 4G; imagens com `loading="lazy"` e largura máxima de 800 px na listagem.

---

## §4 Dados: Planilha Google

Uma planilha com três abas. A primeira linha de cada aba é o cabeçalho, exatamente com estes nomes (minúsculos, sem acento).

### §4.1 Aba `livros`

| coluna | obrigatória | exemplo | observação |
|---|---|---|---|
| id | sim | L001 | Único, nunca reaproveitar. Vai no link. |
| ativo | sim | sim | `sim`/`nao`. Itens `nao` somem do site. |
| titulo | sim | Conselheiros Capazes | |
| autor | sim | Jay E. Adams | |
| editora | não | Fiel | |
| categoria | sim | Aconselhamento | Gera o filtro automaticamente. |
| estado | sim | novo | `novo`, `seminovo` ou `usado`. |
| preco | sim | 59,90 | Formato brasileiro, sem "R$". |
| preco_promo | não | 49,90 | Se preenchido, mostra "de/por". |
| descricao | não | Texto curto | Até ~400 caracteres. |
| imagem | sim | L001.jpg ou URL | Ver §5.3. |
| destaque | não | sim | Aparece primeiro na listagem. |
| ordem | não | 10 | Desempate de ordenação (menor primeiro). |

### §4.2 Aba `produtos`

Igual à de livros, trocando `titulo` por `nome` e sem `autor`/`editora`. Acrescenta:

| coluna | obrigatória | exemplo |
|---|---|---|
| marca_produto | não | Samsung |
| variacoes | não | Preto, Branco |

Estoque (livros e produtos): coluna opcional `estoque`, número inteiro. Vazia = sem controle; `0` = o item some do catálogo do cliente e aparece como "Esgotado" no modo vendedor.

### §4.3 Aba `config`

Duas colunas: `chave` e `valor`.

| chave | exemplo |
|---|---|
| whatsapp | 5511999999999 |
| nome_vendedor | Pr. Paulo Gama |
| texto_entrega | Entrega somente em mãos. |
| texto_pagamento | Pix ou dinheiro. |
| url_site | https://usuario.github.io/catalogo/ |

### §4.4 Publicação e leitura

- Paulo publica a planilha em **Arquivo > Compartilhar > Publicar na Web**, cada aba como CSV.
- Os três links CSV ficam em `site/js/config.js`.
- `data.js` faz `fetch` dos três CSVs em paralelo, converte em objetos, valida e normaliza:
  - preço `"59,90"` vira número `59.9`;
  - `ativo != "sim"` é descartado;
  - linhas sem `id`, nome/título ou preço são descartadas com `console.warn`.
- **Cache:** o resultado vai para `localStorage` (chave `catalog:v1`, com data). Na abertura, mostra o cache na hora e atualiza em segundo plano (stale-while-revalidate). Se o fetch falhar, segue com o cache e mostra um aviso discreto.
- Atraso conhecido: o Google pode levar até 5 minutos para refletir mudanças no CSV publicado. Documentar isso para o Paulo.

---

## §5 Funcionalidades

### §5.1 Página inicial dividida

- Tela cheia dividida em duas metades.
  - Celular (retrato): metade de cima e metade de baixo.
  - Desktop: metade esquerda e metade direita.
- Cada metade usa a identidade da sua marca (fundo, logo, fonte, cor) e tem: logo, rótulo ("Livros" / "Produtos"), uma frase curta e o número de itens disponíveis.
- Toque/clique em qualquer ponto da metade leva à área correspondente.
- Desktop: ao passar o mouse, a metade cresce levemente (ex.: 50/50 para 58/42) com transição suave. Respeitar `prefers-reduced-motion`.
- Rodapé mínimo e neutro: "Catálogo do Pr. Paulo Gama" e botão de WhatsApp geral.

### §5.2 Listagem (por área)

- Cabeçalho com logo da marca, botão voltar para a home e atalho para a outra área.
- Campo de busca (título/nome, autor, categoria), sem acento e sem diferenciar maiúsculas.
- Filtros de categoria em "chips" roláveis horizontalmente.
- Grade de cards: 2 colunas no celular, 3 a 4 no desktop. Card: imagem, título, autor (livros), selo de estado, preço (ou de/por).
- Ordenação: destaque, depois `ordem`, depois título.
- Estado vazio amigável quando a busca não acha nada.

### §5.3 Imagens dos itens

A arte gerada no `<canvas>` exige que a imagem permita CORS (senão o navegador bloqueia a exportação). Por isso:

- **Opção A (padrão e mais segura):** fotos dentro do próprio site, em `site/img/items/`, com o nome igual ao `id` (`L001.jpg`). Na planilha, a coluna `imagem` recebe só o nome do arquivo. Paulo envia as fotos pelo app do GitHub ou pedindo a um modelo (Haiku) para otimizar e subir.
- **Opção B (mais prática, a validar):** URL de imagem do Google Drive no formato `https://lh3.googleusercontent.com/d/<ID_DO_ARQUIVO>`. A Etapa 2 faz um teste técnico: se o canvas exportar sem erro, a opção B fica liberada; se não, só a opção A vale.
- `data.js` decide: se `imagem` começa com `http`, usa como URL; senão, monta `img/items/<imagem>`.
- Imagem ausente ou quebrada: mostrar uma capa genérica da marca.

### §5.4 Detalhe do item

- Rota `#/livros/<id>` ou `#/produtos/<id>`. Funciona aberta direto pelo link (é o que o cliente recebe).
- Mostra: imagem grande, título, autor/editora (livros), estado, preço, descrição, texto de entrega e pagamento (da aba `config`).
- Botão principal: **"Quero este"** (ver §5.5).
- Abaixo: "Veja também" com 4 itens da mesma categoria e um botão para ver o catálogo inteiro (para estimular compra de outros itens).
- Para o Paulo (modo vendedor, §5.7): botões **"Postar no Status"** e **"Enviar para grupo"**.

### §5.5 "Quero este" (cliente)

Abre `https://wa.me/<whatsapp>?text=<mensagem>` com a mensagem codificada:

```
Olá, Pr. Paulo! Vi no catálogo e tenho interesse:
📖 Conselheiros Capazes (Jay E. Adams)
Estado: novo | R$ 49,90
https://usuario.github.io/catalogo/#/livros/L001
```

(Para produtos, o emoji é 🛍️ e não há autor.)

### §5.6 Compartilhar no WhatsApp (o coração do projeto)

Fluxo ao tocar em "Postar no Status" ou "Enviar para grupo":

1. `art.js` gera a arte do item em `<canvas>` (layout em §7.3) e exporta como PNG (`canvas.toBlob`).
   - Status: 1080 × 1920 (9:16).
   - Grupo: 1080 × 1350 (4:5), que aparece maior no feed da conversa.
2. `caption.js` monta a legenda (modelos em §6).
3. A legenda é **copiada para a área de transferência** antes de abrir o compartilhamento, porque o WhatsApp às vezes descarta o texto quando recebe imagem. Aparece um aviso: "Legenda copiada. Se não aparecer, é só colar."
4. `share.js` chama `navigator.share({ files: [png], text: legenda })` quando `navigator.canShare({ files })` for verdadeiro. A folha de compartilhamento do sistema abre; o Paulo escolhe WhatsApp e depois "Meu status" ou o grupo.
5. Alternativas automáticas:
   - Sem suporte a arquivos (alguns desktops): baixa o PNG e abre `https://wa.me/?text=<legenda>`.
   - Sem suporte a `navigator.share`: baixa o PNG e mostra a legenda num campo com botão "Copiar".
6. Antes de compartilhar, uma pré-visualização da arte aparece num modal, com os botões "Compartilhar" e "Baixar imagem". Isso evita postar arte errada.

Limitação a explicar ao Paulo: nenhum site consegue postar sozinho no Status. O "um clique" leva até a tela do WhatsApp com a imagem e a legenda prontas; o último toque (escolher Status ou grupo e enviar) é sempre dele.

### §5.7 Modo vendedor

- Os botões de compartilhamento com arte aparecem só para o Paulo.
- Ativação: abrir uma vez `.../#/?vendedor=<codigo>` (o código fica em `config.js`). O site grava `seller=1` no `localStorage` e mostra um selo discreto "Modo vendedor". O selo liga e desliga o modo ("Modo vendedor ✕" / "Voltar ao modo vendedor"). Também dá para entrar pelo link "Área do vendedor" no rodapé da home, digitando o código. Nele também há "Enviar catálogo" (home) e "Enviar lista" (listagem, respeitando categoria e busca): mensagem com os itens disponíveis e o link, que abre no modo cliente.
- Não é segurança de verdade (o código fica visível no fonte); serve apenas para manter a tela do cliente limpa. Não há nada sensível a proteger.
- Na listagem, em modo vendedor, cada card ganha um botão rápido de compartilhar (ícone), sem precisar abrir o detalhe.
- Cliente comum vê apenas "Quero este" e um "Indicar a um amigo" simples (link do item via `navigator.share` só com texto).

### §5.9 Edição pelo vendedor

No detalhe, em modo vendedor, "Editar item e estoque" altera foto, nome, preço, promoção, categoria, estoque e descrição (`js/admin/`). Grava em `site/data/*.csv` e `site/img/items/` com um commit pela API do GitHub; o deploy leva de 1 a 2 minutos. Exige uma chave fine-grained (só o repositório `catalogo-vendas`, Contents: Read and write), colada pelo Paulo e guardada no `localStorage` do aparelho. Não cadastra nem exclui itens. Vale enquanto `SHEET_CSV` apontar para `data/`.

### §5.8 App no celular (PWA)

- `manifest.webmanifest` com nome "Catálogo Pr. Paulo", ícones e `display: standalone`, para o Paulo adicionar à tela inicial e abrir como aplicativo.
- `sw.js` guarda em cache os arquivos do site (não os CSVs) para abrir rápido mesmo com sinal fraco.

### §5.9 Pré-visualização do link (Open Graph)

- `index.html` com `og:title`, `og:description` e `og:image` (uma imagem 1200 × 630 mostrando as duas marcas). Como o site é estático e as rotas são por hash, todo link mostra essa mesma prévia geral. Isso é aceitável porque o item já vai na arte.
- (Fase 2, opcional: páginas estáticas por item geradas por GitHub Action, para prévias individuais.)

### §5.10 Fase 2 (fora do MVP)

- Compartilhar em lote: selecionar de 2 a 5 itens e gerar uma sequência de artes (uma por item) ou uma arte "vitrine" com as capas lado a lado, mais uma legenda única com a lista e os preços.
- Prévias individuais por item (§5.9).
- Contador simples de cliques em "Quero este" (sem dados pessoais).

### §5.11 Gestão de fiado (área do administrador)

Controle de quem comprou e ainda deve: cliente, data, itens do catálogo, valor, pagamentos parciais e saldo. Só o Paulo vê. Fica separado do modo vendedor (que é a parte de enviar para clientes).

#### §5.11.1 Onde ficam os dados (privacidade)

- O repositório `catalogo-vendas` é **público**: nada do fiado pode ir para ele (nem no código, nem em `site/data/`, nem em mensagem de commit).
- Os dados ficam num **repositório privado separado**, `catalogo-fiado`, num único arquivo `fiado.json` (mais um `README.md`). O site publicado só tem o código da tela; sem a chave, não há dado nenhum para ver.
- Leitura e gravação pela API do GitHub (`/contents/fiado.json`), com a **mesma chave fine-grained** do modo vendedor, acrescida do repositório `catalogo-fiado` (Contents: Read and write).
- O Git guarda o histórico de cada alteração: serve de auditoria e de cópia de segurança.
- Mensagens de commit genéricas, sem nome de cliente nem valor: `Fiado: nova venda`, `Fiado: pagamento`, `Fiado: cancelamento`, `Fiado: cliente`, `Fiado: configuração`.
- Dados mínimos do cliente: nome, telefone (opcional) e observação.
- Alternativas descartadas: planilha Google (exigiria login OAuth no site), arquivo criptografado no repositório público (perder a senha perde tudo; vazamento futuro da senha expõe o histórico), só `localStorage` (sem cópia, perde ao trocar de celular).

#### §5.11.2 Acesso (separado do modo vendedor)

- Rota própria `#/admin` (e `#/admin/cliente/<id>`), sem link visível para o cliente. Entrada: link "Gestão" no rodapé da home, que só aparece com o modo vendedor ligado, ou o atalho salvo no celular.
- `isAdmin()` exige: modo vendedor ligado **e** PIN desbloqueado nesta sessão **e** chave com acesso ao `catalogo-fiado`.
- PIN de 4 a 6 dígitos criado no primeiro acesso. Guarda-se só o hash SHA-256 com sal (`localStorage`). O desbloqueio vale até fechar o app ou 15 minutos sem uso (`sessionStorage` com carimbo de tempo).
- "Esqueci o PIN": cria um novo depois de colar a chave do GitHub de novo.
- Ao tocar no selo para "ver como o cliente", a gestão é bloqueada e nenhum botão de fiado aparece.
- "Sair da gestão" bloqueia e apaga a cópia local dos dados do fiado.
- O PIN protege contra alguém mexendo no celular; a proteção dos dados em si é o repositório privado.

#### §5.11.3 Modelo de dados (`fiado.json`)

```json
{
  "versao": 1,
  "config": { "chave_pix": "", "prazo_dias": 30 },
  "clientes": [
    { "id": "C20261210143201k3", "nome": "Maria Souza", "telefone": "5586999998888",
      "obs": "", "criado": "2026-12-10T14:32:01-03:00" }
  ],
  "vendas": [
    { "id": "V20261210143205p9", "cliente": "C20261210143201k3", "data": "2026-12-10",
      "vencimento": "2027-01-09",
      "itens": [ { "area": "produtos", "id": "P002", "nome": "Fone Bluetooth Lenovo XT80", "qtd": 1, "preco": 12000 } ],
      "total": 12000, "obs": "", "cancelada": null, "criado": "2026-12-10T14:32:05-03:00" }
  ],
  "pagamentos": [
    { "id": "G20261210143205x1", "cliente": "C20261210143201k3", "data": "2026-12-10",
      "valor": 5000, "forma": "pix", "obs": "entrada", "cancelado": null, "criado": "2026-12-10T14:32:05-03:00" }
  ]
}
```

- **Dinheiro sempre em centavos inteiros** (12000 = R$ 120,00). Nada de número com vírgula nas contas.
- Ids gerados no aparelho: letra + `AAAAMMDDhhmmss` + 2 caracteres aleatórios. Não colidem e funcionam sem internet.
- Cada item da venda guarda **cópia** de nome e preço do momento da venda (o catálogo pode mudar depois). `area` é `livros`, `produtos` ou `avulso` (item fora do catálogo, sem `id`).
- `vencimento` é opcional (`""` = sem prazo).
- Nada é apagado: cancelar grava `cancelada` / `cancelado` = `{ "em": "<data-hora>", "motivo": "..." }`.
- `forma`: `pix`, `dinheiro`, `cartao` ou `outro`.

#### §5.11.4 Regras de cálculo

- Saldo do cliente = soma de `total` das vendas não canceladas − soma de `valor` dos pagamentos não cancelados.
- O pagamento é do cliente, como numa caderneta. Para mostrar a situação de cada venda, os pagamentos são distribuídos da venda mais antiga para a mais nova: cada venda fica **paga**, **parcial** ou **em aberto**.
- Venda **vencida**: tem vencimento, a data já passou e ainda falta pagar algo dela.
- Pagamento maior que o saldo: recusado com mensagem (não existe crédito a favor do cliente nesta versão).
- Cliente **quitado**: saldo zero. Continua no histórico.
- Uma venda com entrada igual ao total já nasce paga: o mesmo cadastro serve para registrar vendas à vista, se o Paulo quiser.

#### §5.11.5 Gravação, conflito e sem internet

- Toda alteração é uma **operação** (`novoCliente`, `editarCliente`, `novaVenda`, `novoPagamento`, `cancelarVenda`, `cancelarPagamento`, `config`) com id próprio, aplicada por uma função pura `aplicar(db, op)` que ignora operação já aplicada (idempotente).
- Gravar: ler `fiado.json` com o `sha` → aplicar as operações pendentes → `PUT` com o `sha`. Se o GitHub responder 409 ou 422 (arquivo mudou), relê e reaplica, até 3 vezes.
- Sem internet: a operação vai para uma fila no `localStorage` (`fiado-fila`) e a tela já mostra o resultado. A fila é enviada ao abrir a gestão e no evento `online`. Aviso fixo "N alterações aguardando envio".
- Cópia local do último `fiado.json` lido (`fiado-cache`) para abrir a gestão sem sinal.
- O `sw.js` não intercepta `api.github.com` (já ignora outras origens; conferir).

#### §5.11.6 Telas

- **Painel `#/admin`**: total a receber, quantos clientes devem, valor vencido; lista de clientes com saldo (vencidos primeiro, depois a dívida mais antiga), com nome, saldo, data da compra mais antiga em aberto e selo "vencido"; busca por nome; filtro Em aberto / Quitados / Todos; botões "Nova venda fiado", "Exportar planilha" e "Configurações" (chave Pix, prazo padrão, trocar PIN, sair).
- **Cliente `#/admin/cliente/<id>`**: nome, telefone, saldo em destaque; histórico em ordem de data com vendas (itens, total, situação, vencimento) e pagamentos (valor, forma); botões "Registrar pagamento", "Nova venda", "Cobrar no WhatsApp", "Editar cliente"; cancelar venda ou pagamento pede confirmação e motivo.
- **Nova venda** (diálogo, reaproveitando o `openDialog` do editor): cliente (busca nos existentes ou "novo cliente" com nome e telefone); data (hoje); itens buscados no catálogo das duas áreas, inclusive esgotados, com preço sugerido (promoção, se houver, senão o preço) editável e quantidade, ou "item avulso"; total calculado; entrada opcional (valor e forma); vencimento (hoje + prazo padrão, editável, ou sem prazo); observação; "Baixar do estoque" marcado quando o item tem estoque numérico.
- **Registrar pagamento**: valor (sugere o saldo), data (hoje), forma, observação.
- **Ligação com o catálogo**: no detalhe do item, com a gestão desbloqueada, aparece "Vender fiado", que abre a Nova venda com o item já escolhido.
- Estilo: tela neutra (`data-brand="home"`), mesmos componentes do site. Valores em `R$ 1.234,56`. Datas em `dd/mm/aaaa`.

#### §5.11.7 Estoque, cobrança e exportação

- **Estoque**: depois de gravar a venda, se "Baixar do estoque" estiver marcado, usa o `saveItem` existente para reduzir `estoque` do item no `catalogo-vendas`. Se falhar ou estiver sem internet, a venda continua gravada e aparece o aviso "Estoque não foi baixado".
- **Cobrar no WhatsApp**: abre `wa.me/<telefone>` com o texto pronto; o Paulo revisa e envia. Modelo:
  ```
  Olá, {primeiro_nome}! Tudo bem?
  Passando para lembrar do valor em aberto de R$ {saldo}:
  • {item} ({data})
  • {item} ({data})
  {se houver chave_pix}Pode pagar pelo Pix: {chave_pix}
  Qualquer dúvida, é só me chamar. Obrigado!
  ```
  Sem telefone cadastrado: copia o texto para a área de transferência.
- **Exportar planilha**: baixa um CSV com uma linha por venda (data, cliente, itens, total, pago, saldo, vencimento, situação) e outro com os pagamentos, separados por `;` e valores com vírgula, para abrir no Excel.

#### §5.11.8 Fora do escopo (por ora)

Juros e multa, parcelas fixas, lembrete automático (o site é estático e não envia nada sozinho), relatórios por período, mais de um usuário.

---

## §6 Modelos de legenda

`caption.js` usa estes modelos. Linhas vazias são removidas quando o campo não existe.

**Livro**
```
📖 {titulo}
✍️ {autor}
📦 Estado: {estado}
💰 {preco_formatado}

{descricao_curta}

Veja este e outros livros no catálogo:
{link_do_item}

Interessou? Me chama no privado. 🙏
```

**Produto**
```
🛍️ {nome}
📦 Estado: {estado}
💰 {preco_formatado}

{descricao_curta}

Veja mais produtos:
{link_do_item}

Interessou? Me chama no privado.
```

- `preco_formatado`: `R$ 59,90` ou, com promoção, `de R$ 69,90 por R$ 59,90`.
- `descricao_curta`: até 140 caracteres, cortando em palavra inteira e terminando com "…".
- `link_do_item`: `url_site` da aba `config` + `#/livros/<id>`.

---

## §7 Design

### §7.1 Tokens por marca

Valores reais em `docs/IDENTIDADE.md` (Paulo preenche). Em `site/css/tokens.css`:

```css
body[data-brand="ci"]   { --bg: ; --surface: ; --text: ; --muted: ; --primary: ; --on-primary: ; --accent: ; --font-head: ; --font-body: ; --radius: ; }
body[data-brand="techthe"] { /* mesmas variáveis com os valores da Tech The */ }
body[data-brand="home"] { /* neutro, só para rodapé da home */ }
```

Todos os componentes usam só as variáveis. Nenhuma cor fixa fora de `tokens.css`.

### §7.2 Princípios visuais

- Cristão Integral: sóbrio, editorial, confiável (livro, estudo, pastoral). Muito espaço em branco, tipografia com serifa nos títulos se a marca permitir.
- Tech The: moderno, comercial, objetivo (vitrine de produto). Fundos limpos, foco na foto, preço em destaque.
- Comum às duas: botões grandes (mínimo 44 px de altura), contraste AA, ícones em SVG inline, sem imagens decorativas pesadas.
- Botão "Quero este" sempre na cor primária da marca, com ícone do WhatsApp.

### §7.3 Layout da arte para o WhatsApp

Status (1080 × 1920):

```
┌──────────────────────────┐
│ [logo da marca]          │  faixa superior, 160 px
│                          │
│     ┌──────────────┐     │
│     │              │     │
│     │  FOTO/CAPA   │     │  ~60% da altura, com sombra
│     │              │     │
│     └──────────────┘     │
│                          │
│  TÍTULO (até 2 linhas)   │
│  Autor                   │
│  [ NOVO ]                │  selo de estado
│                          │
│  R$ 49,90  (de R$ 69,90) │  preço grande
│                          │
│  Chame no privado 💬      │  rodapé com cor primária
└──────────────────────────┘
```

Grupo (1080 × 1350): mesma ordem, foto menor (~50%).

- Fundo e cores da marca do item.
- Texto longo quebra em até 2 linhas e termina com "…".
- A foto mantém proporção (contain), sem cortar capa de livro.

### §7.4 Fontes

- O canvas só desenha com uma fonte depois que ela está carregada. Usar fontes **locais** em `site/fonts/` (WOFF2) e aguardar `document.fonts.load(...)` antes de desenhar.
- Se a marca usar fonte paga sem licença web, escolher uma equivalente do Google Fonts (baixada para `site/fonts/`) e registrar a troca em `docs/IDENTIDADE.md`.

---

## §8 Qualidade e testes

Sem framework de testes no MVP. Cada etapa traz um checklist manual. Pontos obrigatórios antes de considerar o MVP pronto:

- [ ] Arte gerada e compartilhada no Status pelo Android.
- [ ] Arte gerada e compartilhada no Status pelo iPhone.
- [ ] Arte enviada a um grupo, com legenda (colada se preciso).
- [ ] Link do item aberto em outro celular leva direto ao item certo.
- [ ] "Quero este" abre a conversa com a mensagem certa.
- [ ] Alteração de preço na planilha aparece no site (respeitando o atraso do Google).
- [ ] Item com `ativo = nao` some.
- [ ] Site abre com internet fraca usando o cache.
- [ ] Lighthouse mobile: Performance ≥ 85, Acessibilidade ≥ 90.
