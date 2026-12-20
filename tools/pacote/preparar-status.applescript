-- Prepara um Status no app WhatsApp do Mac (arte + legenda) e PARA antes de enviar.
-- O script nunca aperta o botão de enviar: quem confere e toca em enviar é o Paulo.
--
-- Uso:  osascript tools/pacote/preparar-status.applescript <arte.png> <legenda.txt>
--
-- Precisa de: app WhatsApp aberto na janela principal, e o app que roda este script
-- (Terminal, por exemplo) com permissão de Acessibilidade em Ajustes do Sistema.
-- O seletor de arquivos exige teclas reais: a tela fica ocupada por alguns segundos.
-- Os cliques da câmera e da galeria usam posição na janela e podem quebrar se o WhatsApp mudar o layout.

on run argv
	if (count of argv) < 2 then error "Uso: osascript preparar-status.applescript <arte.png> <legenda.txt>"
	set imgPath to item 1 of argv
	set capPath to item 2 of argv
	do shell script "test -f " & quoted form of imgPath
	do shell script "test -f " & quoted form of capPath
	set capText to read (POSIX file capPath) as «class utf8»
	repeat while (capText is not "") and (capText ends with linefeed)
		set capText to text 1 thru -2 of capText
	end repeat

	set clipAntes to missing value
	try
		set clipAntes to the clipboard
	end try

	tell application "WhatsApp" to activate
	delay 1

	tell application "System Events"
		tell process "WhatsApp"
			set frontmost to true
			if (count of windows) is 0 then error "WhatsApp sem janela: abra a janela principal."
			if (exists sheet 1 of window 1) then error "Há um seletor de arquivos aberto no WhatsApp. Feche e tente de novo."

			-- 1. Aba Atualizações (onde fica o Status)
			my escolherMenu("Visualizar", "Atualizações")
			delay 1.5

			-- 2. Botão da câmera do Status (se o editor ou a câmera já estiverem abertos, ele não existe)
			set achou to false
			set els to entire contents of window 1
			repeat with e in els
				try
					if (role of e is "AXButton") and (description of e contains "Câmera do status") then
						perform action "AXPress" of e
						set achou to true
						exit repeat
					end if
				end try
			end repeat
			if not achou then error "Não achei o botão da câmera do Status. Volte à aba Atualizações, sem editor aberto."
			delay 2

			-- 3. Ícone da galeria (canto inferior esquerdo da câmera)
			set {wx, wy} to position of window 1
			set {ww, wh} to size of window 1
			click at {wx + 40, wy + wh - 105}
			delay 1.5
			if not (exists sheet 1 of window 1) then error "O seletor de arquivos não abriu."

			-- 4. Ir direto ao arquivo (Cmd+Shift+G) e abrir
			keystroke "g" using {command down, shift down}
			delay 1
			keystroke imgPath
			delay 0.8
			key code 36
			delay 1
			if not (exists sheet 1 of window 1) then error "O seletor fechou antes da hora."
			key code 36
			delay 3
			if (exists sheet 1 of window 1) then error "A arte não abriu (confira o caminho)."

			-- 5. Legenda: cola no campo do editor (colar nunca envia)
			set the clipboard to capText
			click at {wx + (ww * 0.48), wy + wh - 38}
			delay 0.6
			keystroke "v" using {command down}
			delay 0.8
		end tell
	end tell

	if clipAntes is not missing value then
		try
			set the clipboard to clipAntes
		end try
	end if
	return "Pronto: arte e legenda no editor do Status. Confira e toque em Enviar (o script não envia)."
end run

on escolherMenu(menuNome, itemNome)
	tell application "System Events"
		tell process "WhatsApp"
			repeat with m in menu bar items of menu bar 1
				if (name of m) contains menuNome then
					repeat with mi in menu items of menu 1 of m
						try
							if (name of mi) contains itemNome then
								click mi
								return
							end if
						end try
					end repeat
				end if
			end repeat
		end tell
	end tell
	error "Menu não encontrado: " & menuNome & " > " & itemNome
end escolherMenu
