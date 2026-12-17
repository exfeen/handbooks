// Time and Work: a job as a bar of units, people leaving or joining part way, and men × days.
(() => {
  const { svg, fmt, mixed, gcd } = APT;
  const lcm = (a, b) => (a / gcd(a, b)) * b;
  const COL = { A: ["s-blue", "f-blue", "t-blue"], B: ["s-green", "f-green", "t-green"], C: ["s-orange", "f-orange", "t-orange"] };

  // whole-number ratio of a few amounts: 3 : 1.5 -> 2 : 1
  function share(xs) {
    for (let m = 1; m <= 120; m++) if (xs.every((x) => Math.abs(x * m - Math.round(x * m)) < 1e-6)) return APT.ratio(...xs.map((x) => Math.round(x * m)));
    return xs.map((x) => fmt(x)).join(" : ");
  }

  // A schedule is a list of pieces {n, r, t0, t1}: worker n does r units a day from day t0 to day t1.
  const doneBy = (pieces, tau) => pieces.reduce((s, p) => s + p.r * Math.max(0, Math.min(tau, p.t1) - p.t0), 0);
  const length = (pieces) => Math.max(...pieces.map((p) => p.t1));
  // the bar, cut into each day's share for each worker, in order
  function segments(pieces) {
    const segs = [], T = length(pieces);
    for (let d = 0; d < T - 1e-9; d++) {
      for (const p of pieces) {
        const len = p.r * Math.max(0, Math.min(d + 1, p.t1) - Math.max(d, p.t0));
        if (len > 1e-9) segs.push({ n: p.n, len });
      }
    }
    return segs;
  }
  function bar(pieces, L, done, x0, x1, y, h) {
    const k = (x1 - x0) / L;
    let out = svg.rect(x0, y, x1 - x0, h, "s-ink", "f-paper"), at = 0;
    for (const s of segments(pieces)) {
      if (at >= done - 1e-9) break;
      const len = Math.min(s.len, done - at);
      if (len * k > 0.8) out += svg.rect(x0 + at * k, y, len * k, h, COL[s.n][0], COL[s.n][1]);
      at += s.len;
    }
    return out;
  }
  const dayText = (x) => (Number.isInteger(Math.round(x * 1e6) / 1e6) ? fmt(x) : mixed(x));
  // the clock while the animation runs: 7.9 days, and the exact answer at the end
  const nowText = (now, t, T) => (t >= 1 ? dayText(T) : fmt(now, 1));

  // ---------- working together or on alternate days
  function team(v) {
    const who = [["A", v.a], ["B", v.b]].concat(v.c > 0 ? [["C", v.c]] : []);
    const L = who.reduce((m, [, d]) => lcm(m, d), 1);
    const rates = who.map(([n, d]) => ({ n, d, r: L / d }));
    const pieces = [];
    if (v.mode === "alternate") {
      let left = L;
      for (let i = 0; left > 1e-9; i++) {
        const w = rates[i % rates.length], f = Math.min(1, left / w.r);
        pieces.push({ n: w.n, r: w.r, t0: i, t1: i + f });
        left -= w.r * f;
      }
    } else {
      const T = L / rates.reduce((s, w) => s + w.r, 0);
      for (const w of rates) pieces.push({ n: w.n, r: w.r, t0: 0, t1: T });
    }
    return { L, rates, pieces, T: length(pieces) };
  }

  APT.sim("q04-team", {
    title: "the job as a bar of units: each day every worker adds a share",
    controls: {
      a: { label: "A alone", min: 2, max: 30, step: 1, v: 12, unit: "days" },
      b: { label: "B alone", min: 2, max: 30, step: 1, v: 24, unit: "days" },
      c: { label: "C alone (0: no C)", min: 0, max: 30, step: 1, v: 0, unit: "days" },
      mode: { label: "they work", pick: ["together", "alternate"], v: "together" },
    },
    height: 5,
    play: 5,
    draw(v, t, W) {
      const { L, rates, pieces, T } = team(v), x0 = 16, x1 = W - 16, now = t * T, done = doneBy(pieces, now);
      let out = svg.text(x0, 20, `the job = ${fmt(L)} units; a tick ends each day`, "t-grey t-small");
      out += bar(pieces, L, done, x0, x1, 30, 30);
      // where each day ends on the bar
      const spacing = (x1 - x0) / T, every = Math.max(1, Math.ceil(30 / spacing));
      let shown = -99;
      for (let d = 1; d <= Math.ceil(T - 1e-9); d++) {
        const x = x0 + (doneBy(pieces, Math.min(d, T)) / L) * (x1 - x0);
        out += svg.line(x, 60, x, 68, "s-grey");
        if ((d % every === 0 || d === 1) && x - shown >= 24) { out += svg.text(x, 84, String(d), "t-grey t-small", "middle"); shown = x; }
      }
      const col = (W - 2 * x0) / rates.length;
      rates.forEach((w, i) => {
        const x = x0 + i * col;
        out += svg.rect(x, 104, 14, 14, COL[w.n][0], COL[w.n][1]) + svg.text(x + 20, 116, `${w.n}: ${fmt(w.r)} a day`, COL[w.n][2] + " t-small");
      });
      out += svg.text(x0, 148, `after ${nowText(now, t, T)} days: ${fmt(done, 1)} of ${fmt(L)} units done`, "t-ink t-small");
      return out;
    },
    work(v) {
      const { L, rates, pieces, T } = team(v), names = rates.map((w) => w.n).join(", ");
      const sum = rates.reduce((s, w) => s + w.r, 0);
      const lines = [`the job = LCM of ${rates.map((w) => w.d).join(", ")} = ${fmt(L)} units. In a day ` + rates.map((w) => `${w.n} does ${fmt(L)} ÷ ${w.d} = ${fmt(w.r)}`).join(", ")];
      if (v.mode === "alternate") {
        const full = Math.ceil(T - 1e-9) - 1, left = L - doneBy(pieces, full), last = pieces[pieces.length - 1];
        lines.push(`taking turns (${names}, ${names.split(", ")[0]}, ...), ${full} full days do ${fmt(L - left)} units. ${last.n} does the last ${fmt(left)} in ${left / last.r > 1 - 1e-9 ? "one whole day" : mixed(left / last.r) + " of a day"}: <b>${dayText(T)} days</b>`);
      } else {
        lines.push(`together they do ${rates.map((w) => fmt(w.r)).join(" + ")} = ${fmt(sum)} units a day, so the job takes ${fmt(L)} ÷ ${fmt(sum)} = <b>${dayText(T)} days</b>`);
      }
      const did = rates.map((w) => pieces.filter((p) => p.n === w.n).reduce((s, p) => s + p.r * (p.t1 - p.t0), 0));
      lines.push(`work done: ${rates.map((w, i) => `${w.n} ${fmt(did[i])}`).join(", ")} units, so pay by work done splits ${names.replace(/, /g, " : ")} = ${share(did)}`);
      return lines;
    },
  });

  // ---------- someone leaves or joins part way
  function story(v) {
    const L = lcm(v.a, v.b), pa = L / v.a, pb = L / v.b, both = pa + pb, k = v.k;
    let pieces, T, note = "";
    if (v.mode === "B-joins") {
      if (k * pa >= L) { T = v.a; pieces = [{ n: "A", r: pa, t0: 0, t1: T }]; note = "early"; }
      else { T = k + (L - k * pa) / both; pieces = [{ n: "A", r: pa, t0: 0, t1: T }, { n: "B", r: pb, t0: k, t1: T }]; }
    } else if (v.mode === "A-quits-early") {
      if (k >= v.b) { T = v.b; pieces = [{ n: "B", r: pb, t0: 0, t1: T }]; note = "never"; }
      else { T = (L + k * pa) / both; pieces = [{ n: "A", r: pa, t0: 0, t1: T - k }, { n: "B", r: pb, t0: 0, t1: T }]; }
    } else {
      if (k * both >= L) { T = L / both; pieces = [{ n: "A", r: pa, t0: 0, t1: T }, { n: "B", r: pb, t0: 0, t1: T }]; note = "early"; }
      else { T = k + (L - k * both) / pb; pieces = [{ n: "A", r: pa, t0: 0, t1: k }, { n: "B", r: pb, t0: 0, t1: T }]; }
    }
    return { L, pa, pb, both, k, pieces, T, note };
  }

  APT.sim("q04-leave", {
    title: "someone leaves or joins part way: add up the work, day by day",
    controls: {
      a: { label: "A alone", min: 2, max: 30, step: 1, v: 20, unit: "days" },
      b: { label: "B alone", min: 2, max: 30, step: 1, v: 30, unit: "days" },
      k: { label: "k", min: 1, max: 12, step: 1, v: 6, unit: "days" },
      mode: { label: "story", pick: ["A-leaves", "B-joins", "A-quits-early"], v: "A-leaves" },
    },
    height: 6,
    play: 5,
    draw(v, t, W) {
      const s = story(v), x0 = 30, x1 = W - 16, now = t * s.T, done = doneBy(s.pieces, now);
      let out = svg.text(16, 16, `the job: ${fmt(s.L)} units`, "t-grey t-small") + bar(s.pieces, s.L, done, 16, x1, 24, 26);
      out += svg.text(16, 74, "who works on which days", "t-grey t-small");
      const k = (x1 - x0) / Math.ceil(s.T - 1e-9);
      ["A", "B"].forEach((n, i) => {
        const y = 84 + i * 24;
        out += svg.text(16, y + 12, n, COL[n][2] + " t-small", "middle");
        for (const p of s.pieces.filter((p) => p.n === n)) {
          const end = Math.min(p.t1, Math.max(p.t0, now));
          out += svg.rect(x0 + p.t0 * k, y, (p.t1 - p.t0) * k, 14, "s-grey");
          if (end > p.t0) out += svg.rect(x0 + p.t0 * k, y, (end - p.t0) * k, 14, COL[n][0], COL[n][1]);
        }
      });
      const days = Math.ceil(s.T - 1e-9), every = Math.max(1, Math.ceil(28 / k));
      out += svg.line(x0, 134, x1, 134, "s-grey");
      for (let d = 0; d <= days; d += every) out += svg.line(x0 + d * k, 130, x0 + d * k, 138, "s-grey") + svg.text(x0 + d * k, 154, String(d), "t-grey t-small", "middle");
      out += svg.line(x0 + now * k, 80, x0 + now * k, 138, "s-red");
      out += svg.text(16, 182, `after ${nowText(now, t, s.T)} days: ${fmt(done, 1)} of ${fmt(s.L)} units done`, "t-ink t-small");
      return out;
    },
    work(v) {
      const s = story(v), k = s.k, T = dayText(s.T);
      const rates = `the job = LCM of ${v.a} and ${v.b} = ${fmt(s.L)} units: A does ${fmt(s.pa)} a day, B does ${fmt(s.pb)}, both ${fmt(s.both)}`;
      if (v.mode === "B-joins") {
        if (s.note) return [`A works alone for ${k} days, then B joins`, rates, `A alone finishes in ${v.a} days, before B ever comes: <b>${T} days</b>`];
        const first = k * s.pa, left = s.L - first;
        return [`A works alone for ${k} days, then B joins and they finish together`, rates + `. A's ${k} days: ${k} × ${fmt(s.pa)} = ${fmt(first)} units`,
          `the other ${fmt(left)} units at ${fmt(s.both)} a day take ${mixed(left / s.both)} days, so in all ${k} + ${mixed(left / s.both)} = <b>${T} days</b>`];
      }
      if (v.mode === "A-quits-early") {
        if (s.note) return [`A leaves ${k} days before the end, so B works the last ${k} days alone`, rates, `but B alone needs only ${v.b} days, so A could not leave ${k} days before the end: set k below ${v.b}`];
        return [`A leaves ${k} days before the end: if the job takes T days, B works all T days and A works T - ${k}`, rates,
          `${fmt(s.pa)}(T - ${k}) + ${fmt(s.pb)}T = ${fmt(s.L)}, so ${fmt(s.both)}T = ${fmt(s.L)} + ${fmt(k * s.pa)} and T = ${fmt(s.L + k * s.pa)} ÷ ${fmt(s.both)} = <b>${T} days</b>`];
      }
      if (s.note) return [`A and B work together for ${k} days, then A leaves`, rates, `together they finish in ${fmt(s.L)} ÷ ${fmt(s.both)} = ${T} days, before A leaves: <b>${T} days</b>`];
      const first = k * s.both, left = s.L - first;
      return [`A and B work together for ${k} days, then A leaves and B finishes alone`, rates + `. The first ${k} days: ${k} × ${fmt(s.both)} = ${fmt(first)} units`,
        `B does the other ${fmt(left)} units at ${fmt(s.pb)} a day: ${mixed(left / s.pb)} days, so in all ${k} + ${mixed(left / s.pb)} = <b>${T} days</b>`];
    },
  });

  // ---------- men × days: the amount of work is the area
  APT.sim("q04-grid", {
    title: "men × days = man-days: the same job is the same area",
    controls: {
      m1: { label: "first team", min: 1, max: 30, step: 1, v: 12, unit: "men" },
      d1: { label: "takes", min: 1, max: 30, step: 1, v: 15, unit: "days" },
      m2: { label: "second team", min: 1, max: 30, step: 1, v: 20, unit: "men" },
      job: { label: "second job", min: 0.5, max: 3, step: 0.5, v: 1, unit: "× the first" },
    },
    height: 6,
    draw(v, t, W) {
      const d2 = (v.m1 * v.d1 * v.job) / v.m2, x0 = 70, maxD = Math.max(v.d1, d2), maxM = Math.max(v.m1, v.m2);
      const cw = Math.min(24, (W - x0 - 16) / maxD), ch = Math.min(14, 62 / maxM);   // one cell: one man for one day
      const men = (m) => `${m} ${m === 1 ? "man" : "men"}`;
      const grid = (m, d, y, cls, fill) => {
        let out = svg.rect(x0, y, d * cw, m * ch, cls, fill);
        if (cw >= 6 && ch >= 5) {
          for (let i = 1; i < m; i++) out += svg.line(x0, y + i * ch, x0 + d * cw, y + i * ch, "s-grey");
          for (let j = 1; j < d; j++) out += svg.line(x0 + j * cw, y, x0 + j * cw, y + m * ch, "s-grey");
        }
        return out + svg.text(x0 - 8, y + (m * ch) / 2 + 5, men(m), "t-small t-grey", "end");
      };
      let out = svg.text(x0, 16, `${men(v.m1)} × ${v.d1} days = ${fmt(v.m1 * v.d1)} man-days`, "t-blue t-small") + grid(v.m1, v.d1, 24, "s-blue", "f-blue");
      out += svg.text(x0, 112, `${men(v.m2)} × ${mixed(d2)} days = ${fmt(v.m1 * v.d1 * v.job)} man-days`, "t-green t-small") + grid(v.m2, d2, 120, "s-green", "f-green");
      return out;
    },
    work(v) {
      const md = v.m1 * v.d1, md2 = md * v.job, d2 = md2 / v.m2;
      return [
        `one man working one day is one man-day. The first job needs ${v.m1} × ${v.d1} = ${fmt(md)} man-days`,
        v.job === 1 ? `the second job is the same job, so it needs the same ${fmt(md)} man-days` : `the second job is ${fmt(v.job)} times as big: ${fmt(md)} × ${fmt(v.job)} = ${fmt(md2)} man-days`,
        `${v.m2 === 1 ? "1 man does" : v.m2 + " men share"} them: ${fmt(md2)} ÷ ${v.m2} = <b>${mixed(d2)} days</b>. More men, fewer days: the area stays put`,
      ];
    },
  });
})();
