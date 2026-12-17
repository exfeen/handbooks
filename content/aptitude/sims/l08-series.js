// Series Completion: how a rule builds a series, reading a series by its differences or by × and +, and letter series.
(() => {
  const { svg, fmt } = APT;
  const ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const letter = (n) => ABC[(((Math.round(n) - 1) % 26) + 26) % 26];
  const wrap = (n) => ((((Math.round(n) - 1) % 26) + 26) % 26) + 1;
  const signed = (k) => (k >= 0 ? "+" + fmt(k) : "-" + fmt(-k));
  const same = (a, b) => Math.abs(a - b) < 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
  const steady = (row) => row.length >= 2 && row.every((x) => same(x, row[0]));
  // how many terms the question shows before the one asked for (set on the page, 3 to 6)
  const count = (v) => APT.clamp(Math.round(Number(v.count) || 5), 3, 6);
  const diffs = (row) => row.slice(1).map((x, i) => x - row[i]);

  // ---------- build a series from a rule
  const KINDS = ["+d", "+grows", "×r", "×r+d", "a+b"];
  function built(v) {
    const a = Math.round(v.a), d = Math.round(v.d), r = Math.round(v.r), out = [a], steps = [];
    for (let i = 1; i <= count(v); i++) {
      const p = out[i - 1];
      if (v.kind === "+grows") { out.push(p + d + (i - 1) * r); steps.push(signed(d + (i - 1) * r)); }
      else if (v.kind === "×r") { out.push(p * r); steps.push("×" + r); }
      else if (v.kind === "×r+d") { out.push(p * r + d); steps.push("×" + r + " " + signed(d)); }
      else if (v.kind === "a+b") { const q = i === 1 ? d : out[i - 2] + p; out.push(q); steps.push(i === 1 ? "start" : fmt(out[i - 2]) + "+" + fmt(p)); }
      else { out.push(p + d); steps.push(signed(d)); }
    }
    return { terms: out, steps };
  }
  const SAY = {
    "+d": (v) => `start at ${Math.round(v.a)} and add ${Math.round(v.d)} each time: the gaps never change`,
    "+grows": (v) => `start at ${Math.round(v.a)}, add ${Math.round(v.d)}, and make the step ${Math.round(v.r)} bigger each time`,
    "×r": (v) => `start at ${Math.round(v.a)} and multiply by ${Math.round(v.r)} each time: the gaps grow fast`,
    "×r+d": (v) => `start at ${Math.round(v.a)}, then multiply by ${Math.round(v.r)} and add ${Math.round(v.d)} each time`,
    "a+b": (v) => `start with ${Math.round(v.a)} and ${Math.round(v.d)}, then each term is the sum of the two before it`,
  };

  APT.sim("l08-build", {
    title: "how a rule makes a series",
    controls: {
      kind: { label: "rule", pick: KINDS, v: "+d" },
      a: { label: "start", min: 1, max: 10, step: 1, v: 3 },
      d: { label: "d", min: -5, max: 10, step: 1, v: 4 },
      r: { label: "r", min: 1, max: 4, step: 1, v: 2 },
    },
    height: 4,
    play: 4,
    draw(v, t, W) {
      const { terms, steps } = built(v), n = count(v), cw = (W - 20) / (n + 1), y = 100;
      const shown = t <= 0 ? n : t >= 1 ? n + 1 : 1 + Math.floor(t * (n + 0.99));
      const x = (i) => 10 + cw * (i + 0.5);
      let out = "";
      terms.forEach((n, i) => {
        const on = i < shown, cls = i === n ? "t-red" : "t-ink";
        out += svg.rect(x(i) - cw / 2 + 4, y - 22, cw - 8, 32, on ? "s-ink" : "s-grey", i === n && on ? "f-red" : undefined);
        out += svg.text(x(i), y, on ? fmt(n) : "?", (Math.abs(n) >= 1000 ? "t-small " : "") + (on ? cls : "t-grey"), "middle");
        if (i && on) {
          out += svg.path([[x(i - 1) + 6, y - 28], [(x(i - 1) + x(i)) / 2, y - 50], [x(i) - 6, y - 28]], "s-orange");
          out += svg.text((x(i - 1) + x(i)) / 2, y - 56, steps[i - 1], "t-orange t-small", "middle");
        }
      });
      return out;
    },
    work(v, t) {
      const { terms } = built(v), n = count(v);
      return [
        SAY[v.kind](v),
        t >= 1 || t <= 0 ? `${terms.slice(0, n).map(fmt).join(", ")}, so the next term is <b>${fmt(terms[n])}</b>` : `building the series one term at a time`,
      ];
    },
  });

  // ---------- read a series: differences, × and +, or two series woven together
  function termsOf(v) {
    const T = String(v.terms || "2,5,10,17,26").split(",").map(Number).filter((n) => isFinite(n));
    return T.length >= 3 ? T.slice(0, 8) : [2, 5, 10, 17, 26];
  }
  // differences, row under row, until one row is steady
  function byDiffs(T) {
    const rows = [T];
    while (rows.length < 4 && !steady(rows[rows.length - 1]) && rows[rows.length - 1].length > 2) rows.push(diffs(rows[rows.length - 1]));
    const ok = rows.length > 1 && steady(rows[rows.length - 1]);
    let next = null, ext = [];
    if (ok) {
      ext = rows.map(() => 0);
      ext[rows.length - 1] = rows[rows.length - 1][0];
      for (let k = rows.length - 2; k >= 0; k--) ext[k] = rows[k][rows[k].length - 1] + ext[k + 1];
      next = ext[0];
    }
    return { rows, ok, next, ext };
  }
  // each term from the one before: × a + b with fixed a and b, or a ratio that grows steadily
  function byTimes(T) {
    if (T.some((x) => x === 0)) return { ok: false, why: "a 0 in the series: no ratios" };
    const d1 = T[1] - T[0], d2 = T[2] - T[1];
    if (d1 !== 0) {
      const a = d2 / d1, b = T[1] - a * T[0];
      if (Number.isInteger(a) && a > 1 && Number.isInteger(b) && T.every((x, i) => !i || same(x, a * T[i - 1] + b))) {
        const lab = "×" + a + (b ? " " + signed(b) : "");
        return { ok: true, labels: T.slice(1).map(() => lab), next: a * T[T.length - 1] + b, nextLab: lab, say: `every step is ${lab}` };
      }
    }
    const R = T.slice(1).map((x, i) => x / T[i]);
    if (R.length >= 2 && steady(diffs(R))) {
      const nr = R[R.length - 1] + (R[1] - R[0]);
      return { ok: true, labels: R.map((r) => "×" + fmt(r)), next: T[T.length - 1] * nr, nextLab: "×" + fmt(nr), say: `the multiplier grows by ${fmt(R[1] - R[0])} each step` };
    }
    return { ok: false, labels: R.map((r) => "×" + fmt(r)), why: "no steady × or × then + rule" };
  }
  // the odd places and the even places as two series
  function byTwo(T) {
    const one = T.filter((_, i) => i % 2 === 0), two = T.filter((_, i) => i % 2 === 1), mine = T.length % 2 === 0 ? one : two;
    const rule = (S) => {
      if (S.length < 2) return null;
      const D = diffs(S);
      if (steady(D)) return { lab: signed(D[0]), next: S[S.length - 1] + D[0] };
      if (S.every((x) => x !== 0)) { const R = S.slice(1).map((x, i) => x / S[i]); if (steady(R)) return { lab: "×" + fmt(R[0]), next: S[S.length - 1] * R[0] }; }
      return null;
    };
    return { one, two, r1: rule(one), r2: rule(two), mine: rule(mine), whose: T.length % 2 === 0 ? 1 : 2 };
  }

  APT.sim("l08-diff", {
    title: "read a series: what changes from term to term?",
    controls: { look: { label: "look at", pick: ["differences", "times", "alternate"], v: "differences" } },
    height: 7,
    play: 4,
    draw(v, t, W) {
      const T = termsOf(v), n = T.length, cw = Math.min(66, (W - 20) / (n + 1)), small = cw < 44 ? "t-small " : "";
      const x = (i) => 10 + cw * (i + 0.5);
      let out = "";
      if (v.look === "differences") {
        const { rows, ok, ext } = byDiffs(T), dep = rows.length - 1;
        rows.forEach((row, k) => {
          const y = 34 + k * 46, last = ok && k === dep;
          row.forEach((val, i) => { out += svg.text(x(i + k / 2), y, fmt(val), small + (k ? (last ? "t-green" : "t-orange") : "t-ink"), "middle"); });
          if (ok) {
            const on = t > (dep - k + 0.5) / (dep + 1);
            out += svg.text(x(row.length + k / 2), y, on ? fmt(ext[k]) : "?", small + (on ? "t-red" : "t-grey"), "middle");
          } else if (!k) out += svg.text(x(n), y, "?", "t-grey", "middle");
        });
        if (ok) out += svg.rect(x(dep / 2) - cw / 2, 34 + dep * 46 - 20, cw * rows[dep].length, 28, "s-green");
        return out;
      }
      if (v.look === "times") {
        const R = byTimes(T), y = 120;
        T.forEach((val, i) => { out += svg.text(x(i), y, fmt(val), small + "t-ink", "middle"); });
        const on = R.ok && t >= 1;
        out += svg.text(x(n), y, on ? fmt(R.next) : "?", small + (on ? "t-red" : "t-grey"), "middle");
        (R.labels || []).forEach((lab, i) => {
          out += svg.path([[x(i) + 4, y - 22], [x(i) + cw / 2, y - 44], [x(i + 1) - 4, y - 22]], "s-orange");
          out += svg.text(x(i) + cw / 2, y - 50 - (i % 2) * 16, lab, "t-orange t-small", "middle");
        });
        if (R.ok && t > 0.3) {
          out += svg.path([[x(n - 1) + 4, y - 22], [x(n - 1) + cw / 2, y - 44], [x(n) - 4, y - 22]], "s-red");
          out += svg.text(x(n - 1) + cw / 2, y - 50 - ((n - 1) % 2) * 16, R.nextLab, "t-red t-small", "middle");
        }
        return out;
      }
      const B = byTwo(T), y = 112;
      T.forEach((val, i) => { out += svg.text(x(i), y, fmt(val), small + (i % 2 ? "t-red" : "t-blue"), "middle"); });
      const on = B.mine && t >= 1;
      out += svg.text(x(n), y, on ? fmt(B.mine.next) : "?", small + (on ? (n % 2 ? "t-red" : "t-blue") : "t-grey"), "middle");
      for (let i = 0; i + 2 <= n; i++) {
        const top = i % 2 === 0, r = top ? B.r1 : B.r2, yy = top ? y - 22 : y + 10;
        if (i + 2 === n && !(B.mine && t > 0.3)) continue;
        out += svg.path([[x(i) + 4, yy], [x(i + 1), top ? yy - 30 : yy + 30], [x(i + 2) - 4, yy]], top ? "s-blue" : "s-red");
        if (r) out += svg.text(x(i + 1), top ? yy - 36 : yy + 48, r.lab, (top ? "t-blue" : "t-red") + " t-small", "middle");
      }
      return out;
    },
    work(v, t) {
      const T = termsOf(v), last = T[T.length - 1];
      if (v.look === "differences") {
        const { rows, ok, ext } = byDiffs(T), dep = rows.length - 1;
        return [
          rows.slice(1).map((r, k) => `${k ? "next row" : "differences"}: ${r.map(fmt).join(", ")}`).join("; ") || "no differences",
          ok ? `the ${["", "first", "second", "third"][dep]} row of differences is steady (all ${fmt(rows[dep][0])}): copy it once more and add upwards` : `no row becomes steady. If one or two gaps break a pattern the others keep, a term is wrong; if not, try times or alternate`,
          !ok ? `this way of looking does not give the next term` : t >= 1 ? `next term = ${fmt(last)} + ${fmt(ext[1])} = <b>${fmt(ext[0])}</b>` : `press play to build the next term from the bottom row up`,
        ];
      }
      if (v.look === "times") {
        const R = byTimes(T);
        return [
          `how each term becomes the next: ${(R.labels || []).join(", ") || "-"}`,
          R.ok ? R.say : R.why + ": look at differences, or alternate places",
          !R.ok ? `this way of looking does not give the next term` : t >= 1 ? `next term = ${fmt(last)} ${R.nextLab} = <b>${fmt(R.next)}</b>` : `press play to take the next step`,
        ];
      }
      const B = byTwo(T);
      return [
        `places 1, 3, 5...: ${B.one.map(fmt).join(", ")} (${B.r1 ? B.r1.lab + " each time" : "no steady step"}); places 2, 4, 6...: ${B.two.map(fmt).join(", ")} (${B.r2 ? B.r2.lab + " each time" : "no steady step"})`,
        `the next term is place ${T.length + 1}, so it belongs to the ${B.whose === 1 ? "first (blue)" : "second (red)"} series`,
        !B.mine ? `that series has no steady step: look at differences or times` : t >= 1 ? `next term = <b>${fmt(B.mine.next)}</b>` : `press play to continue that series`,
      ];
    },
  });

  // ---------- letter series: places in the alphabet and the jumps between them
  function cell(p, W) {
    const per = W >= 600 ? 26 : 13, cw = (W - 20) / per, i = (((p - 1) % 26) + 26) % 26;
    const row = Math.floor(i / per), col = i - row * per;
    return { x: 10 + cw * (col + 0.5), y: 30 + row * 58 };
  }
  function hops(v) {
    const P = [wrap(v.start)], S = [];
    for (let i = 0; i < count(v); i++) { const s = Math.round(v.gap) + i * Math.round(v.grow); S.push(s); P.push(wrap(P[i] + s)); }
    return { P, S };
  }

  APT.sim("l08-letters", {
    title: "letter series: count the jumps in the alphabet",
    controls: {
      start: { label: "first letter", min: 1, max: 26, step: 1, v: 2 },
      gap: { label: "first jump", min: -6, max: 8, step: 1, v: 3 },
      grow: { label: "jump grows by", min: -2, max: 3, step: 1, v: 0 },
    },
    height: 8,
    play: 3,
    draw(v, t, W) {
      const { P, S } = hops(v), n = P.length - 1;
      let out = "";
      for (let q = 1; q <= 26; q++) {
        const c = cell(q, W), k = P.slice(0, n).indexOf(q);
        if (k >= 0) out += svg.circle(c.x, c.y - 5, 11, "s-blue", "f-blue");
        if (t >= 1 && P[n] === q) out += svg.circle(c.x, c.y - 5, 11, "s-red", "f-red");
        out += svg.text(c.x, c.y, ABC[q - 1], "t-ink", "middle") + svg.text(c.x, c.y + 20, String(q), "t-grey t-small", "middle");
      }
      if (t > 0 && t < 1) { const c = cell(P[n - 1] + S[n - 1] * t, W); out += svg.dot(c.x, c.y - 5, 5, "f-ink"); }
      const y0 = W >= 600 ? 110 : 162, cw = (W - 20) / (n + 1);
      P.forEach((p, i) => {
        const cx = 10 + cw * (i + 0.5), on = i < n || t >= 1;
        out += svg.text(cx, y0, on ? letter(p) : "?", i < n ? "t-blue" : on ? "t-red" : "t-grey", "middle");
        out += svg.text(cx, y0 + 20, on ? String(p) : "", "t-grey t-small", "middle");
        if (i < n && (i < n - 1 || t > 0)) out += svg.text(cx + cw / 2, y0 + 44, signed(S[i]), "t-orange t-small", "middle");
      });
      return out;
    },
    work(v, t) {
      const { P, S } = hops(v), n = P.length - 1, raw = P[n - 1] + S[n - 1];
      return [
        `as numbers: ${P.slice(0, n).map((p) => `${letter(p)} = ${p}`).join(", ")}`,
        `the jumps: ${S.slice(0, n - 1).map(signed).join(", ")}` + (Math.round(v.grow) ? `, growing by ${signed(Math.round(v.grow))}, so the next jump is ${signed(S[n - 1])}` : `, all the same, so the next jump is ${signed(S[n - 1])}`),
        t >= 1 ? `${P[n - 1]} ${signed(S[n - 1])} = ${raw}` + (raw !== P[n] ? ` (${raw > 26 ? "past Z" : "before A"}, so ${raw > 26 ? `${raw} - 26` : `${raw} + 26`} = ${P[n]})` : "") + `: the next letter is <b>${letter(P[n])}</b>` : `press play to make the next jump`,
      ];
    },
  });
})();
