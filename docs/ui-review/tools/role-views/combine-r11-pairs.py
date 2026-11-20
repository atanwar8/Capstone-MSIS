"""Round 11: one PNG per hypothesis for review. Each screen is a row: A (the branch today)
and B (the variant) side by side when both fit, stacked otherwise; a B-only screen (what a new
control opens) is a row of its own. A heading names the change. Usage: r9-combine.py <pairs> <out>"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

PAIRS, OUT = Path(sys.argv[1]), Path(sys.argv[2])
OUT.mkdir(parents=True, exist_ok=True)
BG, FG, MUT, AMB = (11, 11, 11), (238, 238, 238), (150, 150, 150), (239, 165, 32)
F = "/System/Library/Fonts/Helvetica.ttc"
title_f, sub_f, side_f = ImageFont.truetype(F, 26), ImageFont.truetype(F, 17), ImageFont.truetype(F, 15)

GROUPS = {
    "h63": ("h63 · The phase strip in launch order", "P1, the Deliverables board. Sorted by start, L6 came before L5.",
            [("phase-strip", "The launch path over the board")]),
    "h64": ("h64 · Health and stage named apart", "P1. The chips filter by computed health; the columns are the recorded stage (D09, I-13).",
            [("board-head", "The board's head and column heads")]),
    "h65": ("h65 · A card leads with the name", "P1. The code becomes the small label beneath, as in the Deliverables table.",
            [("accepted-cards", "The Accepted column")]),
    "h66": ("h66 · 'waits on 1' in words, and the panel counts the same", "P1, C-16 Facets and synonyms configured.",
            [("c16-card-and-panel", "The card and its panel")]),
    "h67": ("h67 · One scroll, with the column heads kept in view", "P1, 1440 × 900, after scrolling 1500 px into the board.",
            [("scrolled-into-board", "The board after the same scroll")]),
}


def text(d, xy, s, f, fill):
    d.text(xy, s, font=f, fill=fill)


for key, (title, sub, screens) in GROUPS.items():
    rows = []
    for name, caption in screens:
        a, b = PAIRS / f"{key}-{name}-A.png", PAIRS / f"{key}-{name}-B.png"
        imgs = [(lbl, Image.open(p)) for lbl, p in (("A · the branch today", a), (f"B · ab/r11-{key}", b)) if p.exists()]
        side = len(imgs) == 2 and sum(i.width for _, i in imgs) <= 1500
        rows.append((caption, imgs, side))
    probe = ImageDraw.Draw(Image.new("RGB", (1, 1)))
    W = max(
        max((sum(i.width for _, i in imgs) + 24 * (len(imgs) - 1)) if side else max(i.width for _, i in imgs) for _, imgs, side in rows),
        900,
        int(probe.textlength(sub + "  All data synthetic.", font=sub_f)),
        int(probe.textlength(title, font=title_f)),
        max(int(probe.textlength(c, font=sub_f)) for c, _, _ in rows),
    ) + 48
    H = 110 + sum(40 + ((max(i.height for _, i in imgs) + 28) if side else sum(i.height + 28 for _, i in imgs) + 8 * (len(imgs) - 1)) + 24 for _, imgs, side in rows)
    out = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(out)
    text(d, (24, 22), title, title_f, FG)
    text(d, (24, 60), sub + "  All data synthetic.", sub_f, MUT)
    y = 110
    for caption, imgs, side in rows:
        text(d, (24, y), caption, sub_f, FG)
        y += 34
        x = 24
        for lbl, im in imgs:
            text(d, (x, y), lbl, side_f, AMB if lbl.startswith("B") else MUT)
            out.paste(im, (x, y + 24))
            if side:
                x += im.width + 24
            else:
                y += im.height + 28 + 8
        y += (max(i.height for _, i in imgs) + 28 if side else 0) + 30
    out = out.crop((0, 0, W, y))
    out.save(OUT / f"r11-{key}.png", optimize=True)
    print(key, out.size)
