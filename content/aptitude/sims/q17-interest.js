// Simple Interest: the same interest every year, when money doubles, two sums at two rates.
(() => {
  const { svg, fmt, mixed } = APT;

  const nice = (x) => {
    if (Math.abs(x * 100 - Math.round(x * 100)) < 1e-6) return fmt(x);
    for (let d = 3; d <= 12; d++) if (Math.abs(x * d - Math.round(x * d)) < 0.002) return mixed(Math.round(x * d) / d);
    return fmt(x);
  };
  const rs = (x) => "Rs " + (Math.abs(x - Math.round(x)) < 0.005 ? fmt(x) : x.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
  const box = (x, y, w, h, cls) => (w > 0.2 && h > 0.2 ? `<rect class="${cls}" x="${fmt(x, 1)}" y="${fmt(y, 1)}" width="${fmt(w, 1)}" height="${fmt(h, 1)}"/>` : "");

  APT.sim("q17-stack", {
    title: "simple interest: the same block of interest is added every year",
    controls: {
      P: { label: "principal", min: 1000, max: 50000, step: 500, v: 5000, unit: "Rs" },
      R: { label: "rate", min: 1, max: 20, step: 0.5, v: 8, unit: "% a year" },
      T: { label: "time", min: 0.5, max: 10, step: 0.5, v: 3, unit: "years" },
    },
    height: 7,
    play: 4,
    draw(v, t, W) {
      const n = Math.ceil(v.T - 1e-9), I = (v.P * v.R) / 100, top = v.P + I * v.T;
      const x0 = 16, x1 = W - 16, yb = 192, hk = 150 / top, step = (x1 - x0) / (n + 1), bw = Math.min(44, step * 0.7);
      const seen = t * v.T;
      let out = svg.line(x0, yb, x1, yb, "s-grey");
      for (let i = 0; i <= n; i++) {
        const cx = x0 + step * (i + 0.5), years = Math.min(i, v.T), shown = Math.min(years, seen), hp = v.P * hk;
        const label = i === 0 || i === n || step >= 30 || i % 2 === 0 ? (i === 0 ? (step >= 40 ? "start" : "0") : String(years)) : "";
        if (i > 0 && seen <= i - 1 + 1e-9) {
          out += svg.text(cx, yb + 22, label, "t-grey t-small", "middle");
          continue;
        }
        out += svg.rect(cx - bw / 2, yb - hp, bw, hp, "s-blue", "f-blue");
        // one yellow block for each year (part of a block for part of a year)
        for (let y = 0; y < shown - 1e-9; y++) {
          const part = Math.min(1, shown - y), h = I * hk * part, y0 = yb - hp - I * hk * y - h;
          out += box(cx - bw / 2, y0, bw, h, "f-yellow") + svg.line(cx - bw / 2, y0, cx + bw / 2, y0, "s-orange");
        }
        out += svg.text(cx, yb + 22, label, "t-grey t-small", "middle");
        if (i === n || i === 0) out += svg.text(cx, yb - hp - I * hk * shown - 8, fmt(v.P + I * shown, 0), "t-blue t-small", "middle");
      }
      out += svg.text(x0, 14, "blue: the sum. yellow: a year's interest", "t-grey t-small");
      return out;
    },
    work(v) {
      const I = (v.P * v.R) / 100, SI = I * v.T;
      return [
        `one year's interest = P × R/100 = ${fmt(v.P)} × ${fmt(v.R)}/100 = ${rs(I)}, the same every year`,
        `SI = P × R × T/100 = ${fmt(v.P)} × ${fmt(v.R)} × ${fmt(v.T)}/100 = <b>${rs(SI)}</b>`,
        `amount = P + SI = ${fmt(v.P)} + ${fmt(SI)} = ${rs(v.P + SI)}`,
      ];
    },
  });

  APT.sim("q17-double", {
    title: "when does the money become 2, 3 or 4 times?",
    controls: {
      R: { label: "rate", min: 2, max: 25, step: 0.5, v: 10, unit: "% a year" },
      times: { label: "becomes", pick: [2, 3, 4], v: 2 },
    },
    height: 7,
    play: 4,
    draw(v, t, W) {
      const need = ((v.times - 1) * 100) / v.R, X = Math.max(10, Math.ceil((need * 1.15) / 5) * 5), Y = v.times + 0.5;
      const x0 = 40, x1 = W - 20, y0 = 196, y1 = 20, px = (yr) => x0 + (yr / X) * (x1 - x0), py = (m) => y0 - ((m - 0.5) / (Y - 0.5)) * (y0 - y1);
      let out = svg.line(x0, y0, x1, y0, "s-grey") + svg.line(x0, y0, x0, y1, "s-grey");
      for (let k = 1; k <= v.times; k++) {
        out += svg.dashed(x0, py(k), x1, py(k), k === 1 ? "s-blue" : "s-grey") + svg.text(x0 - 8, py(k) + 5, `${k}P`, k === 1 ? "t-blue t-small" : "t-grey t-small", "end");
      }
      const ticks = X <= 20 ? 5 : X <= 60 ? 10 : 20;
      for (let yr = 0; yr <= X + 1e-9; yr += ticks) out += svg.text(px(yr), y0 + 20, String(yr), "t-grey t-small", "middle");
      const endYr = Math.min(X, ((Y - 1) * 100) / v.R);
      out += svg.line(px(0), py(1), px(endYr), py(1 + (v.R * endYr) / 100), "s-green");
      for (let k = 2; k <= v.times; k++) {
        const yr = ((k - 1) * 100) / v.R;
        out += svg.dashed(px(yr), py(k), px(yr), y0, "s-orange") + svg.dot(px(yr), py(k), 4, "f-ink");
        if (k === v.times || px(yr) - px(((k - 2) * 100) / v.R) > 40) out += svg.text(px(yr) + 8, py(k) + 18, `${nice(yr)} yr`, "t-orange t-small");
      }
      const now = t * need;
      out += svg.circle(px(now), py(1 + (v.R * now) / 100), 6, "s-green", "f-green");
      return out;
    },
    work(v) {
      const one = 100 / v.R, need = (v.times - 1) * one;
      return [
        `each year adds R% of P, so after T years the money is P × (1 + R × T/100): a straight line`,
        `to become ${v.times} times, the interest must be ${v.times - 1}P: R × T = ${(v.times - 1) * 100}, so T = ${(v.times - 1) * 100}/${fmt(v.R)} = <b>${nice(need)} years</b>`,
        `each extra P of interest takes the same 100/R = ${nice(one)} years`,
      ];
    },
  });

  APT.sim("q17-split", {
    title: "two parts of one sum at two rates",
    controls: {
      S: { label: "total", min: 1000, max: 50000, step: 1000, v: 10000, unit: "Rs" },
      x: { label: "first part", min: 0, max: 50000, step: 100, v: 4000, unit: "Rs" },
      r1: { label: "first rate", min: 1, max: 20, step: 0.5, v: 8, unit: "%" },
      r2: { label: "second rate", min: 1, max: 20, step: 0.5, v: 10, unit: "%" },
      T: { label: "time", min: 1, max: 10, step: 1, v: 1, unit: "years" },
    },
    height: 6,
    draw(v, t, W) {
      const x = Math.min(v.x, v.S), y = v.S - x, i1 = (x * v.r1 * v.T) / 100, i2 = (y * v.r2 * v.T) / 100;
      const x0 = 16, len = W - 32, k = len / v.S, yb = 130, hk = 90 / Math.max(i1, i2, (v.S * 20 * v.T) / 100 / 2, 1);
      let out = svg.rect(x0, yb, Math.max(x * k, 1), 24, "s-blue", "f-blue") + svg.rect(x0 + x * k, yb, Math.max(y * k, 1), 24, "s-green", "f-green");
      out += box(x0, yb - i1 * hk, x * k, i1 * hk, "f-yellow") + box(x0 + x * k, yb - i2 * hk, y * k, i2 * hk, "f-yellow");
      if (x * k > 50) out += svg.text(x0 + (x * k) / 2, yb + 44, `${fmt(x)} at ${nice(v.r1)}%`, "t-blue t-small", "middle");
      if (y * k > 50) out += svg.text(x0 + x * k + (y * k) / 2, yb + 44, `${fmt(y)} at ${nice(v.r2)}%`, "t-green t-small", "middle");
      if (x * k > 50 && i1 * hk > 0) out += svg.text(x0 + (x * k) / 2, yb - i1 * hk - 8, fmt(i1), "t-orange t-small", "middle");
      if (y * k > 50 && i2 * hk > 0) out += svg.text(x0 + x * k + (y * k) / 2, yb - i2 * hk - 8, fmt(i2), "t-orange t-small", "middle");
      out += svg.text(x0, 16, "yellow: interest earned by each part", "t-grey t-small");
      return out;
    },
    work(v) {
      const x = Math.min(v.x, v.S), y = v.S - x, i1 = (x * v.r1 * v.T) / 100, i2 = (y * v.r2 * v.T) / 100;
      return [
        `first: ${fmt(x)} × ${nice(v.r1)} × ${v.T}/100 = ${rs(i1)}. second: ${fmt(y)} × ${nice(v.r2)} × ${v.T}/100 = ${rs(i2)}`,
        `total interest = <b>${rs(i1 + i2)}</b>${v.T > 1 ? `, or ${rs((i1 + i2) / v.T)} a year` : " in the year"}`,
        `the whole ${fmt(v.S)} earns as if at ${nice(((i1 + i2) * 100) / (v.S * v.T))}%, between the two rates and nearer the one with more money`,
      ];
    },
  });
})();
