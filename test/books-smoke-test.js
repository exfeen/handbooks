// Smoke test for the static handbooks: system design, DevOps, Go, React, Express and Flutter.
//
// How to run:
//   1. python3 -m http.server 8000      (from the repo root)
//   2. open http://localhost:8000/docs/go.html (or any of the others)
//   3. paste this whole file into the browser console
//
// Opens every chapter and checks its layout, then navigation, search, copy,
// the question bank, the phone contents and the GitHub link.

(async () => {
  await document.fonts.ready;
  const results = [];
  const check = (name, cond, detail = "") => results.push([name, !!cond, String(detail)]);
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const open = async (id) => { location.hash = id; await sleep(60); };
  const shown = () => $$(".page,.ch").filter((e) => getComputedStyle(e).display !== "none");
  // Phones widen innerWidth when a page is too wide; clientWidth stays the real width.
  const screenWidth = document.documentElement.clientWidth, fits = () => document.documentElement.scrollWidth <= screenWidth && innerWidth <= screenWidth + 20;
  const isPhone = screenWidth < 768;
  const nav = $("#nav"), menu = $("#menu"), main = $("main");
  const sections = $$("section.ch");
  const box = (e) => e.getBoundingClientRect();

  // --- start page
  await open("");
  check("starts on the start page", shown().length === 1 && shown()[0].id === "home", shown().map((e) => e.id));
  check("start page lists every chapter", $$("#contents .row").length === sections.length, `${$$("#contents .row").length} of ${sections.length}`);
  check("start page: a short description, the counts, then the contents", !!$("#home > p.home-desc") && !$("#home .masthead, #home h1")
    && new RegExp(`^${sections.length} chapters`).test($("#counts").textContent), $("#counts").textContent);
  check("contents list every chapter", $$(".nav-l1", nav).length === sections.length);
  check("page has a language and a phone width", document.documentElement.lang === "en" && $('meta[name="viewport"]') && document.characterSet === "UTF-8" && document.compatMode === "CSS1Compat");

  // --- every chapter: one at a time, inside the screen, text on the ruled lines
  const wide = [], several = [], off = [], small = new Map();
  for (const sec of sections) {
    await open(sec.id);
    if (shown().length !== 1 || shown()[0] !== sec) several.push(sec.id);
    if (!fits()) { await sleep(150); if (!fits()) wide.push(sec.id); }
    const top = box(main).top;
    for (const e of sec.children) {
      const r = box(e);
      if (!r.height) continue;
      const lift = parseFloat(getComputedStyle(e).top) || 0;
      const at = (r.top - top - lift) % 32, rest = Math.min(at, 32 - at);
      if (rest > 1.5) { off.push(`${sec.id} ${e.tagName}.${e.className} +${at.toFixed(1)}`); break; }
    }
    for (const e of $$("p,li,td,th,h1,h2,h3,h4,h5,h6,dt,dd,small,code,span,caption,a", sec)) {
      const f = parseFloat(getComputedStyle(e).fontSize);
      if (f < 12 && f > 0 && e.textContent.trim()) small.set(e.className || e.tagName, f);
    }
  }
  check("one chapter shows at a time", !several.length, several.slice(0, 5));
  check("no chapter is wider than the screen", !wide.length, wide.slice(0, 8));
  check("every block sits on the ruled lines", !off.length, `${off.length} off: ${off.slice(0, 6).join(" | ")}`);
  check("no text under 12px", !small.size, JSON.stringify([...small]));

  // --- links inside the book go somewhere
  const dead = $$('a[href^="#"]').map((a) => a.getAttribute("href").slice(1)).filter((id) => id && !document.getElementById(id) && !/^qg?-?/.test(id));
  check("no dead links", !dead.length, dead.slice(0, 5));

  // --- previous / next
  await open(sections[1].id);
  const next = $("#turn .next"), prev = $("#turn .prev");
  check("previous and next name their chapters", prev?.hash === "#" + sections[0].id && next?.hash === "#" + sections[2].id);
  scrollTo(0, 9999); next.click(); await sleep(80);
  check("next opens the next chapter at its top", shown()[0] === sections[2] && scrollY === 0, scrollY);
  check("title names the chapter", document.title.includes(" · "), document.title);

  // --- contents: opening a chapter unfolds it; the arrow folds it; topics scroll to their heading
  await open(sections.find((s) => $$("h3", s).length > 2).id);
  if (isPhone) {
    check("contents closed at start", getComputedStyle(nav).display === "none");
    scrollTo(0, 500); await sleep(40);
    menu.click(); await sleep(60);
    check("contents take the page's place", getComputedStyle(main).display === "none");
    menu.click(); await sleep(60);
    check("closing returns to the same place", Math.abs(scrollY - 500) < 2, scrollY);
    menu.click(); await sleep(60);
    const r = box(nav);
    check("contents fill the screen", getComputedStyle(nav).display === "block" && r.left === 0 && r.right >= screenWidth - 1 && r.bottom >= innerHeight && fits(), JSON.stringify(r));
    check("GitHub link hides behind the contents", getComputedStyle($(".gh-link")).display === "none");
  }
  const now = $(".nav-l1[aria-current]", nav), fold = now.parentElement.querySelector(".nav-fold"), secs = now.parentElement.querySelector(".nav-secs");
  check("open chapter is unfolded", secs && !secs.hidden && fold.getAttribute("aria-expanded") === "true");
  fold.click(); check("arrow folds it", secs.hidden);
  fold.click(); check("arrow unfolds it", !secs.hidden);
  const topic = $$("a", secs)[1] || $("a", secs);
  topic.click(); await sleep(150);
  const head = document.getElementById(topic.hash.slice(1)), at = box(head).top;
  const bottom = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
  check("topic opens at its heading", at >= box($(".top")).bottom && (at < box($(".top")).bottom + 80 || bottom), at);
  if (isPhone) check("picking a topic closes the contents", getComputedStyle(nav).display === "none");
  topic.click(); await sleep(60);
  check("same link works twice", Math.abs(box(head).top - at) < 2);

  if (!isPhone) check("contents fit their column", nav.scrollWidth <= nav.clientWidth, `${nav.scrollWidth} vs ${nav.clientWidth}`);

  // --- copy buttons: one on every code box except the small do / don't pairs
  const codes = $$(".code:not(.vs *)"), noCopy = codes.filter((c) => !$(".copy", c));
  check("every code box can be copied", codes.length && !noCopy.length, `${noCopy.length} of ${codes.length} without`);

  // --- search
  const find = $("#find");
  if (isPhone) { menu.click(); await sleep(60); }
  check("search is visible", box(find).height === 32 && box(find).right <= screenWidth);
  const type = async (el, v) => { el.value = v; el.dispatchEvent(new Event("input", { bubbles: true })); await sleep(80); };
  const word = sections[3].dataset.title.replace(/^.* · /, "").split(/[^A-Za-z]+/).find((w) => w.length > 4) || "error";
  await type(find, word);
  check("search finds chapters", $$("#results .hit").length > 0 && shown()[0].id === "results", `${word}: ${$$("#results .hit").length}`);
  check("results fit the screen", fits());
  await type(find, "zzqqxx");
  check("search says when nothing matches", /Nothing matched/.test($("#results").textContent));
  await type(find, word);
  $("#results .hit").click(); await sleep(100);
  check("a result opens its chapter", shown().length === 1 && shown()[0].matches(".ch") && find.value === "", shown()[0].id);

  // --- question bank (Go, React and Flutter)
  const bank = $("#bank");
  if (bank) {
    await open("bank");
    const all = $$("details.qa"), bankFind = $("#bank-search");
    check("bank lists its questions", all.length === (window.QA_DATA || []).length && all.length > 100, all.length);
    await type(bankFind, "error");
    const left = all.filter((d) => !d.hidden).length;
    check("bank filters", left > 0 && left < all.length && $("#bank-shown").textContent === String(left), left);
    $("#bank-clear").click(); await sleep(60);
    check("clear shows every question", all.every((d) => !d.hidden));
    $("#bank-collapse").click(); await sleep(60);
    check("collapse closes them", all.every((d) => !d.open));
    const tall = all.slice(0, 60).filter((d) => Math.round(box(d).height) % 32);
    check("questions sit on the lines", !tall.length, tall.length);
    await open("q7");
    check("a link to a question opens it", $("#q7").open && box($("#q7")).top > 0 && box($("#q7")).top < innerHeight);
    check("bank fits the screen", fits(), document.documentElement.scrollWidth);
  }

  // --- interview chapters (system design)
  const asked = sections.filter((sec) => $(".bankbar", sec) && sec.id !== "bank");
  if (location.pathname.endsWith("system-design.html")) check("six interview chapters", asked.length === 6, asked.map((sec) => sec.id));
  for (const sec of asked) {
    await open(sec.id);
    const all = $$("details.qa", sec), name = sec.id, part = (n) => document.getElementById(`${name}-${n}`);
    check(`${name}: starts closed`, all.length > 40 && all.every((d) => !d.open), all.length);
    part("expand").click(); await sleep(200);
    const tall = all.filter((d) => { const r = box(d).height % 32; return r > 0.7 && r < 31.3; });
    check(`${name}: answers sit on the lines`, !tall.length, tall.slice(0, 3).map((d) => d.id));
    check(`${name}: open answers fit the screen`, fits(), document.documentElement.scrollWidth);
    const plainCode = $$("pre code", sec).filter((c) => !c.matches(".hljs"));
    check(`${name}: code is coloured`, !plainCode.length, plainCode.length);
    part("collapse").click();
    await type(part("search"), "cache");
    const left = all.filter((d) => !d.hidden).length;
    check(`${name}: filter`, left > 0 && left < all.length && part("shown").textContent === String(left), left);
    part("clear").click(); await sleep(60);
    part("collapse").click();
    const one = all[all.length >> 1];
    await open(one.id);
    check(`${name}: a link opens its question`, one.open && box(one).top > 0 && box(one).top < innerHeight, Math.round(box(one).top));
    await sleep(60);
    check(`${name}: one topic is marked`, $$(".nav-l2[data-on]", nav).length === 1, $$(".nav-l2[data-on]", nav).length);
    one.open = false;
  }
  if (asked.length) {
    if (isPhone) { menu.click(); await sleep(60); }
    await type(find, "elevator");
    const hit = $$("#results .hit").find((h) => /^#lld-/.test(h.getAttribute("href")));
    check("search finds a question", !!hit, hit?.hash);
    hit?.click(); await sleep(100);
    check("and opens it", hit && document.getElementById(hit.hash.slice(1)).open);
  }

  // --- the "star on GitHub" link
  await open(sections[1].id);
  const star = $(".gh-link"), s = box(star);
  const hit = document.elementFromPoint(s.left + s.width / 2, s.top + s.height / 2);
  check("GitHub link is not covered", star.contains(hit), hit?.className);
  if (isPhone) {
    const text = Math.min(...$$(".ch p,.ch h2", main).map(box).filter((r) => r.width).map((r) => r.left));
    check("GitHub link is in the margin, clear of the text", s.height > 100 && s.right <= text, `${s.right} vs ${text}`);
  } else {
    check("GitHub link is in the header, clear of the name", s.width > s.height && s.bottom <= box($(".top")).bottom && s.left > box($(".book-name")).right + 8);
  }

  // --- the book's name leads home
  $(".book-name").click(); await sleep(80);
  check("the book's name opens the start page", shown()[0].id === "home");

  const failed = results.filter((r) => !r[1]).length;
  console.log(results.map(([n, p, d]) => `${p ? "PASS" : "FAIL"}  ${n}${d ? `  (${d})` : ""}`).join("\n") + `\n\n${results.length - failed} passed, ${failed} failed`);
  return { summary: `${document.title}: ${results.length - failed} passed, ${failed} failed @${screenWidth}px`, failures: results.filter((r) => !r[1]).map((r) => `${r[0]} (${r[2]})`) };
})();
