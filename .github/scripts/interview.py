"""
interview.py
Turns the interview questions in content/system-design/*.md into chapters of
the system design book. build_books.py calls it.

The format, kept small so questions are quick to write:

    id: hld-easy                     chapter settings, up to the first blank line
    part: / num: / title: / heading: / level:

    Lead paragraph.

    ## Topic
    ### Question?                    add " *" at the end for the must-know ones
    Answer: paragraphs, "- " and "1. " lists, | tables |, **bold**, `code`, [link](#id)
    ```js caption                    code; every js block is run by test/interview-code-test.js
    ```draw                          a diagram (**bold** gives colour)
    ```test                          checks for the js blocks above it; never printed
"""

import html
import re
import sys
from pathlib import Path

FOLDER = Path(__file__).resolve().parents[2] / "content" / "system-design"
LANGUAGES = {"js": "javascript", "sql": "sql", "text": "plaintext"}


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
    return re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", "".join(parts))


def blocks(lines, where):
    """The HTML of one answer."""
    out, i = [], 0
    while i < len(lines):
        line = lines[i]
        if not line.strip():
            i += 1
        elif line.startswith("```"):
            kind, _, caption = line[3:].partition(" ")
            end = next((j for j in range(i + 1, len(lines)) if lines[j].startswith("```")), None)
            if end is None:
                sys.exit(f"{where}: code block is not closed")
            body = html.escape("\n".join(lines[i + 1:end]), quote=False)
            if kind == "draw":
                body = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", body)
                out.append(f'<div class="blueprint">{body}</div>')
            elif kind in LANGUAGES:
                name = LANGUAGES[kind] + (f" · {html.escape(caption, quote=False)}" if caption else "")
                out.append(f'<div class="code"><div class="code-bar"><span class="code-name">{name}</span><button class="copy">copy</button></div>'
                           f'<pre><code class="language-{LANGUAGES[kind]}">{body}</code></pre></div>')
            elif kind != "test":
                sys.exit(f"{where}: unknown block {kind!r}")
            i = end + 1
        elif line.startswith("|"):
            rows = []
            while i < len(lines) and lines[i].startswith("|"):
                rows.append([inline(c.strip()) for c in lines[i].strip().strip("|").split("|")])
                i += 1
            if len({len(r) for r in rows}) != 1:
                sys.exit(f"{where}: table rows differ in length")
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


def parse(path):
    """One chapter: its settings, lead, and topics with their questions."""
    text = path.read_text(encoding="utf-8")
    if "—" in text:
        sys.exit(f"{path.name}: long dash in the text, line {text[:text.index(chr(0x2014))].count(chr(10)) + 1}")
    head, _, rest = text.partition("\n\n")
    chapter = dict(line.split(": ", 1) for line in head.splitlines())
    chapter.update(file=path.name, topics=[])
    lead, question, fenced = [], None, False
    for line in rest.splitlines():
        if line.startswith("```"):
            fenced = not fenced
        if not fenced and line.startswith("## "):
            chapter["topics"].append((line[3:].strip(), []))
            question = None
        elif not fenced and line.startswith("### "):
            name = line[4:].strip()
            question = {"key": name.endswith(" *"), "q": name.removesuffix(" *"), "lines": []}
            chapter["topics"][-1][1].append(question)
        elif question:
            question["lines"].append(line)
        elif line.strip() and not chapter["topics"]:
            lead.append(line)
    chapter["lead"] = " ".join(lead)
    return chapter


def chapters():
    return [parse(p) for p in sorted(FOLDER.glob("*.md"))]


def render():
    """All interview chapters as HTML, and how many questions they hold."""
    out, seen, total = [], set(), 0
    for c in chapters():
        cid, n, groups = c["id"], 0, []
        for topic, questions in c["topics"]:
            if not questions:
                sys.exit(f"{c['file']}: no questions under {topic}")
            items = []
            for q in questions:
                n += 1
                qid = f"{cid}-{slug(q['q'])}"
                if qid in seen:
                    sys.exit(f"{c['file']}: asked twice: {q['q']}")
                seen.add(qid)
                answer = blocks(q["lines"], f"{c['file']}: {q['q']}")
                if len(re.sub("<.*?>", "", answer)) < 120:
                    sys.exit(f"{c['file']}: answer too short: {q['q']}")
                star = '<span class="must">must know</span>' if q["key"] else ""
                items.append(f'<details class="qa" id="{qid}"><summary><span class="qn">{n}</span><span class="qt">{inline(q["q"])} {star}</span>'
                             f'<span class="qcaret"></span></summary><div class="qa-a">{answer}</div></details>')
            name = html.escape(topic, quote=False)
            groups.append(f'<div class="bank-group"><h3 id="{cid}-{slug(topic)}" data-nav="{html.escape(topic)}">{name} <span class="gcount">{len(items)} questions</span></h3>\n'
                          + "\n".join(items) + "</div>")
        total += n
        title = html.escape(c["title"])
        out.append(f'<section class="ch" id="{cid}" data-part="{html.escape(c["part"])}" data-num="{c["num"]}" data-title="{title}">\n'
                   f'<div class="ch-head"><span class="ch-num">{c["num"]}</span><h2>{html.escape(c["heading"], quote=False)}</h2></div>\n'
                   f'<p class="lead">{inline(c["lead"])}</p>\n'
                   f'<p class="level {c["level"]}">{c["level"]} · {n} questions</p>\n'
                   f'<div class="bankbar"><input class="search" id="{cid}-search" type="search" placeholder="Search these {n} questions…" autocomplete="off" aria-label="Search these questions">'
                   f'<button class="btn" id="{cid}-clear">clear</button><button class="btn" id="{cid}-expand">open all</button><button class="btn" id="{cid}-collapse">close all</button>'
                   f'<span class="count"><b id="{cid}-shown">{n}</b> shown</span></div>\n'
                   f'<p class="muted" id="{cid}-noresult" hidden>Nothing matched. Try a shorter word.</p>\n'
                   f'<div class="bank">{chr(10).join(groups)}</div>\n</section>')
    return "\n".join(out), total
