import re, collections, sys
idx = open(sys.argv[1]).read(); rv = open(sys.argv[2]).read()
hexre = re.compile(r'#[0-9a-fA-F]{3,8}\b')
def norm(h):
    h = h.lower()[1:]
    if len(h) in (3, 4): h = "".join(c*2 for c in h)
    return "#" + h
def decl_colors(css):
    out = collections.defaultdict(set)
    for m in re.finditer(r'([a-z-]+)\s*:\s*([^;{}]+);', css):
        for h in hexre.findall(m.group(2)): out[norm(h)].add(m.group(1))
    return out
I, R = decl_colors(idx), decl_colors(rv)
iset = set(I)
outside = sorted(set(R) - iset)
print("index.css distinct:", len(iset), "· roles.css distinct:", len(R), "· outside:", len(outside))
if "-v" in sys.argv:
    for h in outside: print(f"  {h}  {sorted(R[h])}")
    def rgb(h):
        h = h[1:]; return tuple(int(h[i:i+2], 16) for i in (0, 2, 4)) + ((int(h[6:8], 16) / 255,) if len(h) == 8 else (1.0,))
    print("index.css saturated text colours:", [h for h in sorted(iset) if "color" in I[h] and len(h) == 7 and (max(rgb(h)[:3]) - min(rgb(h)[:3])) > 40])
    print("index.css alpha colours:", sorted(h for h in iset if len(h) == 9))
    sizes_i = sorted(set(float(x) for x in re.findall(r'font-size:\s*([0-9.]+)px', idx)))
    sizes_r = collections.Counter(float(x) for x in re.findall(r'font-size:\s*([0-9.]+)px', rv))
    print("index.css sizes:", sizes_i)
    print("roles.css sizes not in index.css:", {k: v for k, v in sizes_r.items() if k not in sizes_i})
