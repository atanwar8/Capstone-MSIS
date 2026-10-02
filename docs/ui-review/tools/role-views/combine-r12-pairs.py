"""Round 12: one PNG per hypothesis for review. Each screen is a row: A (the branch today)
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
    "h68": ("h68 · Leadership opens what changed since the last check-in", "P3. The Overview's link and its check-in summary sheet (P11).",
            [("answers", "Under the two answers"), ("checkin-sheet", "B · the sheet the link opens")]),
    "h69": ("h69 · Decisions read as the Inbox's, with the optional note", "P3, a resource plan the program manager sent (throwaway database).",
            [("decisions", "The Decisions section")]),
    "h70": ("h70 · The Budget card in the Overview's words", "P3. 'Under by', 'over by', 'At budget' (D03).",
            [("budget-card", "The Budget answer")]),
    "h71": ("h71 · Delivery pace is the Overview's chart", "P3. One component draws the chart on both pages.",
            [("delivery-pace", "The Delivery pace card")]),
    "h72": ("h72 · Sign-in: the moving column, with and without (RV9) · recommended: keep A", "B is built and kept on its branch; A is kept on the work branch (RV1: replace nothing major Aryan built).",
            [("signin", "The sign-in page, team manager chosen")]),
    "h73": ("h73 · A person at the door reads as inside", "The account rows use the workspace's Person with the roles held, as 'Preview as'.",
            [("signin-account", "The sign-in page, program manager chosen")]),
}


def text(d, xy, s, f, fill):
    d.text(xy, s, font=f, fill=fill)


for key, (title, sub, screens) in GROUPS.items():
    rows = []
    for name, caption in screens:
        a, b = PAIRS / f"{key}-{name}-A.png", PAIRS / f"{key}-{name}-B.png"
        imgs = [(lbl, Image.open(p)) for lbl, p in (("A · the branch today", a), (f"B · ab/r12-{key}", b)) if p.exists()]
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
    out.save(OUT / f"r12-{key}.png", optimize=True)
    print(key, out.size)
