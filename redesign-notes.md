# Redesign notes

Design decisions for the landing page (`index.html`) and the handbooks in `docs/`. Read this before changing their look so new work stays consistent.

## Look

The page is a sheet of ruled notebook paper with handwritten text.

- **Paper:** cream notebook, light only. There is no dark mode.
- **Font:** Architects Daughter for everything, at 17px. Loaded with a `<link>` in the page head.
- **Ruled lines:** blue, every 32px. Every line of text sits on a rule: all vertical sizes (line heights, padding, margins) are whole multiples of 32px.
- **Margins:** a red line across the top and a red line down the left, the same distance from the edges: 85px on desktop and tablet, 53px on phones (600px wide and below).
- **Header:** "Handbooks" is the page's only `<h1>`, centred in the blank band above the top red line. GitHub link on the right (icon only on phones).
- **Handbook entries:** the book's name ("Go: Compile, Schedule, Serve", "React & Next.js"), then the description. Each book has one name, used on its card, in its tab title and in its own header: the `name` field in `update_readme.py` and the start of the handbook's `<title>` must match.
- **Buttons:** none drawn as boxes (the filter row's box is the one frame on the page). Actions are plain words: "Read handbook →" in blue, "Source" in grey, "Reset all filters →".
- **Filters:** plain words with their counts, in one row inside a pencil-drawn box (`.filter-box`, one ruled line tall and only as wide as the filters). On narrow screens the row scrolls sideways inside the box; the side with more to see fades out and shows a pencil-drawn double arrow, which scrolls the row when tapped (classes `more-left` / `more-right` on the box). The active one gets a pencil underline. Each book is in exactly one category (`CATEGORIES` and each book's `category` in `update_readme.py`): System Design & DevOps, Backend & Databases, Frontend & Mobile, Languages & DSA. The label on a card is its category and a link to it; the choice is kept in the address, so `index.html#backend` opens on that category.
- **Search:** written straight onto a ruled line, no border.
- **Footer:** a pencil line across, then "Curated by exfeen", then the links.
- **No interaction chrome:** no hover, focus ring or press effects on controls.

## Colours

| Role | Value | Contrast on paper |
|---|---|---|
| Paper | `#F7F2E5` | |
| Ruled lines | `rgba(80, 120, 170, 0.30)` | |
| Red margin lines | `rgba(200, 80, 70, 0.45)` | |
| Main text | `#2B2A27` | 12.8:1 |
| Body text | `#3F3D38` | 9.7:1 |
| Grey text, placeholder | `#5E5A51` | 6.1:1 |
| Links | `#24468A` | 8.1:1 |
| Active filter underline | `#B23A26` | |

## Where things live

- `index.html` is generated. Change the markup in `.github/scripts/update_readme.py` (`generate_index_html`), not in `index.html`.
- Styles live in `styles/` (tokens, theme, typography, global, components). `styles/main.css` is bundled from them by the same script, so don't edit it by hand.
- Grid values are in `styles/tokens.css`: `--line` (32px), `--rule-y` (where the rule sits in each line), `--margin-lines` and `--margin`. If the font or font size changes, `--rule-y` and `--title-nudge` must be measured again so text stays on the lines; the smoke test checks this.
- The handbooks in `docs/` are compiled single-file apps with no source in the repo. Each redesigned handbook gets one `<style id="notebook-theme">` block at the end of its `<head>` that overrides the app's styles; its markup and scripts are not touched. The build only copies `docs/*.html`, so edits there are safe.

- **Emphasis (style D, same as the handbooks):** handbook names are blue ink `#1F4E8C` with an orange pencil stroke, card labels (the category) are in their category's ink on a yellow highlighter swipe, and the volume line gives each fact its own ink (count red, licence green, kept unbroken on phones). Handbook names link to the handbook, like "Read handbook". The category filters are semibold, each in its own ink (System Design & DevOps brown `#9A4A12`, Backend & Databases green `#2E6B3F`, Frontend & Mobile blue `#1F4E8C`, Languages & DSA plum `#8A2D5C`, All black), and the active one gets a pencil underline in that ink. The site title has no stroke. Colours live in `styles/theme.css`, the strokes in `header.css`, `cards.css` and `search.css`.

## Handbooks

The DSA & Python Handbook (`docs/dsa-and-python.html`) follows the same look, with these additions:

- **Layout:** the contents list sits left of the red margin line (300px wide on desktop and tablet), on plain paper without rules. The reading column is ruled paper. Each column scrolls on its own, so the rules scroll with the text.
- **Header:** the handbook's name is centred in the band above the top red line. The ">>>" mark and the section and problem counts are hidden.
- **Search:** shown at the top of the contents list with no underline. On phones it shows at the top of the drawer. Typing on a phone hides the drawer so the results, which replace the reading column, can be read. In the markup it is still in the header; only CSS moves it.
- **Menu button (phones):** a pencil-drawn three-line icon, which turns into a pencil cross while the drawer is open. The icon follows the drawer's own state (`aside` without the `hidden` class).
- **Code:** the only place with a second font, IBM Plex Mono, because indentation and output columns need fixed-width letters. Code boxes are dark (`#1E2227`, program output `#161A1E`), with every code line on a rule. "copy" is always visible.
- **Content blocks:** no cards, borders or badges. Callout titles, "Why that complexity" and similar labels are red words. Difficulty and topic are a grey line. Hint, solutions and reveal answer are blue text links. Solution tabs use the red pencil underline. Tables use pencil lines. Previous and next are arrow links.
- **Sizes:** body 17px, page titles 28px, start-page title 30px, subsection headings 22px, small labels 15px, code 14px. All line heights are 32px.
- **Emphasis (style D, chosen from a preview):** page titles get a red double pencil stroke, topic headings (h3) are blue ink `#1F4E8C` with an orange stroke `#E0662F`, problem titles are green `#2E6B3F` with a dashed green stroke, bold key words get a yellow highlighter swipe, and list dashes are orange pencils. Strokes are drawn once per 32px line, so wrapped headings are underlined on every line. Rules are at the end of `<style id="notebook-theme">` under "Emphasis (style D)".

### SQL & Systems Handbook

`docs/db-sql.html` has the same look. The theme is shared with the other app books (see "The other handbooks"); `content/notebook/app-cards.css` holds its own blocks: problem cards (`.card`) get the problem title style and a blank line after them, "solution" is a blue text link, "copy" on SQL code is always visible, the question bank's search field and topic menus sit on the lines, and on phones the long book title shrinks to stay on one line. Chapter pages list their sections like the Python book (`.row-guide`, its name for `.indent-guide`): blue titles on the orange stroke, with no blank line under a title that has no summary. As in the Python book, chapter 01 has its own page: a `home` flag in the app's state shows the start page on first load and from the header title. It also has the same sidebar fold buttons, loading page, late app script and non-blocking fonts.

### SQL Sheet (chapter 00 of the SQL book)

91 practice problems for beginners, in nine parts: first queries and the meaning of every word, choosing rows, grouping, joins, missing rows, reports, stacking and reshaping, rankings, and streaks, gaps and levels.

- **Source:** `content/sql-sheet/`. One numbered `.md` file per part, `words.md` (every term with a plain explanation), `shop.md` (the practice tables used by the small examples and the scratchpad) and `problems.txt` (the list of titles that must be there).
- **Format of a problem:** `### Title`, then `level:`, `tag:` and `terms:` (words from `words.md`; they are explained inside the solution). Add `order: yes` when the order of the rows matters. Then the question in one paragraph, and the tables: `table name: id int pk, name, day date` with one row per line, values separated by `|`. A column without a type is text. `test` starts the hidden tables: the table's name, then its rows; a table that is not named keeps its sample rows. Then `hint:`, one or more `way: Name` (an idea, the SQL, numbered steps, `why:`) and `remember:`.
- **Build:** `node .github/scripts/build_sql_sheet.mjs`, then `build_books.py`. It runs every way on the sample tables and on the hidden ones, all ways must agree, and the hidden tables must give another result than the sample. Results on the page are never typed by hand. `--check` only checks. `--mysql /path/to/mysql.sock` also runs everything in a real MySQL (as root without a password, so use a throwaway server) and compares. Do that after every change to a query.
- **Run SQL:** `runner.js`. Browsers can't run MySQL, so it runs SQLite (sql.js from the jsDelivr CDN, loaded on first use, in a Web Worker) with `engine.js` in front, which rewrites MySQL's SQL and adds its functions. Where SQLite is more relaxed than MySQL, `check()` in `engine.js` refuses the query: a column missing from GROUP BY, and a SELECT name used in WHERE. Stored procedures, variables, WITH ROLLUP and UPDATE or DELETE with a join are not supported and say so. Every run starts from fresh tables.
- **"try" on code boxes:** only where the query runs and shows rows. The small tables above "Predict the output" boxes are built from their description. `DIFFERENT` in the build script lists boxes whose answer is not the same in MySQL; they get no button.
- **Shared code:** the editor, the window and the styles come from the Python runner (the parts between `//@share` and `//@end` in `content/python-sheet/runner.js`), and the tick boxes from its `progress.js`. After changing either, build both books. Ticks are saved under `sql-handbook:sheet-done`, queries under `sql-handbook:code:`.

### Parts and chapters of the Python book

The book has six parts, in this order: Programming fundamentals (the ideas every language shares, side by side in C, C++, Java, JavaScript and Python), the DSA Sheet, Python fundamentals (from how Python runs to modules and pip), Python programming (the language in depth, then interview questions and output puzzles), Python competitive programming, and Python practice (problems and company-wise questions).

- **Source:** `content/python-book/`. `book.json` lists the parts (title, one-line description) and each part's chapter ids in order; the id `sheet` is the DSA Sheet. Every other chapter is `<id>.json`: `id`, `title`, `kicker`, `sections` (`id`, `title`, optional `blurb`, `blocks`). Section ids must be unique in the whole book.
- **Blocks:** `p`, `h`, `ul`, `table`, `note` (`tip`, `gotcha`, `why`, `ask`, `perf`), `code` (`out`, `cap`, `lang`), `guess` (predict the output), `qa` (interview question with a hidden answer), `prob` and `drill` (practice problems). Text knows only `` `code` `` and `**bold**`.
- **Other languages:** a `code` or `guess` block with `lang` (`c`, `cpp`, `java`, `js`, `bash`, `text`) gets its own colouring and the language's name as its caption, and never a "try" button. The check runs C with `cc`, C++ with `c++`, Java with `java Main.java` and JavaScript with `node`; `bash` and `text` are never run.
- **Numbers:** chapters are numbered 01, 02 … across the whole book in `book.json` order; the part's name is shown above its first chapter in the sidebar and in the start page's contents. The start page shows no separate part list.
- **Build:** `python3 .github/scripts/build_python_book.py` checks every chapter and the sheet, then writes the whole chapter list into `docs/dsa-and-python.html` (between `/*book:start*/` and `/*book:end*/`). Every example with an output is run and must match. No em or en dashes in prose, no bracketed words in titles. `--check` only checks; `--check-file F.json` checks one chapter or section file; `--quick` skips the sheet's examples and the practice runner, for a fast look while writing.
- **First page:** the book opens on its start page: a one-line description, the counts, then the contents grouped by part. The build removes the big title, the pipeline widget and the list of parts. The header title "DSA & Python Handbook" leads back to it; from there, "next" is chapter 01.

### DSA Sheet


A beginner-to-intermediate sheet: time & space complexity, dry runs, pattern printing, standard library, basic maths, arrays, hashing, strings, recursion, sorting algorithms, arrays (fundamentals, logic building, medium and hard practice) and hashing for subarrays, binary search (fundamentals, logic building, on the answer, hard practice, 2D arrays), medium strings, recursion (implementation, subsequences, backtracking practice), bit manipulation, greedy algorithms, sliding window and two pointers, stacks and queues, monotonic stack problems, binary trees (traversals, views and construction), binary search trees, heaps, graphs (traversals, cycles and ordering, shortest paths, spanning trees and disjoint sets), dynamic programming (1D, 2D, grids, stocks, subsequences, LIS, strings, matrix chain), tries, advanced string algorithms and the sieve of Eratosthenes. Each topic has plain-English concepts with examples, then practice problems with worked solutions.

- **Source:** one JSON file per topic in `content/python-sheet/` (`00-complexity.json`, `01-dry-runs.json` …). Files are added in name order. Blocks use the same types as the rest of the book (`p`, `h`, `code`, `ul`, `table`, `note`, `guess`, `drill`). Every `h` is a topic and every `drill` is a practice problem; both get a tick box.
- **Checks:** every `code` block with `out`, every `guess` and every solution's hidden `test` (asserts) is run, and the printed output must match. Em dashes in prose are rejected.
- **Build:** part of `build_python_book.py` (see above): the sheet is the chapter `sheet` in `book.json`.
- **Bench:** every `drill` needs a `bench` field: Python source of `bench(n)`, or `bench(n, k)` when two sizes matter. It returns a call with no arguments (or a list of calls) that solves an input of that size, worst case where possible, or `None` when no such input exists. Its docstring says what the letters mean and is shown to the learner. It is not printed on the page, only used to measure time and space. The build stops if one is missing.
- **Mark as done:** `content/python-sheet/progress.js`, inlined by the build. It adds a pencil tick box to each topic heading and problem title, plus counts in the sidebar and on the chapter page. Progress is saved in the browser (`localStorage` key `dsa-python-handbook:sheet-done`), keyed by section id and title. When you rename a topic or problem that is already live, add the old and new key to `RENAMED` in `progress.js` so saved ticks carry over.
- **Start page:** the app used to show its start page for "chapter 0, no section". The build adds a `home` flag so every chapter, the first included, has its own overview page.
- **Sheet number:** the sheet's tick counts find it in the sidebar by its chapter number; the build writes that number into `progress.js` (`CHAPTER_NUM`).
- **Titles:** no bracketed labels in section, topic or problem titles (write "Recursive factorial", not "Factorial (recursive)"). The check rejects them; code such as `print()` is fine.
- **Practice runner:** `content/python-sheet/runner.js`, inlined by the build with `.github/scripts/judge_core.py` and the judge data from `.github/scripts/make_judge_data.py`. Every problem gets a "practice" button; code examples get "try"; a floating "Run Python" button opens a free scratchpad. The build runs every code box in the book and leaves "try" off the ones that are not a program: tree drawings, tables, tracebacks, and notes that use names defined nowhere (`runs_alone` in the build script). On phones the runner fills the screen with smaller text; dragging its header down shows the page behind it, and it stays above the keyboard while you type. Python runs in the browser (Pyodide from the jsDelivr CDN, loaded the first time the runner opens, in a Web Worker so Stop and the 10 s / 20 s time limits can end it). Run uses the learner's own test cases (call plus optional expected, saved per problem); Submit runs the problem's hidden tests (the last approach's `test`) and an Accepted answer ticks the problem done. The build fails if a reference solution is not Accepted, a starter does not compile, or a problem ends up without a sample case that passes. Code and cases are saved under `dsa-python-handbook:code:<key>` and `<key>:cases`.
- **The runner's editor:** the line numbers, the coloured copy and the see-through text field share one scroller, `.rn-main`; the text field never scrolls by itself, so the cursor can't drift from the code. After typing, and when the phone keyboard opens, `reveal()` scrolls just enough to show the cursor. No slanted text in the editor: the font has no italic, and a faked one leans away from the cursor.
- **Time and space in the runner:** after a Run that works and after every Accepted answer, the runner shows the code's own time and space, such as `Time O(n log n)  Space O(n)`. `.github/scripts/complexity_core.py` does this, also in the browser. It rewrites the learner's code so that every loop turn, call and item touched by a built-in counts as a step, runs it on growing inputs, records the steps, the deepest recursion and the most memory held, and picks the growth that fits. It counts steps and not seconds, so a slow phone gives the same answer. Problems use their `bench`; in the scratchpad it finds the data in the program (a list, a number, typed input) and grows that. Limits to know about: it reports what happened on the inputs tried, so a worst case that the `bench` doesn't build is not seen, and sizes hidden in a fixed alphabet or a fixed number of digits count as constants.
- **Adding a topic:** add the next numbered file, e.g. `46-<name>.json`, with an id starting `sheet-`, run the build, then run the smoke test.

### The other handbooks

Every book wears the same notebook look. The shared parts live in `content/notebook/`, and `python3 .github/scripts/build_books.py` puts them into all the files in `docs/`. It never changes a book's text, and running it again replaces what it added. Change the look there, not in `docs/`.

- **App books** (Python, SQL, JavaScript) are compiled apps. `app.css` is their theme, `app-cards.css` adds the problem cards and question bank of SQL and JavaScript, `app-sql.css` the tables of the SQL Sheet, and `app-phone.css` holds the iPhone rules.
- **Static books** (aptitude, web and APIs, system design, DevOps, Go, React, Express, Flutter) share `book.css` and `book.js`. The script shows one chapter per page, builds the contents and the start page from the chapters, and runs search, the question bank, copy buttons and code colours. Old links such as `#ch3` or `#q12` still work.
- **Ruled lines:** every line of text must be exactly 32px tall. Smaller words on a line (code, counts, labels) get `line-height:0`, otherwise they stretch their line and everything below slides off the rules. `test/lines-check.js` measures every line of every page. Diagrams keep closer lines so their drawn boxes join up; `snap()` in `book.js` rounds each box up to a whole number of ruled lines.
- **Colours mean something:** blue on an orange stroke is a topic, a red double stroke is a chapter, orange is a number, green dashes are a problem, yellow marker is a key word or the chapter you are in. Tip titles say their kind: red for trouble, brown for care, green for advice, blue for interviews. Tables have blue column names and brown row names.
- **Interview questions** (system design, parts IV and V): six files in `content/system-design/`, HLD and LLD at easy, medium and hard, 397 questions. `interview.py` turns them into chapters when `build_books.py` runs; its first lines explain the format. A question ending in ` *` is marked "must know". The build stops on a repeated question, a very short answer, a broken table or an em dash. Every `js` block needs a `test` block, which is run but never printed: `node test/interview-code-test.js`.
- **Start pages:** every book opens the same way: one line saying what the book covers, the counts, then the contents. The lines live in `DESCRIPTIONS` in `build_books.py` (Python's in `build_python_book.py`) and again as `short` in `update_readme.py`, which puts them on the main page's cards; change both together. In the static books the build swaps the masthead for them and `book.js` counts chapters, sections, code examples and interview questions when the page opens; in the SQL and JavaScript apps the build removes the big title, the "Start with…" widget and the part tiles.
- **Contents on phones:** in the static books the open contents take the page's place instead of lying over it. iPhones cut off anything fixed at their floating address bar, and the page showed through below it.
- **GitHub link:** `github-link.html`, in every book. A hand-drawn GitHub mark, "star on GitHub" and a star: at the right end of the header on desktop, written upwards in the left margin, halfway down, on phones. It hides while the phone's contents are open.

### Study books: Aptitude, and Web & APIs

`docs/aptitude.html` and `docs/web-apis.html` are written from `content/aptitude/` and `content/web-apis/` every time `build_books.py` runs; never edit their HTML. Both use one generator, `.github/scripts/studybook.py`, whose `BOOKS` table holds each book's parts (by file letter), start page, mock papers and how many questions a chapter needs. The page code they share is in `content/studybook/`.

- **Aptitude:** Quantitative (`q01` to `q25`), Logical (`l01` to `l14`) and Verbal (`v01` to `v08`), then the mock tests.
- **Web & APIs:** Web fundamentals (`f`), Web security (`s`), APIs (`a`) and Authentication (`u`), then the mock tests.
- **A chapter** is one file such as `q04-time-and-work.md`. The first lines of `studybook.py` explain the format. Each chapter starts with a cheat sheet and a "Words first" note, then one section per idea with a simulation, then its questions.
- **Practice questions** have options, the letter of the right one, numbered steps (opened one at a time), and optional `why:`, `trap:` and `shortcut:` lines that show once every step is open. `check:` is a Python expression that works the answer out from the question's own numbers; the build refuses the chapter if it does not match the right option, or matches a wrong one. `sim:` adds a "see it" button that opens a simulation with the question's values.
- **Interview questions** have no options: a level and a model answer that opens on request (paragraphs, lists, tables, code, simulations). A ` *` after the question marks it "must know".
- **Code blocks** (```js, ```http, ```bash and so on) get a name, a copy button and colours.
- **Simulations** live in each book's `sims/`, one file per chapter, built on `content/studybook/core.js` (its first lines explain the API: sliders, choices, play, clicks). Simulations every book can use are in `content/studybook/common.js`: `arrange` (put pieces in order) and `flow` (messages between parties, step by step). They are pure functions, so `node test/studybook-sims-check.mjs <book>` runs every one at both ends of every slider, through the whole animation, at phone and desktop width, and after clicking everything clickable. Name a simulation with its chapter id first (`q04-bars`) so names never clash.
- **Page code:** `page.js` mounts the simulations, runs the questions and the mock tests, and keeps solved questions in `localStorage` under the key in the book's `store` setting. `page.css` keeps every row on a 32px ruled line.
- **Mock tests** pick practice questions at random from a part (or all parts), with a timer; marking shows the right answers, the working and a link back to each question.
- **Checks:** `python3 .github/scripts/studybook.py <book>` (or name chapters: `aptitude q04 q05`), `node test/studybook-sims-check.mjs <book>`, then paste `test/studybook-smoke-test.js` into the page at phone and desktop width, and `test/lines-check.js`.

## Rebuild and test

```bash
python3 .github/scripts/update_readme.py
```

```bash
python3 .github/scripts/build_python_book.py
```

```bash
node .github/scripts/build_sql_sheet.mjs
```

```bash
python3 .github/scripts/build_books.py
```

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000/index.html and paste `test/smoke-test.js` into the browser console. Every line should say PASS, including "text sits on the ruled lines".

For the SQL handbook, open http://localhost:8000/docs/db-sql.html and paste `test/sql-smoke-test.js`, at desktop and phone width. Then paste `test/sql-runner-test.js`: it submits every solution of the SQL Sheet in the Run SQL editor and tries wrong answers, errors and the buttons.

For the study books run `python3 .github/scripts/studybook.py aptitude` (and `web-apis`) and `node test/studybook-sims-check.mjs aptitude` (and `web-apis`), then open http://localhost:8000/docs/aptitude.html (and web-apis.html) and paste `test/studybook-smoke-test.js` at phone and desktop width; it answers questions, opens steps, interview answers and simulations, sits a mock test, and puts any saved progress back.

For the JavaScript handbook, paste `test/javascript-smoke-test.js` the same way. For the six static books, open each one and paste `test/books-smoke-test.js`; it opens every chapter and checks that nothing is wider than the screen and every block sits on the ruled lines. Run it at 375, 780 and 1280 wide. After any change to the look, paste `test/lines-check.js` into every book, at phone and desktop width; it must say 0 off. For the code in the interview answers run `node test/interview-code-test.js`.

For the Python handbook, open http://localhost:8000/docs/dsa-and-python.html and paste `test/python-smoke-test.js`. Run it at desktop and phone width. The Copy button needs a real click (the clipboard ignores scripted clicks), so check by hand that "copy" changes to "copied". The test ticks and unticks one problem and puts any saved progress back afterwards. It opens and closes the practice runner but does not run code; to check that, open a problem's "practice", press Run, then Submit a correct answer and see "Accepted" with its time and space. Use the local server rather than opening the file directly, because browsers turn off saved progress for pages opened from disk in some viewers.

## Status

- Landing page: done.
- DSA & Python Handbook (`docs/dsa-and-python.html`): done, in six parts and 45 chapters, including the DSA Sheet (46 sections, 382 concept topics, 447 problems) and Programming fundamentals in five languages.
- Aptitude Handbook: done (47 topics, simulations, practice questions, mock tests).
- Web & APIs Handbook (`docs/web-apis.html`): done (51 chapters in four parts, 632 practice questions, 424 interview questions, 185 simulations, mock tests).
- The other eight handbooks: done (notebook look, phone layout, GitHub link). Only the Python book has a code runner.

## Books to write next

In this order, one at a time:

1. **Web & APIs Handbook** (done): web fundamentals (IP, DNS, TCP, HTTP, TLS, sessions, cookies, every kind of browser storage), web security, REST APIs from the first idea to advanced, and authentication from basic to production (sessions, JWT, OAuth, and how tokens really work), with simulations and interview questions.
2. **Microservices, caching and distributed systems:** how microservices work and are built, caching, Redis and Kafka with real implementations, where each piece sits in the layers, running it on a VPS, AWS or another cloud, a database per service and keeping writes and reads correct across them, scaling, and how an industry-grade app is built, deployed and scaled. With simulations, interview questions, problems and solutions.
3. **System design fundamentals:** what system design is and every term in it, explained for someone who knows nothing yet, with examples.
4. **Low-level design (LLD):** following the topic list at https://takeuforward.org/prep-hub/low-level-design (as a list of topics to cover, not as text to copy).
5. **High-level design (HLD).**
