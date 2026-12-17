// Problems on Ages: two people moving through the years together, and ages counted in parts of a ratio.
(() => {
  const { svg, fmt } = APT;
  const when = (s) => (s === 0 ? "now" : s > 0 ? `in ${s} year${s === 1 ? "" : "s"}` : `${-s} year${s === -1 ? "" : "s"} ago`);
  const ratioText = (x, y) => (x > 0 && y > 0 ? APT.ratio(x, y) : "none: someone was not born yet");

  // ---------- two ages on one time line
  APT.sim("q14-years", {
    title: "two ages through the years: the gap never changes, the ratio does",
    controls: {
      a: { label: "A is now", min: 1, max: 90, step: 1, v: 40, unit: "years" },
      b: { label: "B is now", min: 1, max: 90, step: 1, v: 10, unit: "years" },
      years: { label: "go to", min: -40, max: 40, step: 1, v: 5, unit: "years from now" },
    },
    height: 5,
    play: 4,
    draw(v, t, W) {
      const s = Math.round(v.years * t), ea = v.a + s, eb = v.b + s;
      const top = Math.ceil((Math.max(v.a, v.b) + Math.max(0, v.years) + 5) / 10) * 10, x0 = 40, x1 = W - 16, k = (x1 - x0) / top, X = (x) => x0 + Math.max(0, x) * k;
      let out = "";
      [["A", ea, 26, "s-blue", "f-blue", "t-blue"], ["B", eb, 70, "s-green", "f-green", "t-green"]].forEach(([n, age, y, cls, fill, tcls]) => {
        out += svg.text(x0 - 10, y + 14, n, tcls, "end");
        out += age > 0 ? svg.rect(x0, y, age * k, 18, cls, fill) + (age * k > 34 ? svg.text(x0 + age * k - 6, y + 14, String(age), tcls + " t-small", "end") : "")
          : svg.text(x0 + 4, y + 14, "not born yet", "t-small t-grey");
      });
      // the gap: the same length whatever the year
      const lo = Math.min(ea, eb), hi = Math.max(ea, eb);
      if (lo > 0 && hi > lo) out += svg.rect(X(lo), ea > eb ? 26 : 70, X(hi) - X(lo), 18, "s-red", "f-red") + svg.text((X(lo) + X(hi)) / 2, 62, `gap ${hi - lo}`, "t-red t-small", "middle");
      out += svg.line(x0, 104, x1, 104, "s-grey");
      const every = top / 10 * k >= 28 ? 10 : 20;
      for (let x = 0; x <= top; x += every) out += svg.line(X(x), 100, X(x), 108, "s-grey") + svg.text(X(x), 124, String(x), "t-grey t-small", "middle");
      const age = (x) => (x > 0 ? String(x) : "not born");
      out += svg.text(x0, 150, `${when(s)}: A ${age(ea)}, B ${age(eb)}`, "t-ink t-small");
      return out;
    },
    work(v, t) {
      const s = Math.round(v.years * t), ea = v.a + s, eb = v.b + s, d = Math.abs(v.a - v.b);
      const step = s === 0 ? "now" : `${when(s)}, ${s > 0 ? `add ${s} to` : `take ${-s} from`} both`;
      const times = ea > 0 && eb > 0 && Math.max(ea, eb) % Math.min(ea, eb) === 0 ? ` (${ea >= eb ? "A" : "B"} is ${Math.max(ea, eb) / Math.min(ea, eb)} times as old)` : "";
      return [
        `the gap is ${Math.max(v.a, v.b)} - ${Math.min(v.a, v.b)} = ${d} years, and it never changes: every year both get one year older`,
        `${step}: A is ${ea}, B is ${eb}${ea <= 0 || eb <= 0 ? " (below 1: not born yet)" : ""}`,
        `ratio A : B ${when(s)} = <b>${ratioText(ea, eb)}</b>${times}`,
      ];
    },
  });

  // ---------- ages in parts
  APT.sim("q14-parts", {
    title: "ages in a ratio are parts: find what one part is worth",
    controls: {
      p: { label: "A's parts", min: 1, max: 12, step: 1, v: 4 },
      q: { label: "B's parts", min: 1, max: 12, step: 1, v: 3 },
      x: { label: "one part", min: 1, max: 15, step: 1, v: 4, unit: "years" },
      n: { label: "years later", min: -20, max: 20, step: 1, v: 6, unit: "(minus: ago)" },
    },
    height: 5,
    draw(v, t, W) {
      const x0 = 30, x1 = W - 16, total = Math.max(v.p, v.q) * v.x + Math.max(0, v.n), k = (x1 - x0) / total;
      let out = "";
      [["A", v.p, 24, "s-blue", "f-blue", "t-blue"], ["B", v.q, 76, "s-green", "f-green", "t-green"]].forEach(([n, parts, y, cls, fill, tcls]) => {
        out += svg.text(x0 - 10, y + 16, n, tcls, "end");
        for (let i = 0; i < parts; i++) {
          out += svg.rect(x0 + i * v.x * k, y, v.x * k, 22, cls, fill);
          if (v.x * k >= 22) out += svg.text(x0 + (i + 0.5) * v.x * k, y + 16, String(v.x), tcls + " t-small", "middle");
        }
        const end = x0 + parts * v.x * k;
        if (v.n > 0) out += svg.rect(end, y, v.n * k, 22, "s-orange", "f-orange") + svg.text(end + (v.n * k) / 2, y - 4, `+${v.n}`, "t-orange t-small", "middle");
        if (v.n < 0) {
          const cut = Math.min(-v.n, parts * v.x) * k;
          out += svg.rect(end - cut, y, cut, 22, "s-red", "f-red") + svg.text(end - cut / 2, y - 4, `${v.n}`, "t-red t-small", "middle");
        }
      });
      const a = v.p * v.x + v.n, b = v.q * v.x + v.n;
      out += svg.text(x0, 134, `now ${v.p} : ${v.q}, ${when(v.n)} ${ratioText(a, b)}`, "t-ink t-small");
      return out;
    },
    work(v) {
      const A = v.p * v.x, B = v.q * v.x, a = A + v.n, b = B + v.n, gap = Math.abs(v.p - v.q);
      return [
        `now A has ${v.p} parts and B has ${v.q}. One part is ${v.x} years: A = ${v.p} × ${v.x} = ${A}, B = ${v.q} × ${v.x} = ${B}`,
        v.n === 0 ? `pick "years later" to move both ages by the same number of years` : `${when(v.n)}: A = ${A} ${v.n > 0 ? "+" : "-"} ${Math.abs(v.n)} = ${a}, B = ${B} ${v.n > 0 ? "+" : "-"} ${Math.abs(v.n)} = ${b}, so the ratio is <b>${ratioText(a, b)}</b>`,
        `the same years added to both change the ratio but not the gap: ${gap} part${gap === 1 ? "" : "s"} = ${gap * v.x} years, then and now`,
      ];
    },
  });
})();
