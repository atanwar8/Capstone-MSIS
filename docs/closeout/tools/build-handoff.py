#!/usr/bin/env python3
"""
Builds the documents of the Ripple handoff package from docs/closeout/.

    python3 docs/closeout/tools/build-handoff.py "<package folder>"

writes, inside the package folder:

    START HERE.pdf                 from docs/closeout/README.md
    4 Guides/<n> <Title>.pdf       from docs/closeout/<n>-*.md, one per guide
    5 Diagrams/<n> <Title>.svg|png from docs/closeout/diagrams/

The other package folders (videos, decks, code, screens, design history) are
assembled by hand; see docs/closeout/README.md, "The handoff package".

Why a script of its own: the machine that built the package had no pandoc and
no Markdown library, and the guides use only a small part of Markdown
(headings, paragraphs, lists, tables, fenced code, images, links, bold, italic,
inline code and <img> tags). Each guide becomes one HTML page, which a headless
Chromium prints to PDF. Diagrams are embedded as SVG so they stay sharp; links
between guides, to diagrams and to repository files are rewritten so they open
the matching file inside the package. Standard library only. Set CHROME to the
browser binary if Playwright's headless shell is not installed.
"""
from __future__ import annotations

import glob
import html
import os
import pathlib
import re
import shutil
import subprocess
import sys
import tempfile
import urllib.parse

DOCS = pathlib.Path(__file__).resolve().parent.parent          # docs/closeout
REPO = DOCS.parent.parent                                       # the repository root
CODE_IN_PACKAGE = "3 Code/Capstone-MSIS"                       # where the repo copy sits in the package

DIAGRAMS = {  # file stem in the repo -> name in the package
    "1-system-context": "1 System context", "2-components": "2 Components",
    "3-request-lifecycle": "3 Request lifecycle", "4-data-pipeline": "4 Data pipeline",
    "5-data-model": "5 Data model", "6-roles-and-rights": "6 Roles and rights",
    "7-release-flow": "7 Release flow", "8-demo-ripple": "8 Demo ripple",
}
SCREENS = {  # screens/<slug> in the repo -> the folder in the package
    "every-screen": "1 Every screen (8 Dec 2026)", "demo-story": "2 Final demo story, step by step",
    "move-between-projects": "3 Moving someone between projects",
    "time-off-from-employee": "4 Time off sent from the employee page",
}

CSS = """
@page { size: Letter; margin: 17mm 15mm 17mm 15mm; }
body { font-family: Inter, -apple-system, "Helvetica Neue", Arial, sans-serif; font-size: 10.4pt;
       line-height: 1.5; color: #1b1b1b; }
.band { font-size: 8.5pt; color: #777; border-bottom: 1px solid #e4e4e4; padding-bottom: 5pt; margin-bottom: 14pt; }
h1 { font-size: 21pt; line-height: 1.2; margin: 0 0 12pt; }
h2 { font-size: 14pt; margin: 20pt 0 6pt; padding-bottom: 3pt; border-bottom: 1px solid #e6e6e6; break-after: avoid; }
h3 { font-size: 11.5pt; margin: 14pt 0 4pt; break-after: avoid; }
p { margin: 0 0 8pt; }
ul, ol { margin: 0 0 8pt; padding-left: 18pt; } li { margin: 0 0 3pt; } li > p { margin: 0 0 4pt; }
code { font-family: "SF Mono", Menlo, Consolas, monospace; font-size: 8.8pt; background: #f3f3f3;
       padding: 0.5pt 3pt; border-radius: 3px; }
pre { background: #f6f6f6; border: 1px solid #e4e4e4; border-radius: 6px; padding: 7pt 9pt; font-size: 8.4pt;
      line-height: 1.45; white-space: pre-wrap; overflow-wrap: anywhere; break-inside: avoid; margin: 0 0 9pt; }
pre code { background: none; padding: 0; font-size: inherit; }
table { border-collapse: collapse; width: 100%; margin: 4pt 0 11pt; font-size: 9.2pt; }
tr { break-inside: avoid; }
th, td { border: 1px solid #e1e1e1; padding: 3.5pt 6pt; vertical-align: top; text-align: left; }
th { background: #f5f5f5; font-weight: 600; }
table.kv td:first-child { width: 24%; color: #555; }
table.grid, table.grid td { border: none; padding: 3pt; } table.grid td { width: 50%; }
img { max-width: 100%; }
p > img { display: block; margin: 4pt auto 10pt; border: 1px solid #e2e2e2; border-radius: 6px; break-inside: avoid; }
p > img[src$=".svg"] { border: none; }
td img { width: 100%; height: auto; border: 1px solid #e2e2e2; border-radius: 4px; }
a { color: inherit; text-decoration: underline; text-decoration-color: #b8b8b8; }
strong { font-weight: 650; }
"""


class Page:
    """One guide being converted; knows where its PDF sits so links resolve."""

    def __init__(self, md_path: pathlib.Path, out_dir_rel: str):
        self.md_path = md_path
        self.up = "../" if out_dir_rel else ""     # from "4 Guides/" back to the package root

    # -- link and image targets -------------------------------------------------
    def image_src(self, ref: str) -> str:
        if re.match(r"https?://", ref):
            return ref
        path = (self.md_path.parent / ref).resolve()
        if path.suffix == ".png" and path.parent == DOCS / "diagrams" and path.with_suffix(".svg").exists():
            path = path.with_suffix(".svg")                      # vectors in print
        return path.as_uri()

    def link_target(self, ref: str) -> str | None:
        if re.match(r"(https?|mailto):", ref):
            return ref
        ref, _, _ = ref.partition("#")
        if not ref:
            return None
        path = (self.md_path.parent / ref).resolve()
        if path == DOCS / "README.md":
            return self.up + "START HERE.pdf"
        if path.parent == DOCS and path.suffix == ".md":
            return self.up + "4 Guides/" + pdf_name(path) + ".pdf"
        if path == DOCS / "diagrams":
            return self.up + "5 Diagrams/"
        if path.parent == DOCS / "diagrams" and path.stem in DIAGRAMS:
            return self.up + "5 Diagrams/" + DIAGRAMS[path.stem] + path.suffix
        rel = os.path.relpath(path, DOCS / "screens")
        if not rel.startswith(".."):
            first = rel.split(os.sep)[0]
            return self.up + "6 App screens/" + SCREENS.get(first, first) + "/"
        rel = os.path.relpath(path, REPO)
        if rel.startswith(".."):
            return None
        return self.up + CODE_IN_PACKAGE + "/" + rel.replace(os.sep, "/") + ("/" if ref.endswith("/") else "")

    # -- inline Markdown ----------------------------------------------------------
    def inline(self, text: str) -> str:
        held: list[str] = []

        def hold(fragment: str) -> str:
            held.append(fragment)
            return f"\x00{len(held) - 1}\x00"

        text = re.sub(r"`([^`]+)`", lambda m: hold("<code>" + html.escape(m.group(1)) + "</code>"), text)
        text = re.sub(r"<img\s[^>]*>", lambda m: hold(self._raw_img(m.group(0))), text)
        text = re.sub(r"!\[([^\]]*)\]\(([^)\s]+)\)",
                      lambda m: hold(f'<img src="{html.escape(self.image_src(m.group(2)))}" alt="{html.escape(m.group(1))}">'),
                      text)
        text = re.sub(r"<(https?://[^>\s]+)>", lambda m: hold(f'<a href="{m.group(1)}">{html.escape(m.group(1))}</a>'), text)
        text = html.escape(text, quote=False)
        text = re.sub(r"\[([^\]]+)\]\(([^)\s]+)\)", self._link, text)
        text = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", text)
        text = re.sub(r"(?<![\w*])\*(?!\s)(.+?)(?<!\s)\*(?![\w*])", r"<em>\1</em>", text)
        while "\x00" in text:
            text = re.sub(r"\x00(\d+)\x00", lambda m: held[int(m.group(1))], text)
        return text

    def _raw_img(self, tag: str) -> str:
        return re.sub(r'src="([^"]+)"', lambda m: f'src="{html.escape(self.image_src(m.group(1)))}"', tag)

    def _link(self, m: re.Match) -> str:
        target = self.link_target(html.unescape(m.group(2)))
        label = m.group(1)
        if target is None:
            return label
        return f'<a href="{html.escape(urllib.parse.quote(target, safe="/:#().,-_"), quote=True)}">{label}</a>'

    # -- blocks -------------------------------------------------------------------
    def blocks(self, text: str) -> str:
        lines = text.split("\n")
        out: list[str] = []
        i = 0
        while i < len(lines):
            line = lines[i]
            if not line.strip():
                i += 1
                continue
            if line.lstrip().startswith("```"):
                indent = len(line) - len(line.lstrip())
                body = []
                i += 1
                while i < len(lines) and not lines[i].lstrip().startswith("```"):
                    body.append(lines[i][indent:] if lines[i][:indent].strip() == "" else lines[i])
                    i += 1
                i += 1
                out.append("<pre><code>" + html.escape("\n".join(body)) + "</code></pre>")
                continue
            m = re.match(r"(#{1,4})\s+(.*)", line)
            if m:
                n = len(m.group(1))
                out.append(f"<h{n}>{self.inline(m.group(2))}</h{n}>")
                i += 1
                continue
            if line.startswith("|") and i + 1 < len(lines) and re.match(r"\|\s*:?-{2,}", lines[i + 1]):
                head = self._cells(line)
                i += 2
                rows = []
                while i < len(lines) and lines[i].startswith("|"):
                    rows.append(self._cells(lines[i]))
                    i += 1
                body = "".join("<tr>" + "".join(f"<td>{self.inline(c)}</td>" for c in r) + "</tr>" for r in rows)
                if any(head):
                    th = "".join(f"<th>{self.inline(c)}</th>" for c in head)
                    out.append(f"<table><thead><tr>{th}</tr></thead><tbody>{body}</tbody></table>")
                else:          # "| | |": no header row; a grid of screenshots, or a key-value table
                    kind = "grid" if "<img" in body else "kv"
                    out.append(f'<table class="{kind}"><tbody>{body}</tbody></table>')
                continue
            if re.match(r"\s*([-*]|\d+\.)\s+", line):
                html_list, i = self._list(lines, i)
                out.append(html_list)
                continue
            para = []
            while i < len(lines) and lines[i].strip() and not self._starts_block(lines, i):
                para.append(lines[i].strip())
                i += 1
            out.append("<p>" + self.inline(" ".join(para)) + "</p>")
        return "\n".join(out)

    @staticmethod
    def _cells(line: str) -> list[str]:
        return [c.strip() for c in line.strip().strip("|").split("|")]

    @staticmethod
    def _starts_block(lines: list[str], i: int) -> bool:
        line = lines[i]
        return bool(line.lstrip().startswith("```") or re.match(r"#{1,4}\s", line)
                    or re.match(r"\s*([-*]|\d+\.)\s+", line)
                    or (line.startswith("|") and i + 1 < len(lines) and re.match(r"\|\s*:?-{2,}", lines[i + 1])))

    def _list(self, lines: list[str], i: int) -> tuple[str, int]:
        first = re.match(r"(\s*)([-*]|\d+\.)\s+", lines[i])
        base = len(first.group(1))
        ordered = first.group(2)[0].isdigit()
        items: list[list[str]] = []
        while i < len(lines):
            line = lines[i]
            m = re.match(r"(\s*)([-*]|\d+\.)\s+(.*)", line)
            if m and len(m.group(1)) == base:
                items.append([m.group(3)])
                i += 1
                continue
            if not line.strip():
                j = i
                while j < len(lines) and not lines[j].strip():
                    j += 1
                if j < len(lines) and (len(lines[j]) - len(lines[j].lstrip()) > base):
                    items[-1].append("")
                    i = j
                    continue
                break
            if len(line) - len(line.lstrip()) > base:
                items[-1].append(line[base + 2:] if line[:base + 2].strip() == "" else line.strip())
                i += 1
                continue
            break
        tag = "ol" if ordered else "ul"
        parts = []
        for item in items:
            inner = self.blocks("\n".join(item))
            if inner.count("<p>") == 1 and inner.startswith("<p>") and inner.endswith("</p>"):
                inner = inner[3:-4]
            parts.append(f"<li>{inner}</li>")
        return f"<{tag}>" + "".join(parts) + f"</{tag}>", i


def pdf_name(md: pathlib.Path) -> str:
    """'1-product-overview.md' -> '1 Product overview', from the guide's own heading."""
    title = re.search(r"^#\s+(.*)$", md.read_text(), re.M).group(1)
    return re.sub(r"^(\d+)\.\s*", r"\1 ", title)


def chrome() -> str:
    found = os.environ.get("CHROME") or next(iter(sorted(glob.glob(os.path.expanduser(
        "~/Library/Caches/ms-playwright/chromium_headless_shell-*/chrome-headless-shell-*/chrome-headless-shell")),
        reverse=True)), None)
    if not found:
        sys.exit("No Chromium found; set CHROME=/path/to/chrome")
    return found


def render(md: pathlib.Path, pdf: pathlib.Path, out_dir_rel: str, browser: str, tmp: pathlib.Path) -> None:
    page = Page(md, out_dir_rel)
    body = page.blocks(md.read_text())
    title = html.escape(re.sub(r"<[^>]+>", "", re.search(r"<h1>(.*?)</h1>", body).group(1)))
    doc = (f'<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>{title}</title>'
           f"<style>{CSS}</style></head><body>"
           '<div class="band">Ripple · IU Kelley MSIS Capstone, Fall 2026 · Project closeout · All data is synthetic</div>'
           f"{body}</body></html>")
    page_html = tmp / (md.stem + ".html")
    page_html.write_text(doc)
    pdf.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run([browser, "--headless", "--disable-gpu", "--no-pdf-header-footer", "--allow-file-access-from-files",
                    "--run-all-compositor-stages-before-draw", "--virtual-time-budget=4000",
                    f"--print-to-pdf={pdf}", page_html.as_uri()],
                   check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    print(pdf)


def main() -> None:
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    package = pathlib.Path(sys.argv[1]).expanduser().resolve()
    browser = chrome()
    with tempfile.TemporaryDirectory() as t:
        tmp = pathlib.Path(t)
        render(DOCS / "README.md", package / "START HERE.pdf", "", browser, tmp)
        for md in sorted(DOCS.glob("[0-9]-*.md")):
            render(md, package / "4 Guides" / (pdf_name(md) + ".pdf"), "4 Guides", browser, tmp)
    for stem, name in DIAGRAMS.items():
        for ext in (".svg", ".png"):
            src = DOCS / "diagrams" / (stem + ext)
            if src.exists():
                (package / "5 Diagrams").mkdir(parents=True, exist_ok=True)
                shutil.copy2(src, package / "5 Diagrams" / (name + ext))
    print(package / "5 Diagrams")


if __name__ == "__main__":
    main()
