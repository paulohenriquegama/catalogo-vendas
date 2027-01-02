-- Prepara uma postagem (arte + legenda) num GRUPO do WhatsApp para Mac e PARA antes de enviar.
-- O script nunca aperta o botão de enviar: quem confere e clica no botão verde é o Paulo.
--
-- Uso:  osascript tools/pacote/preparar-grupo.applescript "<nome do grupo>" <arte.png> <legenda.txt>
--
-- Segurança (o que o script confere antes de colar qualquer coisa):
--   1. o grupo precisa estar na lista fixa abaixo (nomes exatos);
--   2. depois de abrir pela busca, o título da conversa aberta precisa ser IDÊNTICO ao nome pedido;
--   3. depois de colar a arte, o destino mostrado na prévia também precisa ser idêntico.
-- Se qualquer conferência falhar, o script para com uma mensagem e não cola mais nada.
--
-- Precisa de: app WhatsApp aberto na janela principal (pt-BR), Acessibilidade para o app que roda
-- o script, e Xcode Command Line Tools (compila tools/pacote/whatsapp-ax.swift na primeira vez).
-- Usa teclas reais: a tela fica ocupada por alguns segundos. Não roda com o Mac dormindo ou bloqueado.

property gruposPermitidos : {"MORADA BUSINESS"}
property lockDir : "/tmp/e13-preparar-status.lock"

on run argv
	if (count of argv) < 3 then error "Uso: osascript preparar-grupo.applescript \"<nome do grupo>\" <arte.png> <legenda.txt>"
	set grupo to item 1 of argv
	if gruposPermitidos does not contain grupo then
		error "Grupo fora da lista permitida: " & grupo & ". Permitidos: " & (my juntar(gruposPermitidos))
	end if
	set imgPath to my absoluto(item 2 of argv)
	set capPath to my absoluto(item 3 of argv)
	set capText to my aparar(read (POSIX file capPath) as «class utf8»)
	if capText is "" then error "A legenda está vazia: " & capPath
	set ax to my prepararLeitor()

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
		my fluxo(ax, grupo, imgPath, capText)
	on error errMsg number errNum
		my limpar(clipAntes)
		error errMsg & " (Se a prévia ficou aberta, feche com o X, sem enviar.)" number errNum
	end try
	my limpar(clipAntes)
	return "Pronto: arte e legenda na prévia do grupo " & grupo & ". Confira e clique no botão verde de enviar (o script não envia)."
end run

on fluxo(ax, grupo, imgPath, capText)
	tell application "WhatsApp" to activate
	delay 1
	tell application "System Events"
		tell process "WhatsApp"
			set frontmost to true
			if (count of windows) is 0 then error "WhatsApp sem janela: abra a janela principal."
			if (exists sheet 1 of window 1) then error "Há um seletor de arquivos aberto no WhatsApp. Feche e tente de novo."
		end tell
	end tell
	if (my ler(ax, "previa")) is "sim" then error "Já existe uma prévia de envio aberta no WhatsApp. Feche e tente de novo."

	-- 1. Busca pelo nome (Cmd+F foca a busca; o nome entra colado)
	my garantirFoco()
	tell application "System Events"
		keystroke "f" using {command down}
		delay 0.6
		keystroke "a" using {command down}
		set the clipboard to grupo
		keystroke "v" using {command down}
	end tell
	delay 1.5

	-- 2. Abre a linha cujo título é exatamente o nome
	set abriu to false
	repeat 6 times
		if (my ler2(ax, "abrir", grupo)) is "ok" then
			set abriu to true
			exit repeat
		end if
		delay 1
	end repeat
	if not abriu then error "Não achei na lista a conversa chamada exatamente \"" & grupo & "\"."
	delay 2

	-- 3. Conferência do título da conversa aberta
	set aberta to my ler(ax, "conversa")
	if aberta is not grupo then error "A conversa aberta é \"" & aberta & "\", não \"" & grupo & "\". Parei sem colar nada."
	set focou to false
	repeat 6 times
		if (my ler(ax, "focar-compor")) is "ok" then
			delay 0.5
			if (my ler(ax, "foco")) is "Compor mensagem" then
				set focou to true
				exit repeat
			end if
		end if
		-- AXFocused não pegou (o chat já estava aberto): clique real no centro do campo de mensagem
		set centro to my ler(ax, "pos-compor")
		if centro is not "" then
			my garantirFoco()
			set AppleScript's text item delimiters to ","
			set xy to text items of centro
			set AppleScript's text item delimiters to ""
			tell application "System Events" to click at {(item 1 of xy) as integer, (item 2 of xy) as integer}
			delay 0.6
			if (my ler(ax, "foco")) is "Compor mensagem" then
				set focou to true
				exit repeat
			end if
		end if
		delay 0.8
	end repeat
	if not focou then error "O campo de mensagem não pegou o foco. Parei sem colar nada."

	-- 4. Cola a arte (a imagem vai pelo clipboard; colar abre a prévia e não envia)
	my garantirFoco()
	set the clipboard to (read (POSIX file imgPath) as «class PNGf»)
	delay 0.5
	tell application "System Events" to keystroke "v" using {command down}
	delay 2.5
	if (my ler(ax, "previa")) is not "sim" then error "A prévia da imagem não abriu."
	set destino to my ler(ax, "destino")
	if destino is not grupo then error "O destino da prévia é \"" & destino & "\", não \"" & grupo & "\". Parei: feche a prévia sem enviar."

	-- 5. Legenda: foco no campo da prévia e colar (colar nunca envia)
	if (my ler(ax, "focar-legenda")) is not "ok" then error "Não achei o campo da legenda na prévia."
	delay 0.4
	my garantirFoco()
	set the clipboard to capText
	delay 0.3
	tell application "System Events" to keystroke "v" using {command down}
	delay 0.8
end fluxo

on prepararLeitor()
	set fonte to my absoluto("tools/pacote/whatsapp-ax.swift")
	set binario to (do shell script "echo $HOME") & "/.cache/vendas-pacote/whatsapp-ax"
	try
		do shell script "mkdir -p \"$HOME/.cache/vendas-pacote\" && { [ -x " & quoted form of binario & " ] && [ " & quoted form of binario & " -nt " & quoted form of fonte & " ] || /usr/bin/swiftc -O " & quoted form of fonte & " -o " & quoted form of binario & "; }"
	on error errMsg
		error "Não consegui preparar o leitor de tela (whatsapp-ax.swift): " & errMsg
	end try
	return binario
end prepararLeitor

on ler(ax, comando)
	return my executar(quoted form of ax & " " & comando, comando)
end ler

on ler2(ax, comando, arg)
	return my executar(quoted form of ax & " " & comando & " " & quoted form of arg, comando)
end ler2

on executar(linha, comando)
	try
		return do shell script linha
	on error errMsg
		error "Leitor de tela falhou (" & comando & "): " & errMsg
	end try
end executar

on garantirFoco()
	tell application "System Events"
		if not (frontmost of process "WhatsApp") then error "O WhatsApp saiu do primeiro plano. Parei para não colar no app errado."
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

on juntar(lista)
	set AppleScript's text item delimiters to ", "
	set s to lista as text
	set AppleScript's text item delimiters to ""
	return s
end juntar
