#!/usr/bin/env python3
"""Build the "DSA Sheet" chapter of docs/dsa-and-python.html from content/python-sheet/.

The handbook is a compiled single-file app. Its chapters live in one array
literal (``d=[...]``) inside the bundled script. This script turns the JSON
files in content/python-sheet/ into one chapter object and writes it at the
front of that array, between /*sheet:start*/ and /*sheet:end*/ markers, so
running it again replaces the previous copy.

It also adds the practice runner (content/python-sheet/runner.js with
.github/scripts/judge_core.py, and complexity_core.py for measuring time and
space) and its judge data, made by
make_judge_data.py, which checks every problem's starter, tests and sample
cases against the reference solution.

Usage:
    python3 .github/scripts/build_python_sheet.py --check   # validate and run every example
    python3 .github/scripts/build_python_sheet.py           # check, then write docs/dsa-and-python.html
"""

import ast
import json
import re
import subprocess
import sys
import tempfile
import warnings
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

BRACKET_WORDS = re.compile(r"\s\([A-Za-z0-9 ,/.']+\)")

ROOT = Path(__file__).resolve().parents[2]
CONTENT = ROOT / "content" / "python-sheet"
HANDBOOK = ROOT / "docs" / "dsa-and-python.html"
SCRIPTS = Path(__file__).resolve().parent

CHAPTER = {
    "id": "sheet",
    "num": "00",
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
}
OPTIONAL_FIELDS = {
    "code": {"out", "cap", "norun"},
    "ul": {"ord"},
    "note": {"title"},
    "drill": {"tag", "ex", "hint", "takeaway", "bench"},
}
NOTE_KINDS = {"tip", "gotcha", "why", "ask", "perf"}
LEVELS = {"beginner", "easy", "medium", "hard"}
APPROACH_FIELDS = {"name", "idea", "code", "time", "space", "why"}
BUILD_ONLY = {"test", "norun", "bench"}  # used by the checker, never shipped

HOME_PATCHES = [
    # Open on chapter 00 (the DSA Sheet); the header title still leads to the start page.
    ("useState)({chapter:0,section:-1})", "useState)({chapter:0,section:-1,home:!1})"),
    ("g=(e,n)=>{t({chapter:e,section:n})", "g=(e,n,h)=>{t({chapter:e,section:n,home:!!h})"),
    ("onClick:()=>g(0,-1)", "onClick:()=>g(0,-1,1)"),
    ("e.chapter===0?(0,b.jsxs)(`div`,{className:`max-w-[880px]`", "e.home?(0,b.jsxs)(`div`,{className:`max-w-[880px]`"),
]

# The sidebar keeps a set of open chapters, but clicking a chapter title always
# reopens it. Add a fold button after each chapter title that only toggles it.
NAV_PATCHES = [
    ("r&&(0,b.jsx)(`div`,{className:`pl-[26px] pb-1`",
     "(0,b.jsx)(`button`,{type:`button`,className:`nav-fold`,\"aria-expanded\":r,"
     "\"aria-label\":(r?`Hide the sections of `:`Show the sections of `)+t.title,onClick:()=>v(t.id)}),"
     "r&&(0,b.jsx)(`div`,{className:`pl-[26px] pb-1`"),
]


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


def build(sections, judge_json):
    chapter = dict(CHAPTER, sections=[strip_build_fields(s) for _, s in sections])
    literal = json.dumps(chapter, ensure_ascii=False, separators=(",", ":"))
    # Keep the payload from closing the surrounding <script> element.
    literal = literal.replace("</", "<\\/")
    html = HANDBOOK.read_text(encoding="utf-8")
    block = "/*sheet:start*/" + literal + ",/*sheet:end*/"
    if "/*sheet:start*/" in html:
        html = re.sub(r"/\*sheet:start\*/.*?/\*sheet:end\*/", lambda _: block, html, count=1, flags=re.S)
    else:
        anchor = "d=[{id:`runtime`"
        if html.count(anchor) != 1:
            sys.exit("could not find the chapter list in docs/dsa-and-python.html")
        html = html.replace(anchor, "d=[" + block + "{id:`runtime`", 1)

    # The app shows its start page for "chapter 0, no section". With the sheet
    # as chapter 0 that hid the sheet's own overview, so give the start page an
    # explicit `home` flag, set on first load and by the header title button.
    for old, new in HOME_PATCHES + NAV_PATCHES:
        if new in html:
            continue
        if html.count(old) != 1:
            sys.exit(f"could not apply start-page patch: {old!r}")
        html = html.replace(old, new, 1)

    data = json.dumps(manifest(sections), ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
    tag = f'<script id="sheet-manifest" type="application/json">{data}</script>'
    if 'id="sheet-manifest"' in html:
        html = re.sub(r'<script id="sheet-manifest" type="application/json">.*?</script>', lambda _: tag, html, count=1, flags=re.S)
    else:
        html = html.replace("</head>", tag + "\n</head>", 1)
    js = (CONTENT / "progress.js").read_text(encoding="utf-8").replace("</", "<\\/")
    script = f'<script id="sheet-progress">{js}</script>'
    if 'id="sheet-progress"' in html:
        html = re.sub(r'<script id="sheet-progress">.*?</script>', lambda _: script, html, count=1, flags=re.S)
    else:
        html = html.replace("</body>", script + "\n</body>", 1)

    # Practice runner: judge data, then the runner with the judge's Python inlined.
    html = put_script(html, '<script id="sheet-judge" type="application/json">', no_script_end(judge_json))
    runner = (CONTENT / "runner.js").read_text(encoding="utf-8")
    core = (SCRIPTS / "judge_core.py").read_text(encoding="utf-8")
    growth = (SCRIPTS / "complexity_core.py").read_text(encoding="utf-8")
    for mark, source in (("__JUDGE_CORE__", core), ("__COMPLEXITY_CORE__", growth), ("__NO_TRY__", boxes_without_try(sections, html))):
        if runner.count(mark) != 1:
            sys.exit(f"runner.js must contain {mark} once")
        runner = runner.replace(mark, json.dumps(source, ensure_ascii=False))
    html = put_script(html, '<script id="sheet-runner">', no_script_end(runner))

    # The "star on GitHub" link in the left margin.
    link = "<!--margin-link-->" + (CONTENT / "margin-link.html").read_text(encoding="utf-8").strip() + "<!--/margin-link-->"
    if "<!--margin-link-->" in html:
        html = re.sub(r"<!--margin-link-->.*?<!--/margin-link-->", lambda _: link, html, count=1, flags=re.S)
    else:
        html = html.replace("</body>", link + "\n</body>", 1)
    HANDBOOK.write_text(html, encoding="utf-8")


def code_boxes(sections, html):
    """Every piece of code shown with a copy button: the sheet's and the rest of the book's."""
    book = re.sub(r"/\*sheet:start\*/.*?/\*sheet:end\*/", "", html, count=1, flags=re.S)
    found = [m[1].replace("\\`", "`").replace("\\${", "${").replace("\\\\", "\\")
             for m in re.finditer(r"(?:\{t:`code`,x|\bcode):`((?:[^`\\]|\\.)*)`", book, re.S)]
    if not found:
        sys.exit("found no code in the book's own chapters; has the bundle changed?")
    # Solutions are left out: their tests have already run them.
    return dict.fromkeys(found + [b["x"] for _, sec in sections for b in sec["blocks"] if b["t"] == "code"])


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


def boxes_without_try(sections, html):
    boxes = list(code_boxes(sections, html))
    with ThreadPoolExecutor(8) as pool:
        ok = list(pool.map(runs_alone, boxes))
    plain = [b for b, good in zip(boxes, ok) if not good]
    print(f"code boxes: {len(boxes)} checked, {len(plain)} are diagrams, output or notes and get no try button")
    return sorted(text_hash(b) for b in plain)


def main():
    only_check = "--check" in sys.argv
    sections = load_sections()
    errors, counts = check(sections, run=True)
    judge_json, judge_errors = judge_data()
    errors += judge_errors
    print(f"{counts['sections']} sections, {counts['topics']} topics, {counts['problems']} problems, {counts['runs']} snippets run")
    if judge_json and not judge_errors:
        print(f"practice runner: {len(json.loads(judge_json))} problems judged")
    if errors:
        print(f"\n{len(errors)} problem(s):")
        for e in errors:
            print(" -", e)
        sys.exit(1)
    if not only_check:
        build(sections, judge_json)
        print(f"wrote {HANDBOOK.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
