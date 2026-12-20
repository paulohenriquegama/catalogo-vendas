# E13: disparo pelo Mac

Objetivo: reduzir os toques para postar no Status e em grupos, começando pelo Mac. Decidido com o Paulo em 20/12/2026 (o aviso no horário foi descartado: só avisaria, e ele quer postar sem intervenção).

## Por que o Mac
- O site é estático e não roda sozinho. A API oficial do WhatsApp não posta no Status e limita grupos a 8 pessoas (ver `PLANO-DESIGN-FUTURO.md`).
- No Mac dá para construir e testar aqui, sem mensalidade e sem depender do celular ligado e desbloqueado.
- Automatizar o WhatsApp Web é uso não oficial (termos do WhatsApp): pode restringir ou banir o número. Nada de automático no número principal antes de teste em número ou grupo de teste.

## Degraus
1. **Pacote do dia (pronto):** `tools/pacote/pacote.mjs` gera, com o mesmo código do site, as artes de Status (1080×1920) e Grupo (1080×1350) e as legendas dos destaques, em `pacotes/AAAA-MM-DD/` (fora do git). Não toca no WhatsApp.
2. **Um clique:** o Mac abre o WhatsApp Web com imagem e legenda no Status ou no grupo; o Paulo só confere e envia.
3. **Automático:** envio no horário, sem intervenção. Só depois de testar num número ou grupo de teste.

## Como usar o degrau 1
```
node tools/pacote/pacote.mjs                   # destaques de hoje
node tools/pacote/pacote.mjs --ids P002,L014   # itens escolhidos
node tools/pacote/pacote.mjs --formatos status # só Status
```
Precisa de Node 18+ e do `playwright-core` (vem com o `playwright-cli`). Se o Chromium esperado não existir, usa outro do cache do Playwright (ou `PLAYWRIGHT_CHROMIUM`).

## Degrau 2: preparar o Status no app do Mac (feito, sem enviar)
```
osascript tools/pacote/preparar-status.applescript <arte.png> <legenda.txt>
```
Abre Atualizações, a câmera do Status, a galeria, vai direto ao arquivo (Cmd+Shift+G), abre a arte e cola a legenda. **Nunca aperta Enviar**: o Paulo confere e toca. Testado em 20/12/2026 com a arte do P002.
- Exige Acessibilidade para o app que roda o script. No teste, a chave que valeu foi a do `claude` (Ajustes > Privacidade e Segurança > Acessibilidade); o Terminal não estava na lista. Vale desligar quando não estiver em uso.
- Usa teclas e cliques reais: a tela fica ocupada por alguns segundos e a webcam acende por instantes ao abrir a câmera.
- Os cliques da galeria e do campo da legenda são por posição na janela e podem quebrar numa atualização do WhatsApp. O script avisa e para quando um passo falha.
- Só Status por enquanto. Grupos e o envio sozinho (degrau 3) não foram feitos.

## Pendente (Paulo)
- Conferir no WhatsApp Web ou no app do Mac se a aba Status tem o "+" para adicionar foto. Sem isso, o Mac só posta em grupos.
- Dizer quais grupos entram e, para o teste do degrau 3, qual número ou grupo de teste usar.
- Só 2 itens estão marcados como destaque; o resto do pacote é completado pela ordem do catálogo.
