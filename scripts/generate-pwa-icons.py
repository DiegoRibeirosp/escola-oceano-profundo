#!/usr/bin/env python3
"""Gera os ícones PNG do PWA da Escola Oceano Profundo de Deus.

Recria, com Pillow, o desenho do logo (public/logo-escola.svg):
fundo azul profundo, círculo, cruz dourada, livro aberto e ondas.

Uso (na raiz do repositório):
    pip install pillow
    python3 scripts/generate-pwa-icons.py

Gera:
    public/icon-192.png        (Android / manifest)
    public/icon-512.png        (Android / manifest, maskable)
    public/apple-touch-icon.png (iOS, 180x180, sem cantos transparentes)

Sem esses PNGs o manifest referencia arquivos que não existem e o
Chrome não oferece a instalação do app no Android.
"""

import math
import os
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
OUT = Path(os.environ.get("PWA_ICON_OUT", ROOT / "public"))

DEEP = (10, 27, 51)  # #0A1B33
TEAL = (15, 76, 92)  # #0F4C5C
GLOW = (54, 168, 170)  # #36A8AA
LIGHT_TEAL = (167, 232, 217)  # #A7E8D9
GOLD = (212, 168, 87)  # #D4A857
CREAM = (244, 226, 178)  # #F4E2B2
LIGHT = (255, 240, 199)  # #FFF0C7


def _wave(draw, size, base_y, amp, color, width):
    pts = []
    steps = 48
    for i in range(steps + 1):
        x = size * i / steps
        y = base_y + amp * math.sin(2 * math.pi * i / steps * 1.5)
        pts.append((x, y))
    draw.line(pts, fill=color, width=width, joint="curve")


def make_icon(size, path, apple=False):
    img = Image.new("RGBA", (size, size), DEEP + (255,))
    d = ImageDraw.Draw(img, "RGBA")
    u = size / 512  # unidade de escala (desenho feito numa grade 512)

    # Círculo central
    d.ellipse([78 * u, 62 * u, 434 * u, 418 * u], fill=TEAL + (255,))
    d.ellipse([92 * u, 76 * u, 420 * u, 404 * u], outline=GOLD + (255,), width=max(3, int(10 * u)))

    # Cruz dourada no topo do círculo
    cx = 256 * u
    d.rectangle([cx - 6 * u, 96 * u, cx + 6 * u, 158 * u], fill=LIGHT + (255,))
    d.rectangle([cx - 26 * u, 116 * u, cx + 26 * u, 128 * u], fill=LIGHT + (255,))

    # Livro aberto
    book_top = 190 * u
    book_bottom = 318 * u
    mid_x = 256 * u
    d.polygon(
        [
            (98 * u, book_top + 8 * u),
            (mid_x, book_top + 38 * u),
            (mid_x, book_bottom),
            (98 * u, book_bottom - 28 * u),
        ],
        fill=CREAM + (255,),
    )
    d.polygon(
        [
            (414 * u, book_top + 8 * u),
            (mid_x, book_top + 38 * u),
            (mid_x, book_bottom),
            (414 * u, book_bottom - 28 * u),
        ],
        fill=(232, 200, 121, 255),
    )
    d.line([(mid_x, book_top + 38 * u), (mid_x, book_bottom)], fill=(154, 107, 42, 255), width=max(3, int(6 * u)))
    for i, y in enumerate((218, 244, 270)):
        d.line([(122 * u, y * u), (236 * u, (y + 12) * u)], fill=(154, 118, 58, 255), width=max(2, int(4 * u)))
        d.line([(390 * u, y * u), (276 * u, (y + 12) * u)], fill=(154, 118, 58, 255), width=max(2, int(4 * u)))

    # Ondas na base
    w = max(3, int(size * 0.012))
    _wave(d, size, 368 * u, 14 * u, GLOW + (255,), w)
    _wave(d, size, 408 * u, 14 * u, (22, 120, 138, 255), w)
    _wave(d, size, 448 * u, 12 * u, LIGHT_TEAL + (255,), max(2, w - 1))

    # Anel dourado externo
    d.ellipse([10 * u, 10 * u, 502 * u, 502 * u], outline=GOLD + (255,), width=max(3, int(6 * u)))

    if not apple:
        # Cantos arredondados (ícone maskable do Android)
        mask = Image.new("L", (size, size), 0)
        md = ImageDraw.Draw(mask)
        md.rounded_rectangle([0, 0, size - 1, size - 1], radius=int(size * 0.22), fill=255)
        img.putalpha(mask)
        img.save(path, "PNG")
    else:
        # iOS aplica a própria máscara: fundo precisa cobrir o quadrado todo
        img.convert("RGB").save(path, "PNG")
    print(f"gerado {path} ({size}x{size})")


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    make_icon(512, OUT / "icon-512.png")
    make_icon(192, OUT / "icon-192.png")
    make_icon(180, OUT / "apple-touch-icon.png", apple=True)


if __name__ == "__main__":
    main()
