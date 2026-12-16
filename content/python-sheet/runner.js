// Practice runner for the DSA Sheet: a Python editor that runs in the browser
// (Pyodide, loaded on first use), with Run for your own test cases and Submit for the
// problem's hidden test cases. Opened from the floating button (scratchpad),
// from "practice" on a problem, or from "try" on a code example.
(() => {
  const PYODIDE = "https://cdn.jsdelivr.net/pyodide/v0.27.2/full/";
  const CORE = __JUDGE_CORE__;
  const GROWTH = __COMPLEXITY_CORE__;
  // Code boxes that are diagrams, output or notes rather than a program (worked out by the build).
  const NO_TRY = new Set(__NO_TRY__);
  const dataEl = document.getElementById("sheet-judge");
  const DATA = dataEl ? JSON.parse(dataEl.textContent) : {};
  const STORE = "dsa-python-handbook:code:";
  const RUN_LIMIT = 10000, SUBMIT_LIMIT = 20000, GROWTH_LIMIT = 30000, LOAD_LIMIT = 120000;
  const PHONE = "(max-width:640px),(max-height:480px)";
  const SCRATCH = { key: "scratch", title: "Scratchpad", starter: "# Write any Python here and press Run.\nprint(\"hello\")\n" };

  // ---------- Python in a worker, so a stuck program never freezes the page
  const WORKER = `
    let py = null;
    self.onmessage = async (e) => {
      const { id, type, payload } = e.data;
      try {
        if (type === "init") {
          importScripts(payload.indexURL + "pyodide.js");
          py = await loadPyodide({ indexURL: payload.indexURL });
          py.runPython(payload.core);
          py.globals.set("_growth_source", payload.growth);
          py.runPython("import types; _growth = types.ModuleType('growth'); exec(compile(_growth_source, '<growth>', 'exec'), _growth.__dict__)");
          self.postMessage({ id, ok: true });
          return;
        }
        py.globals.set("_args", py.toPy(payload.args));
        const fn = { judge: "judge_json", cases: "cases_json", run: "run_json", growth: "_growth.complexity_json" }[type];
        const out = py.runPython(fn + "(*_args)");
        self.postMessage({ id, ok: true, result: JSON.parse(out) });
      } catch (err) {
        self.postMessage({ id, ok: false, error: String(err && err.message || err) });
      }
    };`;

  const py = {
    worker: null, ready: null, seq: 0, pending: new Map(),
    start() {
      const url = URL.createObjectURL(new Blob([WORKER], { type: "text/javascript" }));
      this.worker = new Worker(url);
      this.worker.onmessage = (e) => {
        const p = this.pending.get(e.data.id);
        if (!p) return;
        this.pending.delete(e.data.id);
        e.data.ok ? p.resolve(e.data.result) : p.reject(new Error(e.data.error));
      };
      this.ready = this.call("init", { indexURL: PYODIDE, core: CORE, growth: GROWTH }, LOAD_LIMIT);
      this.ready.catch(() => { this.stop(); });
      return this.ready;
    },
    call(type, payload, limit) {
      const id = ++this.seq;
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          if (!this.pending.has(id)) return;
          this.pending.delete(id);
          reject(Object.assign(new Error("Time limit exceeded"), { timeout: true }));
        }, limit);
        this.pending.set(id, {
          resolve: (v) => { clearTimeout(timer); resolve(v); },
          reject: (e) => { clearTimeout(timer); reject(e); },
        });
        this.worker.postMessage({ id, type, payload });
      });
    },
    async exec(type, args, limit) {
      if (!this.ready) this.start();
      await this.ready;
      try { return await this.call(type, { args }, limit); }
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

  // ---------- small helpers
  const h = (tag, attrs = {}, ...kids) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === "class") el.className = v;
      else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else if (v !== false && v != null) el.setAttribute(k, v === true ? "" : v);
    }
    for (const k of kids.flat()) if (k != null) el.append(k.nodeType ? k : document.createTextNode(String(k)));
    return el;
  };
  const load = (k, fallback) => { try { return localStorage.getItem(STORE + k) ?? fallback; } catch { return fallback; } };
  const save = (k, v) => { try { localStorage.setItem(STORE + k, v); } catch {} };

  // ---------- Python syntax colours, same palette as the handbook's code boxes
  const KW = new Set(("False None True and as assert async await break class continue def del elif else except " +
    "finally for from global if import in is lambda nonlocal not or pass raise return try while with yield match case").split(" "));
  const BI = new Set(("print len range enumerate zip map filter sorted reversed sum min max abs int str float list dict " +
    "set tuple bool input open isinstance type super object any all ord chr divmod pow round iter next hash id repr " +
    "format bin hex oct frozenset bytes slice getattr setattr hasattr callable vars dir globals locals " +
    "Exception ValueError TypeError IndexError KeyError ZeroDivisionError StopIteration RuntimeError").split(" "));
  const TOK = /(#[^\n]*)|((?:[rRbBuUfF]{1,2})?(?:"""[\s\S]*?(?:"""|$)|'''[\s\S]*?(?:'''|$)|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?))|(\b0[xXoObB][\da-fA-F_]+\b|\b\d[\d_]*\.?[\d_]*(?:[eE][+-]?\d+)?j?\b|\.\d+\b)|(@[A-Za-z_][\w.]*)|([A-Za-z_]\w*)|([-+*/%=<>!&|^~]+)|([()[\]{}:,.;])/g;
  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  function highlight(src) {
    let out = "", last = 0, prev = "";
    TOK.lastIndex = 0;
    for (let m; (m = TOK.exec(src)); ) {
      if (m[0] === "") { TOK.lastIndex++; continue; }
      out += esc(src.slice(last, m.index));
      last = TOK.lastIndex;
      let cls = "";
      if (m[1]) cls = "com";
      else if (m[2]) cls = "str";
      else if (m[3]) cls = "num";
      else if (m[4]) cls = "dec";
      else if (m[5]) {
        const w = m[5];
        if (KW.has(w)) cls = "kw";
        else if (prev === "def") cls = "fn";
        else if (prev === "class") cls = "cls";
        else if (w === "self" || w === "cls") cls = "self";
        else if (BI.has(w)) cls = "bi";
        else if (/^\s*\(/.test(src.slice(last, last + 40))) cls = "fn";
        else if (/^[A-Z][a-z]/.test(w)) cls = "cls";
        prev = w;
      } else if (m[6]) cls = "op";
      else if (m[7]) cls = "pun";
      if (!m[5]) prev = "";
      out += cls ? `<span class="rn-t-${cls}">${esc(m[0])}</span>` : esc(m[0]);
    }
    return out + esc(src.slice(last));
  }

  // ---------- code editor: colours, line numbers, Tab indents, Enter keeps indentation
  function editor(cls, onChange) {
    const gutter = h("div", { class: "rn-gutter", "aria-hidden": "true" });
    const hl = h("pre", { class: "rn-hl", "aria-hidden": "true" });
    const ta = h("textarea", { class: "rn-ta", spellcheck: "false", autocapitalize: "off", autocomplete: "off",
      autocorrect: "off", wrap: "off", "aria-label": "Code" });
    // One scroller holds the numbers, the colours and the text field, so the cursor always sits on the code it edits.
    const wrap = h("div", { class: "rn-ed " + cls }, h("div", { class: "rn-sheet" }, gutter, h("div", { class: "rn-code" }, hl, ta)));
    // Where the cursor is, measured on the coloured copy: { left, top, bottom } inside the scroller.
    const caret = () => {
      const at = ta.selectionDirection === "backward" ? ta.selectionStart : ta.selectionEnd;
      const lineStart = ta.value.lastIndexOf("\n", at - 1) + 1;
      const cs = getComputedStyle(hl), lh = parseFloat(cs.lineHeight);
      const top = parseFloat(cs.paddingTop) + (ta.value.slice(0, at).split("\n").length - 1) * lh;
      let left = gutter.offsetWidth + parseFloat(cs.paddingLeft);
      if (at > lineStart) {
        const walk = document.createTreeWalker(hl, NodeFilter.SHOW_TEXT);
        for (let n, seen = 0; (n = walk.nextNode()); seen += n.length) {
          if (seen + n.length < at) continue;
          const last = document.createRange();
          last.setStart(n, at - seen - 1);
          last.setEnd(n, at - seen);
          left = last.getBoundingClientRect().right - wrap.getBoundingClientRect().left + wrap.scrollLeft;
          break;
        }
      }
      return { left, top, bottom: top + lh };
    };
    // Scroll just enough to show the cursor.
    const reveal = () => {
      if (document.activeElement !== ta || !wrap.clientHeight) return;
      const c = caret(), pad = 8, side = gutter.offsetWidth + pad;
      if (c.top - pad < wrap.scrollTop) wrap.scrollTop = c.top - pad;
      else if (c.bottom + pad > wrap.scrollTop + wrap.clientHeight) wrap.scrollTop = c.bottom + pad - wrap.clientHeight;
      if (c.left - side < wrap.scrollLeft) wrap.scrollLeft = c.left - side - 24;
      else if (c.left + pad > wrap.scrollLeft + wrap.clientWidth) wrap.scrollLeft = c.left + 24 - wrap.clientWidth;
    };
    const lines = () => {
      const n = ta.value.split("\n").length;
      if (gutter.childElementCount !== n) gutter.textContent = Array.from({ length: n }, (_, i) => i + 1).join("\n") + "\n";
      hl.innerHTML = highlight(ta.value) + "\n ";
    };
    const insert = (text) => {
      ta.focus();
      if (!document.execCommand("insertText", false, text)) {
        ta.setRangeText(text, ta.selectionStart, ta.selectionEnd, "end");
      }
      ta.dispatchEvent(new Event("input"));
    };
    ta.addEventListener("input", () => { lines(); reveal(); onChange && onChange(ta.value); });
    ta.addEventListener("scroll", () => { ta.scrollTop = ta.scrollLeft = 0; });
    ta.addEventListener("keydown", (e) => {
      const { selectionStart: s, selectionEnd: t, value: v } = ta;
      if (e.key === "Tab") {
        e.preventDefault();
        const lineStart = v.lastIndexOf("\n", s - 1) + 1;
        if (e.shiftKey || v.slice(s, t).includes("\n")) {
          const end = t;
          const block = v.slice(lineStart, end);
          const out = block.split("\n").map((l) => e.shiftKey ? l.replace(/^ {1,4}/, "") : "    " + l).join("\n");
          ta.setSelectionRange(lineStart, end);
          insert(out);
          ta.setSelectionRange(lineStart, lineStart + out.length);
        } else insert("    ");
      } else if (e.key === "Enter" && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
        e.preventDefault();
        const lineStart = v.lastIndexOf("\n", s - 1) + 1;
        const line = v.slice(lineStart, s);
        let indent = line.match(/^ */)[0];
        if (/:\s*(#.*)?$/.test(line)) indent += "    ";
        insert("\n" + indent);
      } else if (e.key === "Backspace" && s === t && s > 0) {
        const lineStart = v.lastIndexOf("\n", s - 1) + 1;
        const before = v.slice(lineStart, s);
        if (before.length && /^ +$/.test(before) && before.length % 4 === 0) {
          e.preventDefault();
          ta.setSelectionRange(s - 4, s);
          insert("");
        }
      }
    });
    return {
      el: wrap, ta, caret, reveal,
      get value() { return ta.value; },
      set value(x) { ta.value = x; lines(); wrap.scrollTop = wrap.scrollLeft = 0; },
    };
  }

  // ---------- the dialog
  let ui = null, current = null, busy = false, measuring = null;

  function build() {
    const fab = h("button", { class: "rn-fab", type: "button", onclick: () => open(SCRATCH) },
      h("span", { class: "rn-fab-ico", "aria-hidden": "true" }, ">_"), " Run Python");
    const title = h("div", { class: "rn-title" });
    const status = h("div", { class: "rn-status", role: "status" });
    const code = editor("rn-main", (v) => current && save(current.key, v));
    const tabs = {};
    const panes = {};
    const tabbar = h("div", { class: "rn-tabs", role: "tablist" });
    const addTab = (id, label) => {
      tabs[id] = h("button", { class: "rn-tab", type: "button", role: "tab", onclick: () => show(id) }, label);
      tabbar.append(tabs[id]);
    };
    addTab("cases", "Test cases"); addTab("input", "Input"); addTab("result", "Result");
    const setup = h("textarea", { class: "rn-field rn-setup", spellcheck: "false", autocapitalize: "off", autocorrect: "off", wrap: "off", rows: 1,
      "aria-label": "Setup code", placeholder: "Optional code that runs before the cases, like  nums = [3, 1, 2]" });
    const caseList = h("div", { class: "rn-caselist" });
    const addBtn = h("button", { class: "rn-link", type: "button", onclick: () => { addCase({ call: "", exp: "" }, true); saveCases(); } }, "+ add case");
    const resetCasesBtn = h("button", { class: "rn-link", type: "button", onclick: resetCases }, "reset cases");
    setup.addEventListener("input", () => { grow(setup); saveCases(); });
    const stdin = h("textarea", { class: "rn-stdin", spellcheck: "false", autocapitalize: "off", autocorrect: "off", wrap: "off", "aria-label": "Input lines",
      placeholder: "Lines here are what input() reads, one per call." });
    const result = h("div", { class: "rn-result" });
    panes.cases = h("div", { class: "rn-pane" },
      h("p", { class: "rn-hint" }, "Run tries your code on these. ", h("span", { class: "rn-more" }, "Write a call and, if you like, the answer you expect: a value such as 5 or [1, 2], or the lines a printing problem should print. "),
        "Leave Expected empty to just see the result."),
      h("div", { class: "rn-label" }, "Before the cases"), setup, caseList,
      h("div", { class: "rn-caseacts" }, addBtn, resetCasesBtn));
    panes.input = h("div", { class: "rn-pane" }, stdin);
    panes.result = h("div", { class: "rn-pane" }, result);
    const show = (id) => {
      for (const k in tabs) { tabs[k].setAttribute("aria-selected", String(k === id)); panes[k].hidden = k !== id; }
    };
    const runBtn = h("button", { class: "rn-btn rn-run", type: "button", onclick: () => go("run") }, "Run");
    const subBtn = h("button", { class: "rn-btn rn-submit", type: "button", onclick: () => go("judge") }, "Submit");
    const stopBtn = h("button", { class: "rn-btn rn-stop", type: "button", hidden: true, onclick: () => { py.restart(); } }, "Stop");
    const resetBtn = h("button", { class: "rn-link", type: "button", onclick: reset }, "reset", h("span", { class: "rn-more" }, " code"));
    const closeBtn = h("button", { class: "rn-close", type: "button", "aria-label": "Close the runner", onclick: close }, "×");
    const dlg = h("div", { class: "rn-dlg", role: "dialog", "aria-label": "Python runner", hidden: true },
      h("div", { class: "rn-head", title: "Drag to move. Double-click to put it back." }, title, closeBtn),
      code.el,
      h("div", { class: "rn-bar" }, runBtn, subBtn, stopBtn, resetBtn, status),
      tabbar, panes.cases, panes.input, panes.result);
    dlg.addEventListener("keydown", (e) => {
      if (e.key === "Escape") close();
      if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); go(e.shiftKey && current.key !== "scratch" ? "judge" : "run"); }
    });
    // On phones a tap on a button must not close the keyboard first: the layout would move and the tap would miss.
    dlg.addEventListener("mousedown", (e) => { if (phone.matches && e.target.closest("button")) e.preventDefault(); });
    document.body.append(fab, dlg);
    draggable(dlg, dlg.querySelector(".rn-head"));
    ui = { fab, dlg, title, status, code, setup, caseList, stdin, result, tabs, panes, show, runBtn, subBtn, stopBtn, tabbar };
  }

  // A textarea that grows with its lines (up to a limit, then scrolls).
  function grow(ta) { ta.rows = Math.min(Math.max(ta.value.split("\n").length, 1), 12); }

  function addCase(c, focus) {
    const n = ui.caseList.childElementCount + 1;
    const call = h("textarea", { class: "rn-field rn-call", spellcheck: "false", autocapitalize: "off", autocorrect: "off", wrap: "off", rows: 1,
      "aria-label": "Call", placeholder: "candy([1, 0, 2])" });
    const exp = h("textarea", { class: "rn-field rn-exp", spellcheck: "false", autocapitalize: "off", autocorrect: "off", wrap: "off", rows: 1,
      "aria-label": "Expected", placeholder: "leave empty to just see it" });
    call.value = c.call || ""; exp.value = c.exp || "";
    if (current && current.starter) {
      const fn = (current.starter.match(/^def (\w+)\(/m) || [])[1];
      call.placeholder = fn ? fn + "(...)" : "a call or any code; the last line is checked";
    }
    for (const t of [call, exp]) { grow(t); t.addEventListener("input", () => { grow(t); saveCases(); }); }
    const del = h("button", { class: "rn-del", type: "button", "aria-label": "Remove this case" }, "\u00d7");
    const row = h("div", { class: "rn-caserow" },
      h("div", { class: "rn-casehead" }, h("span", { class: "rn-casen" }, "Case " + n), del),
      h("div", { class: "rn-casegrid" },
        h("label", { class: "rn-col" }, h("span", { class: "rn-label" }, "Call"), call),
        h("label", { class: "rn-col" }, h("span", { class: "rn-label" }, "Expected"), exp)));
    del.addEventListener("click", () => { row.remove(); renumber(); saveCases(); });
    ui.caseList.append(row);
    if (focus) call.focus();
  }
  function renumber() {
    [...ui.caseList.children].forEach((r, i) => { r.querySelector(".rn-casen").textContent = "Case " + (i + 1); });
  }
  function readCases() {
    return {
      setup: ui.setup.value,
      cases: [...ui.caseList.children].map((r) => ({ call: r.querySelector(".rn-call").value, exp: r.querySelector(".rn-exp").value })),
    };
  }
  function fillCases(s) {
    ui.setup.value = s.setup || ""; grow(ui.setup);
    ui.caseList.replaceChildren();
    for (const c of s.cases || []) addCase(c);
  }
  function saveCases() { if (current) save(current.key + ":cases", JSON.stringify(readCases())); }
  function defaultCases(p) { return p.sample ? JSON.parse(JSON.stringify(p.sample)) : { setup: "", cases: [] }; }
  function resetCases() { if (!current) return; fillCases(defaultCases(current)); saveCases(); }

  // ---------- move the dialog by its header; on phones it fills the screen and
  // dragging the header down shows the page behind it
  const POS = "dsa-python-handbook:runner-pos";
  const phone = matchMedia(PHONE);
  const viewportTag = document.querySelector('meta[name="viewport"]');
  const viewportText = viewportTag ? viewportTag.content : "";
  const iOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  let pos = null, sheetHeight = 0;
  try { pos = JSON.parse(localStorage.getItem(POS)); } catch {}

  // Resizing the dialog must not move the code: keep its scroll, and the cursor in view when the keyboard takes room.
  function place(dlg) {
    const ed = ui && ui.code.el, was = ed && { top: ed.scrollTop, left: ed.scrollLeft, height: ed.clientHeight };
    layout(dlg);
    if (!was) return;
    if (ed.scrollTop !== was.top) ed.scrollTop = was.top;
    if (ed.scrollLeft !== was.left) ed.scrollLeft = was.left;
    if (ed.clientHeight !== was.height) ui.code.reveal();
  }

  function layout(dlg) {
    Object.assign(dlg.style, { left: "", top: "", right: "", bottom: "", height: "", maxHeight: "" });
    dlg.classList.remove("rn-typing", "rn-part");
    if (phone.matches) {
      // Keep the sheet above the on-screen keyboard, which covers the page without resizing it.
      // clientHeight, not innerHeight: iPhones shrink innerHeight while the keyboard is up.
      const v = window.visualViewport, full = document.documentElement.clientHeight;
      const typing = !!v && v.scale < 1.05 && full - v.height > 120;
      if (sheetHeight) { dlg.style.height = sheetHeight + "px"; dlg.classList.add("rn-part"); }
      if (typing) {
        dlg.classList.add("rn-typing");
        Object.assign(dlg.style, { top: "auto", bottom: Math.max(0, full - v.offsetTop - v.height) + "px", height: v.height + "px" });
      }
      return;
    }
    if (!pos) return;
    // Keep the whole dialog inside the window, whatever its size is now.
    const w = dlg.offsetWidth || 760, hgt = dlg.offsetHeight || 600, m = 8;
    const x = Math.max(m, Math.min(pos.x, innerWidth - w - m));
    const y = Math.max(m, Math.min(pos.y, innerHeight - hgt - m));
    Object.assign(dlg.style, { left: x + "px", top: y + "px", right: "auto", bottom: "auto" });
  }

  function draggable(dlg, head) {
    let start = null;
    head.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || e.target.closest("button")) return;
      const r = dlg.getBoundingClientRect();
      start = { dx: e.clientX - r.left, dy: e.clientY - r.top, id: e.pointerId };
      head.setPointerCapture(e.pointerId);
      dlg.classList.add("rn-dragging");
      e.preventDefault();
    });
    head.addEventListener("pointermove", (e) => {
      if (!start || e.pointerId !== start.id) return;
      if (phone.matches) {
        const want = Math.max(260, innerHeight - (e.clientY - start.dy));
        sheetHeight = want > innerHeight - 30 ? 0 : Math.round(want);   // near the top it snaps back to full screen
        place(dlg);
        return;
      }
      pos = { x: e.clientX - start.dx, y: e.clientY - start.dy };
      place(dlg);
    });
    const end = (e) => {
      if (!start || e.pointerId !== start.id) return;
      start = null;
      dlg.classList.remove("rn-dragging");
      if (pos) { try { localStorage.setItem(POS, JSON.stringify(pos)); } catch {} }
    };
    head.addEventListener("pointerup", end);
    head.addEventListener("pointercancel", end);
    head.addEventListener("dblclick", (e) => {
      if (e.target.closest("button")) return;
      pos = null; sheetHeight = 0;
      try { localStorage.removeItem(POS); } catch {}
      place(dlg);
    });
    addEventListener("resize", () => place(dlg));
    phone.addEventListener("change", () => { sheetHeight = 0; place(dlg); });
    for (const type of ["resize", "scroll"]) window.visualViewport?.addEventListener(type, () => { if (phone.matches && !dlg.hidden) place(dlg); });
  }

  function open(problem, code) {
    if (!ui) build();
    current = problem;
    const isScratch = problem.key === "scratch";
    ui.title.textContent = problem.title;
    ui.code.value = code != null ? code : load(problem.key, problem.starter);
    if (code != null) save(problem.key, code);
    let saved = null;
    try { saved = JSON.parse(load(problem.key + ":cases", "null")); } catch {}
    fillCases(saved || defaultCases(problem));
    ui.subBtn.hidden = isScratch;
    ui.result.replaceChildren(h("p", { class: "rn-hint" }, isScratch
      ? "Free practice: write any Python and press Run. Add test cases if you want them checked."
      : "Run tries your code on your test cases. Submit checks it against every hidden test case."));
    ui.show(isScratch ? "result" : "cases");
    ui.dlg.hidden = false;
    place(ui.dlg);
    ui.fab.hidden = true;
    document.documentElement.classList.add("rn-open");
    if (!py.ready) {
      setStatus("Loading Python… a few seconds.");
      py.start().then(() => setStatus("Python ready."), () => setStatus("Couldn't load Python. Check your connection and reopen the runner."));
    }
    // Safari zooms the page into any text field under 16px; hold the zoom while the runner is open.
    if (iOS && viewportTag) viewportTag.content = viewportText + ", maximum-scale=1";
    // On phones leave the keyboard down, so the whole runner is in view first.
    if (!phone.matches) setTimeout(() => ui.code.ta.focus(), 0);
  }

  function close() {
    if (!ui) return;
    if (ui.dlg.contains(document.activeElement)) document.activeElement.blur();
    if (iOS && viewportTag) viewportTag.content = viewportText;
    ui.dlg.hidden = true;
    ui.fab.hidden = false;
    document.documentElement.classList.remove("rn-open");
  }

  function reset() {
    if (!current) return;
    ui.code.value = current.starter;
    save(current.key, current.starter);
  }

  const setStatus = (t) => { if (ui) ui.status.textContent = t; };
  const pre = (text, cls = "") => h("pre", { class: "rn-pre " + cls }, text);

  async function go(mode) {
    if (busy || !current) return;
    busy = true;
    if (phone.matches) document.activeElement?.blur();   // put the keyboard away to show the result
    ui.runBtn.disabled = ui.subBtn.disabled = true;
    ui.stopBtn.hidden = false;
    setStatus(py.ready ? (mode === "run" ? "Running…" : "Checking every test case…") : "Loading Python…");
    ui.show("result");
    ui.result.replaceChildren(h("p", { class: "rn-hint" }, mode === "run" ? "Running…" : "Judging…"));
    const p = current;
    let measure = null;
    try {
      if (measuring) await measuring;     // one Python, one job at a time
      const source = ui.code.value;
      if (mode === "run") {
        const s = readCases();
        const r = await py.exec("cases", [ui.code.value, p.prelude || "", s.setup, JSON.stringify(s.cases), ui.stdin.value], RUN_LIMIT);
        showRun(r);
        const checked = r.cases.filter((x) => x.status !== "ran");
        if (!r.error && !r.cases.some((x) => x.status === "error") && (!checked.length || checked.some((x) => x.status === "pass"))) {
          measure = () => showGrowth(p, source, [s.setup, ...s.cases.map((c) => c.call)].filter((x) => x.trim()).join("\n"), ui.stdin.value, false);
        }
      } else {
        const r = await py.exec("judge", [ui.code.value, p.tests, ui.stdin.value], SUBMIT_LIMIT);
        showJudge(r, p);
        if (r.verdict === "Accepted") measure = () => showGrowth(p, source, "", ui.stdin.value, true);
      }
      setStatus("");
    } catch (e) {
      if (e.timeout) verdict("Time Limit Exceeded", mode === "run"
        ? `Stopped after ${RUN_LIMIT / 1000} seconds. Look for a loop that never ends.`
        : `All cases together must finish within ${SUBMIT_LIMIT / 1000} seconds. Try a faster approach, or look for a loop that never ends.`);
      else if (e.stopped) verdict("Stopped", "You stopped the run.");
      else verdict("Couldn't run", String(e.message || e));
      setStatus("");
    } finally {
      busy = false;
      ui.runBtn.disabled = ui.subBtn.disabled = false;
      ui.stopBtn.hidden = true;
    }
    if (measure) { measuring = measure().catch(() => {}).finally(() => { measuring = null; }); }
  }

  // ---------- time and space: run the code on growing inputs and show how it grew
  const num = (x) => x.toLocaleString("en-GB");
  const bytes = (x) => x < 1000 ? `${x} B` : x < 1e6 ? `${(x / 1000).toFixed(x < 1e4 ? 1 : 0)} KB` : `${(x / 1e6).toFixed(1)} MB`;
  const NO_GROWTH = {
    fixed: "There is no input to grow here, so there is nothing to measure. Put the data in a variable, such as nums = [3, 1, 2] or n = 10, or pass it to a function.",
    slow: "Even tiny inputs ran out of steps. That usually means the work explodes (exponential time) or a loop never ends.",
    shape: "Couldn't make bigger data that this program accepts.",
  };

  async function showGrowth(p, source, calls, stdin, accepted) {
    const box = h("div", { class: "rn-growth" }, h("p", { class: "rn-hint" }, "Measuring time and space\u2026"));
    const first = ui.result.querySelector(".rn-detail, .rn-verdict");
    const after = accepted ? ui.result.querySelector(".rn-detail") || first : first;
    if (after) after.after(box); else ui.result.prepend(box);
    let g;
    try {
      g = p.bench ? await py.exec("growth", ["problem", source, p.prelude || "", p.bench], GROWTH_LIMIT) : null;
      if (!g || g.failed === "error") g = await py.exec("growth", ["script", source, calls, stdin], GROWTH_LIMIT);
    } catch (e) {
      if (e.stopped) { box.remove(); return; }
      g = { failed: "slow" };
    }
    if (!box.isConnected) return;
    if (g.failed) {
      box.replaceChildren(h("p", { class: "rn-hint" }, NO_GROWTH[g.failed] || `Couldn't measure time and space: the code stopped on a bigger input. ${g.error || ""}`));
      return;
    }
    const about = g.sure ? "" : "about ";
    const kids = [h("div", { class: "rn-bigo" },
      h("span", {}, "Time ", h("b", {}, about + g.time)), h("span", {}, "Space ", h("b", {}, g.space)))];
    if (accepted && p.best) kids.push(h("p", { class: "rn-detail" }, `The sheet's best solution: time ${p.best[0]}, space ${p.best[1]}.`));
    const said = [g.legend ? g.legend.replace(/\.$/, "") + "." : ""];
    if (g.together) said.push(`${g.together.join(" and ")} were made bigger together.`);
    if (/1\.618/.test(g.time)) said.push("1.618 to the n is what two calls, on n - 1 and n - 2, add up to. Books round it up to O(2\u207f).");
    if (accepted && p.best && /^O\((1|n)\)/.test(p.best[1]) && g.space !== p.best[1] && g.space !== "O(1)") said.push("Space counts everything your code makes, including the answer it returns. Books often leave the answer out.");
    if (!g.sure) said.push("The counts don't follow one pattern neatly, so this is a close guess.");
    kids.push(h("p", { class: "rn-hint" }, said.filter(Boolean).join(" ")));
    if (g.rows.length) {
      kids.push(h("details", {}, h("summary", {}, "how it was measured"),
        h("p", { class: "rn-hint" }, `Your code ran on inputs from size ${num(g.from)} to ${num(g.to)}. Every loop turn, call and item copied or compared counts as a step. Memory is the most it held at once, with the answer but without the input.`),
        h("table", {}, h("thead", {}, h("tr", {}, ...g.vars.map((v) => h("th", {}, v)), h("th", {}, "steps"), h("th", {}, "memory"))),
          h("tbody", {}, g.rows.map(([sizes, steps, mem]) => h("tr", {}, ...sizes.map((x) => h("td", {}, num(x))), h("td", {}, num(steps)), h("td", {}, bytes(mem))))))));
    }
    box.replaceChildren(...kids);
  }

  function verdict(name, detail) {
    const cls = { "Accepted": "ok", "Wrong Answer": "bad", "Runtime Error": "bad", "Compile Error": "bad", "Time Limit Exceeded": "warn" }[name] || "";
    ui.result.replaceChildren(h("div", { class: "rn-verdict " + cls }, name), detail ? h("p", { class: "rn-detail" }, detail) : null);
  }

  const errorText = (err) => err ? `${err.msg}${err.line ? `  (line ${err.line} of your code)` : ""}` : "";

  function showRun(r) {
    const kids = [];
    const checked = r.cases.filter((x) => x.status !== "ran");
    if (checked.length) {
      const passed = checked.filter((x) => x.status === "pass").length;
      kids.push(h("div", { class: "rn-verdict " + (passed === checked.length ? "ok" : "bad") },
        passed === checked.length ? "All your cases pass" : `${passed} / ${checked.length} of your cases pass`));
    }
    if (r.error) {
      kids.push(h("div", { class: "rn-label rn-bad" }, r.error.where === "setup" ? "Error in the setup code" : "Error"), pre(errorText(r.error), "rn-err"));
    }
    if (r.stdout || !r.cases.length) {
      kids.push(h("div", { class: "rn-label" }, `Output \u00b7 ${r.ms} ms`));
      kids.push(pre(r.stdout || "(nothing printed)", r.stdout ? "" : "rn-empty"));
    }
    for (const x of r.cases) {
      const mark = { pass: "\u2713 passed", fail: "\u2717 wrong", error: "\u2717 error", ran: "ran" }[x.status];
      const box = h("div", { class: "rn-case rn-case-" + x.status },
        h("div", { class: "rn-casehead" }, h("span", { class: "rn-casen" }, `Case ${x.n}`), h("span", { class: "rn-mark " + x.status }, mark)),
        h("div", { class: "rn-label" }, "Call"), pre(x.call));
      if (x.printed) box.append(h("div", { class: "rn-label" }, "Printed"), pre(x.printed.replace(/\n$/, "")));
      if (x.got != null) box.append(h("div", { class: "rn-label" + (x.status === "fail" ? " rn-bad" : "") }, "Returned"), pre(x.got));
      if (x.error) box.append(h("div", { class: "rn-label rn-bad" }, "Error"), pre(errorText(x.error), "rn-err"));
      if (x.exp != null && x.status !== "pass") box.append(h("div", { class: "rn-label" }, "Expected"), pre(x.exp));
      kids.push(box);
    }
    if (!r.cases.length && current && current.key !== "scratch") kids.push(h("p", { class: "rn-hint" }, "No test cases. Add some in the Test cases tab, or press Submit to check every hidden case."));
    ui.result.replaceChildren(...kids);
  }

  function showJudge(r, p) {
    const passed = r.cases.filter((c) => c.status === "pass").length;
    const total = r.cases.length;
    const name = r.verdict;
    const summary = name === "Compile Error" || (name === "Runtime Error" && !total)
      ? errorText(r.error)
      : `${passed} / ${total} test cases passed · ${r.ms} ms`;
    verdict(name, summary);
    const bad = r.cases.find((c) => c.status !== "pass");
    if (bad) {
      const box = h("div", { class: "rn-case" }, h("div", { class: "rn-label" }, `First failing case: #${bad.n}`));
      if (bad.call) {
        // Printing problems are checked through a hidden run() wrapper; show the real call.
        const fn = /redirect_stdout/.test(p.tests) && (p.starter.match(/^def (\w+)/m) || [])[1];
        const call = fn ? bad.call.replace(/^run\(/, fn + "(") : bad.call;
        box.append(h("div", { class: "rn-label" }, "Call"), pre(call));
        if (bad.status === "fail") {
          box.append(h("div", { class: "rn-label" }, "Expected"), pre(bad.exp_text ?? bad.exp),
            h("div", { class: "rn-label rn-bad" }, "Your answer"), pre(bad.got_text ?? bad.got));
        }
      } else box.append(h("div", { class: "rn-label" }, "Test"), pre(bad.src));
      if (bad.error) box.append(h("div", { class: "rn-label rn-bad" }, "Error"), pre(errorText(bad.error), "rn-err"));
      ui.result.append(box);
    }
    if (total) {
      ui.result.append(h("div", { class: "rn-cases", "aria-label": "Test cases" },
        r.cases.map((c) => h("span", { class: "rn-chip " + c.status, title: `Case ${c.n}: ${c.status}` },
          `${c.n} ${c.status === "pass" ? "✓" : "✗"}`))));
    }
    if (r.stdout) ui.result.append(h("div", { class: "rn-label" }, "Printed while judging"), pre(r.stdout));
    if (name === "Accepted" && typeof window.sheetMarkDone === "function") {
      if (window.sheetMarkDone(p.key)) ui.result.append(h("p", { class: "rn-detail rn-ok" }, "Marked as done in the sheet."));
    }
  }

  // ---------- hooks into the page: "practice" on problems, "try" on examples
  function problemFor(key, title) {
    const d = DATA[key];
    return d && { key, title, starter: d.starter, sample: d.sample, prelude: d.prelude, tests: d.tests, bench: d.bench, best: d.best };
  }

  // FNV-1a over the characters; build_python_sheet.py makes the same number.
  function hash(text) {
    let x = 2166136261;
    for (const ch of text) x = Math.imul(x ^ ch.codePointAt(0), 16777619) >>> 0;
    return x;
  }

  function decorate() {
    const main = document.querySelector("#root main") || document.querySelector("main");
    if (!main) return;
    for (const tick of main.querySelectorAll(".drill button.sheet-tick[data-key]")) {
      const drill = tick.closest(".drill");
      const key = tick.dataset.key;
      // The row that holds the "hint" and "solutions" buttons.
      const sol = [...drill.querySelectorAll("button")].find((x) => /^(hide )?solutions/.test(x.textContent.trim()));
      const row = sol && sol.parentElement;
      if (!row || !DATA[key]) continue;
      let b = row.querySelector(":scope > .rn-practice");
      if (!b) {
        b = h("button", { class: "rn-practice", type: "button" }, "practice");
        b.addEventListener("click", () => {
          const title = (drill.querySelector("h4")?.textContent || "").trim();
          const p = problemFor(b.dataset.key, title);
          if (p) open(p);
        });
        row.append(b);
      }
      if (b.dataset.key !== key) b.dataset.key = key;
    }
    for (const copy of main.querySelectorAll('.slab > button[aria-label="Copy code"]')) {
      const slab = copy.parentElement;
      const old = slab.querySelector(":scope > .rn-try");
      // The app can reuse a box for other code when the page changes, so look every time.
      if (NO_TRY.has(hash(slab.querySelector("pre")?.textContent || ""))) { old?.remove(); continue; }
      if (old) continue;
      const b = h("button", { class: "rn-try", type: "button", "aria-label": "Try this code in the runner" }, "try");
      b.addEventListener("click", () => {
        const src = slab.querySelector("pre code")?.textContent || slab.querySelector("pre")?.textContent || "";
        open(SCRATCH, src.replace(/\n$/, "") + "\n");
      });
      slab.append(b);
    }
  }

  let queued = false;
  const schedule = () => { if (!queued) { queued = true; setTimeout(() => { queued = false; decorate(); }, 0); } };
  new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });

  const css = `
    .rn-fab{position:fixed;right:20px;bottom:20px;z-index:1000;display:flex;align-items:center;gap:6px;height:44px;padding:0 16px;
      border:1.5px solid #2B2A27;border-radius:22px;background:#F7F2E5;color:#2B2A27;font:16px var(--hand,"Architects Daughter",system-ui);
      box-shadow:2px 3px 0 rgba(43,42,39,.18);cursor:pointer;outline:none;-webkit-tap-highlight-color:transparent}
    .rn-fab-ico{font:600 14px var(--code,ui-monospace,monospace);color:#1F4E8C}
    .rn-fab[hidden],.rn-dlg[hidden],.rn-pane[hidden],.rn-btn[hidden],.rn-tab[hidden]{display:none!important}
    /* Room under the last line of every page (3 ruled lines), so the floating button never covers previous/next. */
    #root main>div{padding-bottom:calc(var(--line,32px)*3)!important}
    /* The app fills the part of the screen the browser leaves free. At 100vh it was taller than that on
       iPhones, so the whole page could slide, and stayed pushed up after the keyboard closed. */
    #root>.h-screen{height:100dvh}
    /* iPhones show the page behind the floating address bar too, below what they count as the screen.
       Run the ruled paper down there, with the same room added at the end of everything that scrolls.
       Not while the runner is open: its keyboard would push the taller page up. */
    @supports (-webkit-touch-callout:none){
      html{overflow:hidden}
      html:not(.rn-open) #root>.h-screen{height:calc(100dvh + 96px)}
      #root main>div{padding-bottom:calc(var(--line,32px)*3 + 96px)!important}
      #root aside:not(.callout) nav{padding-bottom:96px}
      @media (max-width:767px){#root aside:not(.callout){bottom:-96px}}   /* the open contents drawer covers that strip too */
    }
    .rn-dlg{position:fixed;right:20px;bottom:20px;z-index:1001;width:min(760px,calc(100vw - 40px));height:min(88vh,780px);
      display:flex;flex-direction:column;background:#F7F2E5;border:1.5px solid #2B2A27;border-radius:6px;
      box-shadow:3px 4px 0 rgba(43,42,39,.16);font:16px/1.5 var(--hand,"Architects Daughter",system-ui);color:#2B2A27;overflow:hidden}
    .rn-dlg button{font:inherit;cursor:pointer;outline:none;-webkit-tap-highlight-color:transparent}
    .rn-head{display:flex;align-items:center;gap:8px;padding:8px 10px 6px 14px;border-bottom:1px solid rgba(43,42,39,.10);
      cursor:move;user-select:none;-webkit-user-select:none;touch-action:none}
    .rn-head .rn-close{cursor:pointer}
    .rn-dragging{user-select:none}
    .rn-title{flex:1;min-width:0;font-size:18px;color:#1F4E8C;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .rn-close{width:36px;height:36px;border:0;background:none;font-size:26px!important;line-height:1;color:#5E5A51}
    .rn-ed{position:relative;overflow:auto;overscroll-behavior:contain;background:#1E2227;color:#D9DEE3;font:14px/1.6 var(--code,ui-monospace,"SF Mono",Menlo,monospace)}
    .rn-main{flex:1 1 55%;min-height:140px}
    .rn-sheet{display:flex;width:max-content;min-width:100%;min-height:100%}
    .rn-gutter{flex:none;width:40px;padding:10px 8px 10px 0;text-align:right;color:#6B7883;white-space:pre;user-select:none;-webkit-user-select:none;
      position:sticky;left:0;z-index:2;background:#1E2227;border-right:1px solid #2C3238}
    .rn-code{position:relative;flex:1 0 auto}
    .rn-hl,.rn-ta{margin:0;padding:10px 12px;border:0;font:inherit;line-height:inherit;letter-spacing:0;
      white-space:pre;tab-size:4;word-wrap:normal;overflow-wrap:normal}
    /* The coloured copy sits above the textarea, so the selection is painted
       behind the colours and selected code stays readable. */
    .rn-hl{position:relative;z-index:1;pointer-events:none;overflow:visible;color:#D9DEE3;background:none}
    .rn-ta{position:absolute;inset:0;width:100%;height:100%;z-index:0;outline:none;resize:none;background:transparent;color:transparent;-webkit-text-fill-color:transparent;overflow:hidden;caret-color:#F7F2E5}
    .rn-ta::selection{background:#36506A;color:transparent;-webkit-text-fill-color:transparent}
    .rn-t-kw{color:#ff8fb0}.rn-t-str{color:#b9d97e}.rn-t-num{color:#f0b45e}.rn-t-com{color:#9AA8B4}
    .rn-t-fn{color:#6fc0f0}.rn-t-cls{color:#ffd479}.rn-t-bi{color:#7fd4c1}.rn-t-dec{color:#c9a0ff}
    .rn-t-self{color:#e08b6a}.rn-t-op{color:#b6c2cd}.rn-t-pun{color:#8a99a6}
    .rn-bar{display:flex;align-items:center;flex-wrap:wrap;gap:8px;padding:8px 12px;border-top:1px solid rgba(43,42,39,.10)}
    .rn-btn{height:34px;padding:0 16px;border-radius:4px;border:1.5px solid #2B2A27;background:#F7F2E5;color:#2B2A27}
    .rn-submit{background:#2E6B3F;border-color:#2E6B3F;color:#F7F2E5}
    .rn-stop{border-color:#B23A26;color:#B23A26}
    .rn-btn:disabled{opacity:.5;cursor:default}
    .rn-link{border:0;background:none;color:#24468A;padding:0 4px}
    .rn-status{flex:1;min-width:140px;text-align:right;color:#5E5A51;font-size:14px}
    .rn-tabs{display:flex;gap:18px;padding:0 14px;border-top:1px solid rgba(43,42,39,.10)}
    .rn-tab{border:0;background:none;padding:6px 0 4px;color:#5E5A51;border-bottom:2px solid transparent}
    .rn-tab[aria-selected="true"]{color:#2B2A27;border-bottom-color:#B23A26}
    .rn-pane{flex:1 1 40%;min-height:0;overflow:auto;padding:8px 14px 12px;display:flex;flex-direction:column}
    .rn-field{display:block;width:100%;box-sizing:border-box;border:1px solid rgba(43,42,39,.12);border-radius:4px;background:#FBF8F0;
      padding:6px 10px;font:14px/1.6 var(--code,ui-monospace,monospace);color:#2B2A27;outline:none;resize:none;white-space:pre;overflow:auto}
    .rn-pane>*:not(.rn-stdin){flex:none}
    .rn-caselist{display:flex;flex-direction:column;gap:10px;margin-top:10px}
    .rn-caserow{display:flex;flex-direction:column;gap:2px}
    .rn-casehead{display:flex;align-items:center;gap:10px;font-size:15px}
    .rn-casen{color:#2B2A27}
    .rn-del{margin-left:auto;width:32px;height:28px;border:0;background:none;color:#5E5A51;font-size:20px!important;line-height:1}
    .rn-casegrid{display:grid;grid-template-columns:1fr 1fr;gap:8px}
    .rn-col{display:flex;flex-direction:column;min-width:0}
    .rn-col>.rn-label{margin-top:0}
    .rn-caseacts{display:flex;gap:16px;margin-top:8px}
    .rn-mark{font-size:14px}.rn-mark.pass{color:#2E6B3F}.rn-mark.fail,.rn-mark.error{color:#B23A26}.rn-mark.ran{color:#5E5A51}
    .rn-case{padding-top:6px;margin-top:6px;border-top:1px solid rgba(43,42,39,.08)}
    .rn-stdin{flex:1;min-height:90px;border:1px solid rgba(43,42,39,.12);border-radius:4px;background:#FBF8F0;padding:8px 10px;
      font:14px/1.6 var(--code,ui-monospace,monospace);color:#2B2A27;outline:none;resize:none}
    .rn-hint{color:#5E5A51;font-size:15px;margin:0 0 6px}
    .rn-result{display:flex;flex-direction:column;gap:4px}
    .rn-verdict{font-size:24px;line-height:1.3}
    .rn-verdict.ok{color:#2E6B3F}.rn-verdict.bad{color:#B23A26}.rn-verdict.warn{color:#A8481A}
    .rn-detail{margin:0;color:#3F3D38}.rn-ok{color:#2E6B3F}
    .rn-growth{padding:4px 0 6px}
    .rn-growth p{margin:0 0 4px}
    .rn-bigo{display:flex;flex-wrap:wrap;gap:2px 24px;font-size:18px;color:#5E5A51}
    .rn-bigo b{font-weight:400;color:#1F4E8C;font-size:21px}
    .rn-growth summary{cursor:pointer;color:#24468A;font-size:15px;outline:none;-webkit-tap-highlight-color:transparent}
    .rn-growth table{border-collapse:collapse;font:13.5px/1.7 var(--code,ui-monospace,monospace);color:#2B2A27}
    .rn-growth :is(th,td){padding:0 22px 0 0;text-align:right;font-weight:400;border:0}
    .rn-growth th{color:#5E5A51}
    .rn-label{margin-top:6px;font-size:14px;color:#5E5A51}.rn-bad{color:#B23A26}
    .rn-pre{margin:0;padding:8px 12px;border-radius:4px;background:#1E2227;color:#D9DEE3;white-space:pre;overflow:auto;
      font:13.5px/1.55 var(--code,ui-monospace,monospace);max-height:220px}
    .rn-empty{color:#9AA8B4}.rn-err{color:#F2B8A8}
    .rn-case{display:flex;flex-direction:column;gap:2px;margin-top:6px}
    .rn-cases{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
    .rn-chip{font:13px var(--code,ui-monospace,monospace);padding:1px 7px;border-radius:10px;border:1px solid}
    .rn-chip.pass{color:#2E6B3F;border-color:rgba(46,107,63,.4)}
    .rn-chip.fail,.rn-chip.error{color:#B23A26;border-color:rgba(178,58,38,.4)}
    .rn-practice{margin-left:4px;border:0;background:none;padding:0;color:#2E6B3F!important;font:inherit;cursor:pointer}
    .rn-try{position:absolute;top:0;right:64px;height:32px;padding:0;border:0;background:none!important;color:#8D99A3;
      font:14px/32px var(--hand,system-ui);cursor:pointer}
    /* Phones and small tablets: keep the floating button off the open contents drawer
       (the drawer is the aside that is not a tip box). */
    @media (max-width:767px){ body:has(#root aside:not(.hidden,.callout)) .rn-fab{display:none!important} }
    /* Phones: smaller text and controls, so the code, the buttons and the cases fit on one screen. */
    @media ${PHONE}{
      .rn-dlg{inset:auto 0 0;width:100%;height:100vh;height:100dvh;max-height:100%;border:0;border-radius:0;
        box-shadow:none;font-size:14px;line-height:1.4}
      .rn-part{border-top:1.5px solid #2B2A27;border-radius:12px 12px 0 0;box-shadow:0 -4px 18px rgba(43,42,39,.18)}
      .rn-more{display:none}
      .rn-head{position:relative;padding:9px 6px 1px 12px;cursor:ns-resize}
      .rn-head::before{content:"";position:absolute;top:5px;left:50%;width:36px;height:3px;margin-left:-18px;border-radius:2px;background:rgba(43,42,39,.22)}
      .rn-title{font-size:15px}
      .rn-close{width:36px;height:30px;font-size:22px!important}
      .rn-ed{font-size:13px;line-height:1.55}
      .rn-main{flex-basis:50%;min-height:90px}
      .rn-gutter{width:30px;padding:8px 6px 8px 0}
      .rn-hl,.rn-ta{padding:8px 10px}
      .rn-bar{flex-wrap:nowrap;gap:8px;padding:6px 12px}
      .rn-btn{flex:none;height:32px;padding:0 13px}
      .rn-link{flex:none;min-height:32px}
      .rn-status{min-width:0;font-size:12px;line-height:1.2}
      .rn-tabs{gap:16px;padding:0 12px}
      .rn-tab{padding:5px 0 3px}
      .rn-pane{flex-basis:50%;padding:6px 12px 10px}
      .rn-hint,.rn-growth summary,.rn-mark{font-size:13px}
      .rn-hint{margin-bottom:2px}
      .rn-label,.rn-casehead{font-size:13px}
      .rn-label{margin-top:2px}
      .rn-field,.rn-stdin{padding:4px 8px;font-size:13px;line-height:1.5}
      .rn-caselist{gap:4px;margin-top:4px}
      .rn-del{height:24px;font-size:18px!important}
      .rn-casegrid{grid-template-columns:1fr;gap:4px}
      .rn-col{display:grid;grid-template-columns:64px minmax(0,1fr);align-items:center}
      .rn-caseacts{margin-top:4px}
      .rn-verdict{font-size:19px}
      .rn-bigo{font-size:15px;gap:0 18px}.rn-bigo b{font-size:17px}
      .rn-growth table,.rn-pre{font-size:12px}
      .rn-growth :is(th,td){padding-right:14px}
      .rn-pre{padding:6px 10px;max-height:160px}
      .rn-chip{font-size:12px}
      .rn-fab{right:12px;bottom:12px;height:38px;padding:0 13px;font-size:14px}
      .rn-fab-ico{font-size:12px}
      /* Keyboard up: give the room to the part being typed in. */
      /* The solid shadow is paper that covers the page between the runner and the keyboard. */
      .rn-typing{border-radius:0;box-shadow:0 50vh 0 #F7F2E5}
      .rn-typing:has(.rn-main :focus) :is(.rn-tabs,.rn-pane){display:none}
      .rn-typing:has(.rn-pane :focus) .rn-main{display:none}
    }
    /* A phone on its side: code on the left, cases and result on the right. */
    @media (max-height:480px) and (min-width:560px){
      .rn-dlg{height:100%;border:0;border-radius:0;display:grid;grid-template:"head head" auto "code tabs" auto "code pane" minmax(0,1fr) "bar pane" auto/minmax(0,1.2fr) minmax(0,1fr)}
      .rn-head{grid-area:head;padding-top:1px;cursor:auto}.rn-head::before{display:none}
      .rn-main{grid-area:code}.rn-bar{grid-area:bar}
      .rn-tabs{grid-area:tabs;border-top:0}.rn-pane{grid-area:pane}
      .rn-typing:has(.rn-main :focus){grid-template-columns:1fr 0}
      .rn-typing:has(.rn-pane :focus){grid-template-columns:0 1fr}
      .rn-typing:has(.rn-pane :focus) .rn-bar{display:none}
    }
  `;
  document.head.append(h("style", { id: "sheet-runner-style" }, css));

  // Public hook for the page (and tests).
  window.sheetRunner = { open: (key) => { const t = DATA[key] && key.split("|").pop(); return t ? open(problemFor(key, t)) : open(SCRATCH); }, close };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => { if (!ui) build(); });
  else build();
})();
