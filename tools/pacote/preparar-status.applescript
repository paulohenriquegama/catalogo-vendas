-- Prepara um Status no app WhatsApp do Mac (arte + legenda) e PARA antes de enviar.
-- O script nunca aperta o botão de enviar: quem confere e toca em enviar é o Paulo.
--
-- Uso:  osascript tools/pacote/preparar-status.applescript <arte.png> <legenda.txt>
--
-- Precisa de: app WhatsApp aberto na janela principal (idioma pt-BR), e o app que roda este
-- script com permissão de Acessibilidade em Ajustes do Sistema.
-- Usa teclas e cliques reais: a tela fica ocupada por alguns segundos e a webcam acende por
-- instantes (o botão do Status abre a câmera antes da galeria). Não roda com o Mac dormindo
-- ou com a tela bloqueada. Os cliques da galeria e do campo da legenda são por posição na
-- janela e podem quebrar se o WhatsApp mudar o layout: o script confere cada passo e para.

property lockDir : "/tmp/e13-preparar-status.lock"

on run argv
	if (count of argv) < 2 then error "Uso: osascript preparar-status.applescript <arte.png> <legenda.txt>"
	set imgPath to my absoluto(item 1 of argv)
	set capPath to my absoluto(item 2 of argv)
	set capText to my aparar(read (POSIX file capPath) as «class utf8»)
	if capText is "" then error "A legenda está vazia: " & capPath

	-- Trava: duas execuções ao mesmo tempo disputariam mouse, teclado e área de transferência.
	try
		do shell script "mkdir " & quoted form of lockDir
	on error
		error "Outra execução está em andamento. Se não houver, apague a pasta " & lockDir & " e tente de novo."
	end try

	set clipAntes to missing value
	try
		set clipAntes to the clipboard
	end try

	try
		my fluxo(imgPath, capText)
	on error errMsg number errNum
		my limpar(clipAntes)
		error errMsg & " (Se a câmera ou o editor do Status ficaram abertos, feche com o X, sem enviar.)" number errNum
	end try
	my limpar(clipAntes)
	return "Pronto: arte e legenda no editor do Status. Confira e toque em Enviar (o script não envia)."
end run

on fluxo(imgPath, capText)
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
			my garantirFoco()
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
			my garantirFoco()
			set {wx, wy} to position of window 1
			set {ww, wh} to size of window 1
			click at {wx + 40, wy + wh - 105}
			delay 1.5
			if not (exists sheet 1 of window 1) then error "O seletor de arquivos não abriu."

			-- 4. Ir direto ao arquivo (Cmd+Shift+G, caminho colado) e abrir pelo botão "Abrir" (nunca por Enter no editor)
			my garantirFoco()
			keystroke "g" using {command down, shift down}
			delay 1
			set the clipboard to imgPath
			keystroke "v" using {command down}
			delay 0.8
			key code 36 -- Enter só no campo "Ir para a pasta" do seletor (a sheet é conferida logo abaixo)
			delay 1
			if not (exists sheet 1 of window 1) then error "O seletor fechou antes da hora."
			set achouAbrir to false
			set itensSheet to entire contents of sheet 1 of window 1
			repeat with b in itensSheet
				try
					if (role of b is "AXButton") and ((name of b is "Abrir") or (name of b is "Open")) then
						perform action "AXPress" of b
						set achouAbrir to true
						exit repeat
					end if
				end try
			end repeat
			if not achouAbrir then error "Não achei o botão Abrir do seletor."
			delay 3
			if (exists sheet 1 of window 1) then error "A arte não abriu (confira o caminho)."

			-- 5. Legenda: cola no campo do editor (colar nunca envia)
			my garantirFoco()
			set {wx, wy} to position of window 1
			set {ww, wh} to size of window 1
			set the clipboard to capText
			click at {wx + (ww * 0.48), wy + wh - 38}
			delay 0.6
			my garantirFoco()
			keystroke "v" using {command down}
			delay 0.8
		end tell
	end tell
end fluxo

on garantirFoco()
	tell application "System Events"
		if not (frontmost of process "WhatsApp") then error "O WhatsApp saiu do primeiro plano. Parei para não clicar ou colar no app errado."
	end tell
end garantirFoco

on limpar(clipAntes)
	if clipAntes is not missing value then
		try
			set the clipboard to clipAntes
		end try
	end if
	try
		do shell script "rmdir " & quoted form of lockDir
	end try
end limpar

on absoluto(p)
	try
		return do shell script "/bin/realpath -- " & quoted form of p
	on error
		error "Arquivo não encontrado: " & p
	end try
end absoluto

on aparar(t)
	repeat while (t is not "") and ((t ends with linefeed) or (t ends with return))
		if (length of t) is 1 then return ""
		set t to text 1 thru -2 of t
	end repeat
	return t
end aparar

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
