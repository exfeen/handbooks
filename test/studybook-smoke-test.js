// Smoke test for the study books: docs/aptitude.html and docs/web-apis.html.
//
// How to run:
//   1. python3 -m http.server 8000      (from the repo root)
//   2. open http://localhost:8000/docs/aptitude.html (or web-apis.html)
//   3. paste this whole file into the browser console
//
// Opens every chapter (layout, ruled lines, every simulation drawn), answers questions,
// opens their steps and simulations, moves sliders, plays an animation, sits a mock test,
// and searches. Saved progress is put back as it was at the end.

(async () => {
  await document.fonts.ready;
  const results = [];
  const check = (name, cond, detail = "") => results.push([name, !!cond, String(detail)]);
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const open = async (id) => { location.hash = id; await sleep(60); await frame(); };
  const shown = () => $$(".page,.ch").filter((e) => getComputedStyle(e).display !== "none");
  const screenWidth = document.documentElement.clientWidth, fits = () => document.documentElement.scrollWidth <= screenWidth;
  const main = $("main"), box = (e) => e.getBoundingClientRect();
  const KEY = main.dataset.store, saved = localStorage.getItem(KEY);
  const sections = $$("section.ch");
  const chapters = sections.filter((s) => s.id !== "mocks");

  // --- start page and contents
  await open("");
  check("starts on the start page", shown().length === 1 && shown()[0].id === "home");
  check("start page lists every chapter", $$("#contents .row").length === sections.length, `${$$("#contents .row").length} of ${sections.length}`);
  const parts = [...new Set(sections.map((s) => s.dataset.part))];
  check("every part and the mocks are in the contents", parts.length >= 2 && parts.every((p) => $$(".nav-part").some((e) => e.textContent === p)), parts);
  const qs = $$("section.ch .aq");
  check("every chapter has at least 8 practice questions", chapters.every((c) => $$(".aq", c).length >= 8), chapters.filter((c) => $$(".aq", c).length < 8).map((c) => c.id));
  check("every chapter has a simulation", chapters.every((c) => $(".sim", c)), chapters.filter((c) => !$(".sim", c)).map((c) => c.id));
  check("every question has 2 to 5 options and a valid answer", qs.every((q) => { const n = $$(".aq-opt", q).length; return n >= 2 && n <= 5 && +q.dataset.answer < n; }));
  check("the start page counts the questions", $(".meta-row").textContent.includes(`${qs.length.toLocaleString("en")} practice questions`), $(".meta-row").textContent);

  // --- every chapter: one at a time, inside the screen, on the lines, every simulation drawn
  const wide = [], off = [], blank = [], broken = [];
  for (const sec of sections) {
    await open(sec.id);
    if (shown()[0] !== sec) broken.push(sec.id + " not shown");
    await frame();
    if (!fits()) { await sleep(150); if (!fits()) wide.push(sec.id); }
    const top = box(main).top;
    for (const e of sec.children) {
      const r = box(e);
      if (!r.height) continue;
      const lift = parseFloat(getComputedStyle(e).top) || 0;
      const at = (r.top - top - lift) % 32, rest = Math.min(at, 32 - at);
      if (rest > 1.5) { off.push(`${sec.id} ${e.tagName}.${e.className} +${at.toFixed(1)}`); break; }
    }
    // simulations inside interview answers draw when the answer opens: open them all for the checks
    const closed = $$("details:not([open])", sec).filter((d) => $(".sim", d));
    for (const d of closed) d.open = true;
    if (closed.length) await sleep(200);
    for (const s of $$(".sim", sec)) {
      const pic = $(".sim-pic", s);
      if (!pic || !(pic.querySelector("svg *") || pic.querySelector("p,span"))) blank.push(`${sec.id} ${s.dataset.sim}`);
      if ($(".sim-err", s) || /NaN|undefined|Infinity/.test(s.textContent)) broken.push(`${sec.id} ${s.dataset.sim}: ${s.textContent.slice(0, 80)}`);
      if (box(s).height % 32 > 1 && 32 - (box(s).height % 32) > 1) off.push(`${sec.id} sim ${s.dataset.sim} is ${box(s).height}px tall`);
      const edge = pic && Math.max(...[...pic.querySelectorAll("*")].map((e) => box(e).right));
      if (pic && edge > box(pic).right + 2) wide.push(`${sec.id} sim ${s.dataset.sim} drawing is wider than its box`);
    }
    for (const d of closed) d.open = false;
  }
  check("no chapter is wider than the screen", !wide.length, wide.slice(0, 8));
  check("every block sits on the ruled lines", !off.length, `${off.length} off: ${off.slice(0, 6).join(" | ")}`);
  check("every simulation is drawn", !blank.length, blank.slice(0, 8));
  check("no simulation shows an error", !broken.length, broken.slice(0, 5));

  // --- a question: wrong, then right, then the steps one at a time, then its simulation
  const q = qs.find((x) => $(".aq-see", x) && $$(".aq-steps>li", x).length >= 2) || qs[0];
  await open(q.id);
  q.classList.remove("solved", "done");
  const opts = $$(".aq-opt", q), right = +q.dataset.answer, wrong = opts.findIndex((_, i) => i !== right);
  opts[wrong].click();
  check("a wrong answer is crossed out", opts[wrong].classList.contains("wrong") && !q.classList.contains("solved") && $(".aq-said", q).textContent.length > 5);
  check("the steps stay closed until asked for", $(".aq-sol", q).hidden);
  $(".aq-next", q).click();
  const items = $$(".aq-steps>li", q);
  check("first step opens one step only", items.filter((li) => !li.hidden).length === 1, items.filter((li) => !li.hidden).length);
  $(".aq-next", q).click();
  check("next step opens one more", items.filter((li) => !li.hidden).length === Math.min(2, items.length));
  $(".aq-all", q).click();
  check("whole solution opens every step", items.every((li) => !li.hidden) && $(".aq-next", q).hidden);
  opts[right].click();
  check("the right answer is marked and the question counts as solved", opts[right].classList.contains("right") && q.classList.contains("done") && JSON.parse(localStorage.getItem(KEY)).includes(q.id));
  check("the chapter shows how many are solved", /solved/.test($(".apt-solved", q.closest("section")).textContent));
  const see = $(".aq-see", q);
  if (see) {
    see.click(); await frame(); await sleep(50);
    const s = $(".aq-sim .sim", q);
    check("see it opens the question's simulation", s && $(".sim-pic", s).innerHTML.length > 50, see.dataset.sim);
    see.click();
    check("and hides it again", !$(".aq-sim .sim", q));
  }
  const lineTop = box(q).top - box(main).top;
  check("an opened question still sits on the lines", Math.min(lineTop % 32, 32 - (lineTop % 32)) < 1.5 && box(q).height % 32 < 1.5, `${lineTop} ${box(q).height}`);

  // --- a simulation: a slider redraws it, reset puts it back, play runs
  const sim = $$(".sim").find((s) => $("input[type=range]", s) && $(".sim-play", s));
  await open(sim.closest("section").id);
  await frame();
  const before = $(".sim-pic", sim).innerHTML, work = $(".sim-work", sim).textContent, range = $("input[type=range]", sim);
  range.value = range.max; range.dispatchEvent(new Event("input", { bubbles: true })); await frame();
  check("moving a slider redraws the drawing and the working", $(".sim-pic", sim).innerHTML !== before && $(".sim-work", sim).textContent !== work);
  check("the slider's value is shown", $(".sim-v", sim).textContent.trim().length > 0);
  $(".sim-reset", sim).click(); await frame();
  check("reset puts the starting values back", $(".sim-work", sim).textContent === work);
  $(".sim-play", sim).click();
  const playing = $(".sim-play", sim).textContent;
  for (let i = 0; i < 30 && $(".sim-pic", sim).innerHTML === before; i++) await sleep(100);   // a background tab draws slowly
  check("play runs the animation", playing === "pause" && $(".sim-pic", sim).innerHTML !== before, playing);
  $(".sim-play", sim).click();
  const pick = $$(".sim").find((s) => $(".sim-p", s));
  if (pick) {
    await open(pick.closest("section").id); await frame();
    const p = $$(".sim-p", pick).find((b) => b.getAttribute("aria-pressed") === "false"), was = $(".sim-work", pick).textContent;
    p.click(); await frame();
    check("a choice button switches the simulation", p.getAttribute("aria-pressed") === "true" && $(".sim-work", pick).textContent !== was);
  }

  // --- a mock test
  await open("mocks");
  const go = $$(".mock-go")[0], mock = $(".mock");
  go.click(); await frame();
  const paper = $$(".mock-qs .aq");
  check("a mock paper has the questions it promises", paper.length === Math.min(+go.dataset.n, $$(`section.ch[data-part="${go.dataset.part}"] .aq`).length), paper.length);
  check("its questions are all from its part", paper.every((x) => document.getElementById(x.dataset.from)?.closest("section").dataset.part === go.dataset.part));
  check("no two questions on the page share an id", new Set($$("[id]").map((e) => e.id)).size === $$("[id]").length);
  check("the paper hides the working and the buttons", paper.every((x) => $(".aq-sol", x).hidden && !$(".aq-acts", x)));
  check("the timer runs", /\d+:\d\d left/.test($(".mock-time").textContent), $(".mock-time").textContent);
  paper.forEach((x, i) => $$(".aq-opt", x)[i % 2].click());
  check("answers are picked, not marked", paper.every((x) => $(".picked", x) && !$(".right,.wrong", x)) && /answered/.test($(".mock-left").textContent));
  $(".mock-end").click(); await frame();
  const expected = paper.filter((x, i) => i % 2 === +x.dataset.answer).length;
  check("handing in marks the paper", $(".mock-score").textContent.startsWith(`${expected} of ${paper.length} right`), $(".mock-score").textContent);
  check("every question shows its answer and working after marking", paper.every((x) => $(".aq-opt.right", x) && !$(".aq-sol", x).hidden && $(".mock-from", x)));

  // --- interview questions open to their model answer, still on the lines
  const iq = $("section.ch details.qa");
  if (iq) {
    await open(iq.id);
    check("an interview question opens from its link", iq.open && $(".qa-a", iq).textContent.length > 150);
    const t = box(iq).top - box(main).top;
    check("an open interview question sits on the lines", Math.min(t % 32, 32 - (t % 32)) < 1.5 && Math.min(box(iq).height % 32, 32 - (box(iq).height % 32)) < 1.5, `${t} ${box(iq).height}`);
    iq.open = false;
  }

  // --- search
  const find = $("#find"), word = chapters[2].dataset.title.split(/\W+/).find((w) => w.length > 4) || chapters[2].dataset.title;
  find.value = word.toLowerCase(); find.dispatchEvent(new Event("input")); await sleep(50);
  check("search finds a topic", $$("#results .hit").length > 0, word);
  find.value = ""; find.dispatchEvent(new Event("input"));

  // --- links inside the book go somewhere
  const dead = $$('a[href^="#"]').map((a) => a.getAttribute("href").slice(1)).filter((id) => id && !document.getElementById(id));
  check("no dead links", !dead.length, dead.slice(0, 5));

  // put saved progress back as it was
  if (saved == null) localStorage.removeItem(KEY); else localStorage.setItem(KEY, saved);
  await open("");
  const failed = results.filter((r) => !r[1]).length;
  console.log(results.map(([n, p, d]) => `${p ? "PASS" : "FAIL"}  ${n}${d ? `  (${d})` : ""}`).join("\n") + `\n\n${results.length - failed} passed, ${failed} failed`);
  return { summary: `${document.title}: ${results.length - failed} passed, ${failed} failed @${screenWidth}px`, failures: results.filter((r) => !r[1]).map((r) => `${r[0]} (${r[2]})`) };
})();
