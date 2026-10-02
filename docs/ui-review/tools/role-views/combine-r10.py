"""Three review sheets for the visual-polish proposals: the marked current screens, grouped."""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
NOW, OUT = Path(sys.argv[1]), Path(sys.argv[2]); OUT.mkdir(parents=True, exist_ok=True)
BG, FG, MUT, AMB = (11, 11, 11), (238, 238, 238), (150, 150, 150), (239, 165, 32)
F = "/System/Library/Fonts/Helvetica.ttc"
tf, sf, cf = ImageFont.truetype(F, 26), ImageFont.truetype(F, 17), ImageFont.truetype(F, 15)
SHEETS = {
  "reporting": ("Reporting structure, as it is today (marks 1–8) and the workspace's own org chart (the pattern to reuse)",
    [("reporting-dialog", "The dialog from the profile card · 860 × 522 px"),
     ("profile-reporting", "The same chain as the profile's 'Reporting line' tab"),
     ("workspace-org-chart", "Reference · the team sheet's org chart in the program manager's workspace (P16/P17, picked 17 Sep): root, branches, availability chip, free hours")]),
  "profile": ("The person profile, as it is today (marks 9–12)",
    [("profile-calendar", "Calendar tab at 1440 × 900"), ("profile-overview", "Overview tab"), ("profile-timeoff", "Log time off (Calendar tab, scrolled to the form)")]),
  "form": ("The Add person form and the person card, as they are today (marks 13–16)",
    [("add-person", "Add a person, with planned time off open"), ("team-card", "A person card on the team page")]),
}
for key, (title, items) in SHEETS.items():
    ims = [(cap, Image.open(NOW / f"{n}.png")) for n, cap in items]
    probe = ImageDraw.Draw(Image.new("RGB", (1, 1)))
    W = max(max(i.width for _, i in ims), int(probe.textlength(title, font=tf)) + 10, 900) + 48
    H = 90 + sum(i.height + 60 for _, i in ims)
    out = Image.new("RGB", (W, H), BG); d = ImageDraw.Draw(out)
    d.text((24, 22), title, font=tf, fill=FG); d.text((24, 58), "All data synthetic.", font=sf, fill=MUT)
    y = 96
    for cap, im in ims:
        d.text((24, y), cap, font=sf, fill=FG); y += 30
        out.paste(im, (24, y)); y += im.height + 30
    out.save(OUT / f"r10-{key}.png", optimize=True); print(key, out.size)
