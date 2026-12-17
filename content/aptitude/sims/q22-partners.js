// Partnership: profit shared by capital × time, money added or taken out part way, a working partner's pay.
(() => {
  const { svg, fmt, mixed } = APT;
  const COL = [["s-blue", "f-blue", "t-blue"], ["s-green", "f-green", "t-green"], ["s-orange", "f-orange", "t-orange"]];
  const nice = (x) => (Math.abs(x - Math.round(x)) < 1e-6 ? fmt(x) : mixed(x));

  // the profit as a bar cut in proportion to each partner's capital × months
  function profitBar(weights, profit, x0, x1, y) {
    const sum = weights.reduce((s, w) => s + w, 0);
    let out = "", at = x0;
    weights.forEach((w, i) => {
      const len = sum ? ((x1 - x0) * w) / sum : 0;
      if (len > 0.5) out += svg.rect(at, y, len, 20, COL[i][0], COL[i][1]);
      if (len > 64) out += svg.text(at + len / 2, y + 38, fmt((profit * w) / sum), COL[i][2] + " t-small", "middle");
      at += len;
    });
    return out + svg.text(x0, y - 6, `profit ${fmt(profit)}, shared in the same ratio`, "t-grey t-small");
  }
  function axis(x0, k, T, y) {
    let out = svg.line(x0, y, x0 + T * k, y, "s-grey");
    for (let m = 0; m <= T; m += 3) out += svg.line(x0 + m * k, y - 4, x0 + m * k, y + 4, "s-grey") + svg.text(x0 + m * k, y + 18, m + 3 > T && 3 * k >= 64 ? `${m} months` : String(m), "t-grey t-small", m + 3 > T && 3 * k >= 64 ? "end" : "middle");
    return out;
  }

  // ---------- capital × months
  APT.sim("q22-share", {
    title: "profit follows capital × time: each partner's money is a box, months wide",
    controls: {
      a: { label: "A puts in", min: 1000, max: 100000, step: 1000, v: 20000 },
      ta: { label: "for", min: 1, max: 12, step: 1, v: 12, unit: "months" },
      b: { label: "B puts in", min: 1000, max: 100000, step: 1000, v: 30000 },
      tb: { label: "for", min: 1, max: 12, step: 1, v: 12, unit: "months" },
      c: { label: "C puts in (0: no C)", min: 0, max: 100000, step: 1000, v: 0 },
      tc: { label: "for", min: 1, max: 12, step: 1, v: 12, unit: "months" },
      profit: { label: "profit", min: 1000, max: 200000, step: 1000, v: 15000 },
    },
    height: 8,
    play: 4,
    draw(v, t, W) {
      const P = [[v.a, v.ta], [v.b, v.tb]].concat(v.c > 0 ? [[v.c, v.tc]] : []), T = Math.max(12, ...P.map(([, m]) => m)), now = t * T;
      const x0 = 30, x1 = W - 16, k = (x1 - x0) / T, kc = 24 / Math.max(...P.map(([c]) => c));
      let out = "";
      P.forEach(([cap, m], i) => {
        const y = 6 + i * 46, h = Math.max(2, cap * kc), start = T - m, end = Math.min(T, Math.max(start, now));
        out += svg.text(x0 - 10, y + 22, "ABC"[i], COL[i][2], "end");
        out += svg.rect(x0 + start * k, y + 26 - h, m * k, h, "s-grey");
        if (end > start) out += svg.rect(x0 + start * k, y + 26 - h, (end - start) * k, h, COL[i][0], COL[i][1]);
        out += svg.text(x0 + start * k, y + 42, `${fmt(cap)} × ${m} = ${fmt(cap * m)}`, COL[i][2] + " t-small", start * k > (x1 - x0) / 2 ? "end" : "start");
      });
      out += axis(x0, k, T, 148);
      return out + profitBar(P.map(([c, m]) => c * m), v.profit, x0, x1, 196);
    },
    work(v) {
      const P = [[v.a, v.ta], [v.b, v.tb]].concat(v.c > 0 ? [[v.c, v.tc]] : []), w = P.map(([c, m]) => c * m), sum = w.reduce((s, x) => s + x, 0);
      const r = APT.ratio(...w), parts = r.split(" : ").map(Number), n = parts.reduce((s, x) => s + x, 0);
      return [
        `the profit is shared in the ratio of capital × months: ` + P.map(([c, m], i) => `${"ABC"[i]} ${fmt(c)} × ${m} = ${fmt(c * m)}`).join(", "),
        `${w.map(fmt).join(" : ")} = ${r}, which is ${n} parts; one part = ${fmt(v.profit)} ÷ ${n} = ${nice(v.profit / n)}`,
        P.map((_, i) => `${"ABC"[i]} gets <b>${nice((v.profit * w[i]) / sum)}</b>`).join(", "),
      ];
    },
  });

  // ---------- money added or taken out part way
  APT.sim("q22-change", {
    title: "money added or taken out part way: add up capital × months, piece by piece",
    controls: {
      a: { label: "A starts with", min: 1000, max: 100000, step: 1000, v: 30000 },
      da: { label: "then A adds (minus: takes out)", min: -50000, max: 50000, step: 1000, v: 20000 },
      b: { label: "B starts with", min: 1000, max: 100000, step: 1000, v: 40000 },
      db: { label: "then B adds (minus: takes out)", min: -50000, max: 50000, step: 1000, v: -10000 },
      m: { label: "the change comes after", min: 1, max: 11, step: 1, v: 6, unit: "months" },
      profit: { label: "profit after a year", min: 1000, max: 200000, step: 1000, v: 30000 },
    },
    height: 6,
    play: 4,
    draw(v, t, W) {
      const x0 = 30, x1 = W - 16, k = (x1 - x0) / 12, now = t * 12;
      const P = [[v.a, Math.max(0, v.a + v.da)], [v.b, Math.max(0, v.b + v.db)]], kc = 30 / Math.max(1, ...P.flat());
      let out = "";
      P.forEach(([c1, c2], i) => {
        const y = 8 + i * 48;
        out += svg.text(x0 - 10, y + 26, "AB"[i], COL[i][2], "end");
        [[0, v.m, c1], [v.m, 12, c2]].forEach(([s, e, c]) => {
          const h = c * kc, upto = Math.min(e, Math.max(s, now));
          if (h > 0) out += svg.rect(x0 + s * k, y + 32 - h, (e - s) * k, h, "s-grey");
          if (h > 0 && upto > s) out += svg.rect(x0 + s * k, y + 32 - h, (upto - s) * k, h, COL[i][0], COL[i][1]);
        });
        out += svg.text(x0 + 4, y + 46, `${fmt(c1)} × ${v.m} + ${fmt(c2)} × ${12 - v.m} = ${fmt(c1 * v.m + c2 * (12 - v.m))}`, COL[i][2] + " t-small");
      });
      out += axis(x0, k, 12, 112);
      return out + profitBar(P.map(([c1, c2]) => c1 * v.m + c2 * (12 - v.m)), v.profit, x0, x1, 156);
    },
    work(v) {
      const P = [[v.a, Math.max(0, v.a + v.da)], [v.b, Math.max(0, v.b + v.db)]], w = P.map(([c1, c2]) => c1 * v.m + c2 * (12 - v.m)), sum = w[0] + w[1];
      return [
        `A: ${fmt(P[0][0])} for ${v.m} months, then ${fmt(P[0][1])} for ${12 - v.m}: ${fmt(P[0][0])} × ${v.m} + ${fmt(P[0][1])} × ${12 - v.m} = ${fmt(w[0])}`,
        `B: ${fmt(P[1][0])} × ${v.m} + ${fmt(P[1][1])} × ${12 - v.m} = ${fmt(w[1])}. Ratio A : B = ${sum ? APT.ratio(...w) : "0 : 0"}`,
        sum ? `profit ${fmt(v.profit)}: A gets <b>${nice((v.profit * w[0]) / sum)}</b>, B gets <b>${nice((v.profit * w[1]) / sum)}</b>` : `nobody has any money in the business`,
      ];
    },
  });

  // ---------- the working partner is paid first
  APT.sim("q22-pay", {
    title: "a working partner: pay the work first, then share what is left",
    controls: {
      profit: { label: "profit", min: 1000, max: 200000, step: 1000, v: 48000 },
      pay: { label: "A's pay for running it", min: 0, max: 100000, step: 500, v: 12000 },
      a: { label: "A's capital share", min: 1, max: 12, step: 1, v: 3 },
      b: { label: "B's capital share", min: 1, max: 12, step: 1, v: 2 },
    },
    height: 4,
    draw(v, t, W) {
      const x0 = 16, x1 = W - 16, k = (x1 - x0) / v.profit, pay = Math.min(v.pay, v.profit), rest = v.profit - pay;
      const sa = (rest * v.a) / (v.a + v.b), sb = rest - sa;
      let out = svg.text(x0, 18, `profit ${fmt(v.profit)}`, "t-grey t-small");
      if (pay > 0) out += svg.rect(x0, 28, pay * k, 24, "s-orange", "f-orange");
      if (sa > 0) out += svg.rect(x0 + pay * k, 28, sa * k, 24, "s-blue", "f-blue");
      if (sb > 0) out += svg.rect(x0 + (pay + sa) * k, 28, sb * k, 24, "s-green", "f-green");
      if (pay * k > 40) out += svg.text(x0 + (pay * k) / 2, 72, "pay", "t-orange t-small", "middle");
      if (sa * k > 40) out += svg.text(x0 + (pay + sa / 2) * k, 72, `A ${v.a} parts`, "t-blue t-small", "middle");
      if (sb * k > 40) out += svg.text(x0 + (pay + sa + sb / 2) * k, 72, `B ${v.b} parts`, "t-green t-small", "middle");
      out += svg.text(x0, 104, `A: ${fmt(pay)} + ${nice(sa)} = ${nice(pay + sa)}`, "t-blue t-small");
      out += svg.text(x0, 124, `B: ${nice(sb)}`, "t-green t-small");
      return out;
    },
    work(v) {
      const pay = Math.min(v.pay, v.profit), rest = v.profit - pay, sa = (rest * v.a) / (v.a + v.b), sb = rest - sa;
      return [
        v.pay > v.profit ? `A's pay is more than the whole profit: A takes all ${fmt(v.profit)} and nothing is left to share` : `first A is paid for running the business: ${fmt(pay)} comes off the top`,
        `the rest, ${fmt(v.profit)} - ${fmt(pay)} = ${fmt(rest)}, is shared by capital, ${v.a} : ${v.b}: A ${nice(sa)}, B ${nice(sb)}`,
        `A gets ${fmt(pay)} + ${nice(sa)} = <b>${nice(pay + sa)}</b> in all; B gets <b>${nice(sb)}</b>`,
      ];
    },
  });
})();
