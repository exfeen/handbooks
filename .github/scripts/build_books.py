#!/usr/bin/env python3
"""
build_books.py
Gives every handbook in docs/ the notebook look from content/notebook/.

- The app books (Python, SQL, JavaScript) are compiled apps: their theme, the
  iPhone rules and the "star on GitHub" link are added around the app.
- The static books (system design, DevOps, Go, React, Express, Flutter) get a
  proper page head, the shared stylesheet and the script that shows one chapter
  per page.

The system design book also gets its interview chapters from
content/system-design/ (see interview.py), and the study books (aptitude, web and APIs) are made
from content/<book>/ (see studybook.py). No other text is changed. Running it again replaces what it added.
Run it after changing anything in content/notebook/.
"""

import re
import sys
from pathlib import Path

import studybook
import interview

ROOT = Path(__file__).resolve().parents[2]
DOCS = ROOT / "docs"
NOTEBOOK = ROOT / "content" / "notebook"

APP_BOOKS = {
    "dsa-and-python.html": [],
    "db-sql.html": ["app-cards.css", "app-sql.css"],
    "javascript.html": ["app-cards.css"],
}
STUDY_BOOKS = {"aptitude.html": "aptitude", "web-apis.html": "web-apis"}
STATIC_BOOKS = [*STUDY_BOOKS, "system-design.html", "devops-and-git.html", "go.html", "react-nextjs.html", "express-mongo.html", "flutter.html"]

FONTS = studybook.FONTS   # one font block for every book


def read(name):
    return (NOTEBOOK / name).read_text(encoding="utf-8").strip()


def swap(html, pattern, new, what, count=1):
    """Replace exactly one match, or stop: a silent miss would ship a broken page."""
    out, n = re.subn(pattern, lambda _: new, html, flags=re.S)
    if n != count:
        sys.exit(f"{what}: expected {count}, found {n}")
    return out


def put(html, name, body, before):
    """Put a marked block before a tag, replacing the one from the last build."""
    block = f"<!--{name}-->{body}<!--/{name}-->"
    html = re.sub(rf"<!--{name}-->.*?<!--/{name}-->\n?", "", html, flags=re.S)
    at = html.rfind(before) if before == "</body>" else html.find(before)
    if at < 0:
        sys.exit(f"no {before} for {name}")
    return html[:at] + block + "\n" + html[at:]


# ---------- app books ----------

# The same two changes the Python build makes to its app: chapter 01 gets its
# own page (the start page moves to a `home` flag), and each chapter in the
# sidebar gets a button that folds it.
JS_PATCHES = [
    ("useState)({chapter:0,section:-1})", "useState)({chapter:0,section:-1,home:!0})"),
    ("p=(e,n)=>{t({chapter:e,section:n})", "p=(e,n,h)=>{t({chapter:e,section:n,home:!!h})"),
    ("onClick:()=>p(0,-1)", "onClick:()=>p(0,-1,1)"),
    ("children:e.chapter===0?(0,k.jsxs)(`div`,{className:`max-w-[880px]`", "children:e.home?(0,k.jsxs)(`div`,{className:`max-w-[880px]`"),
    # A chapter title opens its chapter; only the new button folds it again.
    ("onClick:()=>{h(t.id),p(n,-1)}", "onClick:()=>p(n,-1)"),
    ("r&&(0,k.jsx)(`div`,{className:`pl-[26px] pb-1`",
     "(0,k.jsx)(`button`,{type:`button`,className:`nav-fold`,\"aria-expanded\":r,"
     "\"aria-label\":(r?`Hide the sections of `:`Show the sections of `)+t.title,onClick:()=>h(t.id)}),"
     "r&&(0,k.jsx)(`div`,{className:`pl-[26px] pb-1`"),
]


def prepare_javascript(html):
    """One-time changes to the compiled JavaScript book; each is skipped once made."""
    for old, new in JS_PATCHES:
        if new in html:
            continue
        if html.count(old) != 1:
            sys.exit(f"javascript.html: could not apply {old!r} ({html.count(old)} found)")
        html = html.replace(old, new, 1)
    if "Architects+Daughter" not in html:
        html = swap(html, r'<link rel="preconnect" href="https://fonts\.googleapis\.com".*?rel="stylesheet"\s*/?>', FONTS, "javascript.html fonts")
    if 'class="boot"' not in html:
        # Show a page at once: a loading note first, and the app's script after it.
        found = re.search(r'<script type="module"[^>]*>.*?</script>\s*', html, re.S)
        html = html[:found.start()] + html[found.end():]
        boot = ('<div id="root"><div class="boot"><div class="boot-head">JavaScript &amp; Node.js Handbook</div>'
                '<p class="boot-note">Opening the book…</p></div></div>\n' + found[0].strip())
        html = html.replace('<div id="root"></div>', boot, 1)
    return html


def build_app(name, extra):
    path = DOCS / name
    html = path.read_text(encoding="utf-8")
    if name == "javascript.html":
        html = prepare_javascript(html)
    css = "\n\n".join(read(f) for f in ["app.css", *extra, "app-phone.css"])
    style = f'<style id="notebook-theme">\n{css}\n</style>'
    if 'id="notebook-theme"' in html:
        html = swap(html, r'<style id="notebook-theme">.*?</style>', style, f"{name} theme")
    else:
        html = html.replace("</head>", style + "\n</head>", 1)
    html = put(html, "github-link", read("github-link.html"), "</body>")
    path.write_text(html, encoding="utf-8")


# ---------- static books ----------

# Tags closed in the wrong order in the Flutter book. The first one left the
# whole book inside one <b>.
FLUTTER_FIXES = [
    ('<b><span class="bank-total">1500</span> questions</span></span>', '<b><span class="bank-total">1500</span> questions</b></span>'),
    ("<b><code>drift</b></code>", "<b><code>drift</code></b>"),
]


def convert_static(name, html):
    """From the books' first layout to the shared one. Runs once per book."""
    title = re.search(r"<title>(.*?)</title>", html, re.S)[1].strip()
    icon = re.search(r'<link rel="icon"[^>]*>', html)[0]
    body = html[html.rindex("</style>") + len("</style>"):]
    if name == "flutter.html":
        for wrong, right in FLUTTER_FIXES:
            body = swap(body, re.escape(wrong), right, f"flutter.html {wrong}")

    # The runtime was the end of the last script; what comes before it there is the question bank.
    start = body.index("/* ===================== handbook runtime")
    end = body.index("</script>", start)
    body = body[:start].rstrip() + "\n" + body[end:]
    body = re.sub(r"<script>\s*</script>\s*", "", body)
    body = body.replace('<script src="https://cdnjs', '<script defer src="https://cdnjs')

    body = swap(body, r'<div id="progress"></div>.*?<main class="main">\s*<div class="wrap">\s*',
                '<!--top--><!--/top-->\n<main class="main">\n<div class="page" id="home">\n', f"{name} layout")
    foot = re.search(r'<footer class="foot">.*?</footer>', body, re.S)[0]
    body = swap(body, r'<footer class="foot">.*?</footer>\s*</div>\s*</main>\s*</div>\s*<button class="btn totop".*?</button>',
                '<div class="page" id="results" aria-live="polite"></div>\n<nav class="turn" id="turn" aria-label="Previous and next chapter" hidden></nav>\n</main>', f"{name} footer")
    body = swap(body, r"</header>", '</header>\n<div id="contents"></div>\n' + foot + "\n</div>", f"{name} start page")
    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>{title}</title>{icon}
{FONTS}
</head>
<body>
{body.strip()}
</body>
</html>
"""


def add_interviews(html):
    """The HLD and LLD question chapters, after the last chapter, and their count on the start page."""
    chapters, total = interview.render()
    html = re.sub(r"<!--interview-->.*?<!--/interview-->\n?", "", html, flags=re.S)
    html = put(html, "interview", "\n" + chapters + "\n", '<div class="page" id="results"')
    chip = f'<span class="chip" id="interview-count">Parts IV and V · <b>{total} interview questions</b></span>'
    if 'id="interview-count"' in html:
        return swap(html, r'<span class="chip" id="interview-count">.*?</span>', chip, "interview count")
    return html.replace("in every case study</span>", "in every case study</span>\n          " + chip, 1)


def build_static(name, out=None):
    path = DOCS / name
    # The study books are written from content/<book>/ every time.
    html = studybook.page(STUDY_BOOKS[name]) if name in STUDY_BOOKS else path.read_text(encoding="utf-8")
    if "<!--top-->" not in html:
        html = convert_static(name, html)
    title = re.search(r"<title>(.*?)</title>", html, re.S)[1].strip()
    top = f"""
<header class="top">
<button class="menu" id="menu" type="button" aria-label="Toggle contents" aria-expanded="false" aria-controls="nav"></button>
<a class="book-name" href="#">{title}</a>
<div class="find"><input id="find" type="search" placeholder="Search all chapters…" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Search all chapters" /></div>
</header>
<nav class="nav" id="nav" aria-label="Contents"></nav>
"""
    html = swap(html, r"<!--top-->.*?<!--/top-->", f"<!--top-->{top}<!--/top-->", f"{name} header")
    if name == "system-design.html":
        html = add_interviews(html)
    # `inner` hides the start page until the script has opened the chapter in the address.
    head = (f'<style id="notebook-theme">\n{read("book.css")}\n</style>\n'
            '<script>if(location.hash.length>1)document.documentElement.classList.add("inner")</script>\n'
            "<noscript><style>.ch,.page{display:block}</style></noscript>")
    html = put(html, "notebook", head, "</head>")
    html = put(html, "book-script", f"<script>\n{read('book.js')}\n</script>", "</body>")
    html = put(html, "github-link", read("github-link.html"), "</body>")
    (out or path).write_text(html, encoding="utf-8")


def main():
    for name, extra in APP_BOOKS.items():
        build_app(name, extra)
    for name in STATIC_BOOKS:
        build_static(name)
    print(f"{len(APP_BOOKS) + len(STATIC_BOOKS)} books built")


if __name__ == "__main__":
    # python3 build_books.py --preview web-apis f03 f04   only those chapters, into docs/preview-f03-f04.html
    # (for checking a few chapters while others are still being written; never commit a preview file)
    if "--preview" in sys.argv:
        book, *ids = sys.argv[sys.argv.index("--preview") + 1:]
        studybook.ONLY = ids
        name = next(n for n, b in STUDY_BOOKS.items() if b == book)
        out = DOCS / f"preview-{'-'.join(ids) or book}.html"
        build_static(name, out)
        print(out.relative_to(DOCS.parent))
    else:
        main()
