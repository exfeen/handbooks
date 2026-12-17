// Number System: divisibility rules, remainders, unit digits of powers, factors, trailing zeros, sums of counting numbers.
(() => {
  const { svg, fmt } = APT;
  const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
  const sup = (e) => String(e).split("").map((d) => SUP[Number(d)]).join("");
  const power = (p, e) => (e === 1 ? String(p) : p + sup(e));
  const powerHtml = (p, e) => (e === 1 ? String(p) : `${p}<sup>${e}</sup>`);
  // sliders move in whole steps; round anyway so an in-between value can never break a drawing
  const ints = (v, ...keys) => { for (const k of keys) v[k] = Math.max(0, Math.round(Number(v[k]) || 0)); return v; };
  const digitsOf = (n) => String(Math.round(Math.abs(n))).split("").map(Number);
  function factorise(n) {
    const out = [];
    let m = Math.max(1, Math.round(n));
    for (let p = 2; p * p <= m; p++) {
      let e = 0;
      while (m % p === 0) { m /= p; e++; }
      if (e) out.push([p, e]);
    }
    if (m > 1) out.push([m, 1]);
    return out;
  }
  // split a list of words into lines that fit a width, about 7px a character at 13px
  function wrap(words, W) {
    const most = Math.max(20, Math.floor((W - 16) / 7)), lines = [];
    let line = "";
    for (const w of words) {
      if (line && (line + " " + w).length > most) { lines.push(line); line = w; } else line = line ? line + " " + w : w;
    }
    if (line) lines.push(line);
    return lines;
  }

  // ---------- divisibility: which digits each rule looks at
  const WHY = {
    2: "10 is a multiple of 2, so everything but the last digit is a multiple of 2: the last digit decides",
    5: "10 is a multiple of 5, so everything but the last digit is a multiple of 5: the last digit decides",
    4: "100 is a multiple of 4, so everything above the last two digits is a multiple of 4: they decide",
    8: "1000 is a multiple of 8, so everything above the last three digits is a multiple of 8: they decide",
    3: "10, 100, 1000 ... are each 1 more than a multiple of 3, so a number leaves the same remainder as its digit sum",
    9: "10, 100, 1000 ... are each 1 more than a multiple of 9, so a number leaves the same remainder as its digit sum",
    6: "6 = 2 × 3, and 2 and 3 share no factor, so the number must pass the test for 2 and the test for 3",
    11: "10 is 1 less than 11 and 100 is 1 more than 99, so the place values count +1, -1, +1 ... from the right",
  };
  function rule(n, d) {
    const ds = digitsOf(n), L = ds.length, last = (k) => Number(ds.slice(-k).join(""));
    const sum = ds.reduce((a, b) => a + b, 0);
    if (d === 2 || d === 5) return { text: `last digit ${last(1)}`, ok: last(1) % d === 0, test: `${last(1)} ÷ ${d} leaves ${last(1) % d}` };
    if (d === 4 || d === 8) {
      const k = d === 4 ? 2 : 3, x = last(Math.min(k, L));
      return { text: `last ${k === 2 ? "two" : "three"} digits ${x}`, ok: x % d === 0, test: `${x} ÷ ${d} leaves ${x % d}` };
    }
    if (d === 3 || d === 9) return { text: `digit sum ${ds.join("+")} = ${sum}`, ok: sum % d === 0, test: `${sum} ÷ ${d} leaves ${sum % d}` };
    if (d === 6) {
      const e = last(1) % 2 === 0, t = sum % 3 === 0;
      return { text: `last digit ${last(1)}, digit sum ${sum}`, ok: e && t, test: `${e ? "even" : "odd"}, and ${sum} ÷ 3 leaves ${sum % 3}` };
    }
    // 11: digits in odd places from the right minus digits in even places
    let a = 0, b = 0;
    ds.forEach((x, i) => { if ((L - 1 - i) % 2 === 0) a += x; else b += x; });
    const ok = (a - b) % 11 === 0;
    return { text: `blue - green = ${a} - ${b} = ${a - b}`, ok, test: `${a - b} is ${ok ? "" : "not "}a multiple of 11 (0 counts as one)` };
  }

  APT.sim("q02-divide", {
    title: "divisibility rules: only some digits decide",
    controls: {
      n: { label: "number", min: 100, max: 99999, step: 1, v: 5346 },
      d: { label: "divide by", pick: [2, 3, 4, 5, 6, 8, 9, 11], v: 9 },
    },
    height: 5,
    draw(v, t, W) {
      ints(v, "n");
      const ds = digitsOf(v.n), L = ds.length, box = Math.min(44, (W - 40) / L), x0 = (W - box * L) / 2, y = 14, d = v.d;
      let out = "";
      ds.forEach((dg, i) => {
        const r = L - 1 - i;
        let fill = "f-paper";
        if ((d === 2 || d === 5) && r === 0) fill = "f-yellow";
        if (d === 4 && r < 2) fill = "f-yellow";
        if (d === 8 && r < 3) fill = "f-yellow";
        if (d === 3 || d === 9) fill = "f-yellow";
        if (d === 6) fill = r === 0 ? "f-yellow" : "f-blue";
        if (d === 11) fill = r % 2 === 0 ? "f-blue" : "f-green";
        out += svg.rect(x0 + i * box + 2, y, box - 4, 36, "s-ink", fill);
        out += svg.text(x0 + i * box + box / 2, y + 25, String(dg), "t-big", "middle");
      });
      const ru = rule(v.n, d);
      out += svg.text(W / 2, 82, ru.text, "t-blue t-small", "middle");
      out += svg.text(W / 2, 110, ru.test, "t-grey t-small", "middle");
      out += svg.text(W / 2, 140, ru.ok ? `so ${fmt(v.n, 0)} is divisible by ${d}` : `so ${fmt(v.n, 0)} is not divisible by ${d}`, ru.ok ? "t-green" : "t-red", "middle");
      return out;
    },
    work(v) {
      ints(v, "n");
      const q = Math.floor(v.n / v.d), r = v.n % v.d;
      return [
        `why: ${WHY[v.d]}`,
        `check by dividing: ${fmt(v.n, 0)} = ${v.d} × ${fmt(q, 0)} + <b>${r}</b>`,
      ];
    },
  });

  // ---------- remainders of a sum and of a product
  APT.sim("q02-remainder", {
    title: "remainders: only the leftovers matter",
    controls: {
      a: { label: "a", min: 1, max: 60, step: 1, v: 23 },
      b: { label: "b", min: 1, max: 60, step: 1, v: 17 },
      d: { label: "divide by", min: 2, max: 12, step: 1, v: 5 },
      op: { label: "find the remainder of", pick: ["sum", "product"], v: "sum" },
    },
    height: 6,
    draw(v, t, W) {
      ints(v, "a", "b", "d");
      const { a, b, d } = v, qa = Math.floor(a / d), ra = a % d, qb = Math.floor(b / d), rb = b % d, x0 = 56;
      let out = "";
      if (v.op === "sum") {
        const k = (W - x0 - 16) / Math.max(a, b, 2 * d);
        const bar = (n, q, r, y, name) => {
          let s = svg.text(x0 - 10, y + 15, name, "t-blue t-small", "end");
          for (let i = 0; i < q; i++) s += svg.rect(x0 + i * d * k, y, d * k, 20, "s-grey", "f-grey");
          if (r) s += svg.rect(x0 + q * d * k, y, r * k, 20, "s-red", "f-red");
          return s;
        };
        out += bar(a, qa, ra, 14, `a = ${a}`) + bar(b, qb, rb, 62, `b = ${b}`);
        out += svg.text(x0, 106, `grey: groups of ${d}, red: left over`, "t-grey t-small");
        const s = ra + rb, qs = Math.floor(s / d), rs = s % d;
        out += svg.text(x0 - 10, 145, "left", "t-red t-small", "end");
        for (let i = 0; i < qs; i++) out += svg.rect(x0 + i * d * k, 130, d * k, 20, "s-grey", "f-grey");
        if (rs) out += svg.rect(x0 + qs * d * k, 130, rs * k, 20, "s-red", "f-red");
        out += svg.text(x0, 176, `${ra} + ${rb} = ${s}: ${qs ? `one more full group, ` : ""}${rs} left`, "t-red t-small");
      } else {
        const w = W - x0 - 24, h = 132, kx = w / a, ky = h / b, y0 = 34, xa = x0 + qa * d * kx, yb = y0 + qb * d * ky;
        out += svg.rect(x0, y0, w, h, "s-ink", "f-paper");
        if (qa && qb) out += svg.rect(x0, y0, qa * d * kx, qb * d * ky, "s-grey", "f-grey");
        // faint lines between the groups of d, when they are far enough apart to see
        if (d * kx >= 8) for (let i = 1; i < qa; i++) out += svg.line(x0 + i * d * kx, y0, x0 + i * d * kx, y0 + h, "s-grey");
        if (d * ky >= 8) for (let i = 1; i < qb; i++) out += svg.line(x0, y0 + i * d * ky, x0 + w, y0 + i * d * ky, "s-grey");
        if (ra && qb) out += svg.rect(xa, y0, ra * kx, qb * d * ky, "s-blue", "f-blue");
        if (qa && rb) out += svg.rect(x0, yb, qa * d * kx, rb * ky, "s-blue", "f-blue");
        if (ra && rb) out += svg.rect(xa, yb, ra * kx, rb * ky, "s-red", "f-red");
        out += svg.text(x0 + (qa * d * kx) / 2, 24, `${qa}×${d}`, "t-grey t-small", "middle");
        if (ra) out += svg.text(xa + (ra * kx) / 2, 24, String(ra), "t-red t-small", "middle");
        out += svg.text(x0 - 8, y0 + (qb * d * ky) / 2 + 5, `${qb}×${d}`, "t-grey t-small", "end");
        if (rb) out += svg.text(x0 - 8, yb + (rb * ky) / 2 + 5, String(rb), "t-red t-small", "end");
        out += svg.text(W > 460 ? x0 : 8, y0 + h + 22, W > 460 ? `a × b = ${a} × ${b}: only the red corner is not a multiple of ${d}` : `only the red corner is not a multiple of ${d}`, "t-grey t-small");
      }
      return out;
    },
    work(v) {
      ints(v, "a", "b", "d");
      const { a, b, d } = v, ra = a % d, rb = b % d, sum = v.op === "sum";
      const x = sum ? ra + rb : ra * rb, total = sum ? a + b : a * b;
      return [
        `${a} = ${Math.floor(a / d)} × ${d} + <b>${ra}</b> and ${b} = ${Math.floor(b / d)} × ${d} + <b>${rb}</b>`,
        sum ? `full groups stay full, so add the leftovers: ${ra} + ${rb} = ${x}, which leaves <b>${x % d}</b>`
          : `every part but the corner is a multiple of ${d}: corner ${ra} × ${rb} = ${x}, which leaves <b>${x % d}</b>`,
        `check: ${a} ${sum ? "+" : "×"} ${b} = ${total} = ${Math.floor(total / d)} × ${d} + ${total % d}`,
      ];
    },
  });

  // ---------- unit digit of a power: the last digits go round in a cycle
  const COLOURS = [["f-yellow", "s-orange"], ["f-blue", "s-blue"], ["f-green", "s-green"], ["f-red", "s-red"]];
  function cycle(u) {
    const list = [];
    let x = u % 10;
    while (!list.includes(x) && list.length < 10) { list.push(x); x = (x * u) % 10; }
    return list;
  }
  APT.sim("q02-cycle", {
    title: "the unit digits of a power go round in a cycle",
    controls: {
      u: { label: "unit digit of the base", min: 0, max: 9, step: 1, v: 7 },
      n: { label: "power", min: 1, max: 60, step: 1, v: 23 },
    },
    height: 6,
    play: 6,
    draw(v, t, W) {
      ints(v, "u", "n");
      const list = cycle(v.u), L = list.length, bw = Math.min(52, (W - 20) / 8), x0 = (W - bw * 8) / 2;
      const p = t <= 0 ? v.n : Math.max(1, Math.ceil(t * v.n)), at = (p - 1) % L;
      let out = svg.text(x0, 14, "power", "t-grey t-small");
      for (let k = 1; k <= 8; k++) {
        const [fill, cls] = COLOURS[(k - 1) % L], x = x0 + (k - 1) * bw;
        out += svg.text(x + bw / 2, 34, String(k), "t-grey t-small", "middle");
        out += svg.rect(x + 3, 42, bw - 6, 30, cls, fill) + svg.text(x + bw / 2, 63, String(list[(k - 1) % L]), "t-ink", "middle");
      }
      const r = 20, gap = Math.min(80, (W - 40) / L), cx0 = W / 2 - ((L - 1) * gap) / 2, cy = 126;
      out += svg.text(W / 2, 98, L > 1 ? `the cycle: ${L} digits, then it starts again` : "the cycle: one digit, always the same", "t-grey t-small", "middle");
      list.forEach((dg, i) => {
        const [fill, cls] = COLOURS[i];
        out += svg.circle(cx0 + i * gap, cy, r, i === at ? "s-ink" : cls, fill) + svg.text(cx0 + i * gap, cy + 6, String(dg), i === at ? "t-big" : "t-ink", "middle");
        if (i < L - 1) out += svg.arrow(cx0 + i * gap + r + 4, cy, cx0 + (i + 1) * gap - r - 4, cy, "s-grey");
      });
      out += svg.g(svg.arrow(0, 30, 0, 4, "s-ink"), cx0 + at * gap, cy + r + 2);
      out += svg.text(cx0 + at * gap, cy + r + 46, `power ${p}`, "t-small", "middle");
      return out;
    },
    work(v, t) {
      ints(v, "u", "n");
      const list = cycle(v.u), L = list.length, p = t <= 0 ? v.n : Math.max(1, Math.ceil(t * v.n)), r = p % L;
      return [
        `unit digits of ${v.u}<sup>1</sup>, ${v.u}<sup>2</sup>, ${v.u}<sup>3</sup> ...: ${list.join(", ")}, and then the same again: a cycle of ${L}`,
        `power ${p}: ${p} ÷ ${L} leaves ${r}` + (r === 0 ? `, and remainder 0 means the last place in the cycle` : `, so take place ${r} in the cycle`),
        `so the unit digit of ${v.u}<sup>${p}</sup> (and of any number ending in ${v.u}, to that power) is <b>${list[(p - 1) % L]}</b>`,
      ];
    },
  });

  // ---------- number of factors and their sum
  APT.sim("q02-factors", {
    title: "build every factor by choosing a power of each prime",
    controls: { n: { label: "number", min: 2, max: 500, step: 1, v: 72 } },
    height: 8,
    draw(v, t, W) {
      ints(v, "n");
      const fac = factorise(v.n), most = Math.max(...fac.map(([, e]) => e + 1)), x0 = 44;
      const bw = Math.min(50, (W - x0 - 8) / most);
      let out = svg.text(x0, 14, "pick one from each row", "t-grey t-small");
      fac.forEach(([p, e], i) => {
        const y = 24 + i * 36;
        out += svg.text(x0 - 10, y + 20, `${p}:`, "t-blue", "end");
        for (let k = 0; k <= e; k++) {
          out += svg.rect(x0 + k * bw + 2, y, bw - 4, 28, "s-blue", k ? "f-blue" : "f-paper");
          out += svg.text(x0 + k * bw + bw / 2, y + 19, String(p ** k), "t-small", "middle");
        }
      });
      const list = [];
      for (let k = 1; k <= v.n; k++) if (v.n % k === 0) list.push(k);
      const lines = wrap(["factors:", ...list.map((k, i) => (i < list.length - 1 ? k + "," : String(k)))], W);
      lines.forEach((line, i) => { out += svg.text(8, 24 + fac.length * 36 + 16 + i * 20, line, i ? "t-green t-small" : "t-green t-small"); });
      return out;
    },
    work(v) {
      ints(v, "n");
      const fac = factorise(v.n), count = fac.reduce((a, [, e]) => a * (e + 1), 1);
      const sums = fac.map(([p, e]) => { let s = 0; for (let k = 0; k <= e; k++) s += p ** k; return s; });
      return [
        `${v.n} = ${fac.map(([p, e]) => powerHtml(p, e)).join(" × ")}`,
        `each row offers (power + 1) choices: ${fac.map(([, e]) => `(${e} + 1)`).join(" × ")} = <b>${count} factors</b>`,
        `sum of factors = ${fac.map(([p, e]) => `(${Array.from({ length: e + 1 }, (_, k) => p ** k).join(" + ")})`).join(" × ")} = ${sums.join(" × ")} = <b>${sums.reduce((a, b) => a * b, 1)}</b>`,
      ];
    },
  });

  // ---------- zeros at the end of n!: count the fives
  APT.sim("q02-zeros", {
    title: "zeros at the end of n!: count the 5s",
    controls: { n: { label: "n", min: 5, max: 200, step: 1, v: 100 } },
    height: 8,
    draw(v, t, W) {
      ints(v, "n");
      const M = Math.floor(v.n / 5), room = 8 * 32 - 30;
      let s = 36;
      while (s > 12 && Math.ceil(M / Math.max(1, Math.floor((W - 16) / s))) * s > room) s -= 2;
      const cols = Math.max(1, Math.floor((W - 16) / s)), x0 = (W - cols * s) / 2;
      let out = svg.text(8, 14, `the multiples of 5 up to ${v.n}`, "t-grey t-small");
      for (let i = 0; i < M; i++) {
        const m = 5 * (i + 1), fives = m % 125 === 0 ? 3 : m % 25 === 0 ? 2 : 1;
        const x = x0 + (i % cols) * s + s / 2, y = 26 + Math.floor(i / cols) * s + s / 2, r = s / 2 - 2;
        const [cls, fill] = fives === 3 ? ["s-red", "f-red"] : fives === 2 ? ["s-orange", "f-yellow"] : ["s-blue", "f-blue"];
        out += svg.circle(x, y, r, cls, fill);
        if (fives > 1) out += svg.circle(x, y, r - 4, cls);
        if (s >= 30) out += svg.text(x, y + 4, String(m), "t-small", "middle");
      }
      return out;
    },
    work(v) {
      ints(v, "n");
      const a = Math.floor(v.n / 5), b = Math.floor(v.n / 25), c = Math.floor(v.n / 125);
      return [
        `each 0 at the end is a factor 10 = 2 × 5; even numbers give far more 2s than there are 5s, so count the 5s`,
        `${v.n} ÷ 5 → ${a} multiples of 5 (blue), ${v.n} ÷ 25 → ${b} give a second 5 (yellow), ${v.n} ÷ 125 → ${c} a third (red)`,
        `${v.n}! ends in ${a} + ${b} + ${c} = <b>${a + b + c} zeros</b>`,
      ];
    },
  });

  // ---------- 1 + 2 + ... + n and the odd numbers, as pictures
  APT.sim("q02-sums", {
    title: "sums of counting numbers and odd numbers, as pictures",
    controls: {
      n: { label: "n", min: 1, max: 12, step: 1, v: 6 },
      kind: { label: "add up", pick: ["counting", "odd"], v: "counting" },
    },
    height: 7,
    play: 3,
    draw(v, t, W) {
      ints(v, "n");
      const n = v.n, H = 7 * 32, u = Math.min((H - 40) / (n + 1), (W - 40) / (n + 1), 28), y0 = 16, x0 = 20;
      let out = "";
      if (v.kind === "counting") {
        const slide = t <= 0 ? 0 : (1 - t) * (W - x0);
        for (let k = 1; k <= n; k++) {
          // blue column k holds k squares, standing on the floor
          out += svg.rect(x0 + (k - 1) * u, y0 + (n + 1 - k) * u, u, k * u, "s-blue", "f-blue");
          // green copy, upside down, fills the rest of column k: n + 1 - k squares
          out += svg.g(svg.rect(0, 0, u, (n + 1 - k) * u, "s-green", "f-green"), x0 + (k - 1) * u + slide, y0);
        }
        if (t >= 1 || t <= 0) for (let j = 1; j <= n; j++) out += svg.line(x0, y0 + j * u, x0 + n * u, y0 + j * u, "s-grey");
        if (W > 360) {
          const x = x0 + n * u + 30;
          out += svg.text(x, 50, `blue: 1 + 2 + ... + ${n}`, "t-blue t-small") + svg.text(x, 80, "green: the same, upside down", "t-green t-small");
          out += svg.text(x, 110, `together: ${n} wide, ${n + 1} tall`, "t-small");
        }
      } else {
        const shown = t <= 0 ? n : Math.max(1, Math.ceil(t * n));
        for (let k = 1; k <= shown; k++) {
          const [cls, fill] = k % 2 ? ["s-blue", "f-blue"] : ["s-green", "f-green"];
          // the L that turns a (k-1) square into a k square: 2k - 1 small squares
          const a = (k - 1) * u, b = k * u;
          out += svg.poly([[x0, y0 + a], [x0 + a, y0 + a], [x0 + a, y0], [x0 + b, y0], [x0 + b, y0 + b], [x0, y0 + b]], cls, fill);
          if (u >= 18) out += svg.text(x0 + k * u - u / 2, y0 + k * u - u / 2 + 5, String(2 * k - 1), "t-small", "middle");
        }
        for (let j = 1; j < shown; j++) out += svg.dashed(x0, y0 + j * u, x0 + shown * u, y0 + j * u) + svg.dashed(x0 + j * u, y0, x0 + j * u, y0 + shown * u);
        if (W > 360) {
          const x = x0 + n * u + 30;
          out += svg.text(x, 50, `each L adds the next odd number`, "t-small") + svg.text(x, 80, `${shown} odd numbers make a ${shown} by ${shown} square`, "t-small");
        }
      }
      return out;
    },
    work(v, t) {
      ints(v, "n");
      const n = v.n;
      if (v.kind === "counting") return [
        `two copies of 1 + 2 + ... + ${n} make a ${n} by ${n + 1} rectangle: ${n} × ${n + 1} = ${n * (n + 1)} squares`,
        `so 1 + 2 + ... + ${n} = ${n} × ${n + 1} ÷ 2 = <b>${(n * (n + 1)) / 2}</b>`,
      ];
      const k = t <= 0 ? n : Math.max(1, Math.ceil(t * n));
      return [
        `each L adds the next odd number and turns a ${k - 1} by ${k - 1} square into a ${k} by ${k} square`,
        `1 + 3 + ... + ${2 * k - 1} (the first ${k} odd numbers) = ${k} × ${k} = <b>${k * k}</b>`,
      ];
    },
  });
})();
