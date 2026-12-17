// Is every line of text written on the ruled lines? Works for all nine handbooks.
//
// How to run:
//   1. python3 -m http.server 8000      (from the repo root)
//   2. open a book, e.g. http://localhost:8000/docs/system-design.html
//   3. paste this whole file into the browser console, at 375, 780 and 1280 wide
//
// Opens every page, every answer and every solution, searches once, and compares the foot of
// each line of writing with the line it should stand on. The big books take a minute or two.

(async () => {
  await document.fonts.ready;
  const still = document.head.appendChild(document.createElement("style"));
  still.textContent = "*{animation:none!important;transition:none!important}";
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const LINE = 32, RULE = 22.5, SLACK = 3;
  // Dark boxes keep their own spacing inside.
  const BOXES = "pre,.slab,.blueprint,.gitgraph,.pipeline,.treeline,.sig,.diagram,.code,.term,svg,sup,sub,script,style,select";
  const pen = document.createElement("canvas").getContext("2d"), fonts = new Map();
  const heights = (c) => {
    const key = `${c.fontWeight} ${c.fontSize} ${c.fontFamily}`;
    if (!fonts.has(key)) { pen.font = key; const m = pen.measureText("x"); fonts.set(key, [m.fontBoundingBoxAscent, m.fontBoundingBoxDescent]); }
    return fonts.get(key);
  };
  const where = (e, stop) => {
    const path = [];
    for (; e && e !== stop && path.length < 4; e = e.parentElement) path.unshift([e.tagName.toLowerCase(), ...[...e.classList].slice(0, 2)].join("."));
    return path.join(" > ");
  };
  const off = new Map();
  let lines = 0, wrong = 0, pages = 0;
  function read(paper, name) {
    pages++;
    const top = paper.getBoundingClientRect().top, words = document.createTreeWalker(paper, NodeFilter.SHOW_TEXT);
    while (words.nextNode()) {
      const text = words.currentNode, e = text.parentElement;
      if (!text.data.trim() || e.closest(BOXES) || !e.offsetParent) continue;
      const [up, down] = heights(getComputedStyle(e)), range = document.createRange();
      range.selectNodeContents(text);
      let last = null;
      for (const r of range.getClientRects()) {
        if (r.width < 2 || (last !== null && Math.abs(r.top - last) < 2)) continue;
        last = r.top;
        lines++;
        const at = (((r.top + (r.height - up - down) / 2 + up - top - RULE) % LINE) + LINE) % LINE, by = at > LINE / 2 ? at - LINE : at;
        if (Math.abs(by) <= SLACK) continue;
        wrong++;
        const key = where(e, paper), seen = off.get(key) || { lines: 0, first: `${name}: "${text.data.trim().slice(0, 40)}" ${by.toFixed(1)}px` };
        seen.lines++;
        off.set(key, seen);
      }
    }
  }

  if ($("section.ch")) {
    for (const id of ["", ...$$("section.ch").map((s) => s.id)]) {
      location.hash = "#" + id;
      await sleep(60);
      for (const d of $$("details", $(".page.on,.ch.on"))) d.open = true;
      await sleep(80);
      read($(".main"), id || "start page");
    }
  } else {
    const menu = () => $$("aside nav > div");
    const show = async (name) => {
      await sleep(60);
      for (const b of $$("main button").filter((b) => /^(solution|reveal|show|answer|hint)/i.test(b.textContent.trim()))) b.click();
      await sleep(80);
      read($("main > div"), name);
    };
    $$("header button").find((b) => !b.ariaLabel).click();
    await show("start page");
    for (let c = 0; c < menu().length; c++) {
      $("button", menu()[c]).click();
      await show($("button", menu()[c]).textContent);
      const fold = $(".nav-fold", menu()[c]);
      if (fold?.getAttribute("aria-expanded") === "false") { fold.click(); await sleep(60); }
      for (let s = 0; s < $$(".nav-sec", menu()[c]).length; s++) {
        $$(".nav-sec", menu()[c])[s].click();
        await show($$(".nav-sec", menu()[c])[s]?.textContent || `chapter ${c} section ${s}`);
      }
    }
  }
  // search results
  const find = $("#find") || $("header input");
  const type = async (v) => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(find, v);
    find.dispatchEvent(new Event("input", { bubbles: true }));
    await sleep(400);
  };
  await type("memory");
  read($("section.ch") ? $(".main") : $("main > div"), "search results");
  await type("");
  still.remove();
  const worst = [...off].sort((a, b) => b[1].lines - a[1].lines).slice(0, 20).map(([key, o]) => `${o.lines} × ${key}   ${o.first}`);
  const summary = `${wrong ? "FAIL" : "PASS"} ${document.title.split(" · ").pop()} @${innerWidth}px: ${lines} lines on ${pages} pages, ${wrong} off`;
  console.log([summary, ...worst].join("\n"));
  return { summary, worst };
})();
