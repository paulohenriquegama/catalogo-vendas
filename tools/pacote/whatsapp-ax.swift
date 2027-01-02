// Leitor de acessibilidade do app WhatsApp para Mac, usado por preparar-grupo.applescript.
// Só lê a tela e aperta o botão da linha de uma conversa. NUNCA aperta Enviar.
//
// Uso: whatsapp-ax <comando> [nome]
//   conversa          título da conversa aberta (vazio se nenhuma)
//   previa            "sim" se a prévia de envio de imagem está aberta, senão "nao"
//   destino           destino mostrado na prévia (ex.: MORADA BUSINESS)
//   foco              descrição do campo focado
//   abrir <nome>      aperta a linha da lista cujo título é <nome> (ou "Comunidade, <nome>"); imprime ok ou nao
//   focar-compor      põe o foco no campo "Compor mensagem" da conversa; imprime ok ou nao
//   pos-compor        centro do campo "Compor mensagem" (x,y), para um clique real
//   focar-legenda     põe o foco no campo de legenda da prévia; imprime ok ou nao
//
// Precisa da permissão de Acessibilidade do app que roda o script (a mesma do osascript).

import Cocoa
import ApplicationServices

struct Item {
    let ref: AXUIElement
    let role: String
    let desc: String
    let value: String
    let pos: CGPoint
}

func attr(_ e: AXUIElement, _ a: String) -> AnyObject? {
    var v: CFTypeRef?
    return AXUIElementCopyAttributeValue(e, a as CFString, &v) == .success ? (v as AnyObject?) : nil
}

func limpo(_ s: String) -> String {
    let marcas: Set<Character> = ["\u{200E}", "\u{200F}", "\u{202A}", "\u{202C}"]
    return String(s.filter { !marcas.contains($0) }).trimmingCharacters(in: .whitespacesAndNewlines)
}


// Tira sufixos que o WhatsApp acrescenta à linha ("15 mensagens não lidas", "Silenciada", "Fixada").
func semSufixos(_ desc: String) -> String {
    var partes = desc.components(separatedBy: ", ").map { limpo($0) }
    let sufixo = try! NSRegularExpression(pattern: "^(\\d+ mensagens? não lidas?|Silenciada|Fixada|Marcada como não lida)$")
    while let ultima = partes.last, partes.count > 1,
          sufixo.firstMatch(in: ultima, range: NSRange(ultima.startIndex..., in: ultima)) != nil {
        partes.removeLast()
    }
    return partes.joined(separator: ", ")
}

func casa(_ desc: String, _ nome: String) -> Bool {
    let base = semSufixos(desc)
    return base == nome || base.hasSuffix(", " + nome)
}

func coletar(_ e: AXUIElement, _ depth: Int, _ out: inout [Item]) {
    let role = attr(e, "AXRole") as? String ?? ""
    let desc = limpo(attr(e, "AXDescription") as? String ?? "")
    let value = limpo((attr(e, "AXValue") as? String) ?? "")
    var p = CGPoint.zero
    if let v = attr(e, "AXPosition") { AXValueGetValue(v as! AXValue, .cgPoint, &p) }
    out.append(Item(ref: e, role: role, desc: desc, value: value, pos: p))
    if depth > 40 { return }
    if let kids = attr(e, "AXChildren") as? [AXUIElement] {
        for k in kids { coletar(k, depth + 1, &out) }
    }
}

guard AXIsProcessTrusted() else { FileHandle.standardError.write("Sem permissão de Acessibilidade.\n".data(using: .utf8)!); exit(2) }
guard let app = NSWorkspace.shared.runningApplications.first(where: { $0.bundleIdentifier == "net.whatsapp.WhatsApp" }) else {
    FileHandle.standardError.write("WhatsApp não está aberto.\n".data(using: .utf8)!); exit(3)
}
let args = CommandLine.arguments
let cmd = args.count > 1 ? args[1] : ""
let root = AXUIElementCreateApplication(app.processIdentifier)
var itens: [Item] = []
if let wins = attr(root, "AXWindows") as? [AXUIElement], let w = wins.first { coletar(w, 0, &itens) }

let prefixoConversa = "Mensagens na conversa com "
let compor = itens.first { $0.role == "AXTextArea" && $0.desc.contains("Compor mensagem") }
let areaLegenda = itens.first { $0.role == "AXTextArea" && !$0.desc.contains("Compor mensagem") && $0.pos.x > 300 }
let emPrevia = (compor == nil && areaLegenda != nil)

switch cmd {
case "conversa":
    if let g = itens.first(where: { $0.desc.hasPrefix(prefixoConversa) && $0.pos.x > 600 }) {
        print(limpo(String(g.desc.dropFirst(prefixoConversa.count))))
    } else {
        print("")
    }
case "previa":
    print(emPrevia ? "sim" : "nao")
case "destino":
    if emPrevia, let b = itens.first(where: { $0.role == "AXButton" && $0.pos.x < 300 && $0.pos.y > 780 && !$0.desc.isEmpty }) {
        print(b.desc)
    } else {
        print("")
    }
case "foco":
    if let f = attr(root, "AXFocusedUIElement") {
        print(limpo(attr(f as! AXUIElement, "AXDescription") as? String ?? ""))
    } else {
        print("")
    }
case "abrir":
    let nome = args.count > 2 ? limpo(args[2]) : ""
    guard !nome.isEmpty else { print("nao"); exit(0) }
    // Linha de conversa = botão (ou grupo/elemento, conforme o momento) cujo título é o nome (ou "Comunidade, nome" para grupos de comunidade).
    let candidatos = itens.filter { $0.pos.x < 570 && ["AXButton", "AXGroup", "AXGenericElement"].contains($0.role) && casa($0.desc, nome) }
    // Aperta o candidato (e seus pais, de baixo para cima) até a conversa realmente abrir.
    func abriu() -> Bool {
        var novos: [Item] = []
        if let wins = attr(root, "AXWindows") as? [AXUIElement], let w = wins.first { coletar(w, 0, &novos) }
        return novos.contains { $0.desc == prefixoConversa + nome && $0.pos.x > 600 }
    }
    let ordenados = candidatos.sorted { ($0.role == "AXButton" ? 0 : 1) < ($1.role == "AXButton" ? 0 : 1) }
    for c in ordenados {
        var el: AXUIElement? = c.ref
        var subiu = 0
        while let atual = el, subiu < 8 {
            if AXUIElementPerformAction(atual, "AXPress" as CFString) == .success {
                Thread.sleep(forTimeInterval: 1.2)
                if abriu() { print("ok"); exit(0) }
            }
            el = attr(atual, "AXParent").map { $0 as! AXUIElement }
            subiu += 1
        }
    }
    print("nao")
case "focar-compor":
    if let c = compor,
       AXUIElementSetAttributeValue(c.ref, "AXFocused" as CFString, true as CFTypeRef) == .success {
        print("ok")
    } else {
        print("nao")
    }
case "pos-compor":
    if let c = compor, let sz = attr(c.ref, "AXSize") {
        var t = CGSize.zero
        AXValueGetValue(sz as! AXValue, .cgSize, &t)
        print("\(Int(c.pos.x + t.width / 2)),\(Int(c.pos.y + t.height / 2))")
    } else {
        print("")
    }
case "focar-legenda":
    if let a = areaLegenda,
       AXUIElementSetAttributeValue(a.ref, "AXFocused" as CFString, true as CFTypeRef) == .success {
        print("ok")
    } else {
        print("nao")
    }
default:
    FileHandle.standardError.write("Comando desconhecido: \(cmd)\n".data(using: .utf8)!)
    exit(1)
}
