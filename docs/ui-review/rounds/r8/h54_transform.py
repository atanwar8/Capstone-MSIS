"""h54 (round 8), as a deterministic transform of roles.css, so it can be re-applied on top of
other accepted changes: every colour outside index.css → the value fixed by the h54 mapping
(h54-map.json, reviewed by Aneesh with the h54 pictures); 28 px → 29 px, 34 px → 30 px; the
quiet-navigation rules removed; !important removed outside the reduced-motion block; the PTO
stripes keep a transparent stop; the header comment says so. Usage: h54_transform.py index.css roles.css map.json"""
import json, re, sys

idx_path, path, map_path = sys.argv[1:4]
idx, rv, mapping = open(idx_path).read(), open(path).read(), json.load(open(map_path))
hexre = re.compile(r"#[0-9a-fA-F]{3,8}\b")


def norm(h):
    h = h.lower()[1:]
    if len(h) in (3, 4):
        h = "".join(c * 2 for c in h)
    return "#" + h


iset = {norm(h) for h in hexre.findall(idx)}
unmapped = sorted({norm(h) for h in hexre.findall(rv)} - iset - set(mapping) - {"#000000"})
if unmapped:
    sys.exit(f"colours outside index.css with no h54 mapping (decide them first): {unmapped}")
count = 0


def rep(m):
    global count
    n = norm(m.group(0))
    if n in mapping:
        count += 1
        return mapping[n]
    return m.group(0)


rv = hexre.sub(rep, rv)
rv = rv.replace("font-size: 28px;", "font-size: 29px;").replace("font-size: 34px;", "font-size: 30px;")
quiet = """.sidebar .team-nav .status.at_risk {
  color: #979797;
}
.sidebar .team-nav .status.at_risk i {
  background: #979797;
}
.bell-count {
  background: #353535;
  color: var(--foreground);
}
"""
rv = rv.replace(quiet, "")
rv = rv.replace("""/* Quiet navigation (Codex polish, 29 Sep): at-risk sidebar dots and the bell
   count are neutral; explicit status words keep their colours. */""", """/* Space for the account menu in the workspace's top bar. h54 (round 8): the
   rules that turned the sidebar's at-risk dots and the bell count grey are
   gone; the status colours are frozen (AGENTS.md, S1). */""")
cut = rv.index("@media (prefers-reduced-motion")
removed = rv[:cut].count(" !important")
rv = rv[:cut].replace(" !important", "") + rv[cut:]
rv = rv.replace("#fa475840 0 7px, #fa475840 7px 14px", "#fa475840 0 7px, transparent 7px 14px")
marker = """ *    neutral, a status is a dot and a word;"""
if marker in rv:
    rv = rv.replace(marker, """ *    neutral, a status is a dot and a word. h54 (round 8): every colour in
 *    this file is one index.css already uses (the one exception is the
 *    #000 of a mask-image, which is never drawn); text tints are the
 *    workspace's own (#f4c46c amber, #f37b84 red, #72d8b0 green);""")
open(path, "w").write(rv)
print(f"colours replaced: {count} · !important removed: {removed}")
