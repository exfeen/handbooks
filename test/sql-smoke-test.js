// Smoke test for the SQL & Systems handbook (docs/db-sql.html).
//
// How to run:
//   1. python3 -m http.server 8000      (from the repo root)
//   2. open http://localhost:8000/docs/db-sql.html
//   3. paste this whole file into the browser console
//
// Covers the notebook theme, the loading page, the start-page query widget,
// sidebar navigation and fold buttons, previous/next, search, solutions, code
// copy, the phone drawer, text on the ruled lines and layout. Prints one
// PASS/FAIL line per check.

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
  const chapters = () => $$("aside nav > div > button:first-child");
  const notCovered = (el) => {
    el.scrollIntoView({ block: "center", behavior: "instant" });
    const r = el.getBoundingClientRect();
    const hit = document.elementFromPoint(r.left + Math.min(r.width / 2, 40), r.top + r.height / 2);
    return !!hit && (el === hit || el.contains(hit));
  };
  const search = $("header input");
  const typeSearch = async (v) => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(search, v);
    search.dispatchEvent(new Event("input", { bubbles: true }));
    await sleep(250);
  };
  const isPhone = innerWidth < 768;
  const toggle = $('[aria-label="Toggle contents"]');
  const aside = $("aside:not(.callout)");
  const drawerOpen = () => !aside.classList.contains("hidden");
  const openDrawer = async () => { if (isPhone && !drawerOpen()) { toggle.click(); await tick(); } };

  // --- theme and start page
  check("app rendered", main && aside && search && toggle);
  check("loading page replaced by the app", !$(".boot"));
  check("notebook theme loaded", !!$("#notebook-theme"));
  check("handwriting font", /Architects Daughter/.test(getComputedStyle($("main h1, main h2")).fontFamily));
  check("ruled lines on the page", getComputedStyle($("main > div")).backgroundSize.includes("32px"));
  check("start page title", /by the question/i.test(heading()), heading());
  const views = $$("main button").filter((b) => ["As written", "Execution order", "EXPLAIN", "Result"].includes(b.textContent.trim()));
  check("query widget has 4 views", views.length === 4, views.length);
  if (views.length === 4) {
    views[1].click(); await tick();
    check("query widget switches view", views[1].getAttribute("data-on") === "true");
  }

  // --- sidebar navigation and fold buttons
  if (isPhone) {
    check("drawer closed at start", !drawerOpen());
    toggle.click(); await tick();
    check("menu button opens drawer", drawerOpen());
  }
  const folds = $$("aside nav > div > button.nav-fold");
  check("fold button beside every chapter", folds.length === chapters().length && folds.length === 22, folds.length);
  const fold = folds[2];
  const shown = () => !!fold.parentElement.querySelector(".nav-sec");
  const before = shown();
  fold.click(); await tick();
  check("fold button shows the sections", shown() !== before && fold.getAttribute("aria-expanded") === String(shown()));
  fold.click(); await tick();
  check("fold button hides them again", shown() === before);
  await openDrawer();
  chapters()[2].click(); await tick();
  check("chapter opens", /Aggregation/.test($("main").textContent.slice(0, 300)), heading());
  if (isPhone) check("drawer closes after picking a chapter", !drawerOpen());
  await openDrawer();
  chapters()[0].click(); await tick();
  check("the SQL Sheet opens first", heading() === "SQL Sheet" && $$("main .sheet-count").length === 8, `${heading()} ${$$("main .sheet-count").length}`);
  await openDrawer();
  chapters()[1].click(); await tick();
  check("chapter 01 opens its own page, not the start page", heading() === "SELECT & Filtering", heading());
  const items = $$("main .row-guide > button");
  check("chapter page lists its sections", items.length === 3, items.length);
  const itemTitle = items[0] && getComputedStyle(items[0].firstElementChild);
  check("section titles in blue ink on the pencil stroke", itemTitle && itemTitle.color === "rgb(31, 78, 140)" && /url\(/.test(itemTitle.backgroundImage), itemTitle?.color);
  const bare = items.find((b) => b.children.length === 1);
  check("no blank line under a title without a summary", !bare || getComputedStyle(bare).marginBottom === "0px");
  $$("header button").find((b) => b.textContent.includes("SQL & Systems Handbook"))?.click(); await tick();
  check("header title leads to the start page", /by the question/i.test(heading()), heading());
  await openDrawer();
  const part = () => $$("aside nav > div")[1].querySelector(".nav-sec");
  if (!part()) { chapters()[1].click(); await tick(); await openDrawer(); }
  part().click();
  await tick();
  check("section opens", heading() === "Projection and predicates", heading());

  // --- problem cards: title style, solution, copy
  const card = $("main .card");
  check("problem cards present", !!card);
  const title = $("h4", card);
  check("problem title in problem ink", getComputedStyle(title).color === "rgb(46, 107, 63)" || getComputedStyle(title).color !== getComputedStyle($("main p")).color, getComputedStyle(title).color);
  const sol = $$("button", card).find((b) => /solution/i.test(b.textContent));
  check("solution button", !!sol && notCovered(sol));
  sol.click(); await sleep(400);
  check("solution opens with code", !!$(".slab pre", card));
  const copy = $('.slab > button[aria-label="Copy SQL"]', card);
  check("copy button always visible", copy && getComputedStyle(copy).opacity === "1", copy && getComputedStyle(copy).opacity);
  sol.click(); await tick();
  check("solution closes", !$(".slab", card));

  // --- previous / next
  const next = $$("main button").find((b) => /next/i.test(b.textContent) && b.textContent.includes("NULL semantics"));
  check("next button names the next section", !!next);
  next?.click(); await tick();
  check("next goes to the next section", heading() === "NULL semantics", heading());

  // --- text on the ruled lines (solutions open, after their fade-in)
  for (const b of $$("main button")) if (/^solution/i.test(b.textContent.trim())) b.click();
  // Finish the fade-in at once: a hidden tab pauses animations part-way.
  const still = document.createElement("style");
  still.textContent = "#root *{animation:none!important}";
  document.head.append(still);
  await sleep(100);
  const offsets = (() => {
    const origin = main.getBoundingClientRect().top - main.scrollTop;
    return $$("main *").filter((el) => el.offsetParent && !el.closest("pre, .slab, svg"))
      .map((el) => [el, [...el.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim())])
      .filter(([, t]) => t).map(([el, t]) => {
        const m = document.createElement("span");
        m.style.cssText = "display:inline-block;width:0;height:0;vertical-align:baseline";
        el.insertBefore(m, t);
        const y = (((m.getBoundingClientRect().top - origin) % 32) + 32) % 32;
        m.remove();
        return y;
      });
  })();
  const ruleY = offsets.slice().sort((a, b) => a - b)[Math.floor(offsets.length / 2)];
  const offLine = offsets.filter((y) => { const d = Math.abs(y - ruleY) % 32; return Math.min(d, 32 - d) > 3; });
  check("text sits on the ruled lines", offsets.length > 50 && offLine.length === 0, `${offLine.length} of ${offsets.length} off`);
  still.remove();

  // --- search
  await typeSearch("window function");
  check("search lists results", /result/.test($("main").textContent.slice(0, 200)));
  await typeSearch("");

  // --- the "star on GitHub" link: in the header on desktop, in the left margin on phones
  const star = document.querySelector(".gh-link"), starBox = star.getBoundingClientRect();
  check("GitHub link is not covered", star.contains(document.elementFromPoint(starBox.left + starBox.width / 2, starBox.top + starBox.height / 2)));
  if (innerWidth < 768) {
    const textLeft = Math.min(...[...document.querySelectorAll("main p, main h2")].map((e) => e.getBoundingClientRect()).filter((r) => r.width).map((r) => r.left));
    check("GitHub link is in the margin, clear of the text", starBox.height > 100 && starBox.right <= textLeft, `${starBox.right} vs ${textLeft}`);
  } else {
    const name = document.querySelector("header button:not([aria-label]) .serif").getBoundingClientRect();
    check("GitHub link is in the header, clear of the name", starBox.width > starBox.height && starBox.left > name.right + 8, `${starBox.left} vs ${name.right}`);
  }

  // --- layout
  check("no horizontal overflow", document.documentElement.scrollWidth <= innerWidth, `${document.documentElement.scrollWidth} vs ${innerWidth}`);

  const failed = results.filter((r) => !r[1]).length;
  console.log(results.map(([n, p, d]) => `${p ? "PASS" : "FAIL"}  ${n}${d ? `  (${d})` : ""}`).join("\n") + `\n\n${results.length - failed} passed, ${failed} failed`);
  return { summary: `${results.length - failed} passed, ${failed} failed @${innerWidth}px`, failures: results.filter((r) => !r[1]).map((r) => `${r[0]} (${r[2]})`) };
})();
