#!/usr/bin/env python3
"""
studybook.py
Builds the study books (the Aptitude Handbook and the Web & APIs Handbook) from content/<book>/:
one Markdown-like file per chapter, plus simulations in content/<book>/sims/. The page code shared
by every study book is in content/studybook/. build_books.py calls page(); run this file to check:

    python3 studybook.py aptitude [q04 q05 ...]    check a book (or only these chapters)
    python3 studybook.py web-apis --uses [f02]     every simulation on those pages, as JSON

Files are named by part letter and number (see BOOKS below): q01-speed-time-distance.md, f02-dns.md.

    title: Speed, Time and Distance       settings, up to the first blank line

    Lead: one or two plain sentences.

    ## A heading                          every "## " is a topic in the contents
    Paragraphs, "- " and "1. " lists, | tables | (\\| for a | in a cell), **bold** (a key word), `code`, [link](#id)
    > tip Title: text                     a tip: tip (advice), trap (a common mistake), remember
    ```sim journey                        a simulation; key=value lines set its starting values
    speed=60
    ```
    ```js server.js                       code: js ts json http bash sql python html css yaml nginx go
    ```                                   dockerfile java text (the word after the language is a caption)

    ### The question, as it would be asked.     A PRACTICE question: options to pick from
    level: easy                           easy, medium or hard
    options: 54 km/h | 60 km/h | 66 km/h | 72 km/h
    answer: b                             the letter of the right option
    check: 150 / 9 * 18 / 5               optional Python that works the answer out: it must give the
                                          number in the right option and no other option's number
                                          (or the right option's text, or True)
    sim: journey speed=60 time=9          optional: "see it" opens this simulation with these values
    1. First step of the solution.        the numbered steps, shown one at a time
    2. Next step.
    why: One line on the idea or the trap. (optional, after the steps: why / trap / shortcut)

    ### What happens when you type a URL? *      An INTERVIEW question: no options line.
    level: medium                         " *" at the end marks a must-know question
    The model answer: any blocks above (paragraphs, lists, tables, code, ```sim), shown on request.

Questions go under any "## " heading. The check refuses long dashes, too few questions, a wrong
letter, a missing step, an unknown simulation, a wrong "check" and a too-short interview answer.
"""

import html
import json
import math
import re
import sys
from fractions import Fraction
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SHARED = ROOT / "content" / "studybook"
META = ("level", "options", "answer", "check", "sim")
AFTER = ("why", "trap", "shortcut")
LEVELS = ("easy", "medium", "hard")
NOTES = {"tip": "tip", "trap": "trap", "remember": "remember"}
LANGUAGES = {"js": "javascript", "ts": "typescript", "json": "json", "http": "http", "bash": "bash", "sql": "sql",
             "python": "python", "html": "xml", "css": "css", "yaml": "yaml", "nginx": "nginx", "go": "go",
             "dockerfile": "dockerfile", "java": "java", "text": "plaintext"}

# The same favicon and fonts as every other book (build_books.py uses these too).
ICON = ("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Crect width='24' height='24' rx='5' fill='%23F7F2E5'/%3E"
        "%3Cg transform='translate(3 3) scale(.75)' fill='none' stroke='%232B2A27' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'%3E"
        "%3Cpath d='M4 19.5A2.5 2.5 0 0 1 6.5 17H20'/%3E%3Cpath d='M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z'/%3E%3C/g%3E%3C/svg%3E")
FONT_URL = "https://fonts.googleapis.com/css2?family=Architects+Daughter&family=IBM+Plex+Mono:wght@400;500&display=swap"
FONTS = f"""<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="{FONT_URL}" rel="stylesheet" media="print" onload="this.media='all'" />
<noscript><link href="{FONT_URL}" rel="stylesheet" /></noscript>"""

# Each study book: its folder, parts (by file letter), page text, mock papers and how many questions a chapter needs.
BOOKS = {
    "aptitude": dict(
        title="Aptitude Handbook", store="aptitude-handbook:done", code=False,
        parts={"q": "Quantitative", "l": "Logical", "v": "Verbal"}, min_practice=12, min_interview=0,
        mocks=[("Quantitative", 20, 30), ("Logical", 20, 30), ("Verbal", 15, 15), ("", 30, 45)],
        description="Quantitative, logical and verbal aptitude for placement tests: every topic explained from the first idea, with simulations and {questions} practice questions solved step by step.",
        eyebrow="Quantitative, logical and verbal ability",
        h1="Aptitude, worked out step by step",
        standfirst="Every topic a placement test asks, explained from the first idea. Each rule comes with a drawing you can move to see why it works, and every practice question checks your answer and opens its solution one step at a time.",
        how=["Read a chapter's <b>cheat sheet</b> first: every rule the chapter uses, on one screen.",
             "Move the sliders in each <b>try it</b> box until the rule feels obvious, not memorised.",
             "Pick an answer to each question before you open anything. Stuck? Open <b>one step</b> at a time, not the whole solution.",
             'When a part is done, sit a timed <a href="#mocks">mock test</a>.'],
        foot="<b>Aptitude Handbook</b>: quantitative, logical and verbal ability, with simulations and step by step solutions."),
    "web-apis": dict(
        title="Web & APIs Handbook", store="web-apis-handbook:done", code=True,
        parts={"f": "Web fundamentals", "s": "Web security", "a": "APIs", "u": "Authentication"}, min_practice=8, min_interview=6,
        mocks=[("Web fundamentals", 20, 25), ("Web security", 15, 20), ("APIs", 20, 25), ("Authentication", 20, 25), ("", 30, 40)],
        description="How the web works from IP, DNS, TCP, HTTP and TLS to cookies, sessions and browser storage; web security; REST APIs from the first idea to production; and authentication from passwords and sessions to JWT, OAuth and passkeys. With simulations, {questions} practice questions and {interview} interview questions.",
        eyebrow="The web, APIs, security and authentication",
        h1="How the web really works, from the wire to the login",
        standfirst="Everything between typing an address and a signed-in user getting their data: IP, DNS, TCP, HTTP and TLS; cookies, sessions and storage; the attacks and the defences; REST APIs from your first request to production design; and authentication from passwords to JWT, OAuth and passkeys. Every idea comes with a simulation you can play, and every chapter ends with the interview questions it answers.",
        how=["Read a chapter's <b>cheat sheet</b> first: every term and rule in it, on one screen.",
             "Play each <b>try it</b> box: step through the messages, flip the settings and watch what breaks.",
             "Answer the <b>practice questions</b> before opening the steps, then say each <b>interview question</b> out loud before you open its model answer.",
             'When a part is done, sit a timed <a href="#mocks">mock test</a>.'],
        foot="<b>Web & APIs Handbook</b>: web fundamentals, security, REST APIs and authentication, with simulations and interview questions."),
}
BOOK = BOOKS["aptitude"]
FOLDER = ROOT / "content" / "aptitude"
PARTS = BOOK["parts"]


def use(name):
    """Work on this book from now on."""
    global BOOK, FOLDER, PARTS, _SIMS
    if name not in BOOKS:
        sys.exit(f"no study book called {name!r}: {', '.join(BOOKS)}")
    BOOK, FOLDER, PARTS, _SIMS = BOOKS[name], ROOT / "content" / name, BOOKS[name]["parts"], None


def fail(where, what):
    sys.exit(f"{where}: {what}")


def slug(text):
    return re.sub(r"(^-|-$)", "", re.sub(r"[^a-z0-9]+", "-", text.lower()))[:60].strip("-")


def inline(text):
    parts = re.split(r"(`[^`]+`)", text)
    for i, part in enumerate(parts):
        if i % 2:
            parts[i] = f"<code>{html.escape(part[1:-1], quote=False)}</code>"
            continue
        part = html.escape(part, quote=False)
        part = re.sub(r"\[([^\]]+)\]\((#[\w-]+)\)", r'<a href="\2">\1</a>', part)
        parts[i] = part
    out = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", "".join(parts))
    return re.sub(r"(?<![\w*])\*([^*\s][^*]*?)\*(?![\w*])", r"<i>\1</i>", out)


def sim_box(name, values, where):
    if name not in sim_names():
        fail(where, f"no simulation called {name!r} (they are defined in {FOLDER.relative_to(ROOT)}/sims/ and content/studybook/common.js)")
    data = json.dumps(dict(values), ensure_ascii=False) if values else ""
    return f'<div class="sim" data-sim="{html.escape(name)}" data-set="{html.escape(data)}"><p class="sim-wait">The simulation needs JavaScript.</p></div>'


def blocks(lines, where):
    """Paragraphs, lists, tables, tips and simulations."""
    out, i = [], 0
    while i < len(lines):
        line = lines[i]
        if not line.strip():
            i += 1
        elif line.startswith("```"):
            kind, _, name = line[3:].strip().partition(" ")
            end = next((j for j in range(i + 1, len(lines)) if lines[j].startswith("```")), None)
            if end is None:
                fail(where, "a ``` block is not closed")
            body = lines[i + 1:end]
            if kind == "sim":
                values = [tuple(x.strip() for x in b.split("=", 1)) for b in body if b.strip()]
                if any(len(v) != 2 for v in values):
                    fail(where, "simulation settings are key=value lines")
                out.append(sim_box(name.strip(), values, where))
            elif kind == "text" and not name.strip():
                out.append(f'<div class="code"><pre><code>{html.escape(chr(10).join(body), quote=False)}</code></pre></div>')
            elif kind in LANGUAGES:
                code = html.escape(chr(10).join(body), quote=False)
                label = LANGUAGES[kind].replace("xml", "html").replace("plaintext", "text") + (f" · {html.escape(name.strip(), quote=False)}" if name.strip() else "")
                out.append(f'<div class="code"><div class="code-bar"><span class="code-name">{label}</span><button class="copy" type="button">copy</button></div>'
                           f'<pre><code class="language-{LANGUAGES[kind]}">{code}</code></pre></div>')
            else:
                fail(where, f"unknown block ```{kind}")
            i = end + 1
        elif line.startswith("> "):
            m = re.match(r"> (\w+) ([^:]+): (.+)", line)
            if not m or m[1] not in NOTES:
                fail(where, f"a tip is written '> tip Title: text' (tip, trap or remember): {line}")
            text = [m[3]]
            i += 1
            while i < len(lines) and lines[i].startswith("> "):
                text.append(lines[i][2:])
                i += 1
            out.append(f'<div class="note {NOTES[m[1]]}"><p class="note-tag">{inline(m[2])}</p>'
                       + "".join(f"<p>{inline(t)}</p>" for t in text) + "</div>")
        elif line.startswith("|"):
            rows = []
            while i < len(lines) and lines[i].startswith("|"):
                row = lines[i].strip()[1:-1] if lines[i].strip().endswith("|") else lines[i].strip()[1:]
                cells = [c.strip().replace("\\|", "|") for c in re.split(r"(?<!\\)\|", row)]   # \| is a | inside a cell
                if not all(re.fullmatch(r":?-+:?", c) for c in cells):
                    rows.append([inline(c) for c in cells])
                i += 1
            if len({len(r) for r in rows}) != 1:
                fail(where, "table rows differ in length")
            head = "".join(f"<th>{c}</th>" for c in rows[0])
            body = "".join("<tr>" + "".join(f"<td>{c}</td>" for c in r) + "</tr>" for r in rows[1:])
            out.append(f'<div class="tablewrap"><table><thead><tr>{head}</tr></thead><tbody>{body}</tbody></table></div>')
        elif re.match(r"(- |\d+\. )", line):
            tag, items = ("ul" if line.startswith("- ") else "ol"), []
            while i < len(lines) and re.match(r"(- |\d+\. )", lines[i]):
                items.append("<li>" + inline(re.sub(r"^(- |\d+\. )", "", lines[i])) + "</li>")
                i += 1
            out.append(f"<{tag}>{''.join(items)}</{tag}>")
        else:
            out.append(f"<p>{inline(line.strip())}</p>")
            i += 1
    return "".join(out)


# ---------- checking a worked answer
def number(text):
    """The first number in an option: '1,200 m' -> 1200, '3/4' -> 0.75, '21 9/11 min' -> 21.818, '12.5%' -> 12.5."""
    m = re.search(r"-?\d[\d,]*(?:\.\d+)?(?:\s*/\s*\d+)?", text)
    if not m:
        return None
    whole = re.match(r"(-?\d+)\s+(\d+)\s*/\s*(\d+)", text[m.start():])   # 21 9/11
    if whole:
        sign = -1 if whole[1].startswith("-") else 1
        return int(whole[1]) + sign * int(whole[2]) / int(whole[3])
    raw = m[0].replace(",", "").replace(" ", "")
    return float(Fraction(raw)) if "/" in raw else float(raw)


def same(a, b):
    return abs(a - b) <= 1e-6 * max(1, abs(a), abs(b)) or round(a, 2) == round(b, 2)


SAFE = {"math": math, "Fraction": Fraction, "gcd": math.gcd, "lcm": math.lcm, "comb": math.comb, "perm": math.perm,
        "factorial": math.factorial, "sqrt": math.sqrt, "log": math.log, "log10": math.log10, "pi": math.pi,
        "abs": abs, "round": round, "min": min, "max": max, "sum": sum, "range": range, "len": len, "sorted": sorted,
        "int": int, "float": float, "str": str, "set": set, "list": list, "all": all, "any": any, "pow": pow}


def checked(q, where):
    import calendar
    import datetime
    import itertools
    names = dict(SAFE, calendar=calendar, datetime=datetime, itertools=itertools)
    try:
        got = eval(q["check"], {"__builtins__": {}, **names})   # as globals, so generator expressions see them too
    except Exception as e:
        fail(where, f"check failed to run: {q['check']} ({e})")
    right = q["options"][q["answer"]]
    if got is True:
        return
    if isinstance(got, str):
        if got.strip().lower() != right.strip().lower():
            fail(where, f"check gives {got!r}, but the answer is {right!r}")
        return
    if isinstance(got, Fraction):
        got = float(got)
    if not isinstance(got, (int, float)):
        fail(where, f"check must give a number, text or True, not {got!r}")
    want = number(right)
    if want is None or not same(got, want):
        fail(where, f"check gives {got}, but the answer {right!r} says {want}")
    for k, opt in enumerate(q["options"]):
        if k != q["answer"] and number(opt) is not None and same(got, number(opt)):
            fail(where, f"check gives {got}, which is also option {'abcde'[k]} ({opt!r})")


# ---------- reading the files
_SIMS = None


def sim_names():
    global _SIMS
    if _SIMS is None:
        _SIMS = set()
        for f in [SHARED / "common.js", *sorted((FOLDER / "sims").glob("*.js"))]:
            _SIMS |= set(re.findall(r"""APT\.sim\(\s*["']([\w-]+)["']""", f.read_text(encoding="utf-8")))
    return _SIMS


def parse(path):
    text = path.read_text(encoding="utf-8")
    where = path.name
    for bad in ("—", "–"):
        if bad in text:
            fail(where, f"long dash in the text, line {text[:text.index(bad)].count(chr(10)) + 1}: use a comma, colon or 'to'")
    m = re.match(rf"([{''.join(PARTS)}])(\d\d)-", path.name)
    if not m:
        fail(where, "name it " + ", ".join(f"{k}01-..." for k in PARTS))
    head, _, rest = text.partition("\n\n")
    ch = dict(line.split(": ", 1) for line in head.splitlines())
    if "title" not in ch:
        fail(where, "no title")
    ch.update(file=path.name, id=f"{m[1]}{m[2]}", part=PARTS[m[1]], num=f"{m[1].upper()}{m[2]}", lead=[], sections=[])
    q, fenced = None, False
    for line in rest.splitlines():
        if line.startswith("```"):
            fenced = not fenced
        if not fenced and line.startswith("## "):
            ch["sections"].append({"title": line[3:].strip(), "lines": [], "questions": []})
            q = None
        elif not fenced and line.startswith("### "):
            if not ch["sections"]:
                fail(where, "a question before the first ## heading")
            q = {"q": line[4:].strip(), "lines": []}
            ch["sections"][-1]["questions"].append(q)
        elif q is not None:
            q["lines"].append(line)
        elif ch["sections"]:
            ch["sections"][-1]["lines"].append(line)
        elif line.strip():
            ch["lead"].append(line.strip())
    ch["lead"] = " ".join(ch["lead"])
    if not ch["lead"]:
        fail(where, "no lead paragraph")
    return ch


def interview(q, where):
    """An interview question: its level and a model answer made of ordinary blocks."""
    lines = list(q["lines"])
    while lines and not lines[0].strip():
        lines.pop(0)
    m = re.match(r"level: (\w+)$", lines[0].strip()) if lines else None
    if not m or m[1] not in LEVELS:
        fail(where, "an interview question starts with level: easy, medium or hard")
    answer = blocks(lines[1:], where)
    if len(re.sub("<.*?>", "", answer)) < 150:
        fail(where, "the model answer is too short to teach anything")
    star = q["q"].endswith(" *")
    return dict(q, q=q["q"].removesuffix(" *"), level=m[1], answer=answer, key=star, interview=True)


def question(q, where):
    """Split a question's lines into its settings, steps and closing notes."""
    if not any(line.startswith("options: ") for line in q["lines"]):
        return interview(q, where)
    meta, steps, after, extra = {}, [], [], []
    for line in q["lines"]:
        m = re.match(r"(\w+): (.*)", line)
        if m and m[1] in META and not steps:
            meta[m[1]] = m[2].strip()
        elif m and m[1] in AFTER:
            after.append((m[1], m[2].strip()))
        elif re.match(r"\d+\. ", line):
            steps.append(re.sub(r"^\d+\. ", "", line))
        elif line.strip():
            extra.append(line)
    for k in ("level", "options", "answer"):
        if k not in meta:
            fail(where, f"no {k}:")
    if meta["level"] not in LEVELS:
        fail(where, f"level is easy, medium or hard, not {meta['level']!r}")
    options = [o.strip() for o in meta["options"].split(" | ")]
    if not 2 <= len(options) <= 5 or not all(options):
        fail(where, "2 to 5 options, separated by ' | '")
    if len({o.lower() for o in options}) != len(options):
        fail(where, "two options are the same")
    letter = meta["answer"].lower()
    if letter not in "abcde"[:len(options)] or len(letter) != 1:
        fail(where, f"answer is a letter from a to {'abcde'[len(options) - 1]}")
    if not steps:
        fail(where, "no numbered steps")
    out = dict(q, level=meta["level"], options=options, answer="abcde".index(letter), steps=steps, after=after, extra=extra)
    if "check" in meta:
        out["check"] = meta["check"]
        checked(out, where)
    if "sim" in meta:
        name, *pairs = meta["sim"].split()
        values = [tuple(p.split("=", 1)) for p in pairs]
        if any(len(v) != 2 for v in values):
            fail(where, "sim: name key=value key=value")
        out["sim"] = (name, values)
        sim_box(name, values, where)
    return out


ONLY = []   # chapter ids from the command line: check only these


def chapters():
    order = "".join(PARTS)
    files = sorted(FOLDER.glob("*.md"), key=lambda p: (order.index(p.name[0]) if p.name[0] in order else 9, p.name))
    return [parse(p) for p in files if p.name[0] in order and (not ONLY or p.name[:3] in ONLY)]


# ---------- writing the chapters
def render_interview(cid, n, q):
    star = '<span class="must">must know</span>' if q["key"] else ""
    return (f'<details class="qa" id="{cid}-i{n}"><summary><span class="qn">{n}</span>'
            f'<span class="qt">{inline(q["q"])}<span class="aq-lv {q["level"]}">{q["level"]}</span> {star}</span><span class="qcaret"></span></summary>'
            f'<div class="qa-a">{q["answer"]}</div></details>')


def render_question(cid, n, q):
    qid = f"{cid}-q{n}"
    opts = "".join(f'<li><button class="aq-opt" type="button" data-k="{k}">{inline(o)}</button></li>' for k, o in enumerate(q["options"]))
    steps = "".join(f"<li>{inline(s)}</li>" for s in q["steps"])
    longest = max(len(re.sub(r"[`*]", "", o)) for o in q["options"])
    width = "four" if longest <= 16 else "two" if longest <= 36 else "one"   # options per row
    after = "".join(f'<p class="aq-{kind}"><span>{kind}:</span> {inline(t)}</p>' for kind, t in q["after"])
    extra = blocks(q["extra"], qid)
    see = ""
    if "sim" in q:
        name, values = q["sim"]
        data = json.dumps(dict(values), ensure_ascii=False)
        see = f'<button class="aq-see" type="button" data-sim="{html.escape(name)}" data-set="{html.escape(data)}">see it</button>'
    return (f'<div class="aq" id="{qid}" data-answer="{q["answer"]}" data-level="{q["level"]}">'
            f'<h6 class="aq-q"><span class="aq-n">{n}</span>{inline(q["q"])}<span class="aq-lv {q["level"]}">{q["level"]}</span></h6>'
            f'<ol class="aq-opts {width}">{opts}</ol>'
            f'<p class="aq-said" aria-live="polite"></p>'
            f'<p class="aq-acts"><button class="aq-next" type="button">first step</button>'
            f'<button class="aq-all" type="button">whole solution</button>{see}</p>'
            f'<div class="aq-sol" hidden><ol class="aq-steps">{steps}</ol>{extra}{after}</div>'
            f'<div class="aq-sim"></div></div>')


def render():
    """All chapters as HTML, with the numbers for the start page."""
    out, ids, count = [], set(), {"chapters": 0, "questions": 0, "interview": 0, "sims": 0}
    for ch in chapters():
        cid, body, n, k, levels = ch["id"], [], 0, 0, dict.fromkeys(LEVELS, 0)
        if cid in ids:
            fail(ch["file"], f"two chapters numbered {ch['num']}")
        ids.add(cid)
        for sec in ch["sections"]:
            where = f"{ch['file']}: {sec['title']}"
            body.append(f'<h3 id="{cid}-{slug(sec["title"])}">{inline(sec["title"])}</h3>')
            body.append(blocks(sec["lines"], where))
            for q in sec["questions"]:
                one = question(q, f"{ch['file']}: {q['q'][:60]}")
                if one.get("interview"):
                    k += 1
                    body.append(render_interview(cid, k, one))
                    continue
                n += 1
                levels[one["level"]] += 1
                body.append(render_question(cid, n, one))
        if n < BOOK["min_practice"]:
            fail(ch["file"], f"only {n} practice questions; write at least {BOOK['min_practice']}")
        if k < BOOK["min_interview"]:
            fail(ch["file"], f"only {k} interview questions; write at least {BOOK['min_interview']}")
        sims = sum(x.count('class="sim"') for x in body)
        if not sims:
            fail(ch["file"], "no simulation: add a ```sim block")
        count["chapters"] += 1
        count["questions"] += n
        count["interview"] += k
        count["sims"] += sims
        mix = ", ".join(f"{levels[l]} {l}" for l in LEVELS if levels[l])
        title = html.escape(ch["title"])
        out.append(f'<section class="ch" id="{cid}" data-part="{ch["part"]}" data-num="{ch["num"]}" data-title="{title}">\n'
                   f'<div class="ch-head"><span class="ch-num">{ch["num"]}</span><h2>{inline(ch["title"])}</h2></div>\n'
                   f'<p class="lead">{inline(ch["lead"])}</p>\n'
                   f'<p class="apt-count">{n} questions: {mix}{f" · {k} interview questions" if k else ""}<span class="apt-solved"></span></p>\n' + "\n".join(body) + "\n</section>")
    joined = "\n".join(out)
    if not ONLY:   # every #link must lead somewhere on the page
        ids = set(re.findall(r'\sid="([^"]+)"', joined)) | {"home", "how", "contents", "mocks", "results"}
        dead = sorted({h for h in re.findall(r'href="#([^"]+)"', joined) if h not in ids})
        if dead:
            fail(BOOK["title"], "links to nothing: " + ", ".join("#" + d for d in dead))
    return joined, count


def uses():
    """Every simulation on the pages, with the values it starts with: for test/studybook-sims-check.mjs."""
    found = []
    for ch in chapters():
        for sec in ch["sections"]:
            text = "\n".join(sec["lines"])
            for m in re.finditer(r"```sim (\S+)\n(.*?)```", text, re.S):
                found.append({"where": f"{ch['file']}: {sec['title']}", "sim": m[1],
                              "set": dict(tuple(x.strip() for x in b.split("=", 1)) for b in m[2].splitlines() if b.strip())})
            for q in sec["questions"]:
                for m in re.finditer(r"```sim (\S+)\n(.*?)```", "\n".join(q["lines"]), re.S):
                    found.append({"where": f"{ch['file']}: {q['q'][:50]}", "sim": m[1],
                                  "set": dict(tuple(x.strip() for x in b.split("=", 1)) for b in m[2].splitlines() if b.strip())})
                for line in q["lines"]:
                    if line.startswith("sim: "):
                        name, *pairs = line[5:].split()
                        found.append({"where": f"{ch['file']}: {q['q'][:50]}", "sim": name, "set": dict(p.split("=", 1) for p in pairs)})
    return found

# ---------- the whole page; build_books.py adds the notebook theme, the header and book.js
HLJS = "https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0"


def mocks():
    papers = "".join(
        f'<li><button class="mock-go" type="button" data-part="{part}" data-n="{n}" data-min="{m}">'
        f'{part or "Mixed"}: {n} questions in {m} minutes</button></li>' for part, n, m in BOOK["mocks"])
    return f"""<section class="ch" id="mocks" data-part="Mock tests" data-num="M" data-title="Mock tests">
<div class="ch-head"><span class="ch-num">Mock tests</span><h2>Timed papers</h2></div>
<p class="lead">A paper picks questions at random from the chapters, the way a placement test mixes them. Answer, hand it in, and the marks and the working come up under each question. Every attempt is a new paper.</p>
<h3 id="mock-papers">Pick a paper</h3>
<ul class="mock-list">{papers}</ul>
<div class="mock" hidden>
<p class="mock-bar"><span class="mock-name"></span><span class="mock-time"></span><span class="mock-left"></span><button class="mock-end" type="button">hand it in</button></p>
<div class="mock-qs"></div>
<p class="mock-score" aria-live="polite"></p>
</div>
<h3 id="mock-how">How to use them</h3>
<ul><li>Take a paper only after the chapters it draws from: a score on topics you have not read tells you nothing.</li>
<li>Skip a question that takes more than two minutes and come back at the end. Most tests give the same marks for an easy question and a hard one.</li>
<li>After marking, open every question you got wrong and find the step where your working went off. That step is what to practise.</li></ul>
</section>"""


def script():
    files = [SHARED / "core.js", SHARED / "common.js", *sorted((FOLDER / "sims").glob("*.js")), SHARED / "page.js"]
    code = "\n".join(f.read_text(encoding="utf-8").strip() for f in files)
    # A "</script>" inside a string (the security chapters show attacks) would end the page's script early.
    return re.sub(r"</(script)", r"<\\/\1", code, flags=re.I)


def page(name):
    use(name)
    body, count = render()
    parts = {}
    for ch in chapters():
        parts[ch["part"]] = parts.get(ch["part"], 0) + 1
    chips = "".join(f'<span class="chip">{p} · <b>{n} topics</b></span>' for p, n in parts.items())
    chips += f'<span class="chip"><b>{count["questions"]} questions</b></span>'
    if count["interview"]:
        chips += f'<span class="chip"><b>{count["interview"]} interview questions</b></span>'
    chips += f'<span class="chip"><b>{count["sims"]} simulations</b></span>'
    css = (SHARED / "page.css").read_text(encoding="utf-8").strip()
    code = ""
    if BOOK["code"]:
        code = f'\n<script defer src="{HLJS}/highlight.min.js"></script>' + "".join(
            f'\n<script defer src="{HLJS}/languages/{lang}.min.js"></script>' for lang in ("http", "nginx", "dockerfile"))
    how = "".join(f"<li>{x}</li>" for x in BOOK["how"])
    title = html.escape(BOOK["title"])
    description = html.escape(BOOK["description"].format(**count))
    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>{title}</title><link rel="icon" type="image/svg+xml" href="{ICON}" />
{FONTS}
<meta name="description" content="{description}" />
<style id="apt-style">
{css}
</style>{code}
</head>
<body>
<!--top--><!--/top-->
<main class="main" data-store="{BOOK['store']}">
<div class="page" id="home">
<header class="masthead">
<div class="eyebrow">{BOOK['eyebrow']}</div>
<h1 class="title">{BOOK['h1']}</h1>
<p class="standfirst">{BOOK['standfirst']}</p>
<div class="meta-row">{chips}</div>
</header>
<h3 id="how" data-nav="skip">How to use this book</h3>
<ol>{how}</ol>
<div id="contents"></div>
<footer class="foot">
<p>{BOOK['foot']}</p>
<p>Your solved questions are kept in this browser only.</p>
</footer>
</div>
{body}
{mocks()}
<div class="page" id="results" aria-live="polite"></div>
<nav class="turn" id="turn" aria-label="Previous and next chapter" hidden></nav>
</main>
<script>
{script()}
</script>
</body>
</html>
"""


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if not args:
        sys.exit(f"name a book: python3 studybook.py {' | '.join(BOOKS)} [chapter ids]")
    use(args[0])
    ONLY = args[1:]
    if "--uses" in sys.argv:
        print(json.dumps(uses()))
    else:
        _, count = render()
        extra = f", {count['interview']} interview questions" if count["interview"] else ""
        print(f"{BOOK['title']}: {count['chapters']} chapters, {count['questions']} questions{extra}, {count['sims']} simulations: all checked")
