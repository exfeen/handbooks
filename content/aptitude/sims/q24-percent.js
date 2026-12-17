// Percentage: a hundred squares, changes one after another, more than and less than, year after year.
(() => {
  const { svg, fmt, mixed } = APT;

  // 16.667 -> "16 2/3", 12.5 -> "12 1/2", 37 -> "37"
  const nice = (x) => {
    if (Math.abs(x * 100 - Math.round(x * 100)) < 1e-6) return fmt(x);
    for (let d = 3; d <= 12; d++) if (Math.abs(x * d - Math.round(x * d)) < 0.02) return mixed(Math.round(x * d) / d);
    return fmt(x);
  };
  // p% as a fraction in lowest terms, when one with a small bottom exists
  const asFraction = (p) => {
    for (let d = 1; d <= 20; d++) {
      const n = Math.round((p / 100) * d);
      if (Math.abs((p / 100) * d - n) < 0.002) return d === 1 ? String(n) : `${n}/${d}`;
    }
    return `${nice(p)}/100`;
  };
  const term = (x) => (x < 0 ? `(${nice(x)})` : nice(x));
  const signed = (x) => (x > 0 ? "+" : x < 0 ? "-" : "") + nice(Math.abs(x));
  const box = (x, y, w, h, cls) => (w > 0.2 && h > 0.2 ? `<rect class="${cls}" x="${fmt(x, 1)}" y="${fmt(y, 1)}" width="${fmt(w, 1)}" height="${fmt(h, 1)}"/>` : "");

  APT.sim("q24-grid", {
    title: "per cent means out of every hundred",
    controls: {
      p: { label: "per cent", min: 0, max: 100, step: 1, v: 25, unit: "%" },
      y: { label: "of", min: 10, max: 1000, step: 10, v: 200 },
    },
    height: 8,
    play: 3,
    draw(v, t, W) {
      const S = 160, c = S / 10, x0 = 16, y0 = 12, shown = v.p * t;
      let out = "";
      for (let i = 0; i < 100; i++) {
        const fill = APT.clamp(shown - i, 0, 1);
        out += box(x0 + (i % 10) * c, y0 + Math.floor(i / 10) * c, c * fill, c, "f-yellow");
      }
      for (let i = 0; i <= 10; i++) out += svg.line(x0 + i * c, y0, x0 + i * c, y0 + S, "s-grey") + svg.line(x0, y0 + i * c, x0 + S, y0 + i * c, "s-grey");
      if (W >= 420) {
        const tx = x0 + S + 24;
        out += svg.text(tx, 40, `${nice(shown)} of the 100 squares`, "t-ink");
        out += svg.text(tx, 72, `= ${nice(shown)}%`, "t-orange");
        out += svg.text(tx, 104, `= ${asFraction(v.p)} of the whole`, "t-grey t-small");
      }
      // the same share of a line y long
      const bx0 = 20, bx1 = W - 24, by = 216, part = (bx1 - bx0) * (shown / 100);
      out += box(bx0, by - 10, part, 20, "f-yellow") + svg.rect(bx0, by - 10, bx1 - bx0, 20, "s-ink");
      out += svg.text(bx0, by + 32, "0", "t-grey t-small", "middle") + svg.text(bx1, by + 32, fmt(v.y), "t-grey t-small", "middle");
      if (shown > 0) out += svg.text(APT.clamp(bx0 + part, 70, bx1 - 70), by - 18, `${nice(shown)}% of ${fmt(v.y)} = ${fmt((shown * v.y) / 100)}`, "t-orange t-small", "middle");
      return out;
    },
    work(v) {
      const val = (v.p * v.y) / 100, fr = asFraction(v.p);
      return [
        `${nice(v.p)}% means ${nice(v.p)} out of every 100: ${nice(v.p)} of the 100 squares are shaded`,
        `${nice(v.p)}% of ${fmt(v.y)} = ${fmt(v.y)} × ${nice(v.p)} ÷ 100 = <b>${fmt(val)}</b>`,
        fr.endsWith("/100") ? `no small fraction here, so work with ${nice(v.p)}/100 itself` : `as a fraction ${nice(v.p)}% = ${fr}, so it is also ${fmt(v.y)} × ${fr} = ${fmt(val)}`,
      ];
    },
  });

  APT.sim("q24-rect", {
    title: "two changes one after another: the corner piece is ab/100",
    controls: {
      a: { label: "first change", min: -50, max: 100, step: 5, v: 20, unit: "%" },
      b: { label: "second change", min: -50, max: 100, step: 5, v: 10, unit: "%" },
    },
    height: 8,
    play: 3,
    draw(v, t, W) {
      const one = v.one || "first", two = v.two || "second";
      // the scale comes from the final sizes, so it stays put while the picture plays
      const legend = W >= 520 ? 190 : 0, x0 = 48, yb = 224;
      const k = Math.min((W - x0 - 20 - legend) / Math.max(100, 100 + v.a), 180 / Math.max(100, 100 + v.b));
      const a = v.a * t, b = v.b * t;
      const X = (u) => x0 + u * k, Y = (u) => yb - u * k;
      const wn = 100 + a, hn = 100 + b, wm = Math.min(100, wn), hm = Math.min(100, hn);
      let out = box(X(0), Y(hm), wm * k, hm * k, "f-blue");
      // gained: in the new rectangle, not the old square
      if (a > 0) out += box(X(100), Y(Math.min(100, hn)), a * k, Math.min(100, hn) * k, "f-green");
      if (b > 0) out += box(X(0), Y(hn), wm * k, b * k, "f-green");
      if (a > 0 && b > 0) out += box(X(100), Y(hn), a * k, b * k, "f-yellow");
      // lost: in the old square, not the new rectangle
      if (a < 0) out += box(X(wn), Y(100), -a * k, 100 * k, "f-red");
      if (b < 0) out += box(X(0), Y(100), wm * k, -b * k, "f-red");
      out += svg.rect(X(0), Y(100), 100 * k, 100 * k, "s-grey dash");
      out += svg.rect(X(0), Y(hn), wn * k, hn * k, "s-blue");
      out += svg.text(X(0), yb + 22, `${one} ${signed(v.a)}%`, "t-blue t-small");
      out += svg.text(X(0), Y(Math.max(100, hn)) - 10, `${two} ${signed(v.b)}%`, "t-blue t-small");
      if (a > 0 && b > 0 && a * k > 26 && b * k > 18) out += svg.text(X(100 + a / 2), Y(100 + b / 2) + 5, "ab", "t-ink t-small", "middle");
      const tx = W - legend;
      if (legend) {
        out += svg.text(tx, 60, "grey dashes: the old 100%", "t-grey t-small") + svg.text(tx, 92, "green: gained", "t-green t-small");
        out += svg.text(tx, 124, "red: lost", "t-red t-small") + svg.text(tx, 156, "yellow: the corner", "t-orange t-small");
        out += svg.text(tx, 188, "blue: kept", "t-blue t-small");
      }
      return out;
    },
    work(v) {
      const net = v.a + v.b + (v.a * v.b) / 100;
      return [
        `start at 100 × 100 = 10,000, call it 100%. Then ${100 + v.a} × ${100 + v.b} = ${fmt((100 + v.a) * (100 + v.b))}`,
        `net change = a + b + ab/100 = ${nice(v.a)} + ${term(v.b)} + (${nice(v.a)} × ${term(v.b)})/100 = <b>${signed(net)}%</b>`,
        net === 0 ? `the two changes cancel exactly: the area is back to 10,000` : `the ab/100 = ${signed((v.a * v.b) / 100)}% is the corner: the second change acts on the first one too`,
      ];
    },
  });

  APT.sim("q24-compare", {
    title: "more than and less than: the same gap, a different base",
    controls: {
      x: { label: "by", min: 5, max: 100, step: 5, v: 25, unit: "%" },
      mode: { label: "A is", pick: ["more", "less"], v: "more" },
    },
    height: 6,
    draw(v, t, W) {
      const more = v.mode === "more", x = more ? v.x : Math.min(v.x, 95), A = more ? 100 + x : 100 - x;
      const x0 = 44, k = (W - x0 - 30) / 200, yB = 40, yA = 120;
      let out = svg.text(16, yB + 5, "B", "t-blue") + svg.text(16, yA + 5, "A", "t-red");
      out += svg.rect(x0, yB - 12, 100 * k, 24, "s-blue", "f-blue") + svg.rect(x0, yA - 12, A * k, 24, "s-red", "f-red");
      out += svg.text(x0 + 50 * k, yB + 5, "100", "t-blue t-small", "middle") + svg.text(x0 + (A * k) / 2, yA + 5, fmt(A), "t-red t-small", "middle");
      const g0 = x0 + Math.min(100, A) * k, g1 = x0 + Math.max(100, A) * k, gy = more ? yA : yB;
      out += box(g0, gy - 12, g1 - g0, 24, "f-yellow");
      out += svg.dashed(x0 + 100 * k, yB + 12, x0 + 100 * k, yA - 12, "s-grey");
      out += svg.span(g0, g1, more ? yA + 34 : yB + 34, "");
      out += svg.text(APT.clamp((g0 + g1) / 2, 40, W - 40), (more ? yA : yB) + 54, `gap ${fmt(x)}`, "t-orange t-small", "middle");
      return out;
    },
    work(v) {
      const more = v.mode === "more", x = more ? v.x : Math.min(v.x, 95), A = more ? 100 + x : 100 - x;
      return [
        `take B = 100, so A = 100 ${more ? "+" : "-"} ${fmt(x)} = ${fmt(A)}. The gap is ${fmt(x)}`,
        `A is ${more ? "more" : "less"} than B by gap ÷ B = ${fmt(x)}/100 = ${fmt(x)}%`,
        `B is ${more ? "less" : "more"} than A by gap ÷ A = ${fmt(x)}/${fmt(A)} × 100 = <b>${nice((100 * x) / A)}%</b>: the same gap over a ${more ? "bigger" : "smaller"} base`,
      ];
    },
  });

  APT.sim("q24-years", {
    title: "year after year: each change is taken on the new value",
    controls: {
      p: { label: "start", min: 1000, max: 100000, step: 1000, v: 10000 },
      r: { label: "change", min: -50, max: 50, step: 5, v: 10, unit: "% a year" },
      n: { label: "years", min: 1, max: 6, step: 1, v: 3 },
    },
    height: 7,
    play: 4,
    draw(v, t, W) {
      const n = Math.round(v.n), f = 1 + v.r / 100, vals = [], flat = [];
      for (let i = 0; i <= n; i++) { vals.push(v.p * f ** i); flat.push(v.p * (1 + (v.r * i) / 100)); }
      const top = Math.max(...vals, ...flat), x0 = 20, x1 = W - 20, yb = 196, hk = 140 / top;
      const step = (x1 - x0) / (n + 1), bw = Math.min(46, step * 0.6), seen = t * n;
      let out = svg.line(x0, yb, x1, yb, "s-grey");
      vals.forEach((val, i) => {
        const cx = x0 + step * (i + 0.5), grow = i === 0 ? 1 : APT.clamp(seen - (i - 1), 0, 1), h = val * hk * grow;
        if (h > 0.5) out += svg.rect(cx - bw / 2, yb - h, bw, h, i === 0 ? "s-grey" : "s-blue", i === 0 ? "f-grey" : "f-blue");
        out += svg.text(cx, yb + 22, i === 0 ? "start" : `yr ${i}`, "t-grey t-small", "middle");
        if (grow >= 1 && (i === 0 || i === n || step >= 74)) out += svg.text(cx, yb - h - 8, fmt(val, 0), "t-blue t-small", "middle");
      });
      // the same amount added every year, for comparison
      const line = flat.map((val, i) => [x0 + step * (i + 0.5), yb - Math.max(0, val) * hk]);
      out += svg.path(line, "s-orange dash");
      out += svg.text(x0, 16, "orange dashes: the same amount each year", "t-orange t-small");
      return out;
    },
    work(v) {
      const n = Math.round(v.n), f = 1 + v.r / 100, end = v.p * f ** n, all = (f ** n - 1) * 100;
      return [
        `each year the value is multiplied by 1 ${v.r < 0 ? "-" : "+"} ${Math.abs(v.r)}/100 = ${fmt(f)}`,
        `after ${n} year${n > 1 ? "s" : ""}: ${fmt(v.p)} × ${fmt(f)}<sup>${n}</sup> = <b>${fmt(end)}</b>`,
        `change in all: ${signed(all)}%, not ${n} × ${fmt(v.r)} = ${fmt(n * v.r)}%, because each year's ${fmt(Math.abs(v.r))}% is taken on the new value`,
      ];
    },
  });
})();
