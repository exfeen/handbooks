// "Run SQL": an SQL editor that runs in the browser (SQLite as WebAssembly, loaded on
// first use, with engine.js on top so that MySQL's SQL works). Opened from the floating
// button, from "practice" on a problem of the SQL Sheet, or from "try" on a code box.
// Every run starts from fresh tables, so nothing a query does can break anything.
// The //@use lines are filled by build_sql_sheet.mjs with parts of the Python runner.
(() => {
  const SQLJS = "https://cdn.jsdelivr.net/npm/sql.js@1.13.0/dist/";
  const DATA = JSON.parse(document.getElementById("sheet-judge").textContent);
  const ENGINE = document.getElementById("sheet-engine").textContent;
  const CAN_RUN = new Map(Object.entries(DATA.boxes));   // hash of the box -> its tables, 0 for the shop
  const PROBLEMS = new Map(DATA.problems.map((p) => [p.title, p]));
  const SECTIONS = JSON.parse(document.getElementById("sheet-manifest").textContent);
  const STORE = "sql-handbook:code:";
  const RUN_LIMIT = 10000, LOAD_LIMIT = 60000, SHOW_ROWS = 200;
  const PHONE = "(max-width:640px),(max-height:480px)";
  const SCRATCH = { key: "scratch", title: "SQL scratchpad", starter: "SELECT name, salary\nFROM   employees\nWHERE  salary > 6000\nORDER  BY salary DESC;\n", setup: DATA.shop };

  // ---------- the database in a worker, so a query that never ends can't freeze the page
  const WORKER = `
    ${ENGINE}
    let SQL = null;
    function open() {
      const db = new SQL.Database();
      // length -1 tells SQLite that the function takes any number of values
      SqlEngine.addFunctions((name, f) => db.create_function(name, Object.defineProperty((...x) => f(...x), "length", { value: -1 })));
      return {
        close: () => db.close(),
        query(sql) {
          const s = db.prepare(sql);
          try {
            const cols = s.getColumnNames(), rows = [];
            while (s.step()) rows.push(s.get());
            return { cols, rows, changes: cols.length ? 0 : db.getRowsModified() };
          } finally { s.free(); }
        },
      };
    }
    const JOBS = {
      async init({ base }) {
        importScripts(base + "sql-wasm.js");
        SQL = await initSqlJs({ locateFile: (f) => base + f });
      },
      tables({ setup }) {
        const db = open();
        SqlEngine.run(db, setup);
        const out = db.query("SELECT name FROM sqlite_schema WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY rowid").rows.map(([name]) => ({
          name, key: db.query("SELECT name FROM pragma_table_info('" + name + "') WHERE pk ORDER BY pk").rows.flat(), ...db.query('SELECT * FROM "' + name + '"') }));
        db.close();
        return out;
      },
      run({ setup, sql, answer, ordered }) {
        const db = open(), t = performance.now();
        SqlEngine.run(db, setup);
        const r = SqlEngine.run(db, sql);
        r.ms = Math.max(1, Math.round(performance.now() - t));
        db.close();
        if (answer && !r.error) {
          const b = open();
          SqlEngine.run(b, setup);
          r.why = SqlEngine.differ(SqlEngine.lastRows(r), SqlEngine.lastRows(SqlEngine.run(b, answer)), ordered);
          b.close();
        }
        return r;
      },
      judge: ({ setups, sql, answer, ordered }) => SqlEngine.judge(open, sql, answer, setups, ordered),
    };
    self.onmessage = async (e) => {
      const { id, type, payload } = e.data;
      try { self.postMessage({ id, ok: true, result: await JOBS[type](payload) }); }
      catch (err) { self.postMessage({ id, ok: false, error: String(err && err.message || err) }); }
    };`;

  const db = {
    worker: null, ready: null, seq: 0, pending: new Map(),
    start() {
      this.worker = new Worker(URL.createObjectURL(new Blob([WORKER], { type: "text/javascript" })));
      this.worker.onmessage = ({ data }) => {
        const p = this.pending.get(data.id);
        this.pending.delete(data.id);
        if (p) data.ok ? p.resolve(data.result) : p.reject(new Error(data.error));
      };
      this.ready = this.call("init", { base: SQLJS }, LOAD_LIMIT);
      this.ready.catch(() => this.stop());
      return this.ready;
    },
    call(type, payload, limit) {
      const id = ++this.seq;
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => { if (this.pending.delete(id)) reject(Object.assign(new Error("Time limit exceeded"), { timeout: true })); }, limit);
        this.pending.set(id, { resolve: (v) => { clearTimeout(timer); resolve(v); }, reject: (e) => { clearTimeout(timer); reject(e); } });
        this.worker.postMessage({ id, type, payload });
      });
    },
    async exec(type, payload) {
      if (!this.ready) this.start();
      await this.ready;
      try { return await this.call(type, payload, RUN_LIMIT); }
      catch (e) { if (e.timeout) this.restart(); throw e; }
    },
    stop() {
      if (this.worker) this.worker.terminate();
      this.worker = null; this.ready = null;
      for (const p of this.pending.values()) p.reject(Object.assign(new Error("Stopped"), { stopped: true }));
      this.pending.clear();
    },
    restart() { this.stop(); this.start().catch(() => {}); },
  };

  //@use helpers

  // ---------- SQL colours, same palette as the handbook's code boxes
  const KW = new Set(("select from where group by having order limit offset insert into values update set delete create table alter drop truncate " +
    "join inner left right full outer cross on using as and or not in is null like between exists case when then else end union all distinct asc desc " +
    "with recursive over partition rows range preceding following current row unbounded primary key foreign references default unique index view " +
    "interval day month year hour minute second week quarter if true false regexp separator div mod any some explain describe begin commit rollback").split(" "));
  const TOK = /(--[^\n]*|#[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|('(?:''|\\.|[^'\\])*'?|"(?:""|\\.|[^"\\])*"?)|(\b\d+\.?\d*\b)|(`[^`]*`?)|([A-Za-z_]\w*)|([-+*/%=<>!|&]+)|([(),;.])/g;
  const CLASS = [null, "com", "str", "num", "self", "", "op", "pun"];
  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  function highlight(src) {
    let out = "", last = 0;
    TOK.lastIndex = 0;
    for (let m; (m = TOK.exec(src)); ) {
      out += esc(src.slice(last, m.index));
      last = TOK.lastIndex;
      const call = m[5] && /^\s*\(/.test(src.slice(last, last + 20));
      const kw = m[5] && KW.has(m[5].toLowerCase()) && !(call && /^(if|left|right|mod|year|month|day|hour|minute|second|week|quarter|replace)$/i.test(m[5]));
      const cls = m[5] ? (kw ? "kw" : call ? "fn" : "") : CLASS[m.findIndex((x, i) => i && x !== undefined)];
      out += cls ? `<span class="rn-t-${cls}">${esc(m[0])}</span>` : esc(m[0]);
    }
    return out + esc(src.slice(last));
  }

  //@use editor

  // ---------- results
  /** A result as a table; numbers on the right, NULL in grey. */
  function table(cols, rows, pk = []) {
    const places = cols.map((_, c) => Math.max(0, ...rows.map((r) => (typeof r[c] === "number" && !Number.isInteger(r[c]) ? Math.min(4, (String(Number(r[c].toFixed(4))).split(".")[1] || "").length) : 0))));
    const num = cols.map((_, c) => rows.some((r) => r[c] != null) && rows.every((r) => r[c] == null || typeof r[c] === "number"));
    const cell = (x, c) => h("td", { class: (num[c] ? "rn-num" : "") + (x == null ? " rn-null" : "") }, x == null ? "NULL" : typeof x === "number" && places[c] ? x.toFixed(places[c]) : String(x));
    const more = rows.length - SHOW_ROWS;
    return h("div", { class: "rn-tablebox" },
      h("table", { class: "rn-table" },
        h("thead", {}, h("tr", {}, cols.map((x, c) => h("th", { class: num[c] ? "rn-num" : "" }, x, pk.includes(x) ? h("span", { class: "rn-key", title: "primary key" }, " key") : null)))),
        h("tbody", {}, rows.slice(0, SHOW_ROWS).map((r) => h("tr", {}, r.map(cell))))),
      more > 0 ? h("p", { class: "rn-hint" }, `and ${more} more rows`) : null);
  }
  const rowsText = (n) => `${n} row${n === 1 ? "" : "s"}`;
  const label = (text, cls = "") => h("div", { class: "rn-label " + cls }, text);
  const errorBox = (e) => [h("pre", { class: "rn-pre rn-err" }, e.msg),
    e.raw && !e.msg.includes(e.raw) ? h("p", { class: "rn-hint" }, "The database said: " + e.raw) : null];
  function verdict(name, cls, detail) {
    ui.result.replaceChildren(h("div", { class: "rn-verdict " + cls }, name), detail ? h("p", { class: "rn-detail" }, detail) : "");
  }

  // The same marks as in the book: `code` and **bold**.
  const marked = (text) => text.split(/(`[^`]+`|\*\*[^*]+\*\*)/).map((x) => (x[0] === "`" ? h("code", {}, x.slice(1, -1)) : x.startsWith("**") ? h("b", {}, x.slice(2, -2)) : x));

  async function showTables(p, box, setup) {
    const about = box === ui.tables && p.answer ? [h("p", { class: "rn-ask" }, marked(p.stmt)), h("div", { class: "rn-tname rn-ok" }, "Result wanted"), table(p.want.cols, p.want.rows)] : [];
    box.replaceChildren(...about, h("p", { class: "rn-hint" }, "Loading the tables…"));
    let list;
    try { list = await db.exec("tables", { setup }); }
    catch { if (current === p) box.replaceChildren(...about, h("p", { class: "rn-hint" }, "Couldn't load the database. Check your connection and open the editor again.")); return; }
    if (current !== p) return;
    box.replaceChildren(...about,
      h("p", { class: "rn-hint rn-gap" }, "Every run starts with these tables. ", h("span", { class: "rn-more" }, "INSERT, UPDATE, DELETE and CREATE TABLE work too: put them before your SELECT.")),
      ...list.flatMap((t) => [h("div", { class: "rn-tname" }, t.name), table(t.cols, t.rows, t.key)]));
  }

  function showRun(r, p) {
    const kids = [];
    if (p.answer && !r.error) {
      kids.push(h("div", { class: "rn-verdict " + (r.why ? "bad" : "ok") }, r.why ? "Not the result wanted yet" : "This is the result wanted"),
        h("p", { class: "rn-detail" }, r.why || "Press Submit to check it on the hidden tables too."));
    }
    for (const x of r.results) {
      if (r.results.length > 1) kids.push(h("pre", { class: "rn-said" }, x.src));
      if (x.cols.length) kids.push(label(x === r.results[r.results.length - 1] && !r.error ? `${rowsText(x.rows.length)} · ${r.ms} ms` : rowsText(x.rows.length)), table(x.cols, x.rows));
      else kids.push(h("p", { class: "rn-hint" }, /^\s*(insert|update|delete|replace)\b/i.test(x.src) ? `Done: ${rowsText(x.changes)} changed.` : "Done."));
    }
    if (r.error) kids.unshift(h("div", { class: "rn-verdict bad" }, "Error"), ...errorBox(r.error));
    else if (!r.results.length) kids.push(h("p", { class: "rn-hint" }, "Nothing to run. Write a query first."));
    else if (!p.answer && !r.results.some((x) => x.cols.length)) kids.push(h("p", { class: "rn-hint" }, "Add a SELECT at the end to see what is in the table now."));
    ui.result.replaceChildren(...kids.filter(Boolean));
  }

  function showJudge(cases, p) {
    const n = cases.findIndex((c) => c.status !== "pass");
    if (n < 0) {
      verdict("Accepted", "ok", `Right on the tables you see and on ${p.setups.length === 2 ? "a second set" : "the other sets"} that you don't.`);
      if (window.sheetMarkDone && window.sheetMarkDone(p.key)) ui.result.append(h("p", { class: "rn-detail rn-ok" }, "Marked as done in the sheet."));
      return;
    }
    const c = cases[n];
    if (c.status === "error") { verdict("Error", "bad"); ui.result.append(...errorBox(c.error).filter(Boolean)); return; }
    verdict("Wrong answer", "bad", (n ? "Right on the tables you see, but not on the hidden ones. " : "") + c.why);
    if (c.got) ui.result.append(label("Your answer", "rn-bad"), table(c.got.cols, c.got.rows));
    ui.result.append(label("Result wanted"), table(c.want.cols, c.want.rows));
    if (n) {
      const box = h("div", {}), more = h("details", {}, h("summary", {}, "show the hidden tables"), box);
      more.addEventListener("toggle", () => { if (more.open && !box.childElementCount) showTables(p, box, p.setups[n]); });
      ui.result.append(more);
    }
  }

  // ---------- the dialog
  let ui = null, current = null, busy = false;

  function build() {
    const fab = h("button", { class: "rn-fab", type: "button", onclick: () => open(SCRATCH) },
      h("span", { class: "rn-fab-ico", "aria-hidden": "true" }, ">_"), " Run SQL");
    const title = h("div", { class: "rn-title" }), status = h("div", { class: "rn-status", role: "status" });
    const code = editor("rn-main", (v) => current && save(current.key, v));
    code.ta.setAttribute("aria-label", "SQL");
    const tabs = {}, tabbar = h("div", { class: "rn-tabs", role: "tablist" });
    const tables = h("div", { class: "rn-result" }), result = h("div", { class: "rn-result" });
    const panes = { tables: h("div", { class: "rn-pane" }, tables), result: h("div", { class: "rn-pane" }, result) };
    const show = (id) => { for (const k in tabs) { tabs[k].setAttribute("aria-selected", String(k === id)); panes[k].hidden = k !== id; } };
    for (const [id, name] of [["tables", "Tables"], ["result", "Result"]]) {
      tabs[id] = h("button", { class: "rn-tab", type: "button", role: "tab", onclick: () => show(id) }, name);
      tabbar.append(tabs[id]);
    }
    const runBtn = h("button", { class: "rn-btn rn-run", type: "button", onclick: () => go("run") }, "Run");
    const subBtn = h("button", { class: "rn-btn rn-submit", type: "button", onclick: () => go("judge") }, "Submit");
    const stopBtn = h("button", { class: "rn-btn rn-stop", type: "button", hidden: true, onclick: () => db.restart() }, "Stop");
    const resetBtn = h("button", { class: "rn-link", type: "button", onclick: () => { code.value = current.starter; save(current.key, current.starter); } }, "reset");
    const closeBtn = h("button", { class: "rn-close", type: "button", "aria-label": "Close the editor", onclick: close }, "×");
    const dlg = h("div", { class: "rn-dlg", role: "dialog", "aria-label": "Run SQL", hidden: true },
      h("div", { class: "rn-head", title: "Drag to move. Double-click to put it back." }, title, closeBtn),
      code.el, h("div", { class: "rn-bar" }, runBtn, subBtn, stopBtn, resetBtn, status), tabbar, panes.tables, panes.result);
    dlg.addEventListener("keydown", (e) => {
      if (e.key === "Escape") close();
      if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); go(e.shiftKey && current.answer ? "judge" : "run"); }
    });
    // On phones a tap on a button must not close the keyboard first: the layout would move and the tap would miss.
    dlg.addEventListener("mousedown", (e) => { if (phone.matches && e.target.closest("button")) e.preventDefault(); });
    document.body.append(fab, dlg);
    draggable(dlg, dlg.querySelector(".rn-head"));
    ui = { fab, dlg, title, status, code, tabs, tables, result, show, runBtn, subBtn, stopBtn };
  }

  //@use window

  function open(problem, code) {
    current = problem;
    ui.title.textContent = problem.title;
    ui.code.value = code ?? load(problem.key, problem.starter);
    if (code != null) save(problem.key, code);
    ui.subBtn.hidden = !problem.answer;
    ui.result.replaceChildren(h("p", { class: "rn-hint" }, problem.answer
      ? "Run shows what your query gives on the tables you see. Submit also checks it on hidden ones."
      : "Press Run to see the result here."));
    ui.tabs.tables.textContent = problem.answer ? "Problem" : "Tables";
    ui.show("tables");
    ui.dlg.hidden = false;
    place(ui.dlg);
    ui.fab.hidden = true;
    document.documentElement.classList.add("rn-open");
    setStatus("");
    showTables(problem, ui.tables, problem.setup);
    // Safari zooms the page into any text field under 16px; hold the zoom while the editor is open.
    if (iOS && viewportTag) viewportTag.content = viewportText + ", maximum-scale=1";
    // On phones leave the keyboard down, so the whole editor is in view first.
    if (!phone.matches) setTimeout(() => ui.code.ta.focus(), 0);
  }

  function close() {
    if (ui.dlg.contains(document.activeElement)) document.activeElement.blur();
    if (iOS && viewportTag) viewportTag.content = viewportText;
    ui.dlg.hidden = true;
    ui.fab.hidden = false;
    document.documentElement.classList.remove("rn-open");
  }

  const setStatus = (t) => { ui.status.textContent = t; };

  async function go(mode) {
    if (busy || !current) return;
    busy = true;
    if (phone.matches) document.activeElement?.blur();   // put the keyboard away to show the result
    ui.runBtn.disabled = ui.subBtn.disabled = true;
    ui.stopBtn.hidden = false;
    setStatus("Running…");
    ui.show("result");
    const p = current, sql = ui.code.value;
    try {
      if (mode === "run") showRun(await db.exec("run", { setup: p.setup, sql, answer: p.answer, ordered: p.ordered }), p);
      else showJudge(await db.exec("judge", { setups: p.setups, sql, answer: p.answer, ordered: p.ordered }), p);
    } catch (e) {
      if (e.timeout) verdict("Time limit exceeded", "warn", `Stopped after ${RUN_LIMIT / 1000} seconds. Look for a recursive query without a stop, or a join without ON.`);
      else if (e.stopped) verdict("Stopped", "", "You stopped the run.");
      else verdict("Couldn't run", "bad", /importScripts|NetworkError|fetch/i.test(e.message) ? "Couldn't load the database. Check your connection and try again." : String(e.message));
    } finally {
      busy = false;
      setStatus("");
      ui.runBtn.disabled = ui.subBtn.disabled = false;
      ui.stopBtn.hidden = true;
    }
  }

  // ---------- hooks into the page: "practice" on problems, "try" on code boxes
  function problemFor(title) {
    const p = PROBLEMS.get(title);
    const part = SECTIONS.find((x) => x.items.some((i) => i.x === title));
    return p && { ...p, key: `${part.id}|drill|${title}`, setup: p.setups[0], starter: `-- Show: ${p.want.cols.join(", ")}\nSELECT \n` };
  }
  // FNV-1a over the UTF-8 bytes; build_sql_sheet.mjs makes the same number.
  function hash(text) {
    let x = 0x811c9dc5;
    for (const c of new TextEncoder().encode(text.replace(/\s+/g, " ").trim())) x = Math.imul(x ^ c, 0x01000193) >>> 0;
    return x.toString(36);
  }

  function decorate() {
    const main = document.querySelector("#root main");
    if (!main) return;
    for (const tick of main.querySelectorAll(".card button.sheet-tick[data-key]")) {
      const card = tick.closest(".card"), title = tick.dataset.key.split("|").pop();
      const row = [...card.querySelectorAll("button")].find((x) => /^(hide )?solution/.test(x.textContent.trim()))?.parentElement;
      if (!row || !PROBLEMS.has(title)) continue;
      let b = row.querySelector(":scope > .rn-practice");
      if (!b) {
        b = h("button", { class: "rn-practice", type: "button" }, "practice");
        b.addEventListener("click", () => open(problemFor(b.dataset.title)));
        row.append(b);
      }
      if (b.dataset.title !== title) b.dataset.title = title;
    }
    for (const slab of main.querySelectorAll(".slab")) {   // "Predict the output" boxes have no copy button
      const old = slab.querySelector(":scope > .rn-try");
      // The app can reuse a box for other code when the page changes, so look every time.
      if (!CAN_RUN.has(hash(slab.querySelector("pre")?.textContent || ""))) { old?.remove(); continue; }
      if (old) continue;
      const b = h("button", { class: "rn-try", type: "button", "aria-label": "Try this query in the editor" }, "try");
      b.addEventListener("click", () => {
        const title = slab.closest(".card")?.querySelector("button.sheet-tick")?.dataset.key.split("|").pop();
        const p = title && problemFor(title), sql = (slab.querySelector("pre").textContent || "").trimEnd() + "\n";
        // A solution opens with the tables of its own problem, and leaves your saved answer alone.
        const own = CAN_RUN.get(hash(slab.querySelector("pre").textContent || ""));
        open(p ? { ...p, key: p.key + "|try", title: p.title + ": solution", answer: null } : own ? { key: "try", title: "Predict the output", starter: sql, setup: own } : SCRATCH, sql);
      });
      slab.append(b);
    }
  }

  let queued = false;
  const schedule = () => { if (!queued) { queued = true; setTimeout(() => { queued = false; decorate(); }, 0); } };
  new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });

  //@use css

  const more = `
    /* A box without a copy button gets one empty line on top, so "try" never covers the query. */
    #root main .slab:has(>.rn-try):not(:has(>[aria-label="Copy SQL"])){position:relative;padding-top:32px!important}
    .slab:not(:has(>[aria-label="Copy SQL"]))>.rn-try{right:12px}
    .rn-tablebox{overflow-x:auto;max-width:100%}
    .rn-table{border-collapse:collapse;font:13.5px/1.7 var(--code,ui-monospace,monospace);color:#2B2A27;background:#FBF8F0}
    .rn-table :is(th,td){padding:2px 14px;text-align:left;font-weight:400;white-space:pre;border:1px solid rgba(43,42,39,.12)}
    .rn-table th{color:#1F4E8C;background:#F2ECDC}
    .rn-table .rn-num{text-align:right}
    .rn-table .rn-null{color:#8A857A}
    .rn-key{font:12px var(--hand,system-ui);color:#A8481A}
    .rn-tname{margin-top:8px;font-size:17px;color:#2B2A27}
    .rn-ask{margin:0;font-size:16px;line-height:1.5}
    .rn-ask code{font:13.5px var(--code,ui-monospace,monospace);background:rgba(43,42,39,.07);padding:1px 4px;border-radius:2px}
    .rn-ask b{font-weight:400;background:rgba(255,205,60,.35)}
    .rn-gap{margin:10px 0 0}
    .rn-said{margin:8px 0 0;font:13px/1.5 var(--code,ui-monospace,monospace);color:#5E5A51;white-space:pre-wrap}
    .rn-dlg .rn-err{white-space:pre-wrap}
    .rn-dlg details summary{margin-top:8px;cursor:pointer;color:#24468A;outline:none}
    @media ${PHONE}{.rn-ask{font-size:14px}.rn-ask code{font-size:12px}.rn-table{font-size:12px}.rn-table :is(th,td){padding:1px 9px}.rn-tname{font-size:15px;margin-top:4px}}
  `;
  document.head.append(h("style", { id: "sheet-runner-style" }, css + more));

  // Public hook for the page (and tests).
  window.sheetRunner = { open: (title) => open(problemFor(title) || SCRATCH), close };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build);
  else build();
})();
