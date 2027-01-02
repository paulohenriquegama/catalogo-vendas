# Catálogo de Vendas: para quem é e o que precisa resolver

Escrito em 17/12/2026 a partir da documentação e do uso real das telas. Atualizado em 18/12/2026 com as respostas do Paulo.

## Em uma frase

Um pequeno ecossistema de vendas do Paulo: o catálogo leva a pessoa do link recebido no WhatsApp até a conversa com ele, e o mesmo lugar dá ao Paulo as ferramentas para divulgar, vender e controlar o fiado, unindo livros e produtos.

## O que o Paulo quer sentir (18/12/2026)

- Hoje a aplicação parece "simplista, simplória", sem propriedade.
- Quer algo **equilibrado**, sem extravagância, mas **com movimento e vida**, interessante ao abrir.
- Quer **conciliar os dois mundos** (livros e produtos) e o controle do fiado num só sistema, que vá além do catálogo.

## São dois produtos no mesmo endereço

| Parte | Natureza | Quem usa | Tarefa principal | Dá certo quando |
|---|---|---|---|---|
| Catálogo público | Site: mostrar e convencer | Cliente que recebeu um link | Ver o item, entender preço e condições, tocar em "Quero este" | Ele chama no WhatsApp sem precisar perguntar o que a tela já deveria dizer |
| Modo vendedor | Sistema: agir rápido | Paulo | Achar um item e postar no Status ou num grupo; corrigir preço, foto e estoque | Posta em poucos toques, sem arte nem preço errado |
| Gestão do fiado | Sistema: não errar | Paulo | Registrar venda e pagamento, saber quem deve e cobrar | O saldo está sempre certo e nada digitado se perde |

## Regras de venda confirmadas (18/12/2026)

- **Preço menor é o preço no Pix.** O preço maior é o do cartão de crédito. Não é promoção. O site precisa mostrar os dois com o nome de cada um.
- **Não há envio para outras cidades.** A entrega é em mãos ou retirada.
- Promoção de verdade (preço que caiu para todos) continua possível, mas é outra coisa e precisa de outro nome na tela.

## Pessoas e situações

**Cliente.** Conhece o Paulo ou alguém do grupo. Abre o link pelo celular, muitas vezes dentro do próprio WhatsApp, com tela menor e internet variável. Quer saber: o que é, quanto custa, como paga, como recebe. Não conhece a divisão em duas marcas e não precisa entendê-la para comprar.

**Paulo vendendo.** No celular, de pé, com uma mão, entre outras tarefas. Repete as mesmas ações todos os dias.

**Paulo na gestão.** Muitas vezes com o cliente na frente. Um erro aqui custa dinheiro ou constrange alguém.

## As duas marcas

- **Cristão Integral** (livros): sóbria, editorial, confiável, pastoral. Verde, ouro e creme.
- **Tech The** (produtos): moderna, comercial, objetiva. Laranja, preto e amarelo.
- Mesmo vendedor, mesmo WhatsApp e mesmo endereço.
- **Logos e cores ficam** (decisão de 18/12/2026), desde que o conjunto fique harmônico. As fontes podem mudar.

## O que não pode se perder

1. Links já enviados continuam abrindo: `#/livros/<id>`, `#/produtos/<id>` e listas com `?q=` e `?cat=`. Os `id` nunca mudam.
2. "Quero este" abre o WhatsApp com a mensagem pronta (item, estado, preço e link).
3. Artes para Status (1080 x 1920) e grupo (1080 x 1350), com legenda copiada. As artes atuais foram aprovadas pelo Paulo em 13/11/2026.
4. Compartilhar direto do celular, com o compartilhamento partindo do próprio toque (exigência do iPhone).
5. Edição gravada no GitHub e item com estoque zero escondido do cliente.
6. Regras do fiado: valores em centavos, nada é apagado, fila sem internet, pagamento abate a compra mais antiga.
7. Abrir com internet fraca, pelo que está guardado no aparelho.
8. Uso como aplicativo na tela inicial.

## Limites

- HTML, CSS e JavaScript puro, sem etapa de montagem e sem frameworks (`CLAUDE.md`). Fontes guardadas no próprio site.
- Site estático no GitHub Pages. Cada envio para `main` vai ao ar.
- Celular primeiro (cerca de 90% do uso). Computador funciona, mas é secundário.
- Android e iPhone. Contraste AA e áreas de toque de 44 px.
- Site em português do Brasil, linguagem simples, sem travessão no texto.

## Privacidade

- Os dados do fiado ficam só no repositório privado `catalogo-fiado`. Nome de cliente não aparece em endereço, título de aba, registro de alteração nem no repositório público.
- O modo vendedor não é proteção: o código de acesso fica visível no código do site. Quem protege os dados é a chave do GitHub.
- Testes e prints somente com o GitHub simulado e clientes inventados.

## Princípios para decidir

1. No site, a foto, o preço e as condições vêm antes da marca.
2. No sistema, a próxima ação provável fica ao alcance do polegar.
3. A tela nunca afirma algo que não sabe: sem internet não é "item não encontrado", nem "0 itens".
4. Nada que o Paulo digitou some sem ele decidir.
5. Uma informação tem uma única fonte. O preço mora no cadastro, não dentro da foto.

## Funções previstas (para o plano de design)

- **Disparo programado (18/12/2026):** escolher itens e um horário para publicar, uma vez por dia, no Status do WhatsApp e em alguns grupos. Não é constante. A viabilidade técnica ainda precisa ser pesquisada: o site é estático e não roda nada sozinho, e o WhatsApp limita automação de Status e de grupos. Até lá, o desenho prevê a fila do dia, com aviso e a arte pronta para um toque.
- Ecossistema: uma tela "Hoje" do Paulo que reúne o que vender, o que divulgar e quem cobrar.

## Fora do escopo

Pagamento dentro do site, checkout completo, conta de cliente, mais de um vendedor, juros e parcelas no fiado, envio automático de cobrança, envio para outras cidades.

## Decisões de evolução (02/01/2027)

- **Pedir vários itens (lista leve):** aprovado permitir que o cliente monte uma lista de interesses e envie tudo numa única mensagem no WhatsApp (sem pagamento no site e mantendo "Quero este" como ação direta).
- **Itens inativos (`ativo=nao`):** ao ocultar pelo celular, continuam visíveis apenas no modo vendedor com selo "Oculto" para permitir reativação.
- **Prévias no WhatsApp:** aprovado script Node puro no GitHub Actions (sem framework nem `npm install`) para gerar `/p/<id>/index.html`, mantendo todos os links `#/...` antigos funcionando.
- **Estoque "Acabando":** 1 unidade (`estoque === 1`).
- **Vendas à vista:** nome do cliente opcional (permite venda anônima), tudo salvo no repositório privado `catalogo-fiado` em arquivo separado de `fiado.json`.
- **Hospedagem:** permanece no GitHub Pages por agora (sem planos de domínio próprio).
