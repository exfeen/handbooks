// Smoke test for the Python handbook (docs/dsa-and-python.html).
//
// How to run:
//   1. python3 -m http.server 8000      (from the repo root)
//   2. open http://localhost:8000/docs/dsa-and-python.html
//   3. paste this whole file into the browser console
//
// Covers the start page and the six parts, navigation (sidebar, previous/next), search, code copy, puzzles,
// practice problems, the DSA Sheet and its done ticks, the practice runner, sidebar fold buttons, the start-page
// pipeline widget, the phone drawer and layout. Prints one PASS/FAIL line per check.

(async () => {
  await document.fonts.ready;
  const results = [];
  const check = (name, cond, detail = "") => results.push([name, !!cond, String(detail)]);
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const tick = () => sleep(80);
  const main = $("main");
  const heading = () => ($("main h2") || $("main h1") || {}).textContent?.trim() || "";
  const byText = (sel, text, root = document) => $$(sel, root).find((b) => b.textContent.trim().startsWith(text));
  const chapters = () => $$("aside nav > div > button:first-child");
  const chapter = (title) => chapters().find((b) => b.textContent.replace(/^\d+/, "").trim().startsWith(title));
  const PARTS = ["Programming fundamentals", "DSA Sheet", "Python fundamentals", "Python programming", "Python competitive programming", "Python practice"];
  const CHAPTERS = 45;
  const notCovered = (el) => {
    el.scrollIntoView({ block: "center", behavior: "instant" });
    const r = el.getBoundingClientRect();
    const hit = document.elementFromPoint(r.left + Math.min(r.width / 2, 40), r.top + r.height / 2);
    return !!hit && (el === hit || el.contains(hit));
  };
  // React listens for native input events; set the value through the native setter.
  const search = $("header input");
  const typeSearch = async (v) => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(search, v);
    search.dispatchEvent(new Event("input", { bubbles: true }));
    await sleep(250);
  };
  const isPhone = innerWidth < 768;
  const toggle = $('[aria-label="Toggle contents"]');
  const aside = $("aside");
  const drawerOpen = () => !aside.classList.contains("hidden");

  // --- opens on the start page, which lists the six parts; the header title leads back to it
  check("app rendered", main && aside && search && toggle);
  check("opens on the start page", /^From how code runs/.test(heading()), heading());
  const tiles = $$("main .indent-guide > div.serif").map((d) => d.textContent.trim());
  check("start page lists the six parts", JSON.stringify(tiles) === JSON.stringify(PARTS), tiles.join(" | "));
  check("start page contents grouped by part", JSON.stringify($$("main h4.home-part").map((h) => h.textContent)) === JSON.stringify(PARTS));
  check("no chapter marked current on the start page", !chapters().some((b) => b.querySelector('span[style*="600"]')));
  const startNext = $$("main button").find((b) => /^next/i.test(b.textContent.trim()));
  check("next on the start page is chapter 01", startNext && /How Code Runs/.test(startNext.textContent), startNext?.textContent);
  const brand = $$("header button").find((b) => b.textContent.includes("DSA & Python Handbook"));
  check("header title button present", !!brand);
  chapter("Data Types")?.click(); await tick();
  brand?.click(); await tick();
  check("header title leads to the start page", /^From how code runs/.test(heading()), heading());
  const stages = $$("main button").filter((b) => ["Source", "Tokens", "AST", "Bytecode", "PVM"].includes(b.textContent.trim()));
  check("pipeline has 5 stages", stages.length === 5, stages.length);
  if (stages.length === 5) {
    stages[2].click(); await tick();
    check("pipeline stage switches", stages[2].dataset.on === "true" || stages[2].getAttribute("data-on") === "true");
  }

  // --- sidebar navigation (open the drawer on phones first)
  if (isPhone) {
    check("drawer closed at start", !drawerOpen());
    toggle.click(); await tick();
    check("menu button opens drawer", drawerOpen());
  }
  check(`${CHAPTERS} chapters in sidebar`, chapters().length === CHAPTERS, chapters().length);
  const partNames = $$("aside nav > .nav-part").map((p) => p.textContent);
  check("sidebar shows the six parts in order", JSON.stringify(partNames) === JSON.stringify(PARTS), partNames.join(" | "));
  check("chapters are numbered in order", chapters().every((b, i) => b.firstElementChild.textContent.trim() === String(i + 1).padStart(2, "0")));
  check("programming fundamentals come before the sheet", /^01\s*How Code Runs/.test(chapters()[0].textContent.trim()) && chapters().indexOf(chapter("DSA Sheet")) === 11, chapters()[0].textContent);
  check("chapter link clickable", notCovered(chapters()[2]));
  chapters()[2].click(); await tick();
  const ch2 = chapters()[2].textContent.replace(/^\d+/, "").trim();
  check("chapter opens", heading() === ch2, `${heading()} / ${ch2}`);
  const listTitle = $("main .indent-guide > button.group > div");
  check("chapter contents titles are blue", listTitle && getComputedStyle(listTitle).color === "rgb(31, 78, 140)", listTitle && getComputedStyle(listTitle).color);

  // --- sidebar fold buttons (on phones they live in the drawer)
  if (isPhone && !drawerOpen()) { toggle.click(); await tick(); }
  const folds = $$("aside nav > div > button.nav-fold");
  check("every chapter has a fold button", folds.length === CHAPTERS, folds.length);
  const group2 = chapters()[2].parentElement;
  const secs2 = () => group2.querySelectorAll(".nav-sec").length;
  const open2 = secs2();
  folds[2].click(); await tick();
  check("fold button hides a chapter's sections", open2 > 0 && secs2() === 0 && folds[2].getAttribute("aria-expanded") === "false", `${open2} -> ${secs2()}`);
  check("folding stays on the same page", heading() === ch2, heading());
  folds[2].click(); await tick();
  check("fold button shows them again", secs2() === open2 && folds[2].getAttribute("aria-expanded") === "true", secs2());
  check("fold button clickable", notCovered(folds[2]));
  if (isPhone && drawerOpen()) { toggle.click(); await tick(); }
  if (isPhone) { toggle.click(); await tick(); }
  const sec = byText(".nav-sec", "Reading the bytecode") || (chapter("How Python Runs").click(), await tick(), byText(".nav-sec", "Reading the bytecode"));
  check("section link present", !!sec);
  sec.click(); await tick();
  check("section opens", heading() === "Reading the bytecode", heading());
  check("active section marked", byText(".nav-sec", "Reading the bytecode")?.dataset.on === "true");
  if (isPhone) check("drawer closes after picking a section", !drawerOpen());

  // --- previous / next
  const next = $$("main button").find((b) => /^next/i.test(b.textContent.trim()));
  check("next link present", !!next && notCovered(next));
  next.click(); await tick();
  check("next goes forward", heading() === "Code objects and __pycache__", heading());
  const prev = $$("main button").find((b) => /^previous/i.test(b.textContent.trim()));
  prev.click(); await tick();
  check("previous goes back", heading() === "Reading the bytecode", heading());

  // --- code boxes
  const copy = $$("main button").find((b) => b.textContent.trim() === "copy");
  check("copy button present", !!copy);
  check("copy button visible without hover", copy && parseFloat(getComputedStyle(copy).opacity) > 0.5, copy && getComputedStyle(copy).opacity);
  // The clipboard only accepts a real user click, so check "copy" -> "copied" by hand.
  check("code uses a fixed-width font", /mono/i.test(getComputedStyle($("main pre")).fontFamily), getComputedStyle($("main pre")).fontFamily);

  // --- search
  if (isPhone) { toggle.click(); await tick(); }
  check("search box clickable", notCovered(search));
  await typeSearch("lambda");
  const hits = $$("main button").filter((b) => /·/.test(b.textContent));
  check("search shows results", /results? for/i.test(main.textContent) && hits.length > 0, hits.length);
  if (isPhone) check("results not covered by drawer", notCovered(hits[0]));
  const firstHitTitle = hits[0]?.lastElementChild?.textContent.trim();
  hits[0].click(); await tick();
  check("search result opens its section", heading() === firstHitTitle, `${heading()} / ${firstHitTitle}`);
  await typeSearch("");

  // --- puzzles
  chapter("Predict the Output").click(); await tick();
  const puzzleSec = $$(".nav-sec").find((b) => b.textContent.includes("Mutability"));
  puzzleSec.click(); await tick();
  const reveal = byText("main button", "reveal answer");
  check("puzzle reveal button", !!reveal && notCovered(reveal));
  const outsBefore = $$("main .slab-out").length;
  reveal.click(); await tick();
  check("reveal shows the answer", $$("main .slab-out").length > outsBefore && reveal.textContent.includes("hide"));
  reveal.click(); await tick();
  check("hide answer", $$("main .slab-out").length === outsBefore);

  // --- practice problems
  const practice = chapters().find((b) => b.textContent.includes("Arrays & Strings"));
  practice.click(); await tick();
  $$(".nav-sec").find((b) => b.textContent.includes("Warm-up")).click(); await tick();
  const drill = $("main .drill");
  check("practice problems listed", !!drill);
  const hint = byText("button", "hint", drill);
  hint.click(); await tick();
  check("hint opens", drill.textContent.length > 0 && byText("button", "hide hint", drill) !== undefined, byText("button", "hide hint", drill)?.textContent);
  const sol = byText("button", "solutions", drill);
  sol.click(); await tick();
  const tabs = $$(".appr-tab", drill);
  check("solutions show approaches", tabs.length >= 2, tabs.length);
  const codeBefore = $("pre", drill.querySelector(".appr-tab").closest(".drill"))?.textContent;
  tabs[1].click(); await tick();
  check("approach tab switches", tabs[1].dataset.on === "true" && $$("pre", drill).some((p) => p.textContent !== codeBefore));
  check("complexity shown", $$(".cx-chip", drill).length > 0);

  // --- DSA Sheet and done ticks
  const STORE = "dsa-python-handbook:sheet-done";
  const savedProgress = localStorage.getItem(STORE);
  localStorage.removeItem(STORE);
  if (isPhone && !drawerOpen()) { toggle.click(); await tick(); }
  chapter("DSA Sheet").click(); await tick(); await tick();
  check("sheet chapter opens", heading() === "DSA Sheet", heading());
  const chapterCount = () => chapter("DSA Sheet").querySelector(".sheet-count")?.textContent || "";
  check("sheet shows a done count", /^\d+\/\d+$/.test(chapterCount()), chapterCount());
  const mathsNav = $$(".nav-sec").find((b) => b.textContent.startsWith("Basic maths"));
  check("sheet topics listed", $$(".nav-sec").filter((b) => b.querySelector(".sheet-count")).length >= 8);
  if (isPhone && !drawerOpen()) { toggle.click(); await tick(); }
  mathsNav.click(); await tick(); await tick();
  check("sheet section opens", heading() === "Basic maths", heading());
  // Every line of text sits on a ruled line: same spot inside each 32px line, give or
  // take 3px for smaller fonts. Tip boxes are on this page; they once pushed text 8px off.
  const ruleOffsets = (() => {
    const col = $("#root main"), origin = col.getBoundingClientRect().top - col.scrollTop;
    const sel = "main :is(p, li, td, th, h2, h3, h4, figcaption, .p-body, .qa-body)";
    return $$(sel).filter((el) => el.offsetParent && el.textContent.trim() && !el.closest("pre, .slab")
      && ![...el.children].some((k) => k.matches(sel))).map((el) => {
      const host = getComputedStyle(el).display.includes("flex") && el.lastElementChild ? el.lastElementChild : el;
      const m = document.createElement("span");
      m.style.cssText = "display:inline-block;width:0;height:0;vertical-align:baseline";
      host.insertBefore(m, host.firstChild);
      const y = (((m.getBoundingClientRect().top - origin) % 32) + 32) % 32;
      m.remove();
      return y;
    });
  })();
  const ruleY = ruleOffsets.slice().sort((x, y) => x - y)[Math.floor(ruleOffsets.length / 2)];
  const offLine = ruleOffsets.filter((y) => { const d = Math.abs(y - ruleY) % 32; return Math.min(d, 32 - d) > 3; });
  check("text sits on the ruled lines", ruleOffsets.length > 20 && offLine.length === 0, `${offLine.length} of ${ruleOffsets.length} off`);
  const topicTicks = $$("main h3 > .sheet-tick");
  const drillTicks = $$("main .drill h4 > .sheet-tick");
  check("topics have tick boxes", topicTicks.length >= 3, topicTicks.length);
  check("problems have tick boxes", drillTicks.length === 13, drillTicks.length);
  check("tick box clickable", notCovered(drillTicks[0]));
  const navCount = () => mathsNav.querySelector(".sheet-count")?.textContent;
  const before = navCount();
  drillTicks[0].click(); await tick(); await tick();
  check("ticking marks it done", drillTicks[0].getAttribute("aria-checked") === "true", drillTicks[0].getAttribute("aria-checked"));
  check("sidebar count goes up", navCount() === before.replace(/^\d+/, (n) => +n + 1), `${before} -> ${navCount()}`);
  check("progress is saved", Object.keys(JSON.parse(localStorage.getItem(STORE) || "{}")).length === 1);
  const hint2 = byText("button", "hint", drillTicks[0].closest(".drill"));
  hint2?.click(); await tick();
  check("tick does not block the hint button", byText("button", "hide hint", drillTicks[0].closest(".drill")) !== undefined);
  const nextSec = $$("main button").find((b) => /^next/i.test(b.textContent.trim()));
  nextSec.click(); await tick(); await tick();
  check("ticks follow the section", heading() === "Basic arrays" && $$("main .sheet-tick[aria-checked=true]").length === 0, heading());
  const prevSec = $$("main button").find((b) => /^previous/i.test(b.textContent.trim()));
  prevSec.click(); await tick(); await tick();
  const again = $$("main .drill h4 > .sheet-tick")[0];
  check("done mark kept after leaving", again?.getAttribute("aria-checked") === "true");
  again.click(); await tick(); await tick();
  check("unticking clears it", again.getAttribute("aria-checked") === "false" && navCount() === before, navCount());
  if (savedProgress === null) localStorage.removeItem(STORE); else localStorage.setItem(STORE, savedProgress);

  // --- practice runner (opening and closing only: running code loads Python from the CDN)
  const practiceBtns = $$("main .rn-practice");
  check("every problem has a practice button", practiceBtns.length === 13, practiceBtns.length);
  check("practice sits with hint and solutions", /solutions/.test(practiceBtns[0]?.parentElement.textContent || ""));
  check("code examples have a try button", $$("main .slab > .rn-try").length > 0);
  check("floating runner button", !!$(".rn-fab") && !$(".rn-fab").hidden && /Run Python/.test($(".rn-fab").textContent), $(".rn-fab")?.textContent);
  practiceBtns[0].click(); await tick();
  const dlg = $(".rn-dlg");
  const firstTitle = practiceBtns[0].closest(".drill").querySelector("h4").textContent.trim();
  check("runner opens for the problem", dlg && !dlg.hidden && $(".rn-title").textContent === firstTitle, $(".rn-title")?.textContent);
  check("runner starts with empty code to fill in", /def \w+\(/.test($(".rn-main .rn-ta").value) && /pass/.test($(".rn-main .rn-ta").value));
  check("editor colours the code", $$(".rn-hl .rn-t-kw").length > 0);
  check("problem comes with test cases", $$(".rn-caserow").length >= 2, $$(".rn-caserow").length);
  check("run and submit buttons", !!$(".rn-run") && !$(".rn-submit").hidden);
  {
    // Long code, then Enter on its last line: the new line must be in view, and the text field must sit on its coloured copy.
    const ed = $(".rn-main"), ta = $(".rn-main .rn-ta"), copy = $(".rn-main .rn-hl"), before = ta.value;
    const type = (text) => { ta.value = text; ta.dispatchEvent(new Event("input")); };
    ta.focus();
    type(Array.from({ length: 60 }, (_, i) => `    total_${i} = value`).join("\n") + "\n" + "long_name ".repeat(30));
    check("a long line scrolls to the cursor", ed.scrollLeft > 100 && ed.scrollTop > 100, `${ed.scrollLeft}, ${ed.scrollTop}`);
    ta.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    await tick();
    const a = ta.getBoundingClientRect(), b = copy.getBoundingClientRect(), box = ed.getBoundingClientRect();
    const line = b.top + parseFloat(getComputedStyle(copy).paddingTop) + 61 * parseFloat(getComputedStyle(copy).lineHeight);
    check("Enter keeps the new line in view", line >= box.top && line + 14 <= box.bottom && ed.scrollLeft === 0, `line at ${Math.round(line)}, editor ${Math.round(box.top)}-${Math.round(box.bottom)}`);
    check("the cursor layer matches the code", Math.abs(a.left - b.left) < 1 && Math.abs(a.top - b.top) < 1 && ta.scrollTop === 0 && ta.scrollHeight <= ta.clientHeight + 1);
    check("line numbers match the code", $(".rn-main .rn-gutter").textContent.trim().split("\n").length === 62 && Math.abs($(".rn-main .rn-gutter").getBoundingClientRect().top - b.top) < 1);
    type(before);
    ta.blur();
  }
  const judged = Object.values(JSON.parse($("#sheet-judge").textContent));
  const unmeasured = judged.filter((d) => !/def bench\(/.test(d.bench || "") || d.best?.length !== 2);
  check("every problem can have its time and space measured", judged.length > 0 && unmeasured.length === 0, `${judged.length - unmeasured.length} of ${judged.length}`);
  if (innerWidth <= 640) {
    const box = dlg.getBoundingClientRect();
    check("runner fills the phone screen", Math.abs(box.top) < 2 && box.right <= innerWidth && Math.abs(box.bottom - innerHeight) < 2, `${Math.round(box.top)} to ${Math.round(box.bottom)}`);
    const run = $(".rn-run").getBoundingClientRect(), status = $(".rn-status").getBoundingClientRect();
    check("runner buttons and status share one row", status.top < run.bottom && status.bottom > run.top);
    check("a test case is in view", $(".rn-caserow").getBoundingClientRect().bottom <= innerHeight);
  }
  dlg.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); await tick();
  check("Escape closes the runner", dlg.hidden && !$(".rn-fab").hidden);

  // --- "try" only on code that can run: not on tree drawings, tables or program output
  if (isPhone && !drawerOpen()) { toggle.click(); await tick(); }
  $$("aside nav button").find((b) => /^Binary trees/i.test(b.textContent.trim()))?.click(); await tick(); await tick();
  const boxes = $$("main .slab").filter((s) => s.querySelector('[aria-label="Copy code"]'));
  const source = (s) => s.querySelector("pre").textContent;
  const drawings = boxes.filter((s) => /^[ /\\]*\/[ /\\]*\\[ /\\]*$/m.test(source(s)));
  const programs = boxes.filter((s) => /^(def|class|from|import) /m.test(source(s)));
  check("tree drawings have no try button", drawings.length > 0 && drawings.every((s) => !s.querySelector(".rn-try")), `${drawings.length} drawings`);
  check("programs have a try button", programs.length > 0 && programs.every((s) => s.querySelector(".rn-try")), `${programs.length} programs`);

  // --- code in other languages: coloured, named, and never given a try button
  if (isPhone && !drawerOpen()) { toggle.click(); await tick(); }
  chapter("Data Types in Every Language").click(); await tick();
  if (isPhone && !drawerOpen()) { toggle.click(); await tick(); }
  $$(".nav-sec").find((b) => b.textContent.startsWith("Data types in Java"))?.click(); await tick(); await tick();
  const javaBox = $$("main figure").find((f) => /^Java/.test(f.querySelector("figcaption")?.textContent || ""));
  check("Java code is named", !!javaBox, heading());
  check("Java code is coloured", javaBox && javaBox.querySelectorAll(".tok-kw").length > 0);
  check("Java code has no try button", javaBox && !javaBox.querySelector(".rn-try"));

  // --- the floating Python button never covers previous/next at the end of a page
  main.scrollTop = main.scrollHeight; await tick();
  const fabBox = $(".rn-fab").getBoundingClientRect();
  const pager = $$("main .prose-col.flex > button");
  const overlaps = pager.filter((b) => { const r = b.getBoundingClientRect();
    return r.right > fabBox.left && r.left < fabBox.right && r.bottom > fabBox.top && r.top < fabBox.bottom; });
  check("Python button clears previous/next at the page end", pager.length > 0 && overlaps.length === 0, `${overlaps.length} of ${pager.length} covered`);

  // --- the "star on GitHub" link: in the header on desktop, in the left margin on phones
  const star = $(".gh-link"), starBox = star.getBoundingClientRect();
  const textLeft = Math.min(...$$("main p, main h2, main h3, main .slab, main .sheet-tick").map((e) => e.getBoundingClientRect()).filter((r) => r.width).map((r) => r.left));
  check("GitHub link is not covered", notCovered(star));
  check("GitHub link goes to the repository", star.href === "https://github.com/exfeen/handbooks");
  if (isPhone) {
    check("GitHub link shows in the margin", starBox.height > 100 && starBox.top > 0 && starBox.bottom < innerHeight, `${Math.round(starBox.height)}px tall`);
    check("GitHub link clears the text", starBox.left >= main.getBoundingClientRect().left && starBox.right <= textLeft, `${Math.round(starBox.right)} vs ${Math.round(textLeft)}`);
  } else {
    const head = $("header").getBoundingClientRect(), name = $("header button:not([aria-label]) .serif").getBoundingClientRect();
    check("GitHub link sits in the header", starBox.width > starBox.height && starBox.top >= head.top && starBox.bottom <= head.bottom && starBox.right <= innerWidth, `${Math.round(starBox.width)}px wide`);
    check("GitHub link clears the book's name", starBox.left > name.right + 8, `${Math.round(starBox.left)} vs ${Math.round(name.right)}`);
  }

  // --- layout
  check("no horizontal overflow", document.documentElement.scrollWidth <= innerWidth, `${document.documentElement.scrollWidth} vs ${innerWidth}`);

  const failed = results.filter((r) => !r[1]).length;
  console.log(results.map(([n, p, d]) => `${p ? "PASS" : "FAIL"}  ${n}${d ? `  (${d})` : ""}`).join("\n") + `\n\n${results.length - failed} passed, ${failed} failed`);
  return { summary: `${results.length - failed} passed, ${failed} failed @${innerWidth}px`, failures: results.filter((r) => !r[1]).map((r) => `${r[0]} (${r[2]})`) };
})();
