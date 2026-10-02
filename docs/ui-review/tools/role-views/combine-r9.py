"""Round 9: one PNG per hypothesis for review. Each screen is a row: A (the branch today)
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
    "h58": ("h58 · Needs you: acknowledge or dispute, with an optional note",
            "P2, Search (Rahul Menon). A notice could only be acknowledged; B adds Dispute and the Inbox's optional note (F4, Q10).",
            [("search-needs-you", "Needs you: B's rows are taller (the note link), so the tile row grows with four notices"),
             ("search-note-open", "B · 'Add a note' opened and typed; the note goes with whichever answer is clicked")]),
    "h59": ("h59 · A deliverable opens its check-in; Start and Mark delivered go",
            "P2, Merchandising, Due next → C-15. A moves the stage with one click; B opens the workspace's own check-in sheet (F2, D09).",
            [("merch-deliverable", "The deliverable dialog"),
             ("merch-checkin-sheet", "B · 'Record check-in' opens the same sheet the Deliverables table opens")]),
    "h60": ("h60 · Due next says what each deliverable waits on, and whether it slipped",
            "P2. One line under each row from the dependencies and the upstream forecast (02 §4.4 'what am I owed?').",
            [("search-due-next", "Search: C-16 and C-17 wait on C-05 (Product Data), 12 days late"),
             ("merch-due-next", "Merchandising: C-15's upstream is delivered; C-18 waits on nothing")]),
    "h61": ("h61 · A manager of two teams switches between them",
            "P2, Rahul Menon (Search and Merchandising). A needs a second sign-in; B carries both teams in the page head.",
            [("merch-head", "The page head after signing in to Merchandising"),
             ("switched-to-search", "B · Search chosen: people, tiles, Due next and the address follow")]),
    "h62": ("h62 · Add person: plain confirmation, and import from a file",
            "P2, Merchandising. Two separate commits, so either part can be taken alone.",
            [("merch-form", "Part 2 · the form: B adds the workspace's 'Import people from a file'"),
             ("merch-import", "B · the link opens the same import as People & capacity (h53)"),
             ("merch-saved", "Part 1 · after 'Add to team': A's animated diagram vs B's plain confirmation (the toast is the same on both)")]),
    "phone": ("Fix · the leadership page fits a phone screen again",
              "390 px. A is 85 px wider than the screen: the synthetic marker and the account menu are cut off (since 70a5abe).",
              [("leadership-390", "Leadership: B shortens the marker to 'Synthetic data' (the workspace's R-01) and lets the picker shrink"),
               ("team-390", "Team page: the same short marker; nothing else changes")]),
}


def text(d, xy, s, f, fill):
    d.text(xy, s, font=f, fill=fill)


for key, (title, sub, screens) in GROUPS.items():
    rows = []
    for name, caption in screens:
        a, b = PAIRS / f"{key}-{name}-A.png", PAIRS / f"{key}-{name}-B.png"
        imgs = [(lbl, Image.open(p)) for lbl, p in (("A · the branch today", a), (f"B · ab/r9-{key}" if key != "phone" else "B · ab/r9-phone", b)) if p.exists()]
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
    out.save(OUT / f"r9-{key}.png", optimize=True)
    print(key, out.size)
