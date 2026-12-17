#!/usr/bin/env node
// Builds the SQL Sheet chapter and the "Run SQL" editor into docs/db-sql.html.
//
//   node .github/scripts/build_sql_sheet.mjs            check everything, then build
//   node .github/scripts/build_sql_sheet.mjs --check    only check
//   ... --mysql /path/to/mysql.sock                     also run every answer in a real MySQL
//
// The text lives in content/sql-sheet/*.md (redesign-notes.md describes the format).
// Each answer is run on the sample tables and on the hidden ones; the results printed
// in the book are the ones the queries really give.
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
const CONTENT = join(ROOT, "content/sql-sheet");
const BOOK = join(ROOT, "docs/db-sql.html");
const Engine = createRequire(import.meta.url)(join(CONTENT, "engine.js"));
const read = (name) => readFileSync(join(CONTENT, name), "utf8");
const errors = [];
const bad = (where, what) => errors.push(`${where}: ${what}`);

// ---------- tables
/** "table name: id int pk, name, ..." and its rows -> { name, cols, rows } */
function tableHead(line, where) {
  const m = /^table (\w+): (.+)$/.exec(line);
  if (!m) return bad(where, `bad table line: ${line}`);
  const cols = m[2].split(/,\s*(?![^(]*\))/).map((c) => {
    const [name, ...rest] = c.trim().split(" ");
    const pk = rest.includes("pk");
    return { name, pk, type: rest.filter((x) => x !== "pk").join(" ").toUpperCase() || "VARCHAR(60)" };
  });
  return { name: m[1], cols, rows: [] };
}
const rowOf = (line) => line.split("|").map((x) => x.trim());
const isText = (c) => /CHAR|TEXT|DATE|TIME|ENUM/.test(c.type);
const literal = (x, c) => (x === "NULL" ? "NULL" : isText(c) ? "'" + x.replace(/'/g, "''") + "'" : x);
function tableSql(t) {
  const pk = t.cols.filter((c) => c.pk);
  const w = Math.max(...t.cols.map((c) => c.name.length));
  const lines = t.cols.map((c) => `  ${c.name.padEnd(w)} ${c.type}${c.pk && pk.length === 1 ? " PRIMARY KEY" : ""}`);
  if (pk.length > 1) lines.push(`  PRIMARY KEY (${pk.map((c) => c.name).join(", ")})`);
  const rows = t.rows.map((r) => `  (${r.map((x, i) => literal(x, t.cols[i])).join(", ")})`);
  return `CREATE TABLE ${t.name} (\n${lines.join(",\n")}\n);` + (rows.length ? `\nINSERT INTO ${t.name} VALUES\n${rows.join(",\n")};` : "");
}
const setupSql = (tables) => tables.map(tableSql).join("\n\n");

/** A result as text in straight columns, numbers to the right. */
function grid(cols, rows) {
  const cells = Engine.shown(rows);
  const num = cols.map((_, c) => rows.some((r) => r[c] != null) && rows.every((r) => r[c] == null || typeof r[c] === "number" || /^-?\d+(\.\d+)?$/.test(r[c])));
  const w = cols.map((h, c) => Math.max(h.length, ...cells.map((r) => r[c].length)));
  const line = (r) => r.map((x, c) => (num[c] ? x.padStart(w[c]) : x.padEnd(w[c]))).join("  ").trimEnd();
  return [line(cols), w.map((n) => "-".repeat(n)).join("  "), ...cells.map(line)].join("\n");
}
/** Data for the app's table view: which columns are numbers, and the cells as text. */
function view(name, cols, rows, key = []) {
  const num = cols.map((_, c) => rows.some((r) => r[c] != null) && rows.every((r) => r[c] == null || /^-?\d+(\.\d+)?$/.test(r[c])));
  return { name, key, cols, num, rows: Engine.shown(rows) };
}
const tableView = (t) => view(t.name, t.cols.map((c) => c.name), t.rows.map((r) => r.map((x) => (x === "NULL" ? null : x))), t.cols.filter((c) => c.pk).map((c) => c.name));

// ---------- running
function open() {
  const d = new DatabaseSync(":memory:");
  Engine.addFunctions((name, f) => d.function(name, { varargs: true }, f));
  return {
    close: () => d.close(),
    query(sql) {
      const s = d.prepare(sql), cols = s.columns().map((c) => c.name);
      if (!cols.length) return { cols, rows: [], changes: Number(s.run().changes) };
      s.setReturnArrays(true);
      return { cols, rows: s.all(), changes: 0 };
    },
  };
}
function result(setup, sql) {
  const db = open();
  try {
    const s = Engine.run(db, setup);
    if (s.error) return { error: "tables: " + (s.error.raw || s.error.msg) };
    const r = Engine.run(db, sql);
    return r.error ? { error: r.error.raw || r.error.msg } : { last: Engine.lastRows(r), n: r.results.length };
  } finally { db.close(); }
}

const mysqlAt = process.argv.includes("--mysql") ? process.argv[process.argv.indexOf("--mysql") + 1] : null;
function mysql(setup, sql) {
  const input = `DROP DATABASE IF EXISTS sheet_check; CREATE DATABASE sheet_check; USE sheet_check;\n${setup}\nSELECT '@@';\n${sql.trim().replace(/;?$/, ";")}`;
  const bin = existsSync("/usr/local/mysql/bin/mysql") ? "/usr/local/mysql/bin/mysql" : "mysql";
  try {
    const out = execFileSync(bin, ["--no-defaults", "-uroot", "-S", mysqlAt, "--default-character-set=utf8mb4", "-N", "--raw"], { input, encoding: "utf8", stdio: ["pipe", "pipe", "pipe"] });
    const body = out.slice(out.indexOf("@@\n") + 3).replace(/\n$/, "");
    return { rows: body ? body.split("\n").map((l) => l.split("\t")) : [] };
  } catch (e) { return { error: String(e.stderr).trim() }; }
}
const plainRows = (rows, sort) => {
  const out = rows.map((r) => r.map((x) => (x == null ? "NULL" : x !== "" && !isNaN(x) ? String(Number(Number(x).toFixed(3))) : String(x))).join("|"));
  return (sort ? out.sort() : out).join("\n");
};
function checkMysql(where, setup, sql, last, ordered) {
  if (!mysqlAt) return;
  const m = mysql(setup, sql);
  if (m.error) return bad(where, `MySQL says: ${m.error}`);
  if (plainRows(m.rows, !ordered) !== plainRows(last.rows, !ordered)) bad(where, `MySQL gives another result:\n${plainRows(m.rows)}\n-- here:\n${plainRows(last.rows)}`);
}

// ---------- reading the text
const shop = [];
for (const line of read("shop.md").split("\n")) {
  if (line.startsWith("table ")) shop.push(tableHead(line, "shop.md"));
  else if (line.trim()) shop[shop.length - 1].rows.push(rowOf(line));
}
const SHOP = setupSql(shop);

const words = new Map(), wordGroups = [];
for (const line of read("words.md").split("\n")) {
  if (line.startsWith("# ")) wordGroups.push({ title: line.slice(2), rows: [] });
  else if (line.trim()) {
    const at = line.indexOf(": "), term = line.slice(0, at);
    words.set(term.toLowerCase(), [term, line.slice(at + 2)]);
    wordGroups[wordGroups.length - 1].rows.push([`**${term}**`, line.slice(at + 2)]);
  }
}

const LEVELS = ["beginner", "easy", "medium", "hard"], NOTES = ["tip", "gotcha", "perf", "ask", "why"];
const problems = [];

/** Takes a ```sql block starting at line i; returns [code, next line]. */
function fence(lines, i) {
  const end = lines.indexOf("```", i + 1);
  return [lines.slice(i + 1, end).join("\n"), end + 1];
}

function problem(lines, where) {
  const p = { t: "q", title: lines[0].slice(4).trim() };
  where = `${where} > ${p.title}`;
  const tables = [], tests = [];
  const ways = [];
  let terms = [], ordered = false, into = null, i = 1;
  const meta = { level: (x) => (p.lvl = x), tag: (x) => (p.tag = x), terms: (x) => (terms = x.split(", ")), order: () => (ordered = true), hint: (x) => (p.hint = x), remember: (x) => (p.takeaway = x) };
  while (i < lines.length) {
    const line = lines[i];
    const m = /^(level|tag|terms|order|hint|remember|way|why): ?(.*)$/.exec(line);
    if (line.startsWith("table ")) { into = tableHead(line, where); tables.push(into); i++; }
    else if (/^test$/.test(line)) { tests.push(new Map()); into = null; i++; }
    else if (tests.length && !ways.length && tables.some((t) => t.name === line)) { into = { rows: [] }; tests[tests.length - 1].set(line, into); i++; }
    else if (into && line.trim() && !m) { into.rows.push(rowOf(line)); i++; }
    else if (line === "```sql") { const [sql, next] = fence(lines, i); ways[ways.length - 1].sql = sql; i = next; }
    else if (m) {
      into = null;
      if (m[1] === "way") ways.push({ name: m[2], idea: "", steps: [], why: "" });
      else if (m[1] === "why") ways[ways.length - 1].why = m[2];
      else meta[m[1]](m[2]);
      i++;
    } else {
      if (!line.trim()) into = null;
      else if (!ways.length) p.stmt = p.stmt ? `${p.stmt} ${line}` : line;
      else {
        const w = ways[ways.length - 1], step = /^\d+\. (.+)$/.exec(line);
        if (step) w.steps.push(step[1]); else w.idea = w.idea ? `${w.idea} ${line}` : line;
      }
      i++;
    }
  }
  for (const t of tables) for (const r of t.rows) if (r.length !== t.cols.length) bad(where, `${t.name}: wrong number of values: ${r.join(" | ")}`);
  if (!LEVELS.includes(p.lvl)) bad(where, `level ${p.lvl}`);
  for (const k of ["tag", "stmt", "hint", "takeaway"]) if (!p[k]) bad(where, `no ${k}`);
  if (!ways.length || !tables.length || !tests.length || !terms.length) { bad(where, "needs tables, a test, terms and a way"); return p; }
  for (const w of ways) if (!w.sql || !w.idea || !w.why || w.steps.length < 2) bad(where, `way "${w.name}" needs an idea, sql, steps and why`);
  p.terms = terms.map((t) => words.get(t.toLowerCase()) || bad(where, `unknown word "${t}"`)).filter(Boolean);

  const sample = setupSql(tables);
  const setups = [sample, ...tests.map((t) => {
    for (const [name, x] of t) {
      const of = tables.find((y) => y.name === name);
      if (!of) bad(where, `test fills unknown table ${name}`);
      else for (const r of x.rows) if (r.length !== of.cols.length) bad(where, `test ${name}: wrong number of values: ${r.join(" | ")}`);
    }
    return setupSql(tables.map((x) => ({ ...x, rows: t.has(x.name) ? t.get(x.name).rows : x.rows })));
  })];
  let want = null;
  setups.forEach((setup, n) => {
    let first = null;
    for (const w of ways) {
      const r = result(setup, w.sql || "SELECT 1"), at = `${where} > ${w.name} (tables ${n + 1})`;
      if (r.error || !r.last) { bad(at, r.error || "no rows shown"); continue; }
      if (!first) first = r.last;
      else { const d = Engine.differ(r.last, first, ordered); if (d) bad(at, `differs from the first way: ${d}\n${grid(r.last.cols, r.last.rows)}\n-- first way\n${grid(first.cols, first.rows)}`); }
      checkMysql(at, setup, w.sql, r.last, ordered);
    }
    if (!n) want = first;
    else if (first && want && plainRows(first.rows) === plainRows(want.rows)) bad(where, `hidden tables ${n + 1} give the same result as the sample`);
    if (first && !n && !first.rows.length) bad(where, "the sample result is empty");
  });
  p.tables = tables.map(tableView);
  p.want = want && view("Result wanted", want.cols, want.rows);
  p.approaches = ways;
  problems.push({ title: p.title, stmt: p.stmt, setups, ordered, answer: ways[0].sql, want });
  return p;
}

function section(name) {
  const lines = read(name).split("\n"), s = { blocks: [] };
  let i = 0;
  const add = (b) => s.blocks.push(b);
  while (i < lines.length) {
    const line = lines[i];
    const list = /^(- |\d+\. )/.exec(line), note = /^> (\w+) (.+?): (.+)$/.exec(line);
    if (!line.trim()) { i++; continue; }
    if (line.startsWith("### ")) {
      let end = i + 1;
      while (end < lines.length && !/^##+ /.test(lines[end])) end++;
      add(problem(lines.slice(i, end), name));
      i = end;
    } else if (line.startsWith("# ")) { s.title = line.slice(2); i++; }
    else if (/^(id|blurb): /.test(line)) { s[line.split(":")[0]] = line.slice(line.indexOf(": ") + 2); i++; }
    else if (line.startsWith("## ")) { add({ t: "h", x: line.slice(3) }); i++; }
    else if (line === "@words") { for (const g of wordGroups) { add({ t: "h", x: g.title }); add({ t: "table", head: ["Word", "What it means"], rows: g.rows }); } i++; }
    else if (line === "@shop") { add({ t: "tables", x: shop.map(tableView) }); i++; }
    else if (line === "```sql") {
      const [x, next] = fence(lines, i), r = result(SHOP, x);
      if (r.error || !r.last) bad(`${name} line ${i + 1}`, r.error || "no rows");
      else { checkMysql(`${name} line ${i + 1}`, SHOP, x, r.last, /ORDER BY/.test(x)); add({ t: "sql", x, out: "\n" + grid(r.last.cols, r.last.rows) }); }
      i = next;
    } else if (note) {
      if (!NOTES.includes(note[1])) bad(name, `note kind ${note[1]}`);
      add({ t: "note", k: note[1], title: note[2], x: note[3] }); i++;
    } else if (line.startsWith("|")) {
      const rows = [];
      for (; i < lines.length && lines[i].startsWith("|"); i++) rows.push(rowOf(lines[i].replace(/^\||\|$/g, "")));
      add({ t: "table", head: rows[0], rows: rows.slice(2) });
    } else if (list) {
      const x = [];
      for (; i < lines.length && /^(- |\d+\. )/.test(lines[i]); i++) x.push(lines[i].replace(/^(- |\d+\. )/, ""));
      add({ t: "ul", ...(list[1] === "- " ? {} : { ord: true }), x });
    } else { add({ t: "p", x: line }); i++; }
  }
  for (const k of ["id", "title", "blurb"]) if (!s[k]) bad(name, `no ${k}`);
  return s;
}

const sections = readdirSync(CONTENT).filter((f) => /^\d\d-.*\.md$/.test(f)).sort().map(section);

// ---------- rules for the whole sheet
const asked = read("problems.txt").split("\n").filter(Boolean);
const titles = problems.map((p) => p.title);
for (const t of asked) if (!titles.includes(t)) bad("problems.txt", `not written yet: ${t}`);
for (const t of titles) if (!asked.includes(t) || titles.indexOf(t) !== titles.lastIndexOf(t)) bad("problems.txt", `extra or repeated: ${t}`);
(function prose(x, where) {
  if (typeof x === "string") { if (/—|–/.test(x)) bad(where, `long dash in: ${x.slice(0, 60)}`); }
  else if (x && typeof x === "object") for (const [k, v] of Object.entries(x)) prose(v, x.title || where || k);
})(sections, "");

// ---------- the book
/** FNV-1a, also computed by the runner, to know which boxes can run. */
const hash = (s) => { let h = 0x811c9dc5; for (const c of new TextEncoder().encode(s.replace(/\s+/g, " ").trim())) h = Math.imul(h ^ c, 0x01000193) >>> 0; return h.toString(36); };

// Boxes that run here but show something else in MySQL: exact decimals, text compared with
// numbers, the plan of EXPLAIN, and errors that depend on the server's settings.
const DIFFERENT = [/^EXPLAIN/, /0\.1 \+ 0\.2/, /'abc'\s+= 0/, /STRING_AGG/, /ROLLBACK/];

/** "t(v): 1, 2, NULL" above a predict-the-output box -> SQL that makes the table, or null. */
function smallTables(text) {
  if (text.startsWith("CREATE TABLE")) return text;
  const tables = text.split("\n").map((line) => {
    const m = /^(\w+)\(([\w, ]+)\):\s*(.+)$/.exec(line.trim());
    if (!m) return null;
    const names = m[2].split(/,\s*/);
    const rows = names.length > 1 ? [...m[3].matchAll(/\(([^)]*)\)/g)].map((x) => x[1].split(/,\s*/)) : m[3].split(/,\s*/).map((x) => [x]);
    if (!rows.length || rows.some((r) => r.length !== names.length)) return null;
    const cols = names.map((name, c) => ({ name, type: rows.every((r) => /^(NULL|-?\d+(\.\d+)?)$/.test(r[c])) ? (rows.some((r) => r[c].includes(".")) ? "DECIMAL(10,2)" : "INT") : "VARCHAR(60)" }));
    return { name: m[1], cols, rows: rows.map((r) => r.map((x) => x.replace(/^'|'$/g, ""))) };
  });
  return tables.every(Boolean) ? setupSql(tables) : null;
}

/** The SQL boxes of the older chapters that run and show rows: hash -> their own tables, or 0 for the shop. */
function runnableBoxes(html) {
  const book = html.replace(/\/\*sheet:start\*\/[\s\S]*?\/\*sheet:end\*\//, "").split("<script id=")[0], boxes = {};
  const text = "(`(?:\\\\[\\s\\S]|[^`\\\\])*`|\"(?:\\\\[\\s\\S]|[^\"\\\\])*\"|'(?:\\\\[\\s\\S]|[^'\\\\])*')";
  const value = (x) => (0, eval)(x.includes("${") ? '""' : x);
  const add = (sql, tables) => {
    if (!sql || /\?|redis/i.test(sql) || DIFFERENT.some((re) => re.test(sql) || re.test(tables || ""))) return;
    const r = result(tables || SHOP, sql);
    if (!r.error && r.last) boxes[hash(sql)] = tables || 0;
  };
  for (const m of book.matchAll(new RegExp(`(?<!setup:${text},)\\bsql:${text}|\\{t:\`sql\`,x:${text}`, "g"))) add(value(m[2] || m[3]), null);
  for (const m of book.matchAll(new RegExp(`\\bsetup:${text},sql:${text}`, "g"))) {
    const sql = value(m[2]), tables = smallTables(value(m[1]));
    delete boxes[hash(sql)];
    if (tables) add(sql, tables);
  }
  return boxes;
}

const noEnd = (s) => s.replace(/<\/(script)/gi, "<\\/$1").replace(/<!--/g, "<\\!--");
function put(html, tag, body) {
  const open = `<script ${tag}>`, at = html.indexOf(open), script = open + noEnd(body) + "</script>";
  if (at < 0) { const end = html.lastIndexOf("</body>"); return html.slice(0, end) + script + "\n" + html.slice(end); }
  return html.slice(0, at) + script + html.slice(html.indexOf("</script>", at) + 9);
}
/** Replace once; nothing to do when it was done before. */
function patch(html, from, to, done = to) {
  if (html.includes(done)) return html;
  if (html.split(from).length !== 2) throw new Error("the app's code is not as expected near: " + from.slice(0, 80));
  return html.replace(from, () => to);
}

// The app learns to draw sample tables, and the problem card gets the wanted
// result, the words used and the steps.
function patchApp(html) {
  const el = (tag, cls, kids) => `(0,O.jsxs)(\`${tag}\`,{className:\`${cls}\`,children:[${kids}]})`;
  const lab = (text) => `(0,O.jsx)(\`div\`,{className:\`mono text-[10.5px] text-[var(--teal-deep)] font-semibold mb-0.5\`,children:\`${text}\`})`;
  const tables = "function SheetTables({list:e,want:t}){return(0,O.jsx)(`div`,{className:`sheet-tables`+(t?` sheet-want`:``),children:e.map((e,t)=>(0,O.jsxs)(`div`,{className:`sheet-table`,children:["
    + "(0,O.jsxs)(`div`,{className:`sheet-tname`,children:[e.name,e.key.length>0&&(0,O.jsx)(`span`,{children:` key: `+e.key.join(`, `)})]}),"
    + "(0,O.jsx)(`div`,{className:`sheet-scroll`,children:(0,O.jsxs)(`table`,{className:`tbl`,children:[(0,O.jsx)(`thead`,{children:(0,O.jsx)(`tr`,{children:e.cols.map((t,n)=>(0,O.jsx)(`th`,{className:e.num[n]?`num`:``,children:t},n))})}),"
    + "(0,O.jsx)(`tbody`,{children:e.rows.map((t,n)=>(0,O.jsx)(`tr`,{children:t.map((t,n)=>(0,O.jsx)(`td`,{className:(e.num[n]?`num`:``)+(t===`NULL`?` null`:``),children:t},n))},n))})]})})]},t))})}";
  html = html.replace(/function SheetTables\(.*?(?=function Ke\()/s, "");
  html = patch(html, "function Ke({", tables + "function Ke({");
  html = patch(html, "case`qa`:return(0,O.jsx)(We,", "case`tables`:return(0,O.jsx)(SheetTables,{list:e.x},t);case`qa`:return(0,O.jsx)(We,");
  html = patch(html, "hint:e.hint,approaches:e.approaches,takeaway:e.takeaway}", "hint:e.hint,approaches:e.approaches,takeaway:e.takeaway,tables:e.tables,want:e.want,terms:e.terms}");
  html = patch(html, "hint:a,approaches:o,takeaway:s}){", "hint:a,approaches:o,takeaway:s,tables:tb,want:wt,terms:tm}){");
  html = patch(html, "i&&(0,O.jsx)(`div`,{className:`schema mono thin-scroll`,children:i}),",
    "i&&(0,O.jsx)(`div`,{className:`schema mono thin-scroll`,children:i}),tb&&(0,O.jsx)(SheetTables,{list:tb}),wt&&(0,O.jsx)(SheetTables,{list:[wt],want:!0}),");
  html = patch(html, "c&&(0,O.jsxs)(`div`,{className:`fade-in border-t border-[var(--rule)]`,children:[o.length>1&&",
    "c&&(0,O.jsxs)(`div`,{className:`fade-in border-t border-[var(--rule)]`,children:[tm&&" + el("div", "sheet-words px-3", lab("Words used here") + ",(0,O.jsx)(`ul`,{children:tm.map((e,t)=>(0,O.jsxs)(`li`,{className:`li-body`,children:[(0,O.jsx)(`strong`,{children:e[0]}),`: `,(0,O.jsx)(k,{x:e[1]})]},t))})") + ",o.length>1&&");
  html = patch(html, "(0,O.jsx)(ze,{sql:g.sql,out:g.out,compact:!0}),",
    "(0,O.jsx)(ze,{sql:g.sql,out:g.out,compact:!0}),g.steps&&" + el("div", "sheet-steps", lab("Step by step") + ",(0,O.jsx)(`ol`,{children:g.steps.map((e,t)=>(0,O.jsx)(`li`,{className:`li-body`,children:(0,O.jsx)(k,{x:e})},t))})") + ",");
  return html;
}

/** The SQL runner and the tick boxes share code with the Python Sheet. */
function shared() {
  const python = (name) => readFileSync(join(ROOT, "content/python-sheet", name), "utf8");
  const parts = Object.fromEntries([...python("runner.js").matchAll(/\/\/@share (\w+)\n([\s\S]*?)\n\s*\/\/@end/g)].map((m) => [m[1], m[2]]));
  const swap = (s, re, to) => { if (!re.test(s)) throw new Error("progress.js has changed near " + re); return s.replace(re, () => to); };
  let progress = python("progress.js");
  progress = swap(progress, /const STORE = .*/, 'const STORE = "sql-handbook:sheet-done";');
  progress = swap(progress, /const CHAPTER = .*/, 'const CHAPTER = "SQL Sheet";');
  progress = swap(progress, /const CARD = .*/, 'const CARD = ".card";');
  progress = swap(progress, /const RENAMED = \[[\s\S]*?\n  \];/, "const RENAMED = [];");
  progress = progress.replace("for the DSA Sheet chapter", "for the SQL Sheet chapter");
  const runner = read("runner.js").replace(/^\s*\/\/@use (\w+)$/gm, (_, name) => { if (!parts[name]) throw new Error("no shared part " + name); return parts[name]; });
  return { progress, runner };
}

function build() {
  const code = shared();
  let html = readFileSync(BOOK, "utf8");
  const chapter = { id: "sheet", num: "00", title: "SQL Sheet", kicker: `${problems.length} practice problems, from your first SELECT to window functions, with every word explained`, sections };
  const block = "/*sheet:start*/" + noEnd(JSON.stringify(chapter)) + ",/*sheet:end*/";
  if (html.includes("/*sheet:start*/")) html = html.replace(/\/\*sheet:start\*\/[\s\S]*?\/\*sheet:end\*\//, () => block);
  else html = patch(html, "Oe=[f,p,m,h,g,", `Oe=[${block}f,p,m,h,g,`, block);
  html = patchApp(html);
  const boxes = runnableBoxes(html), old = Object.keys(boxes).length;
  for (const b of sections.flatMap((s) => s.blocks)) for (const sql of b.t === "sql" ? [b.x] : b.t === "q" ? b.approaches.map((w) => w.sql) : []) boxes[hash(sql)] = 0;
  const manifest = sections.map((s) => ({ id: s.id, title: s.title, items: s.blocks.filter((b) => b.t === "q").map((b) => ({ k: "drill", x: b.title })) })).filter((s) => s.items.length);
  html = put(html, 'id="sheet-manifest" type="application/json"', JSON.stringify(manifest));
  html = put(html, 'id="sheet-judge" type="application/json"', JSON.stringify({ shop: SHOP, problems, boxes }));
  html = put(html, 'id="sheet-engine" type="text/plain"', read("engine.js"));
  html = put(html, 'id="sheet-progress"', code.progress);
  html = put(html, 'id="sheet-runner"', code.runner);
  writeFileSync(BOOK, html);
  console.log(`built: ${sections.length} sections, ${problems.length} problems; ${old} code boxes of the older chapters can run`);
}

console.log(`${problems.length} problems, ${problems.reduce((n, p) => n + p.setups.length, 0)} sets of tables${mysqlAt ? ", also checked in MySQL" : ""}`);
if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
if (!process.argv.includes("--check")) build();
