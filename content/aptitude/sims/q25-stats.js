// Statistics: mean, median, mode and range on a dot plot (and what adding or multiplying does to them),
// deviations and their squares for variance and standard deviation, and a frequency table.
(() => {
  const { svg, fmt, mixed } = APT;
  const int = (x) => Math.round(Number(x));
  const nums = (s, def) => String(s ?? def).split(",").map(Number).filter((x) => isFinite(x));
  // 2.7 stays 2.7, but 5.333... is written 5 1/3
  const nice = (x) => (Math.abs(x * 100 - Math.round(x * 100)) < 1e-6 ? fmt(x) : mixed(x));
  const sum = (d) => d.reduce((a, b) => a + b, 0);
  const median = (d) => { const s = [...d].sort((a, b) => a - b), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
  function modes(d) {
    const c = new Map();
    for (const x of d) c.set(x, (c.get(x) || 0) + 1);
    const top = Math.max(...c.values());
    return top < 2 ? [] : [...c].filter(([, k]) => k === top).map(([x]) => x).sort((a, b) => a - b);
  }
  // a number line from lo to hi with about 6 round ticks
  function axis(lo, hi, x0, x1, y) {
    const span = hi - lo || 1, raw = span / 6, p = 10 ** Math.floor(Math.log10(raw));
    const step = [1, 2, 5, 10].map((m) => m * p).find((s) => s >= raw), X = (v) => x0 + ((v - lo) / span) * (x1 - x0);
    let out = svg.line(x0 - 6, y, x1 + 6, y, "s-grey");
    for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) out += svg.line(X(v), y - 4, X(v), y + 4, "s-grey") + svg.text(X(v), y + 20, fmt(v), "t-grey t-small", "middle");
    return { out, X };
  }

  APT.sim("q25-dots", {
    title: "mean, median, mode and range, and what adding or multiplying does to them",
    controls: {
      c: { label: "add to each", min: -10, max: 10, step: 1, v: 0 },
      k: { label: "multiply each by", pick: [1, 2, 3, 0.5], v: 1 },
    },
    height: 6,
    init(v) { v.data = String(v.data ?? "2,4,4,5,7,9,11"); },
    draw(v, t, W) {
      const d = nums(v.data, "2,4,4,5,7,9,11").map((x) => x * v.k + v.c), lo = Math.min(...d), hi = Math.max(...d);
      const { out: ax, X } = axis(lo, hi, 30, W - 30, 126);
      let out = ax;
      const seen = new Map(), mo = modes(d), mean = sum(d) / d.length, med = median(d);
      for (const x of d) {
        const k = seen.get(x) || 0;
        seen.set(x, k + 1);
        out += svg.circle(X(x), 112 - k * 18, 7, mo.includes(x) ? "s-green" : "s-ink", mo.includes(x) ? "f-green" : "f-paper");
      }
      out += svg.poly([[X(mean), 154], [X(mean) - 7, 168], [X(mean) + 7, 168]], "s-red", "f-red");
      out += svg.text(X(mean), 186, `mean ${nice(mean)}`, "t-red t-small", X(mean) < 60 ? "start" : X(mean) > W - 60 ? "end" : "middle");
      out += svg.dashed(X(med), 30, X(med), 120, "s-blue") + svg.text(X(med), 22, `median ${fmt(med)}`, "t-blue t-small", X(med) < 60 ? "start" : X(med) > W - 60 ? "end" : "middle");
      return out;
    },
    work(v) {
      const base = nums(v.data, "2,4,4,5,7,9,11"), d = base.map((x) => x * v.k + v.c), mo = modes(d);
      const sorted = [...d].sort((a, b) => a - b), mean = sum(d) / d.length;
      const how = v.k === 1 && v.c === 0 ? "the numbers as given" : `each number × ${fmt(v.k)} ${v.c < 0 ? "-" : "+"} ${fmt(Math.abs(v.c))}`;
      return [
        `${how}: ${sorted.map((x) => fmt(x)).join(", ")}; mean = ${fmt(sum(d))} ÷ ${d.length} = <b>${nice(mean)}</b>`,
        `median (the middle once sorted) = ${fmt(median(d))}; mode (most often) = ${mo.length ? mo.map((x) => fmt(x)).join(" and ") : "none"}; range = ${fmt(sorted[sorted.length - 1])} - ${fmt(sorted[0])} = ${fmt(sorted[sorted.length - 1] - sorted[0])}`,
        `adding to each value moves the mean, median and mode but not the range; multiplying multiplies all four. Range: ${fmt(Math.max(...base) - Math.min(...base))} before, ${fmt(sorted[sorted.length - 1] - sorted[0])} now`,
      ];
    },
  });

  APT.sim("q25-spread", {
    title: "spread: how far the values sit from the mean, squared and averaged",
    controls: { s: { label: "stretch", min: 0, max: 2, step: 0.25, v: 1 } },
    height: 7,
    init(v) { v.data = String(v.data ?? "2,4,6,8,10"); },
    draw(v, t, W) {
      const base = nums(v.data, "2,4,6,8,10"), m0 = sum(base) / base.length, d = base.map((x) => m0 + v.s * (x - m0));
      const mean = m0, lo = Math.min(...d, mean - 1), hi = Math.max(...d, mean + 1);
      const { out: ax, X } = axis(lo, hi, 30, W - 30, 96);
      let out = ax + svg.dashed(X(mean), 14, X(mean), 96, "s-red") + svg.text(X(mean), 12, `mean ${fmt(mean)}`, "t-red t-small", "middle");
      d.forEach((x, i) => {
        const y = 26 + i * Math.min(13, 64 / d.length);
        if (Math.abs(x - mean) > 1e-9) out += svg.line(X(mean), y, X(x), y, x > mean ? "s-orange" : "s-blue");
        out += svg.dot(X(x), y, 3.5);
      });
      // each deviation squared, drawn as a square
      // drawn to one scale for every stretch, so the squares grow as the values spread
      const devs = d.map((x) => x - mean), big = 2 * Math.max(...base.map((x) => Math.abs(x - m0)), 1e-9);
      const side = Math.min(60, (W - 20) / d.length - 8), k = side / big;
      devs.forEach((e, i) => {
        const a = Math.abs(e) * k, x = 10 + i * (side + 8);
        if (a > 0.5) out += svg.rect(x, 216 - a - 10, a, a, e > 0 ? "s-orange" : "s-blue", "f-yellow");
        out += svg.text(x, 222, fmt(e * e, 2), "t-small");
      });
      out += svg.text(W - 10, 132, "squares of the gaps", "t-grey t-small", "end");
      return out;
    },
    work(v) {
      const base = nums(v.data, "2,4,6,8,10"), n = base.length, m = sum(base) / n, d = base.map((x) => m + v.s * (x - m));
      const dev = d.map((x) => x - m), sq = dev.map((e) => e * e), vr = sum(sq) / n;
      return [
        `values ${d.map((x) => fmt(x)).join(", ")}; mean ${fmt(m)}; gaps from the mean ${dev.map((e) => fmt(e)).join(", ")} (they always add to 0)`,
        `squares of the gaps ${sq.map((e) => fmt(e)).join(", ")}; variance = their average = ${fmt(sum(sq))} ÷ ${n} = <b>${fmt(vr)}</b>`,
        `standard deviation = √variance = <b>${fmt(Math.sqrt(vr))}</b>: stretch the values ×2 and it doubles; shift them and it stays`,
      ];
    },
  });

  APT.sim("q25-table", {
    title: "a frequency table: how many times each value comes up",
    controls: {
      f1: { label: "how many 1s", min: 0, max: 12, step: 1, v: 3 },
      f2: { label: "2s", min: 0, max: 12, step: 1, v: 5 },
      f3: { label: "3s", min: 0, max: 12, step: 1, v: 8 },
      f4: { label: "4s", min: 0, max: 12, step: 1, v: 3 },
      f5: { label: "5s", min: 0, max: 12, step: 1, v: 1 },
    },
    height: 6,
    draw(v, t, W) {
      const f = [v.f1, v.f2, v.f3, v.f4, v.f5].map(int), N = sum(f), top = Math.max(...f, 1);
      const x0 = 90, bw = Math.min(70, (W - x0 - 10) / 5 - 8), k = 96 / top, y0 = 118;
      let out = svg.text(4, y0 + 22, "value x", "t-grey t-small") + svg.text(4, y0 + 46, "running total", "t-grey t-small");
      let run = 0;
      const m = modes([].concat(...f.map((c, i) => Array(c).fill(i + 1))));
      f.forEach((c, i) => {
        const x = x0 + i * (bw + 8), hot = m.includes(i + 1);
        run += c;
        if (c) out += svg.rect(x, y0 - c * k, bw, c * k, hot ? "s-green" : "s-blue", hot ? "f-green" : "f-blue");
        out += svg.text(x + bw / 2, y0 - c * k - 6, String(c), "t-small", "middle");
        out += svg.text(x + bw / 2, y0 + 22, String(i + 1), "t-small", "middle");
        out += svg.text(x + bw / 2, y0 + 46, String(run), "t-orange t-small", "middle");
      });
      out += svg.line(x0 - 4, y0, x0 + 5 * (bw + 8), y0, "s-grey");
      out += svg.text(4, 20, `${N} values in all`, "t-grey t-small");
      return out;
    },
    work(v) {
      const f = [v.f1, v.f2, v.f3, v.f4, v.f5].map(int), N = sum(f), fx = sum(f.map((c, i) => c * (i + 1)));
      if (!N) return ["no values yet: move a slider", "the table is empty", "so there is no mean, median or mode"];
      const all = [].concat(...f.map((c, i) => Array(c).fill(i + 1))), mo = modes(all);
      const pos = N % 2 ? `the ${(N + 1) / 2}th value` : `the ${N / 2}th and ${N / 2 + 1}th values`;
      return [
        `mean = Σfx ÷ Σf = (${f.map((c, i) => `${c}×${i + 1}`).join(" + ")}) ÷ ${N} = ${fx} ÷ ${N} = <b>${nice(fx / N)}</b>`,
        `median: ${N} values in order, so ${pos}; the running totals show where they fall: <b>${fmt(median(all))}</b>`,
        `mode: the value with the tallest bar: <b>${mo.length ? mo.join(" and ") : "none, every value comes up once"}</b>`,
      ];
    },
  });
})();
