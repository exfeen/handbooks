// Runs the static books: one chapter per page, foldable contents, search across
// every chapter, the question bank, copy buttons and code colours.
// The text itself is in the page; nothing here changes it.
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const LINE = 32;
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  const link = (cls, id, text) => { const a = el("a", cls, text); a.href = "#" + id; return a; };
  const slug = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 60);
  const plain = (html) => { const t = document.createElement("template"); t.innerHTML = html; return t.content.textContent.replace(/\s+/g, " ").trim(); };

  const BOOK = document.title;
  const phone = matchMedia("(max-width:767px)");
  const home = $("#home"), results = $("#results"), nav = $("#nav"), menu = $("#menu"), find = $("#find"), turn = $("#turn");

  // ---------- question bank: the questions come from window.QA_DATA as [topic, question, answer]
  const groups = new Map();
  let total = 0;
  for (const [name, q, a] of window.QA_DATA || []) {
    if (!groups.has(name)) groups.set(name, []);
    // Types such as List<dynamic> in a question are text, not tags.
    groups.get(name).push({ q: q.replace(/<(?!\/?(?:code|b|i|em|strong)>)/g, "&lt;"), a });
  }
  for (const items of groups.values()) for (const it of items) it.id = "q" + ++total;
  for (const e of $$(".bank-total,#bank-shown")) if (total) e.textContent = total;

  let bankReady = false;
  function fillBank() {
    const host = $("#bank-body");
    if (bankReady || !host) return;
    bankReady = true;
    host.innerHTML = [...groups].map(([name, items]) =>
      `<div class="bank-group" id="qg-${slug(name)}"><h3>${name} <span class="gcount">${items.length} questions</span></h3>` +
      items.map((it) => `<details class="qa" id="${it.id}"><summary><span class="qn">${it.id.slice(1)}</span><span class="qt">${it.q}</span><span class="qcaret"></span></summary><div class="qa-a">${it.a}</div></details>`).join("") +
      "</div>").join("");
  }

  // ---------- chapters and their topics
  const chapters = $$("section.ch").map((sec) => {
    const num = sec.dataset.num || "";
    const full = sec.dataset.title || $("h2", sec)?.textContent || "";
    const topics = [];
    for (const h of $$("h3", sec)) {
      if (!h.id) {
        const base = slug(h.dataset.nav || h.textContent);
        let id = base;
        for (let i = 2; document.getElementById(id); i++) id = `${base}-${i}`;
        if (base) h.id = id;
      }
      if (h.id && h.dataset.nav !== "skip") topics.push({ id: h.id, title: h.dataset.nav || h.textContent, el: h });
    }
    if (sec.id === "bank") for (const [name, items] of groups) topics.push({ id: "qg-" + slug(name), title: name, count: items.length });
    return { sec, id: sec.id, num, part: sec.dataset.part || "", title: full.startsWith(num + " · ") ? full.slice(num.length + 3) : full, topics };
  });

  // ---------- the counts on the start page, from the chapters themselves
  const counts = $("#counts");
  if (counts) {
    const asked = $$("section.ch details.qa").length + total;
    const row = [
      [chapters.length, "chapters"],
      [chapters.reduce((n, c) => n + (c.id === "bank" ? 0 : c.topics.length), 0), "sections"],
      [$$("section.ch pre code[class*=language-]").length, "code examples"],
      [asked, "interview questions"],
    ].filter(([n]) => n).map(([n, what]) => {
      const c = el("span", "chip");
      c.append(el("b", "", n.toLocaleString("en")), " " + what);
      return c;
    });
    counts.prepend(...row);
  }

  // ---------- contents: the sidebar, and the list on the start page
  const list = $("#contents");
  let part = null;
  for (const c of chapters) {
    if (c.part && c.part !== part) {
      part = c.part;
      nav.append(el("div", "nav-part", part));
      list.append(el("p", "part", part));
    }
    const row = link("row", c.id);
    const name = el("span");
    name.append(el("span", "name", c.title));
    row.append(el("span", "num", c.num), name);
    list.append(row);

    const box = el("div", "nav-ch");
    c.link = link("nav-l1", c.id);
    c.link.append(el("span", "num", c.num), el("span", "", c.title));
    box.append(c.link);
    if (c.topics.length) {
      c.fold = el("button", "nav-fold");
      c.fold.type = "button";
      c.fold.addEventListener("click", () => fold(c, c.secs.hidden));
      c.secs = el("div", "nav-secs");
      for (const t of c.topics) {
        t.link = link("nav-l2", t.id, t.title);
        if (t.count) t.link.append(" ", el("span", "gcount", String(t.count)));
        c.secs.append(t.link);
      }
      box.append(c.fold, c.secs);
      fold(c, false);
    }
    nav.append(box);
  }
  function fold(c, open) {
    if (!c.secs) return;
    c.secs.hidden = !open;
    c.fold.setAttribute("aria-expanded", String(open));
    c.fold.setAttribute("aria-label", `${open ? "Hide" : "Show"} the sections of ${c.title}`);
  }

  // ---------- keep the text on the ruled lines: round box heights up to whole lines
  const BOXES = ".blueprint,.gitgraph,.pipeline,.treeline,.sig,.diagram,.tablewrap,.code,.term,figure:has(svg)";
  function snap(page) {
    const boxes = $$(BOXES, page).filter((b) => b.offsetParent);
    for (const b of boxes) b.style.paddingBottom = "";
    const extra = boxes.map((b) => {
      const over = b.getBoundingClientRect().height % LINE;
      return over < 0.5 || over > LINE - 0.5 ? 0 : LINE - over;
    });
    boxes.forEach((b, i) => { if (extra[i]) b.style.paddingBottom = parseFloat(getComputedStyle(b).paddingBottom) + extra[i] + "px"; });
  }
  function colour(root) {
    if (!window.hljs) return;
    for (const c of $$("pre code[class*=language-]:not([data-highlighted])", root)) { try { window.hljs.highlightElement(c); } catch {} }
  }

  // ---------- pages: "" is the start page, "#id" a chapter or anything inside one
  let page = null, current = null;
  function open(next) {
    for (const p of [home, results, ...chapters.map((c) => c.sec)]) p.classList.toggle("on", p === next);
    page = next;
    colour(next);
    snap(next);
  }
  function go() {
    const id = decodeURIComponent(location.hash.slice(1));
    if (id === "bank" || /^(q\d+|qg-.+)$/.test(id)) fillBank();
    const target = id && document.getElementById(id);
    const sec = target && target.closest("section.ch");
    current = chapters.find((c) => c.sec === sec) || null;
    menuOpen(false);
    find.value = "";
    document.body.classList.remove("searching");
    for (const c of chapters) {
      if (c === current) { c.link.setAttribute("aria-current", "page"); fold(c, true); continue; }
      c.link.removeAttribute("aria-current");
      for (const t of c.topics) t.link.removeAttribute("data-on");
    }
    document.title = current ? `${current.title} · ${BOOK}` : BOOK;
    const at = current ? chapters.indexOf(current) : -1;
    turn.replaceChildren();
    if (at > 0) turn.append(link("prev", chapters[at - 1].id, chapters[at - 1].title));
    if (chapters[at + 1]) turn.append(link("next", chapters[at + 1].id, chapters[at + 1].title));
    turn.hidden = false;
    if (target && target.matches("details")) target.open = true;
    open(current ? current.sec : home);
    document.documentElement.classList.remove("inner");
    if (current && target !== current.sec) target.scrollIntoView({ block: "start" });
    else scrollTo(0, 0);
    spy();
    current?.link.scrollIntoView({ block: "nearest" });
  }
  addEventListener("hashchange", go);
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const same = a.getAttribute("href").slice(1) === location.hash.slice(1);
    if (same) { e.preventDefault(); go(); }   // the address doesn't change, so no hashchange comes
  });

  // ---------- underline the topic being read
  let waiting = false;
  function spy() {
    waiting = false;
    if (!current || nav.classList.contains("open")) return;
    let on = null;
    const edge = $(".top").offsetHeight + LINE * 2;
    for (const t of current.topics) {
      const h = t.el || document.getElementById(t.id);
      if (h && h.getBoundingClientRect().top <= edge) on = t; else if (h) break;
    }
    for (const t of current.topics) t.link.toggleAttribute("data-on", t === on);
    if (on && !phone.matches) {
      const r = on.link.getBoundingClientRect(), n = nav.getBoundingClientRect();
      if (r.top < n.top + LINE || r.bottom > Math.min(n.bottom, innerHeight) - LINE) nav.scrollTop += r.top - n.top - n.height / 2;
    }
  }
  addEventListener("scroll", () => { if (!waiting) { waiting = true; requestAnimationFrame(spy); } }, { passive: true });
  let width = innerWidth;
  addEventListener("resize", () => { if (innerWidth !== width) { width = innerWidth; if (page) snap(page); } });
  document.fonts?.ready.then(() => page && snap(page));

  // ---------- contents on phones
  let pageAt = 0;   // where the page was: open contents take its place
  function menuOpen(yes) {
    if (yes === nav.classList.contains("open")) return;
    if (yes) pageAt = scrollY;
    nav.classList.toggle("open", yes);
    menu.setAttribute("aria-expanded", String(yes));
    if (!phone.matches) return;
    if (yes && current) current.link.scrollIntoView({ block: "center" });
    else scrollTo(0, yes ? 0 : pageAt);
  }
  phone.addEventListener("change", () => menuOpen(false));
  menu.addEventListener("click", () => {
    if (document.body.classList.contains("searching")) { go(); menuOpen(true); } else menuOpen(!nav.classList.contains("open"));
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") menuOpen(false); });

  // ---------- search every chapter, topic by topic
  let index = null;
  function buildIndex() {
    index = [];
    for (const c of chapters) {
      let entry = { id: c.id, where: c.num, title: c.title, text: "" };
      index.push(entry);
      if (c.id === "bank") continue;
      for (const kid of c.sec.children) {
        if (kid.matches(".bank")) {
          for (const d of $$("details.qa", kid)) index.push({ id: d.id, where: `${c.num} · ${c.title}`, title: $(".qt", d).textContent.replace(/ must know$/, "").trim(), text: d.textContent });
          continue;
        }
        if (kid.tagName === "H3" && kid.id) index.push(entry = { id: kid.id, where: `${c.num} · ${c.title}`, title: kid.textContent, text: "" });
        entry.text += " " + kid.textContent;
      }
    }
    for (const items of groups.values()) for (const it of items) index.push({ id: it.id, where: "Question bank", title: plain(it.q), text: plain(it.q + " " + it.a) });
    for (const e of index) { e.low = e.title.toLowerCase(); e.text = e.text.toLowerCase(); }
  }
  let before = 0;
  function search() {
    const q = find.value.trim().toLowerCase();
    const was = document.body.classList.contains("searching");
    if (q.length < 2) {
      if (was) {
        turn.hidden = false;
        open(current ? current.sec : home);
        scrollTo(0, before);
        menuOpen(phone.matches);
        pageAt = before;
        document.body.classList.remove("searching");   // last: the search box must never disappear while typing
      }
      return;
    }
    if (!was) before = nav.classList.contains("open") ? pageAt : scrollY;
    if (!index) buildIndex();
    const words = q.split(/\s+/);
    const hits = [];
    for (const e of index) {
      let score = 0;
      for (const w of words) {
        const n = e.text.split(w).length - 1, inTitle = e.low.includes(w);
        if (!n && !inTitle) { score = 0; break; }
        score += Math.min(n, 6) + (inTitle ? 10 : 0);
      }
      if (score) hits.push({ e, score });
    }
    hits.sort((a, b) => b.score - a.score);
    const shown = hits.slice(0, 24);
    results.replaceChildren(el("p", "muted", !hits.length ? `Nothing matched “${find.value}”. Try a shorter word.`
      : hits.length > shown.length ? `The best ${shown.length} of ${hits.length} results for “${find.value}”`
      : `${hits.length} result${hits.length === 1 ? "" : "s"} for “${find.value}”`));
    for (const { e } of shown) {
      const a = link("hit", e.id);
      a.append(el("small", "", e.where), el("span", "", e.title));
      results.append(a);
    }
    document.body.classList.add("searching");
    menuOpen(false);
    turn.hidden = true;
    open(results);
    scrollTo(0, 0);
  }
  find.addEventListener("input", search);

  // ---------- question chapters: filter, open all, close all
  for (const bar of $$(".bankbar")) {
    const sec = bar.closest("section"), box = $("input", bar);
    const part = (name) => $(`[id$="-${name}"]`, sec);
    const all = () => $$("details.qa", sec);
    const run = () => {
      const q = box.value.trim().toLowerCase();
      let shown = 0;
      for (const d of all()) {
        const hit = !q || d.textContent.toLowerCase().includes(q);
        d.hidden = !hit;
        d.open = hit && q.length > 2;
        if (hit) shown++;
      }
      for (const g of $$(".bank-group", sec)) {
        const qs = $$("details.qa", g), left = qs.filter((d) => !d.hidden).length;
        g.hidden = !left;
        $(".gcount", g).textContent = q ? `${left} of ${qs.length}` : `${qs.length} questions`;
      }
      part("shown").textContent = shown;
      part("noresult").hidden = shown > 0;
      part("noresult").style.display = "";
    };
    box.addEventListener("input", run);
    part("expand").addEventListener("click", () => all().forEach((d) => { if (!d.hidden) d.open = true; }));
    part("collapse").addEventListener("click", () => all().forEach((d) => { d.open = false; }));
    part("clear").addEventListener("click", () => { box.value = ""; run(); box.focus(); });
  }
  document.addEventListener("toggle", (e) => { if (e.target.matches?.("details.qa") && e.target.open) { colour(e.target); snap(e.target); } }, true);

  // ---------- copy buttons
  document.addEventListener("click", async (e) => {
    const b = e.target.closest(".copy");
    if (!b) return;
    const text = $("pre code", b.closest(".code"))?.textContent;
    if (text == null) return;
    try {
      if (navigator.clipboard) await navigator.clipboard.writeText(text);
      else {
        const t = el("textarea");
        t.value = text;
        document.body.append(t);
        t.select();
        document.execCommand("copy");
        t.remove();
      }
      b.textContent = "copied";
      b.classList.add("done");
      setTimeout(() => { b.textContent = "copy"; b.classList.remove("done"); }, 1400);
    } catch {}
  });

  go();
  // The code colours come from a script that loads after this one.
  addEventListener("DOMContentLoaded", () => page && colour(page));
})();
