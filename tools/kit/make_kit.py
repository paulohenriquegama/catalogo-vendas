#!/usr/bin/env python3
"""Gera o kit de anúncio OLX de um produto (Tech The).

Uso:
  python3 tools/kit/make_kit.py P007 <pasta-de-fotos> <dados.json> [--no-site] [--site-img-dir DIR]

- Fotos: a primeira (ordem alfabética) é a capa e vira site/img/items/<id>.jpg;
  as demais (até 3) viram fotos de detalhe.
- dados.json (campos): nome, titulo (opcional), marca, estado, preco, preco_promo,
  selo, caracteristicas (lista, 4 a 6), descricao, categoria_olx, conferir (lista).
- Saída: kits/<id>/01-capa.jpg ... 0N-ficha.jpg (1200x900, no máx. 6) e olx.txt.
Só Pillow. Nenhuma imagem é gerada por IA: são composições das fotos dadas.
"""
import json
import re
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parents[2]
W, H = 1200, 900
EXTS = {".jpg", ".jpeg", ".png", ".webp"}


def tokens(brand="techthe"):
    """Lê as variáveis do bloco [data-brand="<brand>"] de tokens.css."""
    css = (ROOT / "site/css/tokens.css").read_text(encoding="utf-8")
    block = re.search(r'\[data-brand="%s"\]\s*\{(.*?)\}' % brand, css, re.S).group(1)
    return dict(re.findall(r"--([\w-]+):\s*([^;]+);", block))


T = tokens()
BG, SURFACE, TEXT, MUTED = T["bg"], T["surface"], T["text"], T["muted"]
PRIMARY, ON_PRIMARY, ACCENT, ON_ACCENT = T["primary"], T["on-primary"], T["accent"], T["on-accent"]
LINE, HERO_BG, HERO_TEXT, HERO_ACCENT = T["line"], T["hero-bg"], T["hero-text"], T["hero-accent"]
HEAD_W = int(T.get("head-weight", "800"))


def font(name, size, weight):
    f = ImageFont.truetype(str(ROOT / "site/fonts" / f"{name}.woff2"), size)
    try:
        f.set_variation_by_axes([weight])
    except Exception:
        pass
    return f


def head(size):
    return font("Archivo", size, HEAD_W)


def body(size, weight=500):
    return font("Inter", size, weight)


def wrap(draw, text, fnt, max_w, max_lines=None):
    words, lines, cur = text.split(), [], ""
    for w in words:
        t = (cur + " " + w).strip()
        if draw.textlength(t, font=fnt) <= max_w or not cur:
            cur = t
        else:
            lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    if max_lines and len(lines) > max_lines:
        lines = lines[:max_lines]
        lines[-1] = lines[-1].rstrip(" ,.;") + "…"
    return lines


def load(path):
    im = Image.open(path)
    im = ImageOps.exif_transpose(im)
    if im.mode in ("RGBA", "LA", "P"):
        im = im.convert("RGBA")
        bg = Image.new("RGB", im.size, "white")
        bg.paste(im, mask=im.split()[-1])
        return bg
    return im.convert("RGB")


def rrect(draw, box, r, fill, outline=None, width=1):
    draw.rounded_rectangle(box, r, fill=fill, outline=outline, width=width)


def photo_card(canvas, photo, box, pad=28):
    """Foto inteira (sem cortar) dentro de um cartão branco com margem."""
    x0, y0, x1, y1 = box
    d = ImageDraw.Draw(canvas)
    rrect(d, box, 22, SURFACE, LINE, 2)
    im = photo.copy()
    im.thumbnail((x1 - x0 - 2 * pad, y1 - y0 - 2 * pad), Image.LANCZOS)
    canvas.paste(im, (x0 + (x1 - x0 - im.width) // 2, y0 + (y1 - y0 - im.height) // 2))


def header(canvas, nome):
    d = ImageDraw.Draw(canvas)
    d.rectangle((0, 0, W, 96), fill=HERO_BG)
    sym = Image.open(ROOT / "site/img/brand/tt-simbolo.webp").convert("RGBA").resize((72, 72), Image.LANCZOS)
    canvas.paste(sym, (28, 12), sym)
    d.text((118, 48), "Loja Tech The", font=head(34), fill=HERO_TEXT, anchor="lm")
    return d


def footer_name(canvas, nome, y=800):
    d = ImageDraw.Draw(canvas)
    f = head(34)
    lines = wrap(d, nome, f, W - 80, 2)
    yy = y + (50 - 22 * len(lines) + 22 if len(lines) > 1 else 22)
    for ln in lines:
        d.text((W // 2, yy), ln, font=f, fill=TEXT, anchor="mm")
        yy += 42


def badge(canvas, text, xy):
    d = ImageDraw.Draw(canvas)
    f = head(44)
    w = int(d.textlength(text, font=f)) + 56
    x, y = xy
    rrect(d, (x, y, x + w, y + 76), 38, ACCENT)
    d.text((x + w // 2, y + 38), text, font=f, fill=ON_ACCENT, anchor="mm")


def cover(photo, dados):
    c = Image.new("RGB", (W, H), BG)
    d = header(c, dados["nome"])
    photo_card(c, photo, (150, 124, 1050, 770))
    if dados.get("selo"):
        badge(c, dados["selo"], (60, 150))
    d = ImageDraw.Draw(c)
    d.rectangle((0, 790, W, H), fill=SURFACE)
    d.line((0, 790, W, 790), fill=LINE, width=2)
    footer_name(c, dados["nome"], 800)
    return c


def detail(photo, dados, n):
    c = Image.new("RGB", (W, H), BG)
    header(c, dados["nome"])
    photo_card(c, photo, (90, 124, 1110, 840), pad=24)
    return c


def icon_check(d, cx, cy, r):
    d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=PRIMARY)
    d.line([(cx - r * .45, cy + r * .02), (cx - r * .1, cy + r * .4), (cx + r * .5, cy - r * .35)],
           fill=ON_PRIMARY, width=max(4, r // 5), joint="curve")


def sheet(photo, dados):
    c = Image.new("RGB", (W, H), BG)
    header(c, dados["nome"])
    d = ImageDraw.Draw(c)
    # miniatura da foto à esquerda
    photo_card(c, photo, (50, 130, 430, 560), pad=16)
    d.text((470, 150), "Características", font=head(52), fill=PRIMARY, anchor="lt")
    itens = dados.get("caracteristicas", [])[:6]
    f = body(32, 600)
    y, top = 232, 232
    avail = 800 - top
    step = min(112, avail // max(1, len(itens)))
    for it in itens:
        icon_check(d, 500, y + 30, 22)
        lines = wrap(d, it, f, 640, 2)
        ty = y + 30 - (len(lines) * 40) // 2 + 20
        for ln in lines:
            d.text((545, ty), ln, font=f, fill=TEXT, anchor="lm")
            ty += 40
        y += step
    # faixa inferior: nome e estado (sem preço na imagem)
    d.rectangle((0, 820, W, H), fill=HERO_BG)
    estado = dados.get("estado", "")
    txt = dados["nome"] if not estado else f"{dados['nome']}"
    ln = wrap(d, txt, head(28), W - 300, 1)[0]
    d.text((40, 860), ln, font=head(28), fill=HERO_TEXT, anchor="lm")
    if estado:
        e = estado.capitalize()
        ef = head(30)
        ew = int(d.textlength(e, font=ef)) + 44
        rrect(d, (W - 40 - ew, 836, W - 40, 884), 24, ACCENT)
        d.text((W - 40 - ew // 2, 860), e, font=ef, fill=ON_ACCENT, anchor="mm")
    return c


def titulo_olx(dados):
    t = (dados.get("titulo") or dados["nome"]).strip()
    aviso = None
    if len(t) > 90:
        cut = t[:90].rsplit(" ", 1)[0]
        aviso = f"Título cortado de {len(t)} para {len(cut)} caracteres; revise."
        t = cut
    return t, aviso


def preco_txt(v):
    return f"R$ {v}" if v else ""


def olx_txt(dados, n_imgs):
    titulo, aviso = titulo_olx(dados)
    linhas = []
    if dados.get("descricao"):
        linhas += [dados["descricao"].strip(), ""]
    if dados.get("caracteristicas"):
        linhas.append("Características:")
        linhas += [f"- {c}" for c in dados["caracteristicas"]]
        linhas.append("")
    if dados.get("estado"):
        linhas.append(f"Estado: {dados['estado']}")
    p, promo = dados.get("preco"), dados.get("preco_promo")
    if promo:
        linhas.append(f"Preço: {preco_txt(promo)} (de {preco_txt(p)})")
    elif p:
        linhas.append(f"Preço: {preco_txt(p)}")
    desc = "\n".join(linhas).strip()
    if len(desc) > 6000:
        desc = desc[:5990].rsplit(" ", 1)[0] + "..."
    conferir = list(dados.get("conferir", []))
    if aviso:
        conferir.append(aviso)
    conferir.append("Conferir no app da OLX o limite de fotos da conta (padrão: 6).")
    conferir.append("Se o produto estiver em mãos, trocar as fotos pelas próprias e refazer o kit.")
    out = [
        f"TÍTULO ({len(titulo)}/90)", titulo, "",
        f"CATEGORIA OLX (sugestão)", dados.get("categoria_olx") or "Eletrônicos e celulares", "",
        f"DESCRIÇÃO ({len(desc)}/6000)", desc, "",
        f"IMAGENS ({n_imgs}, 1200 x 900): enviar na ordem dos arquivos 01 a {n_imgs:02d}.", "",
        "CONFERIR",
    ] + [f"- {c}" for c in conferir]
    return "\n".join(out) + "\n"


def save_site_image(first, dest):
    im = first.copy()
    im.thumbnail((1200, 1200), Image.LANCZOS)
    dest.parent.mkdir(parents=True, exist_ok=True)
    im.save(dest, "JPEG", quality=82, optimize=True, progressive=True)


def main(argv):
    args = [a for a in argv if not a.startswith("--")]
    no_site = "--no-site" in argv
    site_dir = ROOT / "site/img/items"
    if "--site-img-dir" in argv:
        site_dir = Path(argv[argv.index("--site-img-dir") + 1])
        args = [a for a in args if a != str(site_dir)]
    if len(args) != 3:
        sys.exit(__doc__)
    pid, pasta, js = args[0], Path(args[1]), Path(args[2])
    dados = json.loads(js.read_text(encoding="utf-8"))
    fotos = sorted(p for p in pasta.iterdir() if p.suffix.lower() in EXTS and not p.name.startswith("."))
    if not fotos:
        sys.exit(f"Nenhuma foto em {pasta}")
    imgs = [load(p) for p in fotos]

    out = ROOT / "kits" / pid
    out.mkdir(parents=True, exist_ok=True)
    for old in out.glob("0*.jpg"):
        old.unlink()
    pecas = [("capa", cover(imgs[0], dados))]
    for i, im in enumerate(imgs[1:4], start=2):
        pecas.append((f"detalhe{i-1}", detail(im, dados, i)))
    if dados.get("caracteristicas"):
        pecas.append(("ficha", sheet(imgs[0], dados)))
    pecas = pecas[:6]
    # a ficha sempre fica por último (06 se houver 6)
    for i, (nome, im) in enumerate(pecas, start=1):
        im.save(out / f"{i:02d}-{nome}.jpg", "JPEG", quality=88, optimize=True)
    (out / "olx.txt").write_text(olx_txt(dados, len(pecas)), encoding="utf-8")
    if not no_site:
        save_site_image(imgs[0], site_dir / f"{pid}.jpg")
    print(f"Kit {pid}: {len(pecas)} imagens em {out}" + ("" if no_site else f"; foto do site em {site_dir / (pid + '.jpg')}"))


if __name__ == "__main__":
    main(sys.argv[1:])
