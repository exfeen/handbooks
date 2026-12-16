// Smoke test for the JavaScript handbook (docs/javascript.html).
//
// How to run:
//   1. python3 -m http.server 8000      (from the repo root)
//   2. open http://localhost:8000/docs/javascript.html
//   3. paste this whole file into the browser console
//
// Opens every page of the book and checks its layout, then the start page,
// fold buttons, search, solutions, the question bank, the phone drawer and
// the GitHub link.

(async () => {
  await document.fonts.ready;
  // Pages fade in with a small slide, which would throw off the measuring.
  const still = document.head.appendChild(document.createElement("style"));
  still.textContent = "*{animation:none!important;transition:none!important}";
  const results = [];
  const check = (name, cond, detail = "") => results.push([name, !!cond, String(detail)]);
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const screenWidth = document.documentElement.clientWidth, isPhone = screenWidth < 768;
  // Phones widen innerWidth when a page is too wide; clientWidth stays the real width.
  const fits = () => document.documentElement.scrollWidth <= screenWidth && innerWidth <= screenWidth + 20 && $("main").scrollWidth <= $("main").clientWidth;
  const heading = () => ($("main h2") || $("main h1") || {}).textContent?.trim() || "";
  const groups = () => $$("aside nav > div");
  const toggle = $('[aria-label="Toggle contents"]'), aside = $("aside");
  const drawerOpen = () => !aside.classList.contains("hidden");

  // --- start page
  $("header button:not([aria-label])").click(); await sleep(80);
  check("start page", /Learn JavaScript/.test(heading()), heading());
  check("loading note is gone", !$(".boot"));
  const step = $$("main button").find((b) => b.textContent.trim().startsWith("step"));
  const before = $("main").textContent;
  step.click(); await sleep(80);
  check("event loop steps forward", $("main").textContent !== before);

  // --- drawer
  if (isPhone) {
    check("drawer closed at start", !drawerOpen());
    toggle.click(); await sleep(80);
    check("menu button opens it", drawerOpen());
    check("GitHub link hides behind it", getComputedStyle($(".gh-link")).display === "none");
  }
  check("12 chapters", groups().length === 12, groups().length);
  check("every chapter folds", $$("aside .nav-fold").length === 12);
  const fold = $(".nav-fold", groups()[4]), was = fold.getAttribute("aria-expanded");
  fold.click(); await sleep(60);
  check("fold button folds", $(".nav-fold", groups()[4]).getAttribute("aria-expanded") !== was);
  if (isPhone) check("folding keeps the drawer open", drawerOpen());
  groups()[0].querySelector("button").click(); await sleep(80);
  check("chapter 01 has its own page", heading() === "How JavaScript Runs", heading());
  if (isPhone) check("picking a chapter closes the drawer", !drawerOpen());

  // --- every page, with the next link
  const wide = [], off = [], small = new Set();
  let pages = 0, solved = 0;
  for (; pages < 80; pages++) {
    for (const b of $$("main button").filter((b) => /^(solution|reveal)/.test(b.textContent.trim())).slice(0, 4)) { b.click(); solved++; }
    await sleep(60);
    if (!fits()) wide.push(heading());
    const top = $("main").getBoundingClientRect().top - $("main").scrollTop;
    const lines = $$("main :is(p,h2,h3,li)").filter((e) => e.offsetHeight && !e.closest(".slab"));
    for (const e of lines) {
      const c = getComputedStyle(e), at = (e.getBoundingClientRect().top - top - (parseFloat(c.top) || 0)) % 32;
      if (Math.min(at, 32 - at) > 3) { off.push(`${heading()}: ${e.tagName} ${e.textContent.slice(0, 24)} +${at.toFixed(1)}`); break; }
    }
    for (const e of $$("main *")) if (!e.children.length && e.textContent.trim() && parseFloat(getComputedStyle(e).fontSize) < 12) small.add(e.className.slice(0, 40));
    const next = $$("main button").filter((b) => /^next/.test(b.textContent.trim())).pop();
    if (!next) break;
    next.click(); await sleep(60);
  }
  check("walks the whole book", pages === 39, `${pages + 1} pages, ${solved} answers opened`);
  check("no page is wider than the screen", !wide.length, wide.slice(0, 6));
  check("text sits on the ruled lines", !off.length, `${off.length}: ${off.slice(0, 5).join(" | ")}`);
  check("no text under 12px", !small.size, [...small].slice(0, 5));

  // --- search
  const find = $("header input");
  const type = async (el, v) => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(el, v);
    el.dispatchEvent(new Event("input", { bubbles: true }));
    await sleep(250);
  };
  await type(find, "closure");
  check("search lists results", /result/.test($("main").textContent.slice(0, 200)), $("main").textContent.slice(0, 60));
  check("results fit the screen", fits());
  await type(find, "");

  // --- the "star on GitHub" link
  const star = $(".gh-link"), s = star.getBoundingClientRect();
  check("GitHub link is not covered", star.contains(document.elementFromPoint(s.left + s.width / 2, s.top + s.height / 2)));
  if (isPhone) {
    const text = Math.min(...$$("main p, main h2").map((e) => e.getBoundingClientRect()).filter((r) => r.width).map((r) => r.left));
    check("GitHub link is in the margin, clear of the text", s.height > 100 && s.right <= text, `${s.right} vs ${text}`);
  } else {
    const name = $("header button:not([aria-label]) .serif").getBoundingClientRect();
    check("GitHub link is in the header, clear of the name", s.width > s.height && s.left > name.right + 8 && s.right <= screenWidth, `${s.left} vs ${name.right}`);
  }
  still.remove();

  const failed = results.filter((r) => !r[1]).length;
  console.log(results.map(([n, p, d]) => `${p ? "PASS" : "FAIL"}  ${n}${d ? `  (${d})` : ""}`).join("\n") + `\n\n${results.length - failed} passed, ${failed} failed`);
  return { summary: `${results.length - failed} passed, ${failed} failed @${screenWidth}px`, failures: results.filter((r) => !r[1]).map((r) => `${r[0]} (${r[2]})`) };
})();
