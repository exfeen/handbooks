// Simplification: the order of operations step by step, the laws of indices as counted factors,
// multiplying numbers near 100 as an area, and square and cube roots of perfect powers by their digits.
(() => {
  const { svg, fmt, esc } = APT;
  const sign = (n) => (n < 0 ? `- ${-n}` : `+ ${n}`);

  // ---------- BODMAS: tap the operation that must be done next
  const EXPRS = {
    1: "8 + 4 × 3 - 6 ÷ 2",
    2: "(8 + 4) × 3 - 6 ÷ 2",
    3: "20 - 12 ÷ 4 × 2",
    4: "48 ÷ (6 + 2) × 3 - 5",
    5: "18 - (3 × (7 - 4) + 2)",
  };
  const OPS = { "+": (a, b) => a + b, "-": (a, b) => a - b, "×": (a, b) => a * b, "÷": (a, b) => a / b };
  const tokens = (s) => s.replace(/\(/g, "( ").replace(/\)/g, " )").split(/\s+/).filter(Boolean).map((x) => (isNaN(Number(x)) ? x : Number(x)));
  // the range [from, to] of the innermost bracket (or everything), and the operation to do next in it
  function next(toks) {
    let from = 0, to = toks.length - 1, depth = 0, best = -1, open = -1;
    toks.forEach((x, i) => {
      if (x === "(") { depth++; if (depth > best) { best = depth; open = i; } }
      if (x === ")") depth--;
    });
    if (open >= 0) { from = open + 1; to = toks.indexOf(")", open) - 1; }
    const range = [];
    for (let i = from; i <= to; i++) range.push(i);
    const muls = range.filter((i) => toks[i] === "×" || toks[i] === "÷"), adds = range.filter((i) => toks[i] === "+" || toks[i] === "-");
    return { op: muls.length ? muls[0] : adds.length ? adds[0] : -1, open, from, to, muls, adds };
  }
  function reset(v) {
    const e = String(EXPRS[v.e] ? v.e : 1);
    v.for = e;
    v.toks = tokens(EXPRS[e]);
    v.done = [];
    v.bad = -1;
    v.why = "";
  }
  // the same expression worked strictly left to right, ignoring the rules
  function leftToRight(s) {
    const t = tokens(s).filter((x) => x !== "(" && x !== ")");
    let acc = t[0];
    for (let i = 1; i < t.length; i += 2) acc = OPS[t[i]](acc, t[i + 1]);
    return acc;
  }
  APT.sim("q16-bodmas", {
    title: "tap the operation that must be done next",
    html: true,
    controls: { e: { label: "expression", pick: [1, 2, 3, 4, 5], v: 1 } },
    init: reset,
    draw(v) {
      if (v.for !== String(v.e) || !Array.isArray(v.toks)) reset(v);
      const ops = new Set(Object.keys(OPS));
      const parts = v.toks.map((x, i) => (ops.has(x)
        ? `<span class="${i === v.bad ? "tile bad" : "tile"}" data-hit="${i}" role="button" tabindex="0">${esc(x)}</span>`
        : `<span style="margin-right:12px">${esc(fmt(x))}</span>`));
      const finished = v.toks.length === 1;
      return `<p>${parts.join("")}${finished ? "  ✓" : ""}</p>` +
        `<p class="slot">${v.done.length ? "done so far: " + esc(v.done.join(", then ")) : "nothing done yet"}</p>`;
    },
    work(v) {
      if (v.for !== String(v.e) || !Array.isArray(v.toks)) reset(v);
      const n = next(v.toks), wrong = leftToRight(EXPRS[v.for]);
      const hint = v.toks.length === 1 ? `the answer is <b>${fmt(v.toks[0])}</b>; strictly left to right would give ${fmt(wrong)}, which is wrong`
        : v.bad >= 0 ? `not that one: ${esc(v.why)}`
        : n.open >= 0 ? `there is a bracket: work inside the innermost one first` : n.muls.length ? `no brackets left: × and ÷ first, from the left` : `only + and - left: work from the left`;
      return [hint, `order: Brackets, Of (powers and "of"), Division and Multiplication (left to right), Addition and Subtraction (left to right)`];
    },
    click(v, id) {
      if (v.for !== String(v.e) || !Array.isArray(v.toks)) reset(v);
      const i = Number(id), n = next(v.toks), t = v.toks;
      if (!OPS[t[i]] || t.length === 1) return;
      if (i !== n.op) {
        v.bad = i;
        const inside = i >= n.from && i <= n.to;
        v.why = n.open >= 0 && !inside ? "a bracket must be worked out first"
          : (t[i] === "+" || t[i] === "-") && n.muls.length ? "× and ÷ come before + and -"
          : "these have the same rank, so go from left to right";
        return;
      }
      const a = t[i - 1], b = t[i + 1], r = OPS[t[i]](a, b);
      v.done.push(`${fmt(a)} ${t[i]} ${fmt(b)} = ${fmt(r)}`);
      t.splice(i - 1, 3, r);
      // a bracket holding a single number is no longer needed
      const at = i - 1;
      if (t[at - 1] === "(" && t[at + 1] === ")") t.splice(at - 1, 3, r);
      v.bad = -1;
      v.why = "";
    },
  });

  // ---------- laws of indices: a power is a count of equal factors
  APT.sim("q16-indices", {
    title: "laws of indices: count the factors",
    controls: {
      m: { label: "m", min: 0, max: 6, step: 1, v: 5 },
      n: { label: "n", min: 0, max: 6, step: 1, v: 3 },
      law: { label: "law", pick: ["multiply", "divide", "power"], v: "multiply" },
    },
    height: 6,
    draw(v, t, W) {
      const m = Math.round(v.m), n = Math.round(v.n), s = Math.min(34, (W - 40) / Math.max(12, m + n)), x0 = 20;
      const box = (x, y, cls, fill, cross) => svg.rect(x, y, s - 4, s - 4, cls, fill) + svg.text(x + (s - 4) / 2, y + s / 2 + 2, "a", "t-small", "middle") + (cross ? svg.line(x - 2, y + s - 2, x + s - 2, y - 2, "s-red") : "");
      let out = "";
      if (v.law === "multiply") {
        out += svg.text(x0, 18, `a${sup(m)} × a${sup(n)}`, "t-ink");
        for (let i = 0; i < m; i++) out += box(x0 + i * s, 30, "s-blue", "f-blue");
        for (let i = 0; i < n; i++) out += box(x0 + (m + i) * s + 10, 30, "s-green", "f-green");
        out += svg.text(x0, 100, `put them in one row: ${m} + ${n} = ${m + n} factors of a`, "t-small");
        for (let i = 0; i < m + n; i++) out += box(x0 + i * s, 112, i < m ? "s-blue" : "s-green", i < m ? "f-blue" : "f-green");
      } else if (v.law === "divide") {
        const c = Math.min(m, n);
        out += svg.text(x0, 18, `a${sup(m)} ÷ a${sup(n)}`, "t-ink");
        for (let i = 0; i < m; i++) out += box(x0 + i * s, 30, "s-blue", "f-blue", i < c);
        out += svg.line(x0 - 4, 30 + s + 4, x0 + Math.max(m, n, 1) * s + 4, 30 + s + 4, "s-ink");
        for (let i = 0; i < n; i++) out += box(x0 + i * s, 38 + s, "s-green", "f-green", i < c);
        const left = m - n;
        out += svg.text(x0, 140, left > 0 ? `${c} pairs cancel, ${left} left on top: a${sup(left)}` : left === 0 ? `everything cancels: a${sup(0)} = 1` : `${c} pairs cancel, ${-left} left below: 1 ÷ a${sup(-left)} = a⁻${sup(-left)}`, "t-small");
      } else {
        out += svg.text(x0, 18, `(a${sup(m)})${sup(n)}: ${n} groups of ${m}`, "t-ink");
        const per = Math.max(1, Math.floor((W - 20) / ((m || 1) * s + 12)));
        for (let g = 0; g < n; g++) {
          const gx = x0 + (g % per) * ((m || 1) * s + 12), gy = 30 + Math.floor(g / per) * (s + 6);
          for (let i = 0; i < m; i++) out += box(gx + i * s, gy, g % 2 ? "s-green" : "s-blue", g % 2 ? "f-green" : "f-blue");
        }
        out += svg.text(x0, 6 * 32 - 10, `${n} × ${m} = ${m * n} factors of a`, "t-small");
      }
      return out;
    },
    work(v) {
      const m = Math.round(v.m), n = Math.round(v.n);
      const [rule, out] = v.law === "multiply" ? ["a<sup>m</sup> × a<sup>n</sup> = a<sup>m + n</sup>", m + n] : v.law === "divide" ? ["a<sup>m</sup> ÷ a<sup>n</sup> = a<sup>m - n</sup>", m - n] : ["(a<sup>m</sup>)<sup>n</sup> = a<sup>mn</sup>", m * n];
      return [
        `${rule}: here a<sup>${out}</sup>, and with a = 2 that is ${fmt(2 ** out, 4)}`,
        v.law === "divide" ? `so a<sup>0</sup> = 1 (a power divided by itself) and a<sup>-k</sup> = 1 ÷ a<sup>k</sup>` : `a power counts equal factors, so the laws are just counting`,
      ];
    },
  });
  const SUP = { 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹", "-": "⁻" };
  function sup(n) { return String(n).split("").map((c) => SUP[c] ?? c).join(""); }

  // ---------- multiplying numbers near 100 as an area
  APT.sim("q16-near", {
    title: "multiplying numbers near 100: a square plus strips",
    controls: {
      a: { label: "first", min: 85, max: 115, step: 1, v: 97 },
      b: { label: "second", min: 85, max: 115, step: 1, v: 96 },
    },
    height: 6,
    draw(v, t, W) {
      // not to scale: the gaps from 100 are drawn wider so the strips can be seen
      const a = Math.round(v.a), b = Math.round(v.b), x = a - 100, y = b - 100, L = W < 420 ? 80 : 110;
      const g = Math.max(2, Math.min(5, (W - L - 150) / Math.max(15, Math.abs(x), Math.abs(y)), (6 * 32 - 30 - L) / Math.max(15, Math.abs(y)))), x0 = 16, y0 = 14;
      const X = x0 + L + x * g, Y = y0 + L + y * g;
      let out = svg.rect(x0, y0, L + x * g, L + y * g, "s-blue", "f-blue") + svg.dashed(x0 + L, y0, x0 + L, y0 + L, "s-grey") + svg.dashed(x0, y0 + L, x0 + L, y0 + L, "s-grey");
      if (x > 0) out += svg.rect(x0 + L, y0, x * g, L, "s-green", "f-green");
      if (x < 0) out += svg.rect(X, y0, -x * g, L, "s-red", "f-red");
      if (y > 0) out += svg.rect(x0, y0 + L, L, y * g, "s-green", "f-green");
      if (y < 0) out += svg.rect(x0, Y, L, -y * g, "s-red", "f-red");
      if (x && y) out += svg.rect(Math.min(X, x0 + L), Math.min(Y, y0 + L), Math.abs(x) * g, Math.abs(y) * g, "s-orange", "f-yellow");
      out += svg.text(x0, 6 * 32 - 6, "strips drawn wider than true size", "t-grey t-small");
      const tx = x0 + L + Math.max(0, x) * g + 14;
      out += svg.text(tx, 40, `${a} × ${b}`, "t-big");
      out += svg.text(tx, 70, `dashed: 100 × 100`, "t-grey t-small");
      if (x < 0 || y < 0) out += svg.text(tx, 94, "red: taken off", "t-red t-small");
      if (x > 0 || y > 0) out += svg.text(tx, x < 0 || y < 0 ? 118 : 94, "green: added on", "t-green t-small");
      if (x && y) out += svg.text(tx, (x < 0 || y < 0) && (x > 0 || y > 0) ? 142 : 118, `corner: ${x} × ${y}`, "t-orange t-small");
      return out;
    },
    work(v) {
      const a = Math.round(v.a), b = Math.round(v.b), x = a - 100, y = b - 100;
      return [
        `${a} = 100 ${sign(x)} and ${b} = 100 ${sign(y)}, so ${a} × ${b} = 100 × (100 ${sign(x)} ${sign(y)}) + (${x}) × (${y})`,
        `cross add: ${a} ${sign(y)} = ${a + y} (the same as ${b} ${sign(x)}), and 100 × ${a + y} = ${100 * (a + y)}`,
        `add the corner ${x} × ${y} = ${x * y}: ${a} × ${b} = <b>${fmt(a * b)}</b>`,
      ];
    },
  });

  // ---------- square and cube roots of perfect powers from the digits
  const SQ_END = { 0: [0], 1: [1, 9], 4: [2, 8], 5: [5], 6: [4, 6], 9: [3, 7] };
  const CU_END = { 0: 0, 1: 1, 2: 8, 3: 7, 4: 4, 5: 5, 6: 6, 7: 3, 8: 2, 9: 9 };
  APT.sim("q16-root", {
    title: "the root of a perfect square or cube from its digits",
    controls: {
      r: { label: "root", min: 11, max: 99, step: 1, v: 73 },
      kind: { label: "", pick: ["square", "cube"], v: "square" },
    },
    height: 5,
    draw(v, t, W) {
      const r = Math.round(v.r), sq = v.kind === "square", N = sq ? r * r : r ** 3, s = String(N), cut = s.length - (sq ? 2 : 3);
      const head = Number(s.slice(0, cut)), tail = s.slice(cut), tens = Math.floor(r / 10);
      let out = svg.text(W / 2, 30, `${s.slice(0, cut)} | ${tail}`, "t-big", "middle");
      out += svg.text(W / 2, 54, sq ? "split off the last two digits" : "split off the last three digits", "t-grey t-small", "middle");
      const x0 = 30, x1 = W - 30, k = (x1 - x0) / 10, y = 100;
      out += svg.line(x0, y, x1, y, "s-grey");
      for (let i = 0; i <= 10; i++) {
        const val = tens * 10 + i;
        out += svg.line(x0 + i * k, y - 5, x0 + i * k, y + 5, "s-grey");
        if (i % 5 === 0 || k > 28) out += svg.text(x0 + i * k, y + 22, String(val), "t-grey t-small", "middle");
      }
      out += svg.dot(x0 + (r - tens * 10) * k, y, 6, "f-ink");
      out += svg.text(x0 + (r - tens * 10) * k, y - 12, String(r), "t-red", "middle");
      out += svg.text(W / 2, 150, `${tens}${sq ? "²" : "³"} = ${tens ** (sq ? 2 : 3)} ≤ ${head} < ${(tens + 1) ** (sq ? 2 : 3)} = ${tens + 1}${sq ? "²" : "³"}`, "t-blue t-small", "middle");
      return out;
    },
    work(v) {
      const r = Math.round(v.r), sq = v.kind === "square", N = sq ? r * r : r ** 3, s = String(N), cut = s.length - (sq ? 2 : 3);
      const head = Number(s.slice(0, cut)), tens = Math.floor(r / 10), last = N % 10;
      if (sq) {
        const ends = SQ_END[last] || [], mid = tens * 10 + 5, pair = ends.map((e) => tens * 10 + e);
        return [
          `${fmt(N)} ends in ${last}, and only squares of numbers ending in ${ends.join(" or ")} end in ${last}`,
          `${head} lies between ${tens}² and ${tens + 1}², so the root is in the ${tens * 10}s: ${pair.join(" or ")}`,
          pair.length > 1 ? `${mid}² = ${fmt(mid * mid)}, and ${fmt(N)} is ${N < mid * mid ? "below" : "above"} it, so take the ${N < mid * mid ? "smaller" : "bigger"}: √${fmt(N)} = <b>${r}</b>` : `only one choice: √${fmt(N)} = <b>${r}</b>`,
        ];
      }
      return [
        `${fmt(N)} ends in ${last}, and each last digit of a cube comes from exactly one last digit of its root: ${CU_END[last]}`,
        `${head} lies between ${tens}³ = ${tens ** 3} and ${tens + 1}³ = ${(tens + 1) ** 3}, so the tens digit is ${tens}`,
        `∛${fmt(N)} = <b>${r}</b>`,
      ];
    },
  });
})();
