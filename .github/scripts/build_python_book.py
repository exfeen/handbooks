#!/usr/bin/env python3
"""Build docs/dsa-and-python.html from content/python-book/ and content/python-sheet/.

The handbook is a compiled single-file app. Its chapters live in one array
literal (``d=[...]``) inside the bundled script. This script writes that whole
array, between /*book:start*/ and /*book:end*/ markers, so running it again
replaces the previous copy.

- content/python-book/book.json lists the parts in order, and each part's chapters.
- content/python-book/<chapter id>.json is one chapter: id, title, kicker, sections.
- The chapter "sheet" is the DSA Sheet, made from the JSON files in content/python-sheet/.

Every example with an output is run and must print exactly that output. Code in
other languages has "lang": c, cpp, java, js (run with cc, c++, java and node),
or bash and text (never run). Prose may not use em or en dashes.

It also adds the practice runner (content/python-sheet/runner.js with
.github/scripts/judge_core.py, and complexity_core.py for measuring time and
space) and its judge data, made by make_judge_data.py, which checks every
problem's starter, tests and sample cases against the reference solution.

Usage:
    python3 .github/scripts/build_python_book.py --check              # validate and run every example
    python3 .github/scripts/build_python_book.py                      # check, then write docs/dsa-and-python.html
    python3 .github/scripts/build_python_book.py --check-file F.json  # check one chapter or section file
    python3 .github/scripts/build_python_book.py --draft              # build even with sections still to write
"""

import ast
import json
import re
import shutil
import subprocess
import sys
import tempfile
import warnings
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

BRACKET_WORDS = re.compile(r"\s\([A-Za-z0-9 ,/.']+\)")

ROOT = Path(__file__).resolve().parents[2]
CONTENT = ROOT / "content" / "python-sheet"
BOOK = ROOT / "content" / "python-book"
HANDBOOK = ROOT / "docs" / "dsa-and-python.html"
SCRIPTS = Path(__file__).resolve().parent

CHAPTER = {
    "id": "sheet",
    "title": "DSA Sheet",
    "kicker": "Step-by-step practice: each topic, then problems with worked solutions",
}

BLOCK_FIELDS = {
    "p": {"x"},
    "h": {"x"},
    "code": {"x"},
    "ul": {"x"},
    "table": {"head", "rows"},
    "note": {"k", "x"},
    "guess": {"code", "out", "why"},
    "drill": {"lvl", "title", "stmt", "approaches"},
    "qa": {"q", "a"},
    "prob": {"title", "stmt", "code"},
}
OPTIONAL_FIELDS = {
    "code": {"out", "cap", "norun", "lang"},
    "ul": {"ord"},
    "note": {"title"},
    "guess": {"lang"},
    "drill": {"tag", "ex", "hint", "takeaway", "bench"},
    "qa": {"code"},
    "prob": {"note"},
}
SHEET_BLOCKS = {"p", "h", "code", "ul", "table", "note", "guess", "drill"}
NOTE_KINDS = {"tip", "gotcha", "why", "ask", "perf"}
LEVELS = {"beginner", "easy", "medium", "hard"}
APPROACH_FIELDS = {"name", "idea", "code", "time", "space", "why"}
BUILD_ONLY = {"test", "norun", "bench"}  # used by the checker, never shipped

# Languages a code box can be in. Python is the default and needs no "lang".
LANG_NAMES = {"python": "Python", "c": "C", "cpp": "C++", "java": "Java", "js": "JavaScript", "bash": "Terminal", "text": ""}
DASHES = ("\u2014", "\u2013")

# Small tokenizer for code that is not Python, and the names shown with it.
LANG_JS = r"""var xn={c:`C`,cpp:`C++`,java:`Java`,js:`JavaScript`,bash:`terminal`},xc=`auto break case char const continue default do double else enum extern float for goto if inline int long register return short signed sizeof static struct switch typedef union unsigned void volatile while bool true false NULL _Bool size_t`,xk={c:xc,cpp:xc+` class public private protected virtual override new delete this namespace using template typename nullptr try catch throw static_cast dynamic_cast reinterpret_cast const_cast constexpr friend operator explicit mutable noexcept std string vector`,java:`abstract assert boolean break byte case catch char class const continue default do double else enum extends final finally float for if implements import instanceof int interface long native new package private protected public return short static super switch synchronized this throw throws try void volatile while var record yield true false null`,js:`async await break case catch class const continue debugger default delete do else export extends false finally for function if import in instanceof let new null of return static super switch this throw true try typeof undefined var void while with yield`,bash:`if then else fi for do done while in export source cd echo sudo`};function xl(e,L){if(L===`text`||!xk[L])return[{c:e,t:``}];let t=[],n=0,r,k=new Set(xk[L].split(` `)),re=L===`bash`?/(#[^\n]*)|("(?:\\.|[^"\\\n])*"|'[^'\n]*')|(\b\d[\w.]*\b)|([A-Za-z_][\w-]*)|(\s+)|([=+\-*\/%<>!&|^~?]+)|([\[\]{}(),:;.$])/g:/(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|(\b(?:0[xXbB][\da-fA-F_]+|\d[\d_]*\.?\d*(?:[eE][+-]?\d+)?[lLfFuU]*)\b)|(#\s*[A-Za-z]+|[A-Za-z_$][\w$]*)|(\s+)|([=+\-*\/%<>!&|^~?]+)|([\[\]{}(),:;.@])/g,i=(c,y)=>{if(!c)return;let p=t[t.length-1];p&&p.t===y?p.c+=c:t.push({c,t:y})};for(;(r=re.exec(e))!==null;){r.index>n&&i(e.slice(n,r.index),``),n=r.index+r[0].length;if(r[1])i(r[1],`com`);else if(r[2])i(r[2],`str`);else if(r[3])i(r[3],`num`);else if(r[4]){let a=r[4];a[0]===`#`||k.has(a)?i(a,`kw`):/^\s*\(/.test(e.slice(n))?i(a,`fn`):/^[A-Z]/.test(a)?i(a,`cls`):i(a,``)}else r[5]?i(r[5],``):r[6]?i(r[6],`op`):r[7]&&i(r[7],`pun`)}return n<e.length&&i(e.slice(n),``),t}"""

# Edits to the compiled app. Each is (old, new): `old` is a string, a tuple of
# strings (any one of them may be present) or a compiled pattern. An edit
# whose `new` text is already there is skipped, so running again is safe.
PATCHES = [
    # The book opens on its start page, which also has an explicit `home` flag:
    # the start page used to be "chapter 0, no section", which hid chapter 0's own page.
    (("useState)({chapter:0,section:-1})", "useState)({chapter:0,section:-1,home:!1})"),
     "useState)({chapter:0,section:-1,home:!0})"),
    ("g=(e,n)=>{t({chapter:e,section:n})", "g=(e,n,h)=>{t({chapter:e,section:n,home:!!h})"),
    ("onClick:()=>g(0,-1)", "onClick:()=>g(0,-1,1)"),
    ("e.chapter===0?(0,b.jsxs)(`div`,{className:`max-w-[880px]`", "e.home?(0,b.jsxs)(`div`,{className:`max-w-[880px]`"),
    # From the start page, "next" is the first chapter.
    ("x=y.findIndex(t=>t.c===e.chapter&&t.s===e.section)", "x=e.home?-1:y.findIndex(t=>t.c===e.chapter&&t.s===e.section)"),

    # The sidebar keeps a set of open chapters, but clicking a chapter title always
    # reopens it. Add a fold button after each chapter title that only toggles it.
    ("r&&(0,b.jsx)(`div`,{className:`pl-[26px] pb-1`",
     "(0,b.jsx)(`button`,{type:`button`,className:`nav-fold`,\"aria-expanded\":r,"
     "\"aria-label\":(r?`Hide the sections of `:`Show the sections of `)+t.title,onClick:()=>v(t.id)}),"
     "r&&(0,b.jsx)(`div`,{className:`pl-[26px] pb-1`"),
    # Every chapter starts folded, and none is marked as current on the start page.
    ("useState)(()=>new Set([d[0].id]))", "useState)(()=>new Set)"),
    # Part names above their first chapter, in the sidebar and in the start page's contents.
    ("i=n===e.chapter;return(0,b.jsxs)(`div`,{className:`mb-0.5`,children:[",
     "i=!e.home&&n===e.chapter;return(0,b.jsxs)(b.Fragment,{children:[t.part&&(0,b.jsx)(`p`,{className:`nav-part`,children:t.part}),"
     "(0,b.jsxs)(`div`,{className:`mb-0.5`,children:["),
    ("children:t.title},t.id))})]},t.id)})});return(0,b.jsxs)(`div`,{className:`h-screen",
     "children:t.title},t.id))})]},t.id)]},t.id)})});return(0,b.jsxs)(`div`,{className:`h-screen"),
    ("d.map((e,t)=>(0,b.jsxs)(`div`,{className:`mb-4 indent-guide`,children:[",
     "d.map((e,t)=>(0,b.jsxs)(b.Fragment,{children:[e.part&&(0,b.jsx)(`h4`,{className:`home-part`,children:e.part}),"
     "(0,b.jsxs)(`div`,{className:`mb-4 indent-guide`,children:["),
    ("children:e.title},e.id))})]},e.id))})]}):(0,b.jsxs)(`div`,{className:`prose-col`",
     "children:e.title},e.id))})]},e.id)]},e.id))})]}):(0,b.jsxs)(`div`,{className:`prose-col`"),
    # The start page is a short description, the counts, then the contents: no big title,
    # pipeline widget or list of parts (the contents shows the parts).
    (re.compile(r"\(0,b\.jsxs\)\(`h1`,\{className:`serif text-\[34px\][^`]*`,children:\[[^\]]*\]\}\),"), ""),
    (re.compile(r"\(0,b\.jsx\)\(`p`,\{className:`text-\[16\.5px\] leading-\[1\.6\] text-\[#33404a\] max-w-\[62ch\] mb-6`,children:`[^`]*`\}\),"), ""),
    ("(0,b.jsxs)(`div`,{className:`flex flex-wrap gap-x-6 gap-y-1.5 mono text-[11.5px]",
     "(0,b.jsx)(`p`,{className:`text-[16.5px] leading-[1.6] text-[#33404a] max-w-[62ch] mb-6 home-desc`,children:`Programming fundamentals in "
     "five languages, a step-by-step DSA sheet, then Python from how it runs to competitive programming and practice problems.`}),"
     "(0,b.jsxs)(`div`,{className:`flex flex-wrap gap-x-6 gap-y-1.5 mono text-[11.5px]"),
    (re.compile(r"\(0,b\.jsx\)\(`div`,\{className:`mb-9 grid sm:grid-cols-2 gap-x-7 gap-y-4`,children:.*?\},e\.n\)\)\}\),", re.S), ""),
    (re.compile(r"\(0,b\.jsxs\)\(`div`,\{className:`mb-9`,children:\[\(0,b\.jsx\)\(`h3`,\{className:`[^`]*`,"
                r"children:`Start where most explanations skip`\}\),\(0,b\.jsx\)\(oe,\{\}\)\]\}\),"), ""),

    # Captions under code boxes may hold `code` and **bold**, like the rest of the text.
    ("text-[12.5px] text-[var(--slate)] mt-1.5 pl-0.5`,children:n})",
     "text-[12.5px] text-[var(--slate)] mt-1.5 pl-0.5`,children:(0,b.jsx)(C,{x:n})})"),

    # Code in other languages: its own colouring, and the language named.
    ("function x({src:e}){let t=(0,l.useMemo)(()=>v(e),[e]);",
     LANG_JS + "function x({src:e,lang:L}){let t=(0,l.useMemo)(()=>L&&L!==`python`?xl(e,L):v(e),[e,L]);"),
    ("function S({code:e,out:t,cap:n,compact:r}){", "function S({code:e,out:t,cap:n,compact:r,lang:L}){"),
    ("children:(0,b.jsx)(x,{src:e})})}),t!==void 0&&(0,b.jsxs)(`div`,{className:`slab-out",
     "children:(0,b.jsx)(x,{src:e,lang:L})})}),t!==void 0&&(0,b.jsxs)(`div`,{className:`slab-out"),
    ("function T({code:e,out:t,why:n}){", "function T({code:e,out:t,why:n,lang:L}){"),
    ("children:(0,b.jsx)(x,{src:e})})})}),r&&", "children:(0,b.jsx)(x,{src:e,lang:L})})})}),r&&"),
    ("children:`What does this print?`", "children:xn[L]?`What does this `+xn[L]+` print?`:`What does this print?`"),
    ("case`code`:return(0,b.jsx)(S,{code:e.x,out:e.out,cap:e.cap},t)",
     "case`code`:return(0,b.jsx)(S,{code:e.x,out:e.out,cap:e.cap,lang:e.lang},t)"),
    ("case`guess`:return(0,b.jsx)(T,{code:e.code,out:e.out,why:e.why},t)",
     "case`guess`:return(0,b.jsx)(T,{code:e.code,out:e.out,why:e.why,lang:e.lang},t)"),
]


def patch(html):
    for old, new in PATCHES:
        if new == "":
            # A removal: gone already after the first build.
            if len(old.findall(html)) > 1:
                sys.exit(f"app patch matches more than once: {old.pattern!r}")
            html = old.sub("", html, count=1)
            continue
        if new in html:
            continue
        if isinstance(old, re.Pattern):
            if len(old.findall(html)) != 1:
                sys.exit(f"could not apply app patch: {old.pattern!r}")
            html = old.sub(lambda _: new, html, count=1)
            continue
        olds = [o for o in (old if isinstance(old, tuple) else (old,)) if html.count(o) == 1]
        if not olds:
            sys.exit(f"could not apply app patch: {old!r}")
        html = html.replace(olds[0], new, 1)
    return html


def load_sections():
    files = sorted(CONTENT.glob("*.json"))
    if not files:
        sys.exit(f"no content in {CONTENT}")
    return [(f.name, json.loads(f.read_text(encoding="utf-8"))) for f in files]


def text_fields(obj):
    if isinstance(obj, str):
        yield obj
    elif isinstance(obj, list):
        for v in obj:
            yield from text_fields(v)
    elif isinstance(obj, dict):
        for k, v in obj.items():
            if k not in ("code", "x", "out", "test", "ex") or not isinstance(v, str):
                yield from text_fields(v)
            elif k == "x":
                yield v


def run_python(source, timeout=20):
    with tempfile.TemporaryDirectory() as tmp:
        path = Path(tmp) / "snippet.py"
        path.write_text(source, encoding="utf-8")
        try:
            res = subprocess.run([sys.executable, "-I", str(path)], capture_output=True, text=True,
                                 timeout=timeout, cwd=tmp, stdin=subprocess.DEVNULL)
        except subprocess.TimeoutExpired:
            return None, "timed out"
        return res.returncode, (res.stdout, res.stderr)


def check(sections, run=True):
    errors = []
    seen_sections, seen_titles = set(), set()
    counts = {"sections": 0, "topics": 0, "problems": 0, "runs": 0}

    for fname, sec in sections:
        where = fname
        for key in ("id", "title", "blurb", "blocks"):
            if not sec.get(key):
                errors.append(f"{where}: section is missing '{key}'")
        if not str(sec.get("id", "")).startswith("sheet-"):
            errors.append(f"{where}: section id must start with 'sheet-'")
        if BRACKET_WORDS.search(str(sec.get("title", ""))):
            errors.append(f"{where}: no bracketed words in titles: {sec.get('title')!r}")
        if sec.get("id") in seen_sections:
            errors.append(f"{where}: duplicate section id {sec.get('id')}")
        seen_sections.add(sec.get("id"))
        counts["sections"] += 1

        for i, b in enumerate(sec.get("blocks", [])):
            at = f"{where} block {i} ({b.get('t')})"
            t = b.get("t")
            if t not in BLOCK_FIELDS:
                errors.append(f"{at}: unknown block type")
                continue
            missing = BLOCK_FIELDS[t] - b.keys()
            extra = b.keys() - BLOCK_FIELDS[t] - OPTIONAL_FIELDS.get(t, set()) - {"t"}
            if missing:
                errors.append(f"{at}: missing {sorted(missing)}")
            if extra:
                errors.append(f"{at}: unexpected {sorted(extra)}")
            if t == "h":
                counts["topics"] += 1
            if t == "note" and b.get("k") not in NOTE_KINDS:
                errors.append(f"{at}: note k must be one of {sorted(NOTE_KINDS)}")
            if t == "ul" and not (isinstance(b.get("x"), list) and b["x"]):
                errors.append(f"{at}: ul.x must be a non-empty list")
            if t == "table":
                width = len(b.get("head", []))
                if any(len(r) != width for r in b.get("rows", [])):
                    errors.append(f"{at}: every row needs {width} cells")

            if t in ("h", "drill"):
                name = b.get("title" if t == "drill" else "x") or ""
                # Labels like "(recursive)" or "(Core)" don't belong in titles;
                # code such as print() or (i + 1) is fine.
                if BRACKET_WORDS.search(name):
                    errors.append(f"{at}: no bracketed words in titles: {name!r}")

            if t == "drill":
                counts["problems"] += 1
                at = f"{where} drill '{b.get('title')}'"
                if b.get("lvl") not in LEVELS:
                    errors.append(f"{at}: lvl must be one of {sorted(LEVELS)}")
                if b.get("title") in seen_titles:
                    errors.append(f"{at}: duplicate problem title")
                seen_titles.add(b.get("title"))
                if not b.get("bench"):
                    errors.append(f"{at}: needs a 'bench' (inputs of growing size for the runner's complexity check)")
                for j, a in enumerate(b.get("approaches", [])):
                    miss = APPROACH_FIELDS - a.keys()
                    if miss:
                        errors.append(f"{at} approach {j}: missing {sorted(miss)}")
                    extra = a.keys() - APPROACH_FIELDS - BUILD_ONLY
                    if extra:
                        errors.append(f"{at} approach {j}: unexpected {sorted(extra)}")
                    if run and not a.get("norun"):
                        if not a.get("test"):
                            errors.append(f"{at} approach '{a.get('name')}': needs a 'test' with asserts")
                            continue
                        code, out = run_python(a["code"] + "\n\n" + a["test"])
                        counts["runs"] += 1
                        if code != 0:
                            detail = out if isinstance(out, str) else out[1].strip().splitlines()[-3:]
                            errors.append(f"{at} approach '{a.get('name')}': test failed: {detail}")

            if run and t in ("code", "guess") and not b.get("norun") and (t == "guess" or "out" in b):
                src = b["code"] if t == "guess" else b["x"]
                code, out = run_python(src)
                counts["runs"] += 1
                if code != 0:
                    detail = out if isinstance(out, str) else out[1].strip().splitlines()[-3:]
                    errors.append(f"{at}: example failed to run: {detail}")
                elif out[0].rstrip() != b["out"].rstrip():
                    errors.append(f"{at}: printed output differs.\n  expected: {b['out']!r}\n  actual:   {out[0]!r}")

        for s in text_fields(sec):
            if "—" in s:
                errors.append(f"{where}: avoid em dashes in prose: {s[:60]!r}")
                break
    return errors, counts


# The app's text renderer understands only `code` and **bold**. Single-star
# italics would show their asterisks, and code marks inside bold break the bold,
# so prose is normalised here (the source files keep their markup).
CODE_FIELDS = {"code", "out", "ex"}
ITALIC = re.compile(r"(?<![*\w])\*(?=\S)([^*\n]+?)(?<=\S)\*(?![*\w])")
BOLD = re.compile(r"\*\*([^*]+)\*\*")


def plain_prose(text):
    # Split exactly as the app's inline parser does, so `2 ** i` stays code
    # and only real bold spans lose any backticks inside them.
    out = []
    for part in re.split(r"(`[^`]+`|\*\*[^*]+\*\*)", text):
        if part.startswith("`") and part.endswith("`") and len(part) > 1:
            out.append(part)
        elif BOLD.fullmatch(part):
            out.append(part.replace("`", ""))
        else:
            out.append(ITALIC.sub(r"\1", part))
    return "".join(out)


def strip_build_fields(obj, key=None, block=None):
    if isinstance(obj, dict):
        kind = obj.get("t", block)
        return {k: strip_build_fields(v, k, kind) for k, v in obj.items() if k not in BUILD_ONLY}
    if isinstance(obj, list):
        return [strip_build_fields(v, key, block) for v in obj]
    if isinstance(obj, str) and key not in CODE_FIELDS and not (block == "code" and key == "x") and key not in ("t", "k", "lvl", "id"):
        return plain_prose(obj)
    return obj


def manifest(sections):
    """Per section: the topic headings and problem titles that get a done mark."""
    out = []
    for _, sec in sections:
        items = [{"k": "h", "x": b["x"]} for b in sec["blocks"] if b["t"] == "h"]
        items += [{"k": "drill", "x": b["title"]} for b in sec["blocks"] if b["t"] == "drill"]
        out.append({"id": sec["id"], "title": sec["title"], "items": items})
    return out


def judge_data():
    """Run make_judge_data.py in its own process; returns (json text, problems)."""
    try:
        res = subprocess.run([sys.executable, "-I", "-B", str(SCRIPTS / "make_judge_data.py"), str(CONTENT)],
                             capture_output=True, text=True, timeout=900, stdin=subprocess.DEVNULL)
    except subprocess.TimeoutExpired:
        return None, ["judge data: timed out"]
    problems = [f"judge data: {l}" for l in res.stderr.splitlines() if l.strip()]
    if res.returncode and not problems:
        problems = [f"judge data: exit code {res.returncode}"]
    return res.stdout, problems


def no_script_end(text):
    # Keep inline code from closing its <script> element, and nothing else.
    return re.sub(r"</(script)", r"<\\/\1", text, flags=re.I)


def put_script(html, tag_open, body):
    """Replace the script with this opening tag, or add it before </body>."""
    script = f"{tag_open}{body}</script>"
    pattern = re.escape(tag_open) + r".*?</script>"
    if tag_open in html:
        return re.sub(pattern, lambda _: script, html, count=1, flags=re.S)
    return html.replace("</body>", script + "\n</body>", 1)


# ---------- the book's own chapters ----------

def load_book():
    """book.json and its chapters in order: (part index, chapter), where the sheet is None."""
    book = json.loads((BOOK / "book.json").read_text(encoding="utf-8"))
    chapters = []
    for pi, part in enumerate(book["parts"]):
        for cid in part["chapters"]:
            if cid == "sheet":
                chapters.append((pi, None))
                continue
            path = BOOK / f"{cid}.json"
            if not path.exists():
                chapters.append((pi, {"id": cid, "title": cid, "kicker": "", "sections": [], "missing": True}))
                continue
            chapters.append((pi, json.loads(path.read_text(encoding="utf-8"))))
    return book, chapters


def prose(obj, block=None):
    """Every piece of prose in a chapter, section or block; code and its output are left out."""
    if isinstance(obj, dict):
        kind = obj.get("t", block)
        for k, v in obj.items():
            if k in ("t", "k", "lvl", "id", "lang", "test", "bench", "norun", "todo") or k in CODE_FIELDS:
                continue
            if kind == "code" and k == "x":
                continue
            yield from prose(v, kind)
    elif isinstance(obj, list):
        for v in obj:
            yield from prose(v, block)
    elif isinstance(obj, str):
        yield obj


def run_code(lang, source, timeout=30):
    """Run one example; returns (exit code or None, stdout, stderr). None, None, reason when it can't run here."""
    if lang == "python":
        code, out = run_python(source, timeout)
        return (code, out[0], out[1]) if code is not None else (None, "", out)
    tools = {"js": ["node"], "c": ["cc"], "cpp": ["c++"], "java": ["java"]}[lang]
    if not shutil.which(tools[0]):
        return None, None, f"{tools[0]} is not installed"
    with tempfile.TemporaryDirectory() as tmp:
        ext = {"js": "js", "c": "c", "cpp": "cpp", "java": "java"}[lang]
        src = Path(tmp) / f"Main.{ext}"
        src.write_text(source, encoding="utf-8")
        run = {"js": ["node", str(src)], "java": ["java", str(src)], "c": [str(Path(tmp) / "a.out")], "cpp": [str(Path(tmp) / "a.out")]}[lang]
        try:
            if lang in ("c", "cpp"):
                compiler = ["cc", "-std=c17"] if lang == "c" else ["c++", "-std=c++20"]
                res = subprocess.run(compiler + ["-w", "-O0", str(src), "-o", str(Path(tmp) / "a.out"), "-lm"],
                                     capture_output=True, text=True, timeout=timeout, stdin=subprocess.DEVNULL)
                if res.returncode:
                    return res.returncode, "", res.stderr
            res = subprocess.run(run, capture_output=True, text=True, timeout=timeout, cwd=tmp, stdin=subprocess.DEVNULL)
        except subprocess.TimeoutExpired:
            return None, "", "timed out"
        return res.returncode, res.stdout, res.stderr


def check_chapter(ch, seen, errors, draft=False):
    """Schema and wording of one chapter. Returns the examples to run: (where, lang, source, expected output)."""
    jobs = []
    where = ch.get("id", "?")
    if ch.get("missing"):
        (print if draft else errors.append)(f"{where}: chapter file content/python-book/{where}.json is missing")
        return jobs
    for key in ("id", "title", "kicker", "sections"):
        if not ch.get(key):
            errors.append(f"{where}: chapter is missing '{key}'")
    extra = ch.keys() - {"id", "title", "kicker", "sections"}
    if extra:
        errors.append(f"{where}: unexpected chapter fields {sorted(extra)}")
    for title in [ch.get("title", "")] + [s.get("title", "") for s in ch.get("sections", [])]:
        if BRACKET_WORDS.search(title):
            errors.append(f"{where}: no bracketed words in titles: {title!r}")
    for text in prose({k: v for k, v in ch.items() if k != "sections"}):
        if any(d in text for d in DASHES):
            errors.append(f"{where}: no em or en dashes in prose: {text[:70]!r}")

    for sec in ch.get("sections", []):
        at = f"{where}/{sec.get('id', '?')}"
        if sec.get("id") in seen:
            errors.append(f"{at}: section id is used twice in the book")
        seen.add(sec.get("id"))
        if sec.get("todo"):
            (print if draft else errors.append)(f"{at}: still to be written")
            continue
        for key in ("id", "title", "blocks"):
            if not sec.get(key):
                errors.append(f"{at}: section is missing '{key}'")
        extra = sec.keys() - {"id", "title", "blurb", "blocks"}
        if extra:
            errors.append(f"{at}: unexpected section fields {sorted(extra)}")
        for text in prose({k: v for k, v in sec.items() if k != "blocks"}):
            if any(d in text for d in DASHES):
                errors.append(f"{at}: no em or en dashes in prose: {text[:70]!r}")
        for i, b in enumerate(sec.get("blocks", [])):
            bat = f"{at} block {i} ({b.get('t')})"
            t = b.get("t")
            if t not in BLOCK_FIELDS:
                errors.append(f"{bat}: unknown block type")
                continue
            missing = BLOCK_FIELDS[t] - b.keys()
            extra = b.keys() - BLOCK_FIELDS[t] - OPTIONAL_FIELDS.get(t, set()) - {"t"}
            if missing:
                errors.append(f"{bat}: missing {sorted(missing)}")
            if extra:
                errors.append(f"{bat}: unexpected {sorted(extra)}")
            lang = b.get("lang", "python")
            if lang not in LANG_NAMES:
                errors.append(f"{bat}: lang must be one of {sorted(LANG_NAMES)}")
                continue
            if t == "note" and b.get("k") not in NOTE_KINDS:
                errors.append(f"{bat}: note k must be one of {sorted(NOTE_KINDS)}")
            if t == "ul" and not (isinstance(b.get("x"), list) and b["x"]):
                errors.append(f"{bat}: ul.x must be a non-empty list")
            if t == "table":
                width = len(b.get("head", []))
                if not b.get("rows") or any(len(r) != width for r in b.get("rows", [])):
                    errors.append(f"{bat}: every row needs {width} cells")
            if t == "h" and BRACKET_WORDS.search(b.get("x", "")):
                errors.append(f"{bat}: no bracketed words in titles: {b.get('x')!r}")
            for text in prose(b):
                if any(d in text for d in DASHES):
                    errors.append(f"{bat}: no em or en dashes in prose: {text[:70]!r}")
                    break
            if t in ("code", "guess") and "out" in b and not b.get("norun"):
                if lang in ("bash", "text"):
                    errors.append(f"{bat}: {lang} is never run, so it can't have an output; put the output in its own text box")
                else:
                    jobs.append((bat, lang, b["x"] if t == "code" else b["code"], b["out"]))
    return jobs


def run_jobs(jobs, errors):
    def one(job):
        bat, lang, src, want = job
        code, out, err = run_code(lang, src)
        if out is None:
            return f"{bat}: not run, {err}", False
        if code != 0:
            tail = (err or "").strip().splitlines()[-4:]
            return f"{bat}: example failed to run: {tail}", True
        if out.rstrip() != want.rstrip():
            return f"{bat}: printed output differs.\n  expected: {want!r}\n  actual:   {out!r}", True
        return None, False
    with ThreadPoolExecutor(8) as pool:
        for msg, bad in pool.map(one, jobs):
            if msg:
                (errors.append if bad else print)(msg)
    return len(jobs)


def assemble(book, chapters, sheet_sections):
    """The app's chapter list: numbered in order, with each part's name on its first chapter."""
    out, numbered = [], 0
    for pi, part in enumerate(book["parts"]):
        mine = []
        for cpi, ch in chapters:
            if cpi != pi:
                continue
            if ch is None:
                sections = [strip_build_fields(s) for _, s in sheet_sections]
                obj = dict(CHAPTER, sections=sections)
            else:
                sections = [strip_build_fields(s) for s in ch["sections"] if not s.get("todo")]
                obj = {"id": ch["id"], "title": ch["title"], "kicker": ch["kicker"], "sections": sections}
            if not sections:
                continue   # a draft build leaves out chapters with nothing written yet
            numbered += 1
            mine.append({"id": obj["id"], "num": f"{numbered:02d}", **{k: v for k, v in obj.items() if k != "id"}})
        if not mine:
            continue
        mine[0]["part"] = part["title"]
        out += mine
    for ch in out:
        for sec in ch["sections"]:
            for b in sec["blocks"]:
                name = LANG_NAMES.get(b.get("lang", "python"))
                if b["t"] == "code" and b.get("lang", "python") != "python" and name:
                    b["cap"] = f"{name} · {b['cap']}" if b.get("cap") else name
    return out


def build(book_chapters, sheet_sections, judge_json, quick=False):
    literal = json.dumps(book_chapters, ensure_ascii=False, separators=(",", ":"))
    # Keep the payload from closing the surrounding <script> element.
    literal = literal.replace("</", "<\\/")
    html = HANDBOOK.read_text(encoding="utf-8")
    block = "/*book:start*/" + literal + "/*book:end*/"
    if "/*book:start*/" in html:
        html = re.sub(r"/\*book:start\*/.*?/\*book:end\*/", lambda _: block, html, count=1, flags=re.S)
    else:
        # First run: the list was d=[sheet, then the chapters written into the bundle].
        start, end = html.find("d=[/*sheet:start*/"), html.find("];function f(e){switch(e.t)")
        if start < 0 or end < start or html.count("];function f(e){switch(e.t)") != 1:
            sys.exit("could not find the chapter list in docs/dsa-and-python.html")
        html = html[:start + 2] + block + html[end + 1:]
    html = patch(html)

    data = json.dumps(manifest(sheet_sections), ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
    tag = f'<script id="sheet-manifest" type="application/json">{data}</script>'
    if 'id="sheet-manifest"' in html:
        html = re.sub(r'<script id="sheet-manifest" type="application/json">.*?</script>', lambda _: tag, html, count=1, flags=re.S)
    else:
        html = html.replace("</head>", tag + "\n</head>", 1)
    sheet_num = next(c["num"] for c in book_chapters if c["id"] == "sheet")
    js = (CONTENT / "progress.js").read_text(encoding="utf-8").replace("</", "<\\/")
    if len(re.findall(r'const CHAPTER_NUM = "\d+";', js)) != 1:
        sys.exit("progress.js must set CHAPTER_NUM once")
    js = re.sub(r'const CHAPTER_NUM = "\d+";', f'const CHAPTER_NUM = "{sheet_num}";', js)
    script = f'<script id="sheet-progress">{js}</script>'
    if 'id="sheet-progress"' in html:
        html = re.sub(r'<script id="sheet-progress">.*?</script>', lambda _: script, html, count=1, flags=re.S)
    else:
        html = html.replace("</body>", script + "\n</body>", 1)

    if not quick:
        # Practice runner: judge data, then the runner with the judge's Python inlined.
        html = put_script(html, '<script id="sheet-judge" type="application/json">', no_script_end(judge_json))
        runner = (CONTENT / "runner.js").read_text(encoding="utf-8")
        core = (SCRIPTS / "judge_core.py").read_text(encoding="utf-8")
        growth = (SCRIPTS / "complexity_core.py").read_text(encoding="utf-8")
        for mark, source in (("__JUDGE_CORE__", core), ("__COMPLEXITY_CORE__", growth), ("__NO_TRY__", boxes_without_try(book_chapters))):
            if runner.count(mark) != 1:
                sys.exit(f"runner.js must contain {mark} once")
            runner = runner.replace(mark, json.dumps(source, ensure_ascii=False))
        html = put_script(html, '<script id="sheet-runner">', no_script_end(runner))

    HANDBOOK.write_text(html, encoding="utf-8")


def code_boxes(book_chapters):
    """Every piece of code shown with a copy button, as (source, language)."""
    found = {}
    for ch in book_chapters:
        for sec in ch["sections"]:
            for b in sec["blocks"]:
                if b["t"] == "code":
                    found.setdefault(b["x"], b.get("lang", "python"))
                elif ch["id"] != "sheet":
                    # Solutions in the sheet are left out: their tests have already run them.
                    for code in [b.get("code")] + [a.get("code") for a in b.get("approaches", [])]:
                        if b["t"] != "guess" and isinstance(code, str):
                            found.setdefault(code, "python")
    return found


def runs_alone(source):
    """False for a diagram, output or a note: not Python, or Python that can't start without code from elsewhere."""
    try:
        with warnings.catch_warnings():
            warnings.simplefilter("ignore")
            compile(source, "<box>", "exec")
            tree = ast.parse(source)
    except SyntaxError:
        return False
    if not tree.body:
        return False
    # The browser's Python can't start threads, processes or an event loop of its own.
    if re.search(r"^\s*(?:import|from)\s+(?:threading|multiprocessing|concurrent|asyncio|subprocess|socket)\b", source, re.M):
        return False
    code, out = run_python(source, timeout=60)   # generous: a slow box must not pass just because the machine is busy
    if code in (0, None):
        return True
    last = (out[1].strip().splitlines() or [""])[-1]
    missing = re.match(r"NameError: name '(\w+)' is not defined", last)
    if missing:
        # A name the code does define somewhere is a lesson about scope, and worth running.
        bound = {n.id for n in ast.walk(tree) if isinstance(n, ast.Name) and isinstance(n.ctx, ast.Store)}
        return missing[1] in bound
    # An empty last line means the code ended itself with sys.exit().
    return bool(last) and not last.startswith(("FileNotFoundError", "ModuleNotFoundError", "ImportError"))


def text_hash(text):
    """FNV-1a over the characters, the same as hash() in runner.js."""
    x = 2166136261
    for ch in text:
        x = ((x ^ ord(ch)) * 16777619) & 0xFFFFFFFF
    return x


def boxes_without_try(book_chapters):
    boxes = code_boxes(book_chapters)
    python = [src for src, lang in boxes.items() if lang == "python"]
    with ThreadPoolExecutor(8) as pool:
        ok = list(pool.map(runs_alone, python))
    plain = [b for b, good in zip(python, ok) if not good] + [src for src, lang in boxes.items() if lang != "python"]
    print(f"code boxes: {len(boxes)} checked, {len(plain)} are other languages, diagrams, output or notes and get no try button")
    return sorted(text_hash(b) for b in plain)


def check_files(paths):
    """Check chapter or section files on their own, as a writer does before handing them in."""
    errors, jobs, seen = [], [], set()
    for path in paths:
        data = json.loads(Path(path).read_text(encoding="utf-8"))
        if "sections" not in data:
            data = {"id": Path(path).stem, "title": "x", "kicker": "x", "sections": [data]}
        jobs += check_chapter(data, seen, errors)
    runs = run_jobs(jobs, errors)
    print(f"{len(paths)} file(s), {len(seen)} section(s), {runs} examples run")
    for e in errors:
        print(" -", e)
    sys.exit(1 if errors else 0)


def main():
    args = sys.argv[1:]
    if "--check-file" in args:
        check_files([a for a in args if a != "--check-file"])
    only_check, draft, quick = "--check" in args, "--draft" in args, "--quick" in args
    sections = load_sections()
    book, chapters = load_book()
    if "sheet" not in [c for p in book["parts"] for c in p["chapters"]]:
        sys.exit("book.json must list the chapter 'sheet'")

    errors, seen, jobs = [], {s["id"] for _, s in sections}, []
    for _, ch in chapters:
        if ch is not None:
            jobs += check_chapter(ch, seen, errors, draft)
    runs = run_jobs(jobs, errors)
    print(f"book: {sum(1 for _, c in chapters if c)} chapters, {runs} examples run")

    judge_json = None
    if not quick:
        sheet_errors, counts = check(sections, run=True)
        errors += sheet_errors
        judge_json, judge_errors = judge_data()
        errors += judge_errors
        print(f"sheet: {counts['sections']} sections, {counts['topics']} topics, {counts['problems']} problems, {counts['runs']} snippets run")
        if judge_json and not judge_errors:
            print(f"practice runner: {len(json.loads(judge_json))} problems judged")
    if errors:
        print(f"\n{len(errors)} problem(s):")
        for e in errors:
            print(" -", e)
        if not draft:
            sys.exit(1)
    if not only_check:
        build(assemble(book, chapters, sections), sections, judge_json, quick=quick)
        print(f"wrote {HANDBOOK.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
