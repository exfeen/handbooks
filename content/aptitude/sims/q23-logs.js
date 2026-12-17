// Logarithms: a log counts multiplications, the laws on a log ruler, and the digits of a big power.
(() => {
  const { svg, fmt } = APT;
  const SUP = { 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹", "-": "⁻" };
  const sup = (n) => String(n).split("").map((c) => SUP[c] ?? c).join("");

  // ---------- log_b x counts the hops of "× b" from 1 to x
  APT.sim("q23-hops", {
    title: "a logarithm counts how many times you multiply by the base",
    controls: {
      b: { label: "base", pick: [2, 3, 5, 10], v: 2 },
      x: { label: "x", min: 1, max: 1024, step: 1, v: 32 },
    },
    height: 5,
    play: 5,
    draw(v, t, W) {
      const b = Number(v.b), x = Math.max(1, v.x), y = Math.log(x) / Math.log(b), hops = Math.max(1, Math.ceil(y - 1e-9));
      const x0 = 24, x1 = W - 24, k = (x1 - x0) / hops, base = 110, shown = t <= 0 ? hops : Math.ceil(t * hops);
      let out = svg.line(x0, base, x1, base, "s-grey");
      for (let i = 0; i <= hops; i++) {
        const px = x0 + i * k;
        out += svg.line(px, base - 6, px, base + 6, "s-ink");
        if (k >= 34 || i === 0 || i === hops) out += svg.text(px, base + 24, fmt(b ** i), "t-small", "middle");
        if (i < shown && i < hops) {
          const h = Math.min(k / 2, 50);
          out += `<path class="s-orange" d="M${Math.round(px + 2)} ${base}Q${Math.round(px + k / 2)} ${Math.round(base - 2 * h)} ${Math.round(px + k - 2)} ${base}"/>`;
          if (k >= 30) out += svg.text(px + k / 2, base - h - 6, `×${b}`, "t-orange t-small", "middle");
        }
      }
      const px = x0 + y * k;
      out += svg.dot(px, base, 6, "f-ink") + svg.text(px, base + 46, `x = ${fmt(x)}`, "t-red t-small", "middle");
      return out;
    },
    work(v) {
      const b = Number(v.b), x = Math.max(1, v.x), y = Math.log(x) / Math.log(b), whole = Math.abs(y - Math.round(y)) < 1e-9;
      return [
        `log<sub>${b}</sub> ${fmt(x)} = y means ${b}<sup>y</sup> = ${fmt(x)}: how many times do you multiply 1 by ${b} to reach ${fmt(x)}?`,
        whole ? `${Math.round(y)} hops land exactly on ${fmt(x)}, so log<sub>${b}</sub> ${fmt(x)} = <b>${Math.round(y)}</b>`
          : `${fmt(x)} lies between ${fmt(b ** Math.floor(y))} and ${fmt(b ** Math.ceil(y))}, so log<sub>${b}</sub> ${fmt(x)} is between ${Math.floor(y)} and ${Math.ceil(y)}: about <b>${fmt(y, 3)}</b>`,
      ];
    },
  });

  // ---------- the laws on a log ruler: lengths add when numbers multiply
  APT.sim("q23-ruler", {
    title: "on a log ruler, multiplying numbers adds lengths",
    controls: {
      x: { label: "x", min: 1, max: 100, step: 1, v: 4 },
      y: { label: "y", min: 1, max: 100, step: 1, v: 25 },
      n: { label: "n", min: 1, max: 4, step: 1, v: 3 },
      law: { label: "law", pick: ["product", "quotient", "power"], v: "product" },
    },
    height: 5,
    draw(v, t, W) {
      // the ruler runs from 0.01 to 10,000: six steps of ten
      const lo = -2, hi = 4, x0 = 20, x1 = W - 20, P = (num) => x0 + ((Math.log10(num) - lo) / (hi - lo)) * (x1 - x0);
      const clampP = (num) => Math.max(x0, Math.min(x1, P(num)));
      let out = svg.line(x0, 110, x1, 110, "s-ink");
      for (let e = lo; e <= hi; e++) {
        out += svg.line(P(10 ** e), 102, P(10 ** e), 118, "s-ink");
        if ((x1 - x0) / (hi - lo) >= 56 || e % 2 === 0) out += svg.text(P(10 ** e), 136, fmt(10 ** e), "t-small", "middle");
        if (e < hi) for (let m = 2; m <= 9; m++) out += svg.line(P(m * 10 ** e), 106, P(m * 10 ** e), 114, "s-grey");
      }
      const x = Math.max(1, v.x), y = Math.max(1, v.y), n = Math.max(1, Math.round(v.n));
      out += svg.rect(P(1), 44, clampP(x) - P(1), 14, "s-blue", "f-blue") + svg.text(P(1), 38, `log ${fmt(x)}`, "t-blue t-small");
      let end;
      if (v.law === "product") {
        end = x * y;
        out += svg.rect(clampP(x), 66, clampP(end) - clampP(x), 14, "s-green", "f-green") + svg.text(clampP(end) + 6, 78, `log ${fmt(y)}`, "t-green t-small");
      } else if (v.law === "quotient") {
        end = x / y;
        out += svg.rect(clampP(end), 66, clampP(x) - clampP(end), 14, "s-red", "f-red") + svg.text(clampP(x) + 6, 78, `- log ${fmt(y)}`, "t-red t-small");
      } else {
        end = x ** n;
        for (let i = 0; i < n; i++) out += svg.rect(clampP(x ** i), 66, clampP(x ** (i + 1)) - clampP(x ** i), 14, i % 2 ? "s-green" : "s-blue", i % 2 ? "f-green" : "f-blue");
      }
      const inside = end >= 10 ** lo && end <= 10 ** hi;
      out += svg.dashed(clampP(end), 60, clampP(end), 110, "s-red") + svg.dot(clampP(end), 110, 5, "f-ink");
      out += svg.text(W / 2, 156, inside ? `lands on ${fmt(end, 4)}` : `${fmt(end, 4)} is off this ruler`, "t-red t-small", "middle");
      return out;
    },
    work(v) {
      const x = Math.max(1, v.x), y = Math.max(1, v.y), n = Math.max(1, Math.round(v.n)), L = (q) => fmt(Math.log10(q), 4);
      if (v.law === "product") return [
        `log (xy) = log x + log y: the green length (log ${fmt(y)}) starts where the blue one (log ${fmt(x)}) ends`,
        `${L(x)} + ${L(y)} = ${L(x * y)} = log ${fmt(x * y)}, and ${fmt(x)} × ${fmt(y)} = <b>${fmt(x * y)}</b>`,
      ];
      if (v.law === "quotient") return [
        `log (x/y) = log x - log y: the red length (log ${fmt(y)}) is taken back from the end of the blue one`,
        `${L(x)} - ${L(y)} = ${L(x / y)} = log ${fmt(x / y, 4)}, and ${fmt(x)} ÷ ${fmt(y)} = <b>${fmt(x / y, 4)}</b>`,
      ];
      return [
        `log (x${sup(n)}) = n log x: ${n} equal lengths of log ${fmt(x)} laid end to end`,
        `${n} × ${L(x)} = ${fmt(n * Math.log10(x), 4)} = log ${fmt(x ** n)}, and ${fmt(x)}${sup(n)} = <b>${fmt(x ** n)}</b>`,
      ];
    },
  });

  // ---------- how many digits b^n has
  const LOG = { 2: 0.301, 3: 0.4771, 5: 0.699, 7: 0.8451 };
  // exact digits of b^n, by long multiplication on a list of digits
  function power(b, n) {
    let d = [1];
    for (let i = 0; i < n; i++) {
      let carry = 0;
      d = d.map((x) => { const p = x * b + carry; carry = Math.floor(p / 10); return p % 10; });
      while (carry) { d.push(carry % 10); carry = Math.floor(carry / 10); }
    }
    return d.reverse().join("");
  }
  APT.sim("q23-digits", {
    title: "the number of digits of a big power, from its log",
    controls: {
      b: { label: "base", pick: [2, 3, 5, 7], v: 2 },
      n: { label: "power", min: 1, max: 100, step: 1, v: 100 },
    },
    height: 6,
    draw(v, t, W) {
      const b = Number(v.b), n = Math.max(1, Math.round(v.n)), L = n * Math.log10(b), k = Math.floor(L), frac = L - k;
      const x0 = 30, x1 = W - 30, y = 50;
      let out = svg.line(x0, y, x1, y, "s-ink");
      out += svg.line(x0, y - 8, x0, y + 8, "s-ink") + svg.line(x1, y - 8, x1, y + 8, "s-ink");
      out += svg.text(x0, y + 26, `10${sup(k)}`, "t-blue", "middle") + svg.text(x1, y + 26, `10${sup(k + 1)}`, "t-blue", "middle");
      out += svg.text(x0 - 12, y + 42, `${k + 1} digits`, "t-grey t-small", "start") + svg.text(x1 + 12, y + 42, `${k + 2} digits`, "t-grey t-small", "end");
      const px = x0 + frac * (x1 - x0);
      out += svg.dot(px, y, 6, "f-ink") + svg.text(px, y - 14, `${b}${sup(n)}`, "t-red", "middle");
      const s = power(b, n), most = Math.max(20, Math.floor((W - 20) / 8)), lines = [];
      for (let i = 0; i < s.length; i += most) lines.push(s.slice(i, i + most));
      out += svg.text(10, 122, `${b}${sup(n)} written out (${s.length} digits):`, "t-grey t-small");
      lines.slice(0, 3).forEach((line, i) => { out += svg.text(10, 144 + i * 19, line + (i === 2 && lines.length > 3 ? "..." : ""), "t-small"); });
      return out;
    },
    work(v) {
      const b = Number(v.b), n = Math.max(1, Math.round(v.n)), L = n * LOG[b], k = Math.floor(L);
      return [
        `log ${b}<sup>${n}</sup> = ${n} × log ${b} = ${n} × ${LOG[b]} = ${fmt(L, 4)}`,
        `so ${b}<sup>${n}</sup> = 10<sup>${fmt(L, 4)}</sup>, which lies between 10<sup>${k}</sup> (the smallest number with ${k + 1} digits) and 10<sup>${k + 1}</sup>`,
        `digits = whole part of the log + 1 = ${k} + 1 = <b>${k + 1}</b>`,
      ];
    },
  });
})();
