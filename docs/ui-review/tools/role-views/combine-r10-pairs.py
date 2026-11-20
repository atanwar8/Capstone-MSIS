"""Round 10: one PNG per hypothesis for review. Each screen is a row: A (the branch today)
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
    "h74": ("h74 · The reporting structure as the workspace's org chart (RV11: leadership kept in the chain)",
            "P2, Merchandising (Rahul Menon) and Platform (Grace Kim). The team sheet's construction, picked 17 Sep.",
            [("merch-reporting-dialog", "The dialog from the profile card"),
             ("platform-reporting-dialog", "A four-person team: each report with availability and free hours"),
             ("merch-profile-reporting", "The profile's 'Reporting line' tab: the person's own branch is selected, not drawn twice")]),
    "h75": ("h75 · The person profile's header as the workspace's sheet header",
            "P2, Tara Iyer, Calendar tab at 1440 × 900. The header goes from 322 px to 198 px.",
            [("merch-profile-calendar", "Calendar tab: B's foot, with Log time off, is on screen")]),
    "h77": ("h77 · The card shows the title whole",
            "P2, Reliability. 'title · level' was cut on every card; the level is in the profile.",
            [("reliability-cards", "Person cards")]),
    "h78": ("h78 · Any weekly hours from 1 to 40",
            "P2, Add person. 'Other' opens a number field, as the workspace's form takes any number.",
            [("merch-add-person-hours", "The hours row, with 24 typed on B")]),
    "decided": ("Decided (RV13, RV14) · N1, N2 and RF4, for the record",
            "N1 card heads in words · N2 'Remove time off' as a link · RF4 the service's six reasons with the share of the week (D02).",
            [("N1-profile-overview", "N1 · the profile's Overview card heads"),
             ("N2-RF4-add-person-timeoff", "N2 and RF4 · Add person, planned time off"),
             ("RF4-profile-logtimeoff", "RF4 · the profile's Log time off, Part-time chosen")]),
}


def text(d, xy, s, f, fill):
    d.text(xy, s, font=f, fill=fill)


for key, (title, sub, screens) in GROUPS.items():
    rows = []
    for name, caption in screens:
        a, b = PAIRS / f"{key}-{name}-A.png", PAIRS / f"{key}-{name}-B.png"
        imgs = [(lbl, Image.open(p)) for lbl, p in (("A · the branch today", a), (f"B · ab/r10-{key}", b)) if p.exists()]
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
    out.save(OUT / f"r10-{key}.png", optimize=True)
    print(key, out.size)
