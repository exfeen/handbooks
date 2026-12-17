// Averages: levelling bars to their mean, one person joining, leaving or being replaced,
// and two groups poured into one.
(() => {
  const { svg, fmt, mixed } = APT;
  const int = (x) => Math.round(Number(x));
  const nums = (s) => String(s).split(",").map(Number);

  APT.sim("q19-level", {
    title: "the average is the level the bars reach when the tall ones fill the short ones",
    controls: {
      data: { label: "numbers", pick: ["12,15,9,20,14", "4,8,6,10,7", "21,22,23,24,25", "3,5,7,9,11,13", "45,52,38,61,49,55"], v: "12,15,9,20,14" },
    },
    height: 6,
    play: 3,
    draw(v, t, W) {
      const d = nums(v.data), n = d.length, mean = d.reduce((a, b) => a + b, 0) / n, top = Math.max(...d);
      const x0 = 34, y0 = 160, k = 128 / top, bw = Math.min(56, (W - x0 - 10) / n - 10);
      let out = svg.line(x0 - 6, y0, W - 8, y0, "s-grey");
      d.forEach((val, i) => {
        const x = x0 + i * (bw + 10), h = APT.lerp(val, mean, t);
        if (h > mean) {
          out += svg.rect(x, y0 - mean * k, bw, mean * k, "s-blue", "f-blue") + svg.rect(x, y0 - h * k, bw, (h - mean) * k, "s-red", "f-red");
        } else {
          out += svg.rect(x, y0 - h * k, bw, h * k, "s-blue", "f-blue");
          if (mean - h > 0.01) out += svg.rect(x, y0 - mean * k, bw, (mean - h) * k, "s-grey");
        }
        out += svg.text(x + bw / 2, y0 + 20, fmt(val), "t-small", "middle");
      });
      out += svg.dashed(x0 - 6, y0 - mean * k, W - 8, y0 - mean * k, "s-orange");
      out += svg.text(x0 - 10, y0 - mean * k + 5, mixed(mean), "t-orange t-small", "end");
      return out;
    },
    work(v) {
      const d = nums(v.data), n = d.length, sum = d.reduce((a, b) => a + b, 0), mean = sum / n;
      const over = d.filter((x) => x > mean).reduce((a, x) => a + x - mean, 0);
      return [
        `sum = ${d.join(" + ")} = ${fmt(sum)}`,
        `average = sum ÷ count = ${fmt(sum)} ÷ ${n} = <b>${mixed(mean)}</b>`,
        `the red extras above the line add up to ${mixed(over)}, exactly what the gaps below need: the ups and downs from the average always cancel`,
      ];
    },
  });

  APT.sim("q19-share", {
    title: "one person joins, leaves or is swapped: the difference is shared by everyone",
    controls: {
      mode: { label: "someone", pick: ["join", "leave", "replace"], v: "join" },
      n: { label: "people before", min: 2, max: 20, step: 1, v: 10 },
      avg: { label: "average before", min: 10, max: 100, step: 1, v: 40 },
      x: { label: "the one coming or going", min: 0, max: 150, step: 1, v: 62 },
      old: { label: "the one swapped out", min: 0, max: 150, step: 1, v: 40 },
    },
    height: 6,
    play: 4,
    draw(v, t, W) {
      const n = int(v.n), A = v.avg, mode = v.mode;
      const count = mode === "join" ? n + 1 : mode === "leave" ? n - 1 : n;
      const diff = mode === "join" ? v.x - A : mode === "leave" ? A - v.x : v.x - v.old;
      const after = A + diff / count, now = APT.lerp(A, after, t);
      const top = Math.max(A, v.x, mode === "replace" ? v.old : 0, after, 1), k = 120 / top, y0 = 156;
      const slots = n + 1, bw = Math.max(4, Math.min(34, (W - 30) / slots - 4)), x0 = 20;
      let out = svg.line(x0 - 6, y0, W - 8, y0, "s-grey");
      // everyone who stays, pictured at the average: only the total matters
      const stay = mode === "join" ? n : n - 1;
      for (let i = 0; i < stay; i++) out += svg.rect(x0 + i * (bw + 4), y0 - now * k, bw, now * k, "s-blue", "f-blue");
      const sx = x0 + stay * (bw + 4) + 8;
      if (mode === "leave") {
        out += svg.rect(sx, y0 - v.x * k, bw, v.x * k, "s-grey", "f-grey");
        out += svg.text(sx + bw / 2, y0 + 20, `leaves: ${fmt(v.x)}`, "t-grey t-small", W - sx > 90 ? "middle" : "end");
      } else {
        const h = APT.lerp(v.x, after, t);
        if (mode === "replace") out += svg.rect(sx + bw + 6, y0 - v.old * k, bw, v.old * k, "s-grey");
        out += svg.rect(sx, y0 - h * k, bw, h * k, "s-red", "f-red");
        out += svg.text(sx + bw / 2, y0 + 20, mode === "join" ? `new: ${fmt(v.x)}` : `${fmt(v.x)} in, ${fmt(v.old)} out`, "t-red t-small", W - sx > 120 ? "start" : "end");
      }
      out += svg.dashed(x0 - 6, y0 - A * k, W - 8, y0 - A * k, "s-grey");
      out += svg.text(x0 - 6, 18, `average ${fmt(now, 2)}` + (t >= 1 ? ` (was ${fmt(A)})` : ""), "t-blue t-small");
      return out;
    },
    work(v) {
      const n = int(v.n), A = v.avg, S = n * A;
      if (v.mode === "join") {
        const d = v.x - A, after = (S + v.x) / (n + 1);
        return [
          `total before = ${n} × ${fmt(A)} = ${fmt(S)}; the newcomer adds ${fmt(v.x)}`,
          `new average = (${fmt(S)} + ${fmt(v.x)}) ÷ ${n + 1} = <b>${mixed(after)}</b>`,
          `quicker: the newcomer is ${fmt(d)} ${d >= 0 ? "above" : "below"} the old average, shared by ${n + 1} people: ${fmt(A)} ${d >= 0 ? "+" : "-"} ${fmt(Math.abs(d))}/${n + 1} = ${mixed(after)}`,
        ];
      }
      if (v.mode === "leave") {
        const d = A - v.x, after = (S - v.x) / (n - 1);
        return [
          `total before = ${n} × ${fmt(A)} = ${fmt(S)}; the one who leaves takes ${fmt(v.x)} away`,
          `new average = (${fmt(S)} - ${fmt(v.x)}) ÷ ${n - 1} = <b>${mixed(after)}</b>`,
          `quicker: they were ${fmt(Math.abs(d))} ${d >= 0 ? "below" : "above"} the average, so the ${n - 1} left share that: ${fmt(A)} ${d >= 0 ? "+" : "-"} ${fmt(Math.abs(d))}/${n - 1} = ${mixed(after)}`,
        ];
      }
      const d = v.x - v.old, after = (S + d) / n;
      return [
        `total before = ${n} × ${fmt(A)} = ${fmt(S)}; ${fmt(v.old)} goes out and ${fmt(v.x)} comes in`,
        `new average = (${fmt(S)} - ${fmt(v.old)} + ${fmt(v.x)}) ÷ ${n} = <b>${mixed(after)}</b>`,
        `quicker: the total changes by ${fmt(v.x)} - ${fmt(v.old)} = ${fmt(d)}, shared by all ${n}: the average moves by ${mixed(d / n)}`,
      ];
    },
  });

  APT.sim("q19-groups", {
    title: "two groups as one: each block's area is its total",
    controls: {
      n1: { label: "group 1", min: 1, max: 60, step: 1, v: 30, unit: "people" },
      a1: { label: "its average", min: 0, max: 100, step: 1, v: 60 },
      n2: { label: "group 2", min: 1, max: 60, step: 1, v: 20, unit: "people" },
      a2: { label: "its average", min: 0, max: 100, step: 1, v: 70 },
    },
    height: 6,
    play: 3,
    draw(v, t, W) {
      const { n1, a1, n2, a2 } = v, N = n1 + n2, all = (n1 * a1 + n2 * a2) / N;
      const x0 = 20, wid = W - 40, k = 120 / Math.max(a1, a2, 1), y0 = 160, w1 = (n1 / N) * wid, w2 = (n2 / N) * wid;
      const h1 = APT.lerp(a1, all, t), h2 = APT.lerp(a2, all, t);
      let out = svg.rect(x0, y0 - h1 * k, w1, h1 * k, "s-blue", "f-blue") + svg.rect(x0 + w1, y0 - h2 * k, w2, h2 * k, "s-red", "f-red");
      out += svg.text(x0 + w1 / 2, y0 + 20, `${fmt(n1)} at ${fmt(a1)}`, "t-blue t-small", "middle");
      out += svg.text(x0 + w1 + w2 / 2, y0 + 20, `${fmt(n2)} at ${fmt(a2)}`, "t-red t-small", "middle");
      out += svg.dashed(x0, y0 - all * k, x0 + wid, y0 - all * k, "s-orange");
      out += svg.text(x0 + 4, 16, `all ${fmt(N)} together: ${mixed(all)}`, "t-orange t-small");
      return out;
    },
    work(v) {
      const { n1, a1, n2, a2 } = v, N = n1 + n2, T = n1 * a1 + n2 * a2;
      return [
        `total = ${fmt(n1)} × ${fmt(a1)} + ${fmt(n2)} × ${fmt(a2)} = ${fmt(T)}`,
        `average of all = ${fmt(T)} ÷ ${fmt(N)} = <b>${mixed(T / N)}</b>`,
        `it always lies between ${fmt(Math.min(a1, a2))} and ${fmt(Math.max(a1, a2))}, nearer the bigger group; it is not (${fmt(a1)} + ${fmt(a2)}) ÷ 2 = ${fmt((a1 + a2) / 2)} unless the groups are the same size`,
      ];
    },
  });
})();
