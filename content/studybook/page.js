// Runs a study book's pages (Aptitude, Web & APIs): the simulations, the practice questions and the mock tests.
// The simulations themselves are in core.js, common.js and each book's sims/.
(() => {
  "use strict";
  const APT = window.APT;
  const LINE = 32;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  const button = (cls, text) => { const b = el("button", cls, text); b.type = "button"; return b; };

  // ---------- simulations
  function mount(box) {
    const def = APT.sims[box.dataset.sim];
    if (!def) { box.textContent = `There is no simulation called ${box.dataset.sim}.`; return; }
    const setting = APT.parseSet(box.dataset.set);
    let { v, ctl } = APT.start(def, setting);
    let t = def.play ? 0 : 1, running = false, last = 0;
    box.replaceChildren();

    const head = el("p", "sim-head");
    head.append(el("span", "sim-title", setting.title || def.title || "Try it"));   // a page can give its own title
    const acts = el("span", "sim-acts");
    const play = def.play ? button("sim-play", "play") : null;
    const reset = button("sim-reset", "reset");
    if (play) acts.append(play);
    acts.append(reset);
    head.append(acts);

    const controls = el("div", "sim-ctl");
    const inputs = {};
    for (const [k, c] of Object.entries(ctl)) {
      const row = el("div", "sim-c");
      row.append(el("span", "sim-l", c.label ?? k));
      if (c.pick) {
        const group = el("span", "sim-pick");
        group.setAttribute("role", "group");
        for (const p of c.pick) {
          const b = button("sim-p", String(p));
          b.dataset.k = k;
          b.dataset.p = p;
          group.append(b);
        }
        row.append(group);
        inputs[k] = group;
      } else {
        const r = el("input");
        Object.assign(r, { type: "range", min: c.min, max: c.max, step: c.step ?? 1 });
        r.setAttribute("aria-label", c.label ?? k);
        r.dataset.k = k;
        const out = el("output", "sim-v");
        row.append(r, out);
        inputs[k] = r;
      }
      controls.append(row);
    }
    const pic = el("div", def.html ? "sim-pic sim-html" : "sim-pic");
    // the height in ruled lines can depend on the values, so it is worked out again on every render
    const lines = () => (typeof def.height === "function" ? def.height(v) : def.height || 5) * LINE;
    let H = lines();
    if (!def.html) pic.style.height = H + "px";   // HTML drawings are lines of text and grow with them
    const work = el("div", "sim-work");
    work.setAttribute("aria-live", "polite");
    box.append(head);
    if (controls.children.length) box.append(controls);
    box.append(pic, work);

    function show() {
      for (const [k, c] of Object.entries(ctl)) {
        if (c.pick) for (const b of inputs[k].children) b.setAttribute("aria-pressed", String(b.dataset.p === String(v[k])));
        else {
          inputs[k].value = v[k];
          inputs[k].nextSibling.textContent = APT.fmt(v[k]) + (c.unit ? " " + c.unit : "");
        }
      }
    }
    function render() {
      const W = Math.round(pic.clientWidth);
      if (!W) return;
      try {
        if (!def.html && lines() !== H) pic.style.height = (H = lines()) + "px";
        const drawn = def.draw(v, t, W);
        pic.innerHTML = def.html ? drawn : `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">${drawn}</svg>`;
        work.innerHTML = (def.work ? def.work(v, t) : []).map((l) => `<p>${l}</p>`).join("");
        if (def.html) {   // an HTML drawing may hold a picture of any height: round it up to whole ruled lines
          for (const img of pic.querySelectorAll("svg")) {
            img.style.display = "block";
            const over = img.getBoundingClientRect().height % LINE;
            if (over > 0.5) img.style.marginBottom = LINE - over + "px";
          }
          pic.style.minHeight = "";
          pic.style.minHeight = Math.ceil(pic.getBoundingClientRect().height / LINE - 0.02) * LINE + "px";
        }
      } catch (e) {
        work.innerHTML = `<p class="sim-err">This simulation broke: ${APT.esc(e.message)}</p>`;
      }
      if (play) play.textContent = running ? "pause" : t >= 1 ? "replay" : t > 0 ? "go on" : "play";
    }
    function frame(now) {
      if (!running) return;
      t = Math.min(1, t + (now - last) / 1000 / def.play);
      last = now;
      if (t >= 1) running = false;
      render();
      if (running) requestAnimationFrame(frame);
    }
    function stop() { running = false; }
    play?.addEventListener("click", () => {
      if (running) { stop(); render(); return; }
      if (t >= 1) t = 0;
      running = true;
      last = performance.now();
      render();
      requestAnimationFrame(frame);
    });
    reset.addEventListener("click", () => {
      stop();
      ({ v, ctl } = APT.start(def, setting));
      t = def.play ? 0 : 1;
      show();
      render();
    });
    controls.addEventListener("input", (e) => {
      const k = e.target.dataset.k;
      if (!k) return;
      v[k] = Number(e.target.value);
      if (def.play && !running) t = 0;
      show();
      render();
    });
    controls.addEventListener("click", (e) => {
      const b = e.target.closest(".sim-p");
      if (!b) return;
      const n = Number(b.dataset.p);
      v[b.dataset.k] = b.dataset.p !== "" && !isNaN(n) ? n : b.dataset.p;
      if (def.play && !running) t = 0;
      show();
      render();
    });
    const tap = (e) => {
      const hit = e.target.closest?.("[data-hit]");
      if (!hit || !def.click) return;
      e.preventDefault();
      def.click(v, hit.dataset.hit);
      show();
      render();
    };
    pic.addEventListener("click", tap);
    pic.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") tap(e); });
    show();
    // It draws once it is on screen, and again when its width changes.
    let width = 0;
    new ResizeObserver(() => { if (pic.clientWidth !== width) { width = pic.clientWidth; render(); } }).observe(pic);
    box.redraw = () => { width = pic.clientWidth; render(); };
  }
  for (const box of $$(".sim")) mount(box);
  // A closed interview answer is not laid out, so its simulations draw when it opens.
  document.addEventListener("toggle", (e) => {
    if (e.target.matches?.("details") && e.target.open) for (const box of $$(".sim", e.target)) box.redraw?.();
  }, true);

  // ---------- practice questions: pick an answer, then open the steps one at a time
  const KEY = document.querySelector("main").dataset.store || "studybook:done";
  const done = new Set((() => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } })());
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify([...done])); } catch {} };
  function counts() {
    for (const sec of $$("section.ch")) {
      const out = $(".apt-solved", sec);
      if (!out) continue;
      const n = $$(".aq", sec).filter((q) => done.has(q.id)).length;
      out.textContent = n ? ` · ${n} solved` : "";
    }
  }
  for (const q of $$(".aq")) if (done.has(q.id)) q.classList.add("done");
  counts();

  function answer(q, opt) {
    if (q.classList.contains("solved")) return;
    const said = $(".aq-said", q);
    if (Number(opt.dataset.k) === Number(q.dataset.answer)) {
      opt.classList.add("right");
      q.classList.add("solved", "done");
      const misses = $$(".aq-opt.wrong", q).length;
      said.textContent = misses ? "Right, on another try. Open the steps to see where the first answer went wrong." : "Right. Open the steps to check your method too.";
      for (const o of $$(".aq-opt", q)) o.setAttribute("aria-disabled", "true");
      done.add(q.id);
      save();
      counts();
    } else if (!opt.classList.contains("wrong")) {
      opt.classList.add("wrong");
      said.textContent = "Not this one. Try again, or open the first step for a hint.";
    }
  }
  function steps(q, all) {
    const sol = $(".aq-sol", q), items = $$(".aq-steps>li", sol);
    if (sol.hidden) {
      sol.hidden = false;
      items.forEach((li) => { li.hidden = true; });
    }
    const next = items.find((li) => li.hidden);
    if (all) items.forEach((li) => { li.hidden = false; });
    else if (next) next.hidden = false;
    const left = items.some((li) => li.hidden);
    $(".aq-next", q).textContent = "next step";
    $(".aq-next", q).hidden = !left;
    $(".aq-all", q).hidden = !left;
    sol.classList.toggle("whole", !left);
  }
  function see(q, b) {
    const host = $(".aq-sim", q);
    if (host.firstChild) { host.replaceChildren(); b.textContent = "see it"; return; }
    const box = el("div", "sim");
    box.dataset.sim = b.dataset.sim;
    box.dataset.set = b.dataset.set;
    host.append(box);
    mount(box);
    b.textContent = "hide it";
  }
  document.addEventListener("click", (e) => {
    const t = e.target;
    const q = t.closest?.(".aq");
    if (!q) return;
    if (q.closest(".mock")) { const o = t.closest(".aq-opt"); if (o) mockPick(q, o); return; }
    if (t.closest(".aq-opt")) answer(q, t.closest(".aq-opt"));
    else if (t.closest(".aq-next")) steps(q, false);
    else if (t.closest(".aq-all")) steps(q, true);
    else if (t.closest(".aq-see")) see(q, t.closest(".aq-see"));
  });

  // ---------- mock tests: a timed paper of questions picked at random from the chapters
  const mock = $(".mock");
  let clock = 0, ends = 0, started = 0;
  function mockPick(q, o) {
    if (mock.classList.contains("marked")) return;
    for (const x of $$(".aq-opt", q)) x.classList.toggle("picked", x === o && !x.classList.contains("picked"));
    left();
  }
  function left() {
    const qs = $$(".aq", mock), answered = qs.filter((q) => $(".picked", q)).length;
    $(".mock-left", mock).textContent = `${answered} of ${qs.length} answered`;
  }
  function tick() {
    const s = Math.max(0, Math.round((ends - Date.now()) / 1000));
    $(".mock-time", mock).textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")} left`;
    if (!s) mark();
  }
  function begin(b) {
    const part = b.dataset.part, n = Number(b.dataset.n);
    const pool = $$("section.ch .aq").filter((q) => !q.closest(".mock") && (!part || q.closest("section.ch").dataset.part === part));
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    const qs = $(".mock-qs", mock);
    qs.replaceChildren();
    pool.slice(0, n).forEach((src, i) => {
      const q = src.cloneNode(true);
      q.removeAttribute("id");
      q.dataset.from = src.id;
      q.classList.remove("solved", "done");
      $(".aq-n", q).textContent = i + 1;
      for (const x of $$(".aq-acts,.aq-sim,.aq-said", q)) x.remove();
      for (const o of $$(".aq-opt", q)) { o.className = "aq-opt"; o.removeAttribute("aria-disabled"); }
      const sol = $(".aq-sol", q);
      sol.hidden = true;
      sol.classList.add("whole");
      for (const li of $$("li", sol)) li.hidden = false;
      const from = el("a", "mock-from", "practise it in its chapter");
      from.href = "#" + src.id;
      sol.append(from);
      qs.append(q);
    });
    mock.hidden = false;
    mock.classList.remove("marked");
    $(".mock-score", mock).textContent = "";
    $(".mock-end", mock).hidden = false;
    $(".mock-name", mock).textContent = b.textContent;
    started = Date.now();
    ends = started + Number(b.dataset.min) * 60000;
    clearInterval(clock);
    clock = setInterval(tick, 1000);
    tick();
    left();
    mock.scrollIntoView({ block: "start" });
  }
  function mark() {
    clearInterval(clock);
    if (mock.classList.contains("marked")) return;
    mock.classList.add("marked");
    let right = 0;
    const qs = $$(".aq", mock);
    for (const q of qs) {
      const k = Number(q.dataset.answer), opts = $$(".aq-opt", q), picked = opts.findIndex((o) => o.classList.contains("picked"));
      opts[k].classList.add("right");
      if (picked === k) right++;
      else if (picked >= 0) opts[picked].classList.add("wrong");
      $(".aq-sol", q).hidden = false;
    }
    const used = Math.round((Math.min(Date.now(), ends) - started) / 1000);
    $(".mock-score", mock).textContent = `${right} of ${qs.length} right (${Math.round((100 * right) / qs.length)}%) in ${Math.floor(used / 60)} min ${used % 60} s. The working is under each question.`;
    $(".mock-time", mock).textContent = "time's up or handed in";
    $(".mock-end", mock).hidden = true;
    $(".mock-score", mock).scrollIntoView({ block: "center" });
  }
  if (mock) {
    for (const b of $$(".mock-go")) b.addEventListener("click", () => begin(b));
    $(".mock-end", mock).addEventListener("click", mark);
  }
})();
