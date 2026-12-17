// HCF and LCM: prime factors in two circles, the division method as squares cut off a rectangle,
// bells that ring together, and square tiles on a floor.
(() => {
  const { svg, fmt } = APT;
  const ints = (v, ...keys) => { for (const k of keys) v[k] = Math.max(1, Math.round(Number(v[k]) || 1)); return v; };
  const gcd = (a, b) => { while (b) [a, b] = [b, a % b]; return a; };
  const lcm = (a, b) => (a / gcd(a, b)) * b;
  function primes(n) {
    const out = [];
    let m = n;
    for (let p = 2; p * p <= m; p++) while (m % p === 0) { out.push(p); m /= p; }
    if (m > 1) out.push(m);
    return out;
  }
  const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
  // [2, 2, 3] -> "2<sup>2</sup> × 3"
  function powers(list, html = true) {
    if (!list.length) return "1";
    const count = new Map();
    for (const p of list) count.set(p, (count.get(p) || 0) + 1);
    return [...count].map(([p, e]) => (e === 1 ? String(p) : html ? `${p}<sup>${e}</sup>` : p + String(e).split("").map((d) => SUP[d]).join(""))).join(" × ");
  }

  // ---------- two numbers' prime factors in two overlapping circles
  function split(a, b) {
    const pa = primes(a), pb = primes(b).slice(), both = [], onlyA = [];
    for (const p of pa) {
      const i = pb.indexOf(p);
      if (i >= 0) { both.push(p); pb.splice(i, 1); } else onlyA.push(p);
    }
    return { both, onlyA, onlyB: pb };
  }
  APT.sim("q03-venn", {
    title: "HCF is the shared middle, LCM is everything",
    controls: {
      a: { label: "a", min: 2, max: 200, step: 1, v: 36 },
      b: { label: "b", min: 2, max: 200, step: 1, v: 84 },
    },
    height: 7,
    draw(v, t, W) {
      ints(v, "a", "b");
      const { both, onlyA, onlyB } = split(v.a, v.b), r = Math.min(88, (W - 20) / 3.2), cy = 118;
      const c1 = W / 2 - r * 0.6, c2 = W / 2 + r * 0.6;
      let out = svg.circle(c1, cy, r, "s-blue", "f-blue") + svg.circle(c2, cy, r, "s-green", "f-green");
      out += svg.text(c1 - r * 0.5, cy - r - 8, `a = ${v.a}`, "t-blue", "middle") + svg.text(c2 + r * 0.5, cy - r - 8, `b = ${v.b}`, "t-green", "middle");
      const place = (list, cx, cls) => {
        const cols = list.length > 4 ? 2 : 1, rows = Math.ceil(list.length / cols), gap = 22;
        return list.map((p, i) => svg.text(cx + (cols === 2 ? (i % 2 ? 13 : -13) : 0), cy - ((rows - 1) * gap) / 2 + Math.floor(i / cols) * gap + 5, String(p), cls, "middle")).join("");
      };
      out += place(onlyA, c1 - r * 0.45, "t-blue") + place(both, W / 2, "t-ink") + place(onlyB, c2 + r * 0.45, "t-green");
      if (!both.length) out += svg.text(W / 2, cy + 5, "-", "t-grey", "middle");
      return out;
    },
    work(v) {
      ints(v, "a", "b");
      const { both, onlyA, onlyB } = split(v.a, v.b), h = gcd(v.a, v.b), l = lcm(v.a, v.b);
      return [
        `${v.a} = ${powers(primes(v.a))} and ${v.b} = ${powers(primes(v.b))}`,
        `HCF = the shared middle = ${both.length ? both.join(" × ") : "nothing shared, so 1"} = <b>${h}</b>; LCM = every prime in the picture = ${[...onlyA, ...both, ...onlyB].sort((x, y) => x - y).join(" × ")} = <b>${l}</b>`,
        `HCF × LCM = ${h} × ${l} = ${h * l} = ${v.a} × ${v.b}: between them, each prime of a and of b is used exactly once`,
      ];
    },
  });

  // ---------- the division method: cut the biggest squares off a rectangle until nothing is left
  function cuts(a, b) {
    const squares = [], steps = [];
    let x = 0, y = 0, w = a, h = b, n = 0;
    while (w > 0 && h > 0 && squares.length < 400) {
      if (w >= h) {
        const q = Math.floor(w / h);
        steps.push([w, q, h, w % h]);
        for (let i = 0; i < q; i++) squares.push([x + i * h, y, h, n]);
        x += q * h; w -= q * h;
      } else {
        const q = Math.floor(h / w);
        steps.push([h, q, w, h % w]);
        for (let i = 0; i < q; i++) squares.push([x, y + i * w, w, n]);
        y += q * w; h -= q * w;
      }
      n++;
    }
    return { squares, steps };
  }
  const FILLS = [["s-blue", "f-blue"], ["s-green", "f-green"], ["s-orange", "f-yellow"], ["s-red", "f-red"]];
  APT.sim("q03-euclid", {
    title: "the division method: cut off squares until none is left",
    controls: {
      a: { label: "a", min: 1, max: 120, step: 1, v: 84 },
      b: { label: "b", min: 1, max: 120, step: 1, v: 60 },
    },
    height: 6,
    play: 6,
    draw(v, t, W) {
      ints(v, "a", "b");
      const { squares } = cuts(v.a, v.b), k = Math.min((W - 24) / v.a, (6 * 32 - 30) / v.b), x0 = (W - v.a * k) / 2, y0 = 22;
      const shown = t <= 0 ? squares.length : Math.max(1, Math.ceil(t * squares.length));
      let out = svg.rect(x0, y0, v.a * k, v.b * k, "s-grey");
      out += svg.text(x0 + (v.a * k) / 2, 14, String(v.a), "t-grey t-small", "middle") + svg.text(x0 - 6, y0 + (v.b * k) / 2 + 5, String(v.b), "t-grey t-small", "end");
      squares.slice(0, shown).forEach(([x, y, s, n], i) => {
        const [cls, fill] = FILLS[n % 4], last = i === squares.length - 1 && n === squares[squares.length - 1][3];
        out += svg.rect(x0 + x * k, y0 + y * k, s * k, s * k, last ? "s-ink" : cls, fill);
        if (s * k >= 26) out += svg.text(x0 + (x + s / 2) * k, y0 + (y + s / 2) * k + 5, String(s), "t-small", "middle");
      });
      return out;
    },
    work(v) {
      ints(v, "a", "b");
      const { steps } = cuts(v.a, v.b), h = gcd(v.a, v.b);
      const said = steps.slice(0, 4).map(([x, q, y, r]) => `${x} = ${q} × ${y} + ${r}`).join(", ") + (steps.length > 4 ? ", ..." : "");
      return [
        `divide, then divide the divisor by the remainder, until the remainder is 0: ${said}`,
        `a length that measures both sides also measures every leftover, and the last square measures everything before it`,
        `so HCF(${v.a}, ${v.b}) = the last divisor = <b>${h}</b>`,
      ];
    },
  });

  // ---------- bells that ring together
  APT.sim("q03-bells", {
    title: "three bells: when do they ring together again?",
    controls: {
      a: { label: "A every", min: 2, max: 30, step: 1, v: 9 },
      b: { label: "B every", min: 2, max: 30, step: 1, v: 12 },
      c: { label: "C every", min: 2, max: 30, step: 1, v: 15 },
      unit: { label: "in", pick: ["s", "min"], v: "min" },
    },
    height: 6,
    play: 8,
    draw(v, t, W) {
      ints(v, "a", "b", "c");
      const L = lcm(lcm(v.a, v.b), v.c), T = 2 * L, x0 = 64, x1 = W - 20, k = (x1 - x0) / T, now = t <= 0 ? T : t * T;
      let out = "";
      [["A", v.a, "s-blue", "t-blue"], ["B", v.b, "s-green", "t-green"], ["C", v.c, "s-orange", "t-orange"]].forEach(([name, every, cls, tcls], i) => {
        const y = 34 + i * 38;
        out += svg.text(x0 - 10, y + 5, `${name}: ${every}`, `${tcls} t-small`, "end") + svg.line(x0, y, x1, y, "s-grey");
        if (every * k >= 3) {
          for (let m = 0; m * every <= Math.min(now, T) + 1e-9; m++) out += svg.line(x0 + m * every * k, y - 9, x0 + m * every * k, y + 9, cls);
        } else out += svg.line(x0, y, x0 + Math.min(now, T) * k, y, cls);
      });
      for (let m = 0; m <= 2; m++) {
        const x = x0 + m * L * k;
        if (m * L <= now + 1e-9) out += svg.dashed(x, 18, x, 130, "s-red");
        out += svg.text(x, 152, `${fmt(m * L)} ${v.unit}`, m * L <= now + 1e-9 ? "t-red t-small" : "t-grey t-small", m === 2 ? "end" : m === 0 ? "start" : "middle");
      }
      if (t > 0 && t < 1) out += svg.line(x0 + now * k, 16, x0 + now * k, 136, "s-ink");
      return out;
    },
    work(v) {
      ints(v, "a", "b", "c");
      const L = lcm(lcm(v.a, v.b), v.c);
      return [
        `A rings at the multiples of ${v.a}, B at the multiples of ${v.b}, C at the multiples of ${v.c}`,
        `they ring together at common multiples; the first after the start is LCM(${v.a}, ${v.b}, ${v.c}) = <b>${L} ${v.unit}</b>`,
        `then again every ${L} ${v.unit}: at ${L}, ${2 * L}, ${3 * L} ...`,
      ];
    },
  });

  // ---------- square tiles on a floor
  APT.sim("q03-tiles", {
    title: "the largest square tile that fits a floor exactly",
    controls: {
      a: { label: "length", min: 4, max: 60, step: 1, v: 24 },
      b: { label: "width", min: 4, max: 60, step: 1, v: 18 },
      s: { label: "tile side", min: 1, max: 30, step: 1, v: 4 },
    },
    height: 6,
    draw(v, t, W) {
      ints(v, "a", "b", "s");
      const k = Math.min((W - 40) / v.a, 140 / v.b), x0 = (W - v.a * k) / 2, y0 = 22, nx = Math.floor(v.a / v.s), ny = Math.floor(v.b / v.s);
      const tx = nx * v.s * k, ty = ny * v.s * k, fw = v.a * k, fh = v.b * k;
      let out = svg.rect(x0, y0, fw, fh, "s-ink", "f-paper");
      // the gaps: a strip down the right and a strip along the bottom
      if (fw - tx > 0.5) out += `<rect class="f-red" x="${x0 + tx}" y="${y0}" width="${fw - tx}" height="${fh}"/>`;
      if (fh - ty > 0.5) out += `<rect class="f-red" x="${x0}" y="${y0 + ty}" width="${tx}" height="${fh - ty}"/>`;
      if (nx && ny) {
        out += svg.rect(x0, y0, tx, ty, "s-blue", "f-blue");
        if (v.s * k >= 3) {
          for (let i = 1; i < nx; i++) out += svg.line(x0 + i * v.s * k, y0, x0 + i * v.s * k, y0 + ny * v.s * k, "s-blue");
          for (let j = 1; j < ny; j++) out += svg.line(x0, y0 + j * v.s * k, x0 + nx * v.s * k, y0 + j * v.s * k, "s-blue");
        }
      }
      out += svg.text(x0 + (v.a * k) / 2, 14, String(v.a), "t-grey t-small", "middle") + svg.text(x0 - 6, y0 + (v.b * k) / 2 + 5, String(v.b), "t-grey t-small", "end");
      const fits = v.a % v.s === 0 && v.b % v.s === 0;
      out += svg.text(W / 2, y0 + v.b * k + 24, fits ? `${nx} × ${ny} = ${nx * ny} tiles, no gap` : "red: a gap no whole tile can fill", fits ? "t-green t-small" : "t-red t-small", "middle");
      return out;
    },
    work(v) {
      ints(v, "a", "b", "s");
      const h = gcd(v.a, v.b), ra = v.a % v.s, rb = v.b % v.s;
      return [
        `${v.a} ÷ ${v.s} = ${Math.floor(v.a / v.s)}${ra ? ` remainder ${ra}` : " exactly"} and ${v.b} ÷ ${v.s} = ${Math.floor(v.b / v.s)}${rb ? ` remainder ${rb}` : " exactly"}`,
        `a tile fits with no gap only when its side divides both ${v.a} and ${v.b}: a common factor`,
        `the largest is HCF(${v.a}, ${v.b}) = <b>${h}</b>, and then you need ${v.a / h} × ${v.b / h} = <b>${(v.a / h) * (v.b / h)} tiles</b>`,
      ];
    },
  });
})();
