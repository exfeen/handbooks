// Mixtures and Alligation: the alligation cross with a seesaw that shows why it works,
// two mixtures poured together, and taking out part of a mixture and topping it up again and again.
(() => {
  const { svg, fmt, gcd } = APT;
  // a ratio of two amounts that may have decimals: 7.5 and 2.5 -> "3 : 1"
  const rat = (a, b) => {
    const A = Math.round(a * 100), B = Math.round(b * 100), g = gcd(A, B) || 1;
    return `${A / g} : ${B / g}`;
  };

  APT.sim("q10-cross", {
    title: "alligation: the cross, and the seesaw that explains it",
    controls: {
      a: { label: "lower", min: 0, max: 100, step: 1, v: 20 },
      b: { label: "higher", min: 0, max: 100, step: 1, v: 35 },
      m: { label: "mix", min: 0, max: 100, step: 1, v: 26 },
    },
    height: 6,
    draw(v, t, W) {
      const { a, b, m } = v, ok = a < m && m < b;
      const cw = Math.min(260, W - 60), cx = W / 2, L = cx - cw / 2, R = cx + cw / 2;
      // the cross
      let out = svg.text(L, 22, fmt(a), "t-blue", "middle") + svg.text(R, 22, fmt(b), "t-red", "middle");
      out += svg.text(cx, 58, fmt(m), "t-ink", "middle");
      out += svg.line(L + 14, 28, cx - 16, 48, "s-grey") + svg.line(cx + 16, 58, R - 14, 80, "s-grey");
      out += svg.line(R - 14, 28, cx + 16, 48, "s-grey") + svg.line(cx - 16, 58, L + 14, 80, "s-grey");
      if (!ok) return out + svg.text(cx, 96, "?", "t-grey", "middle") + svg.text(cx, 150, "the mix must lie between the two", "t-red t-small", "middle");
      out += svg.text(L, 98, fmt(b - m), "t-blue", "middle") + svg.text(R, 98, fmt(m - a), "t-red", "middle");
      out += svg.text(Math.max(4, L - 14), 116, "parts of lower", "t-blue t-small") + svg.text(Math.min(W - 4, R + 14), 116, "parts of higher", "t-red t-small", "end");
      // the seesaw: weights in the ratio, balanced on the mixture's value
      const x0 = 30, x1 = W - 30, X = (p) => x0 + ((p - a) / (b - a)) * (x1 - x0), y = 168;
      const qa = b - m, qb = m - a, h = (q) => 6 + (28 * q) / Math.max(qa, qb);
      out += svg.line(x0, y, x1, y, "s-ink");
      out += svg.poly([[X(m), y + 2], [X(m) - 9, y + 20], [X(m) + 9, y + 20]], "s-ink", "f-yellow");
      out += svg.rect(x0 - 10, y - h(qa), 20, h(qa), "s-blue", "f-blue") + svg.rect(x1 - 10, y - h(qb), 20, h(qb), "s-red", "f-red");
      out += svg.span(x0, X(m), y + 14, "") + svg.span(X(m), x1, y + 14, "");
      return out;
    },
    work(v) {
      const { a, b, m } = v;
      if (!(a < m && m < b)) return [
        `alligation needs lower < mix < higher; now it is ${fmt(a)}, ${fmt(m)}, ${fmt(b)}`,
        `a mix can never be below its lowest part or above its highest`,
        `move the sliders so the mix sits between the two`,
      ];
      const qa = b - m, qb = m - a;
      return [
        `lower : higher = (higher - mix) : (mix - lower) = ${rat(qa, qb) === `${fmt(qa)} : ${fmt(qb)}` ? `<b>${rat(qa, qb)}</b>` : `${fmt(qa)} : ${fmt(qb)} = <b>${rat(qa, qb)}</b>`}`,
        `why: each part of lower is ${fmt(qb)} below ${fmt(m)} and each part of higher is ${fmt(qa)} above it; ${fmt(qa)} × ${fmt(qb)} below cancels ${fmt(qb)} × ${fmt(qa)} above, like a balanced seesaw`,
        `check: (${fmt(qa)} × ${fmt(a)} + ${fmt(qb)} × ${fmt(b)}) ÷ ${fmt(qa + qb)} = ${fmt((qa * a + qb * b) / (qa + qb))}`,
      ];
    },
  });

  // a jar with milk at the bottom and water on top, drawn at x,y (its bottom left)
  function jar(x, y, w, hFull, litres, milk, scale, label) {
    const hl = litres * scale, hm = milk * scale;
    let out = "";
    if (hm > 0.5) out += svg.rect(x, y - hm, w, hm, "s-orange", "f-yellow");
    if (hl - hm > 0.5) out += svg.rect(x, y - hl, w, hl - hm, "s-blue", "f-blue");
    out += svg.path([[x, y - hFull], [x, y], [x + w, y], [x + w, y - hFull]], "s-ink");
    return out + svg.text(x + w / 2, y + 20, label, "t-small", "middle");
  }

  APT.sim("q10-jars", {
    title: "pour two mixtures together: add the milk, add the water",
    controls: {
      pa: { label: "A is milk", min: 0, max: 100, step: 5, v: 75, unit: "%" },
      qa: { label: "A", min: 1, max: 20, step: 1, v: 8, unit: "l" },
      pb: { label: "B is milk", min: 0, max: 100, step: 5, v: 50, unit: "%" },
      qb: { label: "B", min: 1, max: 20, step: 1, v: 8, unit: "l" },
    },
    height: 6,
    play: 3,
    draw(v, t, W) {
      const ma = (v.pa / 100) * v.qa, mb = (v.pb / 100) * v.qb, all = v.qa + v.qb, scale = 130 / all;
      const w = Math.min(70, (W - 80) / 3), gap = (W - 3 * w) / 4, y = 160, s = 1 - t;
      let out = jar(gap, y, w, 140, v.qa * s, ma * s, scale, `A: ${fmt(v.qa * s)} l`);
      out += jar(2 * gap + w, y, w, 140, v.qb * s, mb * s, scale, `B: ${fmt(v.qb * s)} l`);
      out += jar(3 * gap + 2 * w, y, w, 140, all * t, (ma + mb) * t, scale, `mix: ${fmt(all * t)} l`);
      out += svg.rect(8, 6, 14, 12, "s-orange", "f-yellow") + svg.text(28, 17, "milk", "t-small");
      out += svg.rect(70, 6, 14, 12, "s-blue", "f-blue") + svg.text(90, 17, "water", "t-small");
      return out;
    },
    work(v) {
      const ma = (v.pa / 100) * v.qa, mb = (v.pb / 100) * v.qb, wa = v.qa - ma, wb = v.qb - mb, m = ma + mb, w = wa + wb;
      return [
        `milk: ${fmt(v.pa)}% of ${fmt(v.qa)} + ${fmt(v.pb)}% of ${fmt(v.qb)} = ${fmt(ma)} + ${fmt(mb)} = ${fmt(m)} litres`,
        `water: ${fmt(wa)} + ${fmt(wb)} = ${fmt(w)} litres`,
        w > 0 && m > 0 ? `milk : water = ${fmt(m)} : ${fmt(w)} = <b>${rat(m, w)}</b>, so the mix is ${fmt((100 * m) / (m + w))}% milk`
          : `the mix is <b>all ${m > 0 ? "milk" : "water"}</b>`,
      ];
    },
  });

  APT.sim("q10-replace", {
    title: "take some out, top up with water, again and again",
    controls: {
      V: { label: "vessel", min: 10, max: 100, step: 5, v: 40, unit: "l" },
      x: { label: "take out", min: 1, max: 30, step: 1, v: 4, unit: "l" },
      n: { label: "times", min: 1, max: 6, step: 1, v: 3 },
    },
    height: 6,
    play: 6,
    draw(v, t, W) {
      const V = v.V, x = Math.min(v.x, V), n = Math.round(v.n), f = 1 - x / V;
      // each round: the first half takes x out, the second half pours x of water in
      const now = t * n, k = Math.min(n - 1, Math.floor(now)), part = now - k;
      const before = V * f ** k, lev = part < 0.5 ? V - x * (part * 2) : V - x + x * (part - 0.5) * 2;
      const milkNow = t >= 1 ? V * f ** n : part < 0.5 ? before * (lev / V) : before * f;
      const vw = Math.min(90, W * 0.25), H = 140, scale = H / V, y = 160, x0 = 16;
      let out = "";
      out += svg.rect(x0, y - milkNow * scale, vw, milkNow * scale, "s-orange", "f-yellow");
      if (lev - milkNow > 0.01) out += svg.rect(x0, y - lev * scale, vw, (lev - milkNow) * scale, "s-blue", "f-blue");
      out += svg.path([[x0, y - H], [x0, y], [x0 + vw, y], [x0 + vw, y - H]], "s-ink");
      out += svg.text(x0 + vw / 2, y + 22, t >= 1 ? `after ${n}` : `round ${k + 1}`, "t-small", "middle");
      // a bar for the milk left after each round
      const bx = x0 + vw + 30, bw = Math.min(40, (W - bx - 10) / (n + 1) - 6);
      for (let r = 0; r <= n; r++) {
        const milk = (V * f ** r) * (116 / 140), show = r === 0 || r <= Math.floor(now + 1e-9) || t >= 1, X = bx + r * (bw + 6);
        if (show) out += svg.rect(X, y - milk * scale, bw, milk * scale, "s-orange", "f-yellow");
        out += svg.text(X + bw / 2, y + 22, String(r), "t-grey t-small", "middle");
        if (show && bw >= 26) out += svg.text(X + bw / 2, y - milk * scale - 6, fmt(V * f ** r, 2), "t-small", "middle");
      }
      out += svg.text(bx, 16, "milk left after each round", "t-grey t-small");
      return out;
    },
    work(v) {
      const V = v.V, x = Math.min(v.x, V), n = Math.round(v.n), f = 1 - x / V, milk = V * f ** n;
      return [
        `each time, ${fmt(x)} of the ${fmt(V)} litres goes out, so whatever milk is in drops to (1 - ${fmt(x)}/${fmt(V)}) = ${fmt(f, 4)} of itself`,
        `after ${n} times: ${fmt(V)} × (${fmt(f, 4)})^${n} = <b>${fmt(milk, 3)} litres</b> of milk`,
        `water = ${fmt(V)} - ${fmt(milk, 3)} = ${fmt(V - milk, 3)} litres; the vessel stays full at ${fmt(V)}`,
      ];
    },
  });
})();
