# E13: disparo pelo Mac

Objetivo: reduzir os toques para postar no Status e em grupos, começando pelo Mac. Decidido com o Paulo em 20/12/2026 (o aviso no horário foi descartado: só avisaria, e ele quer postar sem intervenção). Revisado com uma segunda opinião do Gemini no mesmo dia; os pontos confirmados estão aplicados abaixo.

## Por que o Mac
- O site é estático e não roda sozinho. A API oficial (Cloud API) não posta no Status e a API de grupos exige conta comercial oficial, entra só por convite e limita o grupo a 8 participantes (documentação da Meta, conferida em 20/12/2026; ver `PLANO-DESIGN-FUTURO.md`).
- No Mac dá para construir e testar aqui, sem mensalidade e sem depender do celular. **Mas o Mac precisa estar acordado e com a tela desbloqueada** no momento do envio: o controle da tela por script não roda com o Mac dormindo ou bloqueado.
- Controlar o app do WhatsApp por script é uso não oficial (termos do WhatsApp): pode restringir ou banir o número.
- O banimento é por **número**, não por grupo. Testar num "grupo de teste" usando o número principal **não protege** esse número; só um número secundário isola o risco, e mesmo assim sem garantia.

## Degraus
1. **Pacote do dia (pronto):** `tools/pacote/pacote.mjs` gera, com o mesmo código do site, as artes de Status (1080×1920) e Grupo (1080×1350) e as legendas dos destaques, em `pacotes/AAAA-MM-DD/` (fora do git), com `indice.txt` e `manifest.json`. Não toca no WhatsApp.
2. **Um clique (Status pronto, grupos não):** o script abre o editor do Status no app do WhatsApp para Mac com a arte e a legenda; o Paulo só confere e envia.
3. **Automático:** envio no horário, sem intervenção. **Em espera.** Ver "Degrau 3" abaixo.

## Degrau 1: como usar
```
node tools/pacote/pacote.mjs                   # destaques de hoje
node tools/pacote/pacote.mjs --ids P002,L014   # itens escolhidos
node tools/pacote/pacote.mjs --formatos status # só Status (aceita status e group)
```
Precisa de Node 18+ e do `playwright-core` (vem com o `playwright-cli`). Se o Chromium esperado não existir, usa outro do cache do Playwright (ou `PLAYWRIGHT_CHROMIUM`). Cada rodada **limpa** o pacote anterior da pasta do dia, para não misturar itens. Um automatizador deve ler o `manifest.json`, e não listar a pasta.

## Degrau 2: preparar o Status no app do Mac (feito, sem enviar)
```
osascript tools/pacote/preparar-status.applescript <arte.png> <legenda.txt>
```
Abre Atualizações, a câmera do Status, a galeria, vai direto ao arquivo (Cmd+Shift+G, caminho colado), abre a arte pelo botão "Abrir" e cola a legenda. **Nunca aperta Enviar** e nunca usa Enter no editor: o Paulo confere e toca. Testado em 20/12/2026 com a arte do P002, inclusive com caminhos relativos.
- Confere o primeiro plano antes de cada clique ou colagem, usa trava contra duas execuções ao mesmo tempo, restaura a área de transferência mesmo em erro e para com mensagem quando um passo falha.
- Exige Acessibilidade para o app que roda o script. No teste, a chave que valeu foi a do `claude` (Ajustes > Privacidade e Segurança > Acessibilidade); o Terminal não estava na lista. Vale desligar quando não estiver em uso. Um agendamento (`launchd`) precisaria de permissão própria para o executor.
- Usa teclas e cliques reais: a tela fica ocupada por alguns segundos, e a webcam acende por instantes porque o botão do Status abre a câmera antes da galeria.
- Os cliques da galeria e do campo da legenda são por posição na janela e podem quebrar numa atualização do WhatsApp. Os nomes de menu e botão estão em português.
- Avisos do próprio WhatsApp (como "Novidade: Amigos Próximos") podem aparecer sobre a tela; não impediram o teste.
- Só Status por enquanto. Grupos não foram feitos.

### Alternativa à câmera (não resolvida)
`open -a WhatsApp arquivo.png` abre a imagem direto no app, sem webcam, num editor de envio para conversa. Não se sabe se a lista de destinos dele oferece "Meu status": o teste exigia apertar um botão que pode enviar, e não foi feito. Outras ideias sem teste: revogar a permissão de Câmera do WhatsApp (a galeria talvez continue funcionando), arrastar o arquivo para a aba Atualizações, Cmd+V de imagem. O app não tem extensão de compartilhamento do Finder (só Intents e ServiceExtension).

## Degrau 3 e grupos (em espera)
- **Grupos:** não precisam da câmera (é uma conversa). Protocolo proposto: lista fixa de nomes exatos de grupos, abrir pelo nome, conferir que o título da conversa aberta é **idêntico** ao alvo antes de colar a arte e a legenda (a imagem entra pelo clipboard), e parar antes de enviar. Risco principal: postar no grupo errado.
- **Envio sozinho às 8h:** o Gemini e eu recomendamos **não** fazer no número principal. Exige Mac acordado e desbloqueado, é frágil a cada atualização do WhatsApp e arrisca o número de vendas por ganho de poucos segundos por dia. Se um dia for feito: número secundário para grupos, intervalo aleatório entre envios, registro diário do que já foi enviado, aviso de falha e plano para quando o número for banido.
- **Alternativa sem risco:** entregar o pacote pronto no celular de manhã (Fotos ou Telegram) e postar à mão em segundos.

## Pendente (Paulo)
- Dizer quais grupos entram.
- Decidir se o degrau 3 será tentado e com qual número.
- Só 2 itens estão marcados como destaque; o resto do pacote é completado pela ordem do catálogo.
