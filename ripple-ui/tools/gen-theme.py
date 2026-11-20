"""
Generates ripple-ui/src/theme.css (16 Oct 2026). Run from ripple-ui/: python3 tools/gen-theme.py

Every grey in index.css and roles/roles.css reads a token named after its grey
level (--g-2b is the #2b2b2b of the original build; --g-ff-1a is white at alpha
0x1a). Every tinted text colour reads --t-RRGGBB. This script writes both themes
from one rule, so the two can never drift apart:

  Dark  — the original Ripple palette exactly: --g-XX is #XXXXXX, neutral, no
          tint; the base tokens are main's index.css :root (frozen palette, D1).
  Light — the same scale mirrored, Apple/Vercel style: the page is #f5f5f7,
          surfaces up to #1d become white cards, hairlines (#1e–#40) become
          #f0f0f0–#d8d8d8, and text greys are pulled toward the #1d ink
          (#1d + (255 - level) / 2), so text reads black, not grey. Tinted text keeps its hue, darkened until it
          reaches 4.5:1 on white (WCAG AA); status dots keep their own colours.

The token list is read from the current theme.css, so a token added there by
hand survives the next run.
"""
import colorsys, pathlib, re

SRC = pathlib.Path("src/theme.css")
css = SRC.read_text()
root = css[css.index(":root {"):css.index(":root[data-theme=\"light\"] {")]
g_tokens = sorted(set(re.findall(r"--g-([0-9a-f]{2})(?:-([0-9a-f]{2}))?:", root)))
t_tokens = sorted(set(re.findall(r"--t-([0-9a-f]{6}):", root)))

def lum(h):
    def ch(c):
        c = int(h[c:c+2], 16) / 255
        return c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4
    return 0.2126 * ch(1) + 0.7152 * ch(3) + 0.0722 * ch(5)

def contrast(a, b):
    la, lb = sorted([lum(a), lum(b)], reverse=True)
    return (la + 0.05) / (lb + 0.05)

def light_level(v):
    if v <= 0x1d:                                   # page and surfaces
        return 0xf5 if v <= 0x0b else 0xff if v >= 0x17 else round(0xf5 + (v - 0x0b) * 10 / 12)
    if v <= 0x40:                                   # hairlines and raised fills
        return round(0xf0 - (v - 0x1d) * 0x18 / 0x23)
    # Text and icons (16 Oct 2026, product owner: "in light mode the texts are
    # gray … the text should be black"): instead of a plain mirror (a #999
    # secondary text becoming #666), every text grey is pulled toward the
    # near-black ink, so main text reads near-black and the softest text stays
    # above 4.5:1 on white.
    return round(0x1d + (0xff - v) * 0.5)

hx = lambda v: f"#{v:02x}{v:02x}{v:02x}"

def light_tint(rgb):
    r, g, b = (int(rgb[i:i+2], 16) / 255 for i in (0, 2, 4))
    h, l, s = colorsys.rgb_to_hls(r, g, b)
    s = min(1.0, s * 1.05)
    while True:
        rr, gg, bb = colorsys.hls_to_rgb(h, l, s)
        out = "#" + "".join(f"{round(c * 255):02x}" for c in (rr, gg, bb))
        if contrast(out, "#ffffff") >= 4.85 or l <= 0.05:
            return out
        l -= 0.01

dark, light = [], []
for lvl, alpha in g_tokens:
    v = int(lvl, 16)
    name = f"--g-{lvl}" + (f"-{alpha}" if alpha else "")
    dark.append(f"  {name}: {hx(v)}{alpha or ''};")
    if v == 0 and alpha:                            # black overlays stay black, lighter
        light.append(f"  {name}: #000000{int(alpha, 16) // 2:02x};")
    else:
        light.append(f"  {name}: {hx(light_level(v))}{alpha or ''};")
for t in t_tokens:
    dark.append(f"  --t-{t}: #{t};")
    light.append(f"  --t-{t}: {light_tint(t)};")

base_dark = {"--background": "#0b0b0b", "--foreground": "#ededed", "--card": "#171717", "--popover": "#1b1b1b",
             "--primary": "#f4f4f4", "--primary-foreground": "#161616", "--secondary": "#262626", "--muted": "#242424",
             "--muted-foreground": "#979797", "--accent": "#252525", "--border": "#2b2b2b", "--outline": "#2b2b2b",
             "--surface-glass": "rgba(23, 23, 23, 0.92)", "--surface-glass-2": "rgba(18, 18, 18, 0.9)"}
base_light = {"--background": "#f5f5f7", "--foreground": "#1d1d1f", "--card": "#ffffff", "--popover": "#ffffff",
              "--primary": "#1d1d1f", "--primary-foreground": "#ffffff", "--secondary": "#f0f0f2", "--muted": "#f0f0f2",
              "--muted-foreground": "#48484c", "--accent": "#ececee", "--border": "#e5e5e7", "--outline": "#e5e5e7",
              "--color-ring": "#86868b",
              "--surface-glass": "rgba(255, 255, 255, 0.88)", "--surface-glass-2": "rgba(245, 245, 247, 0.88)"}
rv_dark = {"--s0": "#101010", "--s1": "#141414", "--s2": "#1a1a1a", "--s3": "#202020", "--ln": "#262626",
           "--ln2": "#333333", "--mut": "#979797", "--dim": "#6a6a6a", "--fg": "#ededed"}
rv_light = {"--s0": "#f5f5f7", "--s1": "#fafafa", "--s2": "#ffffff", "--s3": "#ececee", "--ln": "#e5e5e7",
            "--ln2": "#d2d2d7", "--mut": "#48484c", "--dim": "#636366", "--fg": "#1d1d1f"}
block = lambda d: "\n".join(f"  {k}: {v};" for k, v in d.items())

checks = [("muted text on card, dark", "#979797", "#171717"), ("muted text on card, light", "#48484c", "#ffffff"),
          ("body text, light", "#1d1d1f", "#ffffff"), ("muted text on page, light", "#48484c", "#f5f5f7"),
          ("softest text grey (--g-66) light", hx(light_level(0x66)), "#ffffff"),
          ("secondary text (--g-99) light", hx(light_level(0x99)), "#ffffff"),
          ("main text (--g-ee) light", hx(light_level(0xee)), "#ffffff")]
checks += [(f"--t-{t} light on white", light_tint(t), "#ffffff") for t in t_tokens]
report = "\n".join(f" *   {n}: {a} on {b} = {contrast(a, b):.1f}:1" for n, a, b in checks)

out = f"""/*
 * theme.css — dark and light themes. GENERATED by tools/gen-theme.py (16 Oct 2026); edit the
 * script, not this file, then run `python3 tools/gen-theme.py` from ripple-ui/.
 *
 * Dark is Ripple's original palette, exactly (D1's frozen values: #0b0b0b page, #171717 cards,
 * neutral greys with no tint). The warm tint added on 9 Oct is removed at the product owner's
 * request ("take it back to that same black color").
 * Light mirrors the same scale in neutral Apple/Vercel-style values: a #f5f5f7 page, white
 * cards, #e5e5e7 hairlines, #1d1d1f text; every text grey is pulled toward that ink (16 Oct),
 * so light-mode text reads black, not grey. Status colours (amber #efa520, red #fa4758, on-track
 * #737373, done #c9c9c9) are the same dots in both themes; tinted text is darkened in light to
 * keep 4.5:1. Measured contrast:
{report}
 *
 * The theme is chosen with the sun / moon button (theme.tsx), kept in the browser; dark is the
 * default. A new rule uses these tokens (var(--g-2b), var(--t-efa520)), never a literal grey,
 * so it works in both themes.
 */
:root {{
{chr(10).join(dark)}
  /* The workspace's base tokens: main's index.css :root, unchanged. */
{block(base_dark)}
}}
:root[data-theme="light"] {{
  color-scheme: light;
{block(base_light)}
{chr(10).join(light)}
}}
/* The sign-in page's and the role views' own tokens (roles.css); :root raises the selector
   above roles.css, which loads later. */
:root :is(.rv-page, .rv-auth, .rv-pop) {{
{block(rv_dark)}
}}
:root[data-theme="light"] :is(.rv-page, .rv-auth, .rv-pop) {{
{block(rv_light)}
}}

/* Team progress shades a team row a step off the card (#1d1d1d on #171717 in dark); in
   light the card is white, so the team row takes the page grey. */
:root[data-theme="light"] .readiness .readiness-team,
:root[data-theme="light"] .readiness .readiness-team:hover {{
  background: #fafafa;
}}

/* The main cards carry a hairline so they read clearly. In light they also sit on a very
   faint neutral shadow, the only shadow in the light theme (Apple: elevation by surface). */
.content [data-slot="card"],
.rv-main [data-slot="card"] {{
  border: 1px solid var(--outline);
}}
:root[data-theme="light"] .content [data-slot="card"],
:root[data-theme="light"] .rv-main [data-slot="card"] {{
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
}}
"""
SRC.write_text(out)
print(f"{len(g_tokens)} grey tokens, {len(t_tokens)} tint tokens written")
print(report.replace(" *   ", "  "))
