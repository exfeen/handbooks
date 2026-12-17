// Compound Interest: interest on interest, compounding more often, the doubling pattern.
(() => {
  const { svg, fmt, mixed } = APT;

  const nice = (x) => {
    if (Math.abs(x * 100 - Math.round(x * 100)) < 1e-6) return fmt(x);
    for (let d = 3; d <= 12; d++) if (Math.abs(x * d - Math.round(x * d)) < 0.002) return mixed(Math.round(x * d) / d);
    return fmt(x);
  };
  const rs = (x) => "Rs " + (Math.abs(x - Math.round(x)) < 0.005 ? fmt(x) : x.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
  const box = (x, y, w, h, cls) => (w > 0.2 && h > 0.2 ? `<rect class="${cls}" x="${fmt(x, 1)}" y="${fmt(y, 1)}" width="${fmt(w, 1)}" height="${fmt(h, 1)}"/>` : "");

  APT.sim("q18-grow", {
    title: "compound interest: simple interest plus interest on the interest",
    controls: {
      P: { label: "principal", min: 1000, max: 50000, step: 500, v: 10000, unit: "Rs" },
      R: { label: "rate", min: 1, max: 30, step: 1, v: 10, unit: "% a year" },
      n: { label: "years", min: 1, max: 8, step: 1, v: 3 },
    },
    height: 7,
    play: 4,
    draw(v, t, W) {
      const n = Math.round(v.n), f = 1 + v.R / 100, I = (v.P * v.R) / 100, top = v.P * f ** n;
      const x0 = 16, x1 = W - 16, yb = 192, hk = 140 / top, step = (x1 - x0) / (n + 1), bw = Math.min(46, step * 0.7), seen = t * n;
      let out = svg.line(x0, yb, x1, yb, "s-grey");
      for (let i = 0; i <= n; i++) {
        const cx = x0 + step * (i + 0.5), label = i === 0 ? (step >= 40 ? "start" : "0") : `yr ${i}`;
        out += svg.text(cx, yb + 22, step >= 36 || i === 0 || i === n ? label : String(i), "t-grey t-small", "middle");
        if (i > 0 && seen < i - 1e-9) continue;
        const hp = v.P * hk, simple = I * i, extra = v.P * f ** i - v.P - simple;
        out += svg.rect(cx - bw / 2, yb - hp, bw, hp, "s-blue", "f-blue");
        for (let y = 0; y < i; y++) {
          const y0 = yb - hp - I * hk * (y + 1);
          out += box(cx - bw / 2, y0, bw, I * hk, "f-yellow") + svg.line(cx - bw / 2, y0, cx + bw / 2, y0, "s-orange");
        }
        const ytop = yb - hp - simple * hk;
        out += box(cx - bw / 2, ytop - extra * hk, bw, extra * hk, "f-red");
        if (i === 0 || i === n) out += svg.text(cx, ytop - extra * hk - 8, fmt(v.P * f ** i, 0), "t-blue t-small", "middle");
      }
      out += svg.text(x0, 14, "yellow: simple. red: interest on interest", "t-grey t-small");
      return out;
    },
    work(v) {
      const n = Math.round(v.n), f = 1 + v.R / 100, A = v.P * f ** n, CI = A - v.P, SI = (v.P * v.R * n) / 100;
      return [
        `each year the money is multiplied by 1 + ${fmt(v.R)}/100 = ${fmt(f)}, so A = ${fmt(v.P)} × ${fmt(f)}<sup>${n}</sup> = <b>${rs(A)}</b>`,
        `CI = A - P = ${rs(CI)}. Simple interest for the same time would be ${fmt(v.P)} × ${fmt(v.R)} × ${n}/100 = ${rs(SI)}`,
        `CI - SI = ${rs(CI - SI)}: the red blocks, interest earned on earlier interest`,
      ];
    },
  });

  const FREQ = { yearly: [1, "year"], "half-yearly": [2, "half year"], quarterly: [4, "quarter"] };

  APT.sim("q18-often", {
    title: "compounding more often: a smaller rate, more times",
    controls: {
      P: { label: "principal", min: 1000, max: 50000, step: 1000, v: 10000, unit: "Rs" },
      R: { label: "rate", min: 2, max: 40, step: 2, v: 20, unit: "% a year" },
      n: { label: "time", min: 0.5, max: 4, step: 0.5, v: 1, unit: "years" },
      every: { label: "added", pick: ["yearly", "half-yearly", "quarterly"], v: "half-yearly" },
    },
    height: 7,
    play: 4,
    draw(v, t, W) {
      const [k] = FREQ[v.every], r = v.R / 100 / k, steps = Math.round(v.n * k), A = v.P * (1 + r) ** steps;
      const x0 = 56, x1 = W - 24, y0 = 192, y1 = 36, px = (yr) => x0 + (yr / v.n) * (x1 - x0), py = (a) => y0 - ((a - v.P) / Math.max(A - v.P, 1)) * (y0 - y1) * 0.9;
      let out = svg.line(x0, y0, x1, y0, "s-grey") + svg.line(x0, y0, x0, y1 - 16, "s-grey");
      out += svg.text(x0 - 8, py(v.P) + 5, fmt(v.P / 1000) + "k", "t-grey t-small", "end");
      for (let yr = 0; yr <= v.n + 1e-9; yr += v.n > 2 ? 1 : 0.5) out += svg.text(px(yr), y0 + 20, fmt(yr), "t-grey t-small", "middle");
      // yearly steps for comparison, at whole years
      const yearly = [[px(0), py(v.P)]];
      for (let y = 1; y <= Math.floor(v.n + 1e-9); y++) yearly.push([px(y), py(v.P * (1 + v.R / 100) ** (y - 1))], [px(y), py(v.P * (1 + v.R / 100) ** y)]);
      yearly.push([px(v.n), yearly[yearly.length - 1][1]]);
      out += svg.path(yearly, "s-grey dash");
      // the chosen steps, drawn up to the time reached
      const now = t * v.n, pts = [[px(0), py(v.P)]];
      for (let j = 1; j <= steps; j++) {
        const at = j / k;
        if (at > now + 1e-9) break;
        pts.push([px(at), py(v.P * (1 + r) ** (j - 1))], [px(at), py(v.P * (1 + r) ** j)]);
      }
      const last = pts[pts.length - 1];
      if (px(now) > last[0] + 0.5) pts.push([px(now), last[1]]);
      out += svg.path(pts, "s-blue");
      for (let j = 1; j <= steps && j / k <= now + 1e-9; j++) out += svg.dot(px(j / k), py(v.P * (1 + r) ** j), 3.5, "f-ink");
      if (t >= 1) out += svg.text(x1, py(A) - 10, rs(A), "t-blue t-small", "end");
      out += svg.text(x0, 16, "blue: " + v.every + ". dashes: yearly", "t-grey t-small");
      return out;
    },
    work(v) {
      const [k, per] = FREQ[v.every], r = v.R / k, steps = Math.round(v.n * k), A = v.P * (1 + r / 100) ** steps;
      const eff = ((1 + r / 100) ** k - 1) * 100;
      return [
        `${v.every}: the rate is split into ${k} part${k > 1 ? "s" : ""}, ${fmt(v.R)}/${k} = ${nice(r)}% each ${per}, and there are ${fmt(v.n)} × ${k} = ${steps} of them`,
        `amount = ${fmt(v.P)} × (1 + ${nice(r)}/100)<sup>${steps}</sup> = <b>${rs(A)}</b>`,
        `effective yearly rate = ((1 + ${nice(r)}/100)<sup>${k}</sup> - 1) × 100 = ${fmt(eff, 4)}%${k > 1 ? `, a little more than ${fmt(v.R)}%: interest starts earning sooner` : ""}`,
      ];
    },
  });

  APT.sim("q18-double", {
    title: "the years add, the times multiply",
    controls: {
      d: { label: "every", min: 1, max: 20, step: 1, v: 5, unit: "years" },
      b: { label: "the money becomes", pick: [2, 3], v: 2 },
    },
    height: 7,
    play: 5,
    draw(v, t, W) {
      const x0 = 30, x1 = W - 30, yb = 180, step = (x1 - x0) / 3, bw = Math.min(40, step * 0.45), top = v.b ** 3, hk = 140 / top, now = t * 3;
      let out = svg.line(x0 - 10, yb, x1 + 10, yb, "s-grey");
      for (let i = 0; i <= 3; i++) {
        const cx = x0 + step * i, grown = Math.min(now, i), h = Math.max(1, v.b ** grown * hk);
        out += svg.rect(cx - bw / 2, yb - h, bw, h, "s-green", "f-green");
        out += svg.text(cx, yb + 22, i ? `${v.d * i} yr` : "start", "t-grey t-small", "middle");
        if (now >= i - 1e-9) out += svg.text(cx, yb - h - 8, i ? `${v.b ** i}P` : "P", "t-green t-small", "middle");
        if (i < 3) out += svg.arrow(cx + bw / 2 + 4, 40, cx + step - bw / 2 - 4, 40, "s-orange") + svg.text(cx + step / 2, 30, `×${v.b}`, "t-orange t-small", "middle");
      }
      return out;
    },
    work(v) {
      const rate = (v.b ** (1 / v.d) - 1) * 100;
      return [
        `every ${v.d} years the money is multiplied by ${v.b}, because each ${v.d} years starts from the new, bigger amount`,
        `so ${v.b}× in ${v.d} years, ${v.b ** 2}× in ${2 * v.d} years and <b>${v.b ** 3}× in ${3 * v.d} years</b>`,
        `the yearly rate that does it is about ${fmt(rate, 1)}% (from (1 + R/100)<sup>${v.d}</sup> = ${v.b})`,
      ];
    },
  });
})();
