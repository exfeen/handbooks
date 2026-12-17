// Ratio and Proportion: sharing in a ratio, joining two ratios, coins in a bag, direct and inverse variation.
(() => {
  const { svg, fmt, mixed, gcd } = APT;
  const lcm = (a, b) => (a / gcd(a, b)) * b;
  const COL = [["s-blue", "f-blue", "t-blue"], ["s-green", "f-green", "t-green"], ["s-orange", "f-orange", "t-orange"]];
  const money = (x) => (Number.isInteger(x) ? fmt(x) : x.toFixed(2));
  const nice = (x) => (Math.abs(x - Math.round(x)) < 1e-9 ? fmt(x) : mixed(x));

  // ---------- an amount cut into equal parts
  APT.sim("q20-split", {
    title: "sharing in a ratio: cut the amount into equal parts first",
    controls: {
      total: { label: "amount", min: 100, max: 10000, step: 100, v: 1200 },
      a: { label: "A", min: 1, max: 12, step: 1, v: 3 },
      b: { label: "B", min: 1, max: 12, step: 1, v: 5 },
      c: { label: "C (0: no C)", min: 0, max: 12, step: 1, v: 0 },
    },
    height: 4,
    play: 4,
    draw(v, t, W) {
      const shares = [v.a, v.b].concat(v.c > 0 ? [v.c] : []), n = shares.reduce((s, x) => s + x, 0), part = v.total / n;
      const x0 = 16, x1 = W - 16, k = (x1 - x0) / n, shown = Math.round(t * n);
      let out = svg.text(x0, 18, `${fmt(v.total)} in the ratio ${shares.join(" : ")}`, "t-grey t-small"), at = 0;
      shares.forEach((s, i) => {
        for (let j = 0; j < s; j++, at++) out += at < shown ? svg.rect(x0 + at * k, 28, k, 30, COL[i][0], COL[i][1]) : svg.rect(x0 + at * k, 28, k, 30, "s-grey");
        const mid = x0 + (at - s / 2) * k;
        if (at <= shown) out += svg.text(mid, 80, `${"ABC"[i]} ${fmt(s * part)}`, COL[i][2] + " t-small", "middle");
      });
      out += svg.text(x0, 112, `${n} equal parts, each ${nice(part)}`, "t-ink t-small");
      return out;
    },
    work(v) {
      const shares = [v.a, v.b].concat(v.c > 0 ? [v.c] : []), n = shares.reduce((s, x) => s + x, 0), part = v.total / n;
      return [
        `a ratio of ${shares.join(" : ")} means ${shares.join(" + ")} = ${n} equal parts`,
        `one part = ${fmt(v.total)} ÷ ${n} = ${nice(part)}`,
        shares.map((s, i) => `${"ABC"[i]} gets ${s} × ${nice(part)} = <b>${nice(s * part)}</b>`).join(", "),
      ];
    },
  });

  // ---------- A : B and B : C joined through B
  APT.sim("q20-chain", {
    title: "joining A : B and B : C: make the two B's the same number",
    controls: {
      a: { label: "A", min: 1, max: 12, step: 1, v: 2 },
      b1: { label: "B in A : B", min: 1, max: 12, step: 1, v: 3 },
      b2: { label: "B in B : C", min: 1, max: 12, step: 1, v: 4 },
      c: { label: "C", min: 1, max: 12, step: 1, v: 5 },
    },
    height: 5,
    play: 3,
    draw(v, t, W) {
      const L = lcm(v.b1, v.b2), m1 = L / v.b1, m2 = L / v.b2;
      // before the play: each ratio as it is given; after: both scaled so that B is L
      const s1 = 1 + (m1 - 1) * t, s2 = 1 + (m2 - 1) * t, A = v.a * s1, B1 = v.b1 * s1, B2 = v.b2 * s2, C = v.c * s2;
      const x0 = 40, k = (W - x0 - 16) / Math.max(v.a * m1, L, v.c * m2, v.a, v.b1, v.b2, v.c);
      const row = (n, val, y, i) => svg.text(x0 - 10, y + 15, n, COL[i][2], "end") + svg.rect(x0, y, val * k, 20, COL[i][0], COL[i][1]) +
        (val * k > 30 ? svg.text(x0 + val * k - 6, y + 15, nice(val), COL[i][2] + " t-small", "end") : svg.text(x0 + val * k + 6, y + 15, nice(val), COL[i][2] + " t-small"));
      let out = row("A", A, 8, 0) + row("B", B1, 34, 1) + row("B", B2, 78, 1) + row("C", C, 104, 2);
      out += svg.text(x0, 70, t >= 1 ? `both B's are now ${L}` : "", "t-green t-small");
      out += svg.text(x0, 150, t >= 1 ? `A : B : C = ${APT.ratio(v.a * m1, L, v.c * m2)}` : `A : B = ${v.a} : ${v.b1} and B : C = ${v.b2} : ${v.c}`, "t-ink t-small");
      return out;
    },
    work(v) {
      const L = lcm(v.b1, v.b2), m1 = L / v.b1, m2 = L / v.b2;
      return [
        `B is ${v.b1} in the first ratio and ${v.b2} in the second. Make both equal to their LCM, ${L}`,
        `multiply A : B by ${m1}: ${v.a * m1} : ${L}. Multiply B : C by ${m2}: ${L} : ${v.c * m2}`,
        `so A : B : C = <b>${APT.ratio(v.a * m1, L, v.c * m2)}</b>, and A : C = ${APT.ratio(v.a * m1, v.c * m2)}`,
      ];
    },
  });

  // ---------- coins in a bag
  APT.sim("q20-coins", {
    title: "coins in a bag: price one set of coins, then count the sets",
    controls: {
      n1: { label: "₹1 coins", min: 1, max: 8, step: 1, v: 2 },
      n2: { label: "50 p coins", min: 1, max: 8, step: 1, v: 3 },
      n3: { label: "25 p coins", min: 1, max: 8, step: 1, v: 4 },
      total: { label: "bag holds ₹", min: 1, max: 500, step: 0.25, v: 54 },
    },
    height: 4,
    draw(v, t, W) {
      const rows = [["₹1", v.n1, 13], ["50 p", v.n2, 11], ["25 p", v.n3, 9]], x0 = 56;
      let out = "";
      rows.forEach(([name, n, r], i) => {
        const y = 18 + i * 32, gap = Math.min(30, (W - x0 - 20) / n);
        out += svg.text(x0 - 10, y + 5, name, COL[i][2] + " t-small", "end");
        for (let j = 0; j < n; j++) out += svg.circle(x0 + r + j * gap, y, r, COL[i][0], COL[i][1]);
      });
      const set = v.n1 + v.n2 * 0.5 + v.n3 * 0.25;
      out += svg.text(16, 118, `one set = ₹${money(set)}; the bag holds ${fmt(v.total / set)} sets`, "t-ink t-small");
      return out;
    },
    work(v) {
      const set = v.n1 + v.n2 * 0.5 + v.n3 * 0.25, sets = v.total / set, whole = Math.abs(sets - Math.round(sets)) < 1e-9;
      return [
        `the numbers of coins are ${v.n1} : ${v.n2} : ${v.n3}, so take one set: ${v.n1} × ₹1 + ${v.n2} × ₹0.50 + ${v.n3} × ₹0.25 = ₹${money(set)}`,
        `₹${money(v.total)} ÷ ₹${money(set)} = ${fmt(sets)} sets` + (whole ? "" : ": not a whole number, so no bag can hold exactly this"),
        whole ? `coins: <b>${v.n1 * sets} of ₹1, ${v.n2 * sets} of 50 p, ${v.n3 * sets} of 25 p</b>` : `change the amount to a multiple of ₹${money(set)}`,
      ];
    },
  });

  // ---------- direct and inverse variation
  APT.sim("q20-vary", {
    title: "direct and inverse: does y ÷ x stay the same, or x × y?",
    controls: {
      mode: { label: "y varies", pick: ["directly", "inversely"], v: "directly" },
      x1: { label: "known x", min: 1, max: 20, step: 1, v: 8 },
      y1: { label: "known y", min: 1, max: 30, step: 1, v: 12 },
      x: { label: "new x", min: 1, max: 20, step: 1, v: 15 },
    },
    height: 6,
    play: 3,
    draw(v, t, W) {
      const direct = v.mode === "directly", k = direct ? v.y1 / v.x1 : v.x1 * v.y1, f = (x) => (direct ? k * x : k / x);
      const xn = v.x1 + (v.x - v.x1) * t, yn = f(xn), xmax = 21, ymax = Math.max(v.y1, f(v.x), yn) * 1.25;
      const x0 = 44, y0 = 176, kx = (W - x0 - 16) / xmax, ky = 160 / ymax, P = (x, y) => [x0 + x * kx, y0 - Math.min(y, ymax) * ky];
      let out = svg.line(x0, y0, W - 16, y0, "s-grey") + svg.line(x0, y0, x0, 12, "s-grey");
      out += svg.text(W - 16, y0 - 6, "x", "t-grey t-small", "end") + svg.text(x0 - 8, 22, "y", "t-grey t-small", "end");
      for (let x = 5; x <= 20; x += 5) out += svg.line(...P(x, 0), P(x, 0)[0], y0 + 5, "s-grey") + svg.text(P(x, 0)[0], y0 + 15, String(x), "t-grey t-small", "middle");
      const pts = [];
      for (let x = direct ? 0 : 0.3; x <= xmax; x += 0.25) if (f(x) <= ymax) pts.push(P(x, f(x)));
      if (pts.length > 1) out += svg.path(pts, "s-blue");
      if (!direct) {
        out += svg.rect(x0, P(0, v.y1)[1], v.x1 * kx, v.y1 * ky, "s-grey", "f-yellow");
        out += svg.rect(x0, P(0, yn)[1], xn * kx, yn * ky, "s-green", "f-green");
      } else out += svg.dashed(...P(xn, 0), ...P(xn, yn), "s-green") + svg.dashed(...P(v.x1, 0), ...P(v.x1, v.y1), "s-grey");
      out += svg.dot(...P(v.x1, v.y1), 5, "f-ink") + svg.dot(...P(xn, yn), 5, "f-ink");
      out += svg.text(P(xn, yn)[0] + 8, P(xn, yn)[1] - 8, `(${fmt(xn, 1)}, ${fmt(yn, 1)})`, "t-green t-small");
      if (Math.abs(xn - v.x1) * kx > 60) out += svg.text(P(v.x1, v.y1)[0] + 8, P(v.x1, v.y1)[1] - 8, `(${v.x1}, ${v.y1})`, "t-ink t-small");
      return out;
    },
    work(v) {
      const direct = v.mode === "directly", k = direct ? v.y1 / v.x1 : v.x1 * v.y1, y = direct ? k * v.x : k / v.x;
      return direct ? [
        `directly: y ÷ x stays the same. ${v.y1} ÷ ${v.x1} = ${nice(k)}`,
        `at x = ${v.x}: y = ${nice(k)} × ${v.x} = <b>${nice(y)}</b>`,
        `double x and y doubles: the graph is a straight line through 0`,
      ] : [
        `inversely: x × y stays the same. ${v.x1} × ${v.y1} = ${fmt(k)}`,
        `at x = ${v.x}: y = ${fmt(k)} ÷ ${v.x} = <b>${nice(y)}</b>`,
        `double x and y halves: the yellow and green boxes always have the same area, ${fmt(k)}`,
      ];
    },
  });
})();
