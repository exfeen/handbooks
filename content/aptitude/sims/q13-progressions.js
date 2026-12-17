// Progressions: an arithmetic progression as a staircase, a geometric one as bars that multiply,
// an endless sum that fills a strip, and the arithmetic and geometric means on a half circle.
(() => {
  const { svg, fmt, mixed } = APT;
  const num = (x) => (typeof x === "number" ? x : String(x).split("/").map(Number).reduce((p, q) => p / q));
  const FILLS = [["s-blue", "f-blue"], ["s-green", "f-green"]];

  // ---------- arithmetic progression: a staircase, and a turned copy that makes a rectangle
  APT.sim("q13-ap", {
    title: "an arithmetic progression: add the same step each time",
    controls: {
      a: { label: "first term", min: 1, max: 20, step: 1, v: 3 },
      d: { label: "difference", min: -3, max: 6, step: 1, v: 2 },
      n: { label: "terms", min: 2, max: 15, step: 1, v: 8 },
    },
    height: 7,
    play: 3,
    draw(v, t, W) {
      const n = Math.max(2, Math.round(v.n)), terms = Array.from({ length: n }, (_, i) => v.a + i * v.d), l = terms[n - 1];
      const pos = terms.every((x) => x >= 0), top = pos ? v.a + l : Math.max(...terms.map(Math.abs)) * 2, base = pos ? 7 * 32 - 22 : 112;
      const k = (pos ? 7 * 32 - 44 : 86) / Math.max(1e-9, top), bw = Math.min(40, (W - 40) / n), x0 = (W - bw * n) / 2;
      const p = t <= 0 ? 1 : t;
      let out = svg.line(x0 - 8, base, x0 + bw * n + 8, base, "s-grey");
      terms.forEach((x, i) => {
        const h = x * k;
        out += svg.rect(x0 + i * bw + 1, h >= 0 ? base - h : base, bw - 2, Math.abs(h), "s-blue", "f-blue");
        if (bw >= 24) out += svg.text(x0 + i * bw + bw / 2, pos ? base + 16 : h >= 0 ? base - h - 4 : base - h + 16, fmt(x), "t-blue t-small", "middle");
        if (pos) {
          const c = terms[n - 1 - i] * k, drop = (1 - p) * 60;
          out += svg.g(svg.rect(0, 0, bw - 2, c, "s-green", "f-green"), x0 + i * bw + 1, base - h - c - drop);
        }
      });
      if (!pos) out += svg.text(W / 2, 7 * 32 - 14, "some terms are below 0: the turned copy is not drawn", "t-grey t-small", "middle");
      return out;
    },
    work(v) {
      const n = Math.max(2, Math.round(v.n)), l = v.a + (n - 1) * v.d, S = (n * (v.a + l)) / 2;
      const first = Array.from({ length: Math.min(n, 5) }, (_, i) => fmt(v.a + i * v.d)).join(", ") + (n > 5 ? ", ..." : "");
      return [
        `${first}: the n-th term is a + (n - 1)d = ${fmt(v.a)} + ${n - 1} × ${fmt(v.d)} = <b>${fmt(l)}</b>`,
        `turn a copy upside down on top (green): every column is first + last = ${fmt(v.a)} + ${fmt(l)} = ${fmt(v.a + l)} tall`,
        `sum = n × (first + last) ÷ 2 = ${n} × ${fmt(v.a + l)} ÷ 2 = <b>${fmt(S)}</b>`,
      ];
    },
  });

  // ---------- geometric progression: multiply by the same ratio each time
  APT.sim("q13-gp", {
    title: "a geometric progression: multiply by the same ratio each time",
    controls: {
      a: { label: "first term", min: 1, max: 10, step: 1, v: 3 },
      r: { label: "ratio", pick: [2, 3, "1/2", "1/3"], v: 2 },
      n: { label: "terms", min: 2, max: 10, step: 1, v: 6 },
    },
    height: 6,
    play: 4,
    draw(v, t, W) {
      const n = Math.max(2, Math.round(v.n)), r = num(v.r), terms = Array.from({ length: n }, (_, i) => v.a * r ** i);
      const shown = t <= 0 ? n : Math.max(1, Math.ceil(t * n)), big = Math.max(...terms), base = 6 * 32 - 22, k = (6 * 32 - 50) / big;
      const bw = Math.min(48, (W - 40) / n), x0 = (W - bw * n) / 2;
      let out = svg.line(x0 - 8, base, x0 + bw * n + 8, base, "s-grey");
      terms.slice(0, shown).forEach((x, i) => {
        const [cls, fill] = FILLS[i % 2];
        out += svg.rect(x0 + i * bw + 2, base - x * k, bw - 4, x * k, cls, fill);
        if (bw >= 30) out += svg.text(x0 + i * bw + bw / 2, base - x * k - 6, mixed(x, 999), "t-small", "middle");
        if (i && bw >= 30 && i < shown) out += svg.text(x0 + i * bw, base + 16, `×${v.r}`, "t-orange t-small", "middle");
      });
      return out;
    },
    work(v) {
      const n = Math.max(2, Math.round(v.n)), r = num(v.r), last = v.a * r ** (n - 1), S = r === 1 ? v.a * n : (v.a * (r ** n - 1)) / (r - 1);
      return [
        `the n-th term is a × r<sup>n - 1</sup> = ${fmt(v.a)} × (${v.r})<sup>${n - 1}</sup> = <b>${mixed(last, 999)}</b>`,
        `sum of ${n} terms = a(r<sup>n</sup> - 1)/(r - 1) = ${fmt(v.a)} × ((${v.r})<sup>${n}</sup> - 1) ÷ (${v.r} - 1) = <b>${mixed(S, 999)}</b>`,
        r < 1 ? `the ratio is below 1, so the terms shrink and the sum heads for a ÷ (1 - r) = ${mixed(v.a / (1 - r))} however many you add`
          : `the ratio is above 1, so the terms grow without end: there is no sum of all of them`,
      ];
    },
  });

  // ---------- an endless sum that never overflows: each piece fills r of the gap that is left
  APT.sim("q13-forever", {
    title: "an endless sum can still be a finite number",
    controls: {
      a: { label: "first term", min: 1, max: 20, step: 1, v: 8 },
      r: { label: "ratio", pick: ["1/2", "1/3", "2/3", "3/5", "1/4"], v: "1/2" },
    },
    height: 4,
    play: 6,
    draw(v, t, W) {
      const r = num(v.r), S = v.a / (1 - r), x0 = 20, len = W - 40, k = len / S, count = t <= 0 ? 12 : Math.max(1, Math.ceil(t * 12));
      let out = svg.rect(x0, 40, len, 34, "s-ink", "f-paper") + svg.span(x0, x0 + len, 22, `a ÷ (1 - r) = ${mixed(S)}`);
      let x = 0;
      for (let i = 0; i < count; i++) {
        const piece = v.a * r ** i, [cls, fill] = FILLS[i % 2];
        out += svg.rect(x0 + x * k, 40, piece * k, 34, cls, fill);
        if (piece * k >= 26) out += svg.text(x0 + (x + piece / 2) * k, 62, mixed(piece), "t-small", "middle");
        x += piece;
      }
      out += svg.text(x0, 100, `${count} pieces so far: ${fmt(x)}`, "t-small");
      return out;
    },
    work(v, t) {
      const r = num(v.r), S = v.a / (1 - r), count = t <= 0 ? 12 : Math.max(1, Math.ceil(t * 12)), sum = (v.a * (1 - r ** count)) / (1 - r);
      return [
        `${fmt(v.a)} + ${mixed(v.a * r)} + ${mixed(v.a * r * r)} + ...: after ${count} pieces the total is ${fmt(sum, 4)} and the gap left is ${fmt(S - sum, 4)}`,
        `each new piece is ${v.r} of the one before, so the gap shrinks by the same ratio every time and heads for 0`,
        `so the endless sum is a ÷ (1 - r) = ${fmt(v.a)} ÷ (1 - ${v.r}) = <b>${mixed(S)}</b>`,
      ];
    },
  });

  // ---------- AM and GM of two numbers on a half circle
  APT.sim("q13-means", {
    title: "the arithmetic mean is never less than the geometric mean",
    controls: {
      a: { label: "a", min: 1, max: 30, step: 1, v: 4 },
      b: { label: "b", min: 1, max: 30, step: 1, v: 16 },
    },
    height: 6,
    draw(v, t, W) {
      const s = v.a + v.b, k = Math.min((W - 40) / s, (6 * 32 - 46) / (s / 2)), x0 = (W - s * k) / 2, y = 6 * 32 - 26;
      const cx = x0 + (s / 2) * k, R = (s / 2) * k, px = x0 + v.a * k, g = Math.sqrt(v.a * v.b) * k;
      let out = svg.arc(cx, y, R, -90, 90, "s-ink") + svg.line(x0, y, x0 + s * k, y, "s-ink");
      out += svg.line(px, y, px, y - g, "s-green") + svg.line(cx, y, cx, y - R, "s-red");
      out += svg.dot(px, y - g, 4) + svg.dot(cx, y, 3);
      out += svg.text(x0 + (v.a * k) / 2, y + 18, `a = ${fmt(v.a)}`, "t-blue t-small", "middle") + svg.text(px + ((s - v.a) * k) / 2, y + 18, `b = ${fmt(v.b)}`, "t-blue t-small", "middle");
      const left = px < cx;
      out += svg.text(px + (left ? -6 : 6), y - g / 2, `GM ${fmt(g / k)}`, "t-green t-small", left ? "end" : "start");
      out += svg.text(cx + (left ? 6 : -6), y - R / 2, `AM ${fmt(s / 2)}`, "t-red t-small", left ? "start" : "end");
      return out;
    },
    work(v) {
      const am = (v.a + v.b) / 2, gm = Math.sqrt(v.a * v.b), hm = (2 * v.a * v.b) / (v.a + v.b);
      return [
        `AM = (a + b) ÷ 2 = <b>${fmt(am)}</b>, the radius (red). GM = √(ab) = √${fmt(v.a * v.b)} = <b>${fmt(gm)}</b>, the green line up from the split`,
        `no line inside the half circle is taller than the radius, so AM ≥ GM, and they are equal only when a = b`,
        `HM = 2ab ÷ (a + b) = ${fmt(hm)}, and AM × HM = ${fmt(am)} × ${fmt(hm)} = ${fmt(am * hm)} = GM²`,
      ];
    },
  });
})();
