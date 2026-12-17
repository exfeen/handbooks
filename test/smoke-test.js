// Smoke test for the landing page (index.html).
//
// How to run:
//   1. python3 -m http.server 8000      (from the repo root)
//   2. open http://localhost:8000/index.html
//   3. paste this whole file into the browser console
//
// It exercises search, filters, clear/reset, the "/" shortcut, links and
// layout, then prints one PASS/FAIL line per check.

(async () => {
  await document.fonts.ready;   // line alignment depends on the handwriting font
  const results = [];
  const check = (name, cond, detail = "") => results.push([name, !!cond, String(detail)]);
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const tick = () => new Promise((r) => setTimeout(r, 30));

  const input = $("#searchInput");
  const status = $("#statusCounter");
  const empty = $("#emptyState");
  const clear = $("#clearSearchBtn");
  const reset = $("#resetFiltersBtn");
  const cards = $$(".handbook-card");
  const total = cards.length;

  const visible = () => cards.filter((c) => !c.classList.contains("hidden")).length;
  const shown = (el) => el && !el.classList.contains("hidden") && el.offsetParent !== null;
  const type = async (v) => { input.value = v; input.dispatchEvent(new Event("input", { bubbles: true })); await tick(); };
  const filter = async (f) => { $(`.filter-btn[data-filter="${f}"]`).click(); await tick(); };
  const countFor = (f) => f === "all" ? total : cards.filter((c) => c.dataset.category === f).length;
  const notCovered = (el) => {
    el.scrollIntoView({ block: "center", behavior: "instant" });   // the page scrolls smoothly; don't measure mid-animation
    const r = el.getBoundingClientRect();
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return hit && el.contains(hit);
  };

  check("required elements present", input && status && empty && clear && reset && $("#handbooksGrid"));
  check("has handbook cards", total > 0, total);
  check("initial status", status.textContent.trim() === `Showing ${total} of ${total} handbooks`, status.textContent);
  check("empty state hidden", !shown(empty));
  check("clear button hidden", !shown(clear));

  await type("python");
  check("search narrows the list", visible() >= 1 && visible() < total, status.textContent);
  check("clear button shown while searching", shown(clear));
  clear.click(); await tick();
  check("clear resets search and focuses input", input.value === "" && visible() === total && document.activeElement === input);

  await type("zzzz-no-match");
  check("no match shows empty state", visible() === 0 && shown(empty), status.textContent);
  check("reset button visible", shown(reset));
  reset.click(); await tick();
  check("reset restores everything", visible() === total && input.value === "" && $('.filter-btn[data-filter="all"]').classList.contains("active"));

  for (const btn of $$(".filter-btn")) {
    const f = btn.dataset.filter;
    await filter(f);
    const active = $$(".filter-btn.active").map((b) => b.dataset.filter);
    check(`filter "${f}"`, visible() === countFor(f) && active.length === 1 && active[0] === f, `${visible()} shown`);
    const label = btn.querySelector(".filter-count");
    if (label) check(`filter "${f}" count label`, label.textContent.replace(/\D/g, "") === String(countFor(f)), label.textContent);
  }
  reset.click(); await tick();

  // --- categories: one per book, one row of filters, card labels link to their category
  const kinds = $$(".filter-btn").map((b) => b.dataset.filter).filter((f) => f !== "all");
  check("every book is in exactly one category", cards.every((c) => kinds.includes(c.dataset.category)), cards.map((c) => c.dataset.category).join(" | "));
  check("category counts add up to the total", kinds.reduce((n, f) => n + countFor(f), 0) === total);
  const row = $(".category-filters"), btns = $$(".filter-btn");
  check("filters in one row", new Set(btns.map((b) => Math.round(b.getBoundingClientRect().top))).size === 1 && row.getBoundingClientRect().height <= 33, row.getBoundingClientRect().height);
  check("the row scrolls when it is too wide", row.scrollWidth <= row.clientWidth || getComputedStyle(row).overflowX === "auto", `${row.scrollWidth} vs ${row.clientWidth}`);
  const fbox = $(".filter-box"), arrowShown = (side) => getComputedStyle($(`.filter-more-${side}`)).display !== "none";
  if (row.scrollWidth > row.clientWidth + 2) {
    // Smooth scrolls take their time (longer still in a background tab): wait for the row to settle.
    const settle = async () => { for (let last = -1, n = 0; n < 60 && row.scrollLeft !== last; n++) { last = row.scrollLeft; await new Promise((r) => setTimeout(r, 100)); } };
    await settle();
    row.scrollLeft = 0; row.dispatchEvent(new Event("scroll")); await tick();
    check("an arrow shows there is more to the right", arrowShown("right") && !arrowShown("left") && getComputedStyle(row).maskImage !== "none");
    $(".filter-more-right").click();
    for (let n = 0; n < 30 && row.scrollLeft === 0; n++) await new Promise((r) => setTimeout(r, 100));
    await settle();
    check("the arrow scrolls the row", row.scrollLeft > 0, row.scrollLeft);
    row.scrollLeft = 1e5; row.dispatchEvent(new Event("scroll")); await tick();
    check("at the end only the left arrow shows", arrowShown("left") && !arrowShown("right"));
    row.scrollLeft = 0; row.dispatchEvent(new Event("scroll")); await tick();
  } else {
    check("no arrows when everything fits", !arrowShown("left") && !arrowShown("right") && !fbox.className.includes("more"));
  }
  const badge = cards.at(-1).querySelector(".card-badge");
  check("card label names its category", badge.textContent.trim() === $(`.filter-btn[data-filter="${badge.dataset.filter}"]`).firstChild.textContent.trim(), badge.textContent);
  badge.click(); await tick();
  check("card label picks its category", visible() === countFor(badge.dataset.filter) && $(".filter-btn.active").dataset.filter === badge.dataset.filter && location.hash === "#" + badge.dataset.filter, location.hash);
  const chosen = $(".filter-btn.active").getBoundingClientRect(), box = row.getBoundingClientRect();
  check("the chosen filter is in view in its row", chosen.left >= box.left - 1 && chosen.right <= box.right + 1, `${chosen.left}-${chosen.right} in ${box.left}-${box.right}`);
  reset.click(); await tick();
  check("All clears the address", !location.hash, location.hash);

  input.blur();
  window.dispatchEvent(new KeyboardEvent("keydown", { key: "/", bubbles: true }));
  await tick();
  check("'/' focuses search", document.activeElement === input);
  input.blur();

  const reads = cards.map((c) => c.querySelector('a[href*="github.io/handbooks/docs/"]'));
  const sources = cards.map((c) => c.querySelector('a[href*="/blob/main/docs/"]'));
  check("every card has a Read link", reads.every(Boolean));
  check("every card has a Source link opening in a new tab", sources.every((a) => a && a.target === "_blank"));
  check("Read link is clickable", notCovered(reads[0]));
  const titles = cards.map((c) => c.querySelector(".card-title a"));
  check("every card title links to its handbook", titles.every((a, i) => a && reads[i] && a.href === reads[i].href));
  check("card title link is clickable", notCovered(titles[0]));
  check("no 'standalone HTML' in the header", !/standalone HTML/i.test($(".hero-meta").textContent));
  check("search input is clickable", notCovered(input));
  check("GitHub link in header", !!$('header a[href*="github.com/"]'));
  check("footer links", ["LICENSE", "CODE_OF_CONDUCT.md"].every((s) => $$("footer a").some((a) => a.href.includes(s))));
  check("exactly one h1", $$("h1").length === 1, $$("h1").length);
  check("no horizontal overflow", document.documentElement.scrollWidth <= window.innerWidth,
    `${document.documentElement.scrollWidth} vs ${window.innerWidth}`);

  // Every line of text should sit on a ruled line (same baseline offset inside each 32px line).
  const top = document.body.getBoundingClientRect().top;
  const baseline = (el) => {
    const m = document.createElement("span");
    m.style.cssText = "display:inline-block;width:0;height:0;vertical-align:baseline";
    el.appendChild(m);
    const y = (((m.getBoundingClientRect().top - top) % 32) + 32) % 32;
    m.remove();
    return Math.round(y * 2) / 2;
  };
  const textEls = $$(".hero-meta, .hero-description, .filter-btn, .status-counter, .card-badge, .card-title, .card-description, .card-read-link, .card-source-link, .footer-credits, .footer-links a");
  const offsets = [...new Set(textEls.map(baseline))];
  check("text sits on the ruled lines", offsets.length === 1, offsets.join(", "));

  window.scrollTo({ top: 0, behavior: "instant" });
  const failed = results.filter((r) => !r[1]).length;
  const report = results.map(([n, p, d]) => `${p ? "PASS" : "FAIL"}  ${n}${d ? `  (${d})` : ""}`).join("\n");
  console.log(`${report}\n\n${results.length - failed} passed, ${failed} failed`);
  return `${results.length - failed} passed, ${failed} failed`;
})();
