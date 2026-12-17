// Trigonometry, Heights and Distances: the three ratios, the table of values, a tower, two points, shadows and ladders.
(() => {
  const { svg, fmt } = APT;
  const RAD = Math.PI / 180;
  const sin = (d) => Math.sin(d * RAD), cos = (d) => Math.cos(d * RAD), tan = (d) => Math.tan(d * RAD);
  const cot = (d) => 1 / tan(d);
  const TABLE = [0, 30, 45, 60, 90];
  const EXACT = { sin: ["0", "1/2", "1/√2", "√3/2", "1"], cos: ["1", "√3/2", "1/√2", "1/2", "0"], tan: ["0", "1/√3", "1", "√3", "none"] };
  const whole = (x) => Math.abs(x - Math.round(x)) < 1e-7;
  // a length as tests write it: 30, 20√3, 10/√3, or a decimal
  function nice(x) {
    if (whole(x)) return fmt(x);
    for (const [r, s] of [[Math.sqrt(3), "√3"], [Math.sqrt(2), "√2"]]) {
      const k = x / r, j = x * r;
      if (whole(2 * k)) return `${whole(k) && Math.round(k) === 1 ? "" : fmt(k)}${s} ≈ ${fmt(x)}`;
      if (whole(j)) return `${fmt(j)}/${s} ≈ ${fmt(x)}`;
    }
    return fmt(x);
  }
  const ex = (f, a) => { const i = TABLE.indexOf(a); return i >= 0 ? EXACT[f][i] : ""; };
  // the angle at V between the rays to P and Q (screen points), shaded
  const bearing = (p, q) => (Math.atan2(q[0] - p[0], -(q[1] - p[1])) / RAD + 360) % 360;
  function wedge(V, P, Q, r = 26, fill = "f-yellow", cls = "s-orange") {
    let a = bearing(V, P), b = bearing(V, Q), d = (b - a + 360) % 360;
    if (d > 180) { [a, b] = [b, a]; d = 360 - d; }
    if (d < 0.5) return "";
    return svg.g(svg.sector(0, 0, r, a, a + d, fill) + svg.arc(0, 0, r, a, a + d, cls), V[0], V[1]);
  }
  function inside(V, P, Q, r) {
    let a = bearing(V, P), b = bearing(V, Q), d = (b - a + 360) % 360;
    if (d > 180) { [a, b] = [b, a]; d = 360 - d; }
    return [V[0] + r * sin(a + d / 2), V[1] - r * cos(a + d / 2) + 5];
  }
  function square(V, P, Q, s = 10, cls = "s-red") {
    const u = (X) => { const dx = X[0] - V[0], dy = X[1] - V[1], l = Math.hypot(dx, dy) || 1; return [(dx / l) * s, (dy / l) * s]; };
    const [a, b] = [u(P), u(Q)];
    return svg.path([[V[0] + a[0], V[1] + a[1]], [V[0] + a[0] + b[0], V[1] + a[1] + b[1]], [V[0] + b[0], V[1] + b[1]]], cls);
  }
  // shapes worked out with y going up, fitted into a box on the screen
  function fitter(pts, x0, y0, w, h) {
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    const minx = Math.min(...xs), maxx = Math.max(...xs), miny = Math.min(...ys), maxy = Math.max(...ys);
    const s = Math.min(w / Math.max(maxx - minx, 1e-9), h / Math.max(maxy - miny, 1e-9));
    const ox = x0 + (w - (maxx - minx) * s) / 2, oy = y0 + (h - (maxy - miny) * s) / 2;
    const P = (p) => [ox + (p[0] - minx) * s, oy + (maxy - p[1]) * s];
    P.s = s;
    return P;
  }
  const person = (x, y, cls = "s-blue") =>
    svg.circle(x, y - 27, 4, cls) + svg.line(x, y - 23, x, y - 10, cls) + svg.line(x, y - 10, x - 4, y, cls) + svg.line(x, y - 10, x + 4, y, cls) + svg.line(x - 5, y - 18, x + 5, y - 18, cls);
  const tower = (x, top, base, w = 14) => svg.rect(x - w / 2, top, w, base - top, "s-brown", "f-orange");

  // ---------- 1. the three ratios in one right triangle
  APT.sim("q12-ratios", {
    title: "sin, cos and tan depend only on the angle",
    controls: {
      th: { label: "angle θ", min: 5, max: 85, step: 1, v: 30, unit: "°" },
      hyp: { label: "hypotenuse", min: 1, max: 20, step: 1, v: 10 },
    },
    height: 7,
    draw(v, t, W) {
      const adj = v.hyp * cos(v.th), opp = v.hyp * sin(v.th), F = fitter([[0, 0], [adj, 0], [adj, opp]], 60, 26, W - 190, 166);
      const A = F([0, 0]), C = F([adj, 0]), B = F([adj, opp]), y0 = A[1];
      let out = svg.poly([A, C, B], "s-ink", "f-grey");
      out += svg.line(...A, ...C, "s-blue") + svg.line(...C, ...B, "s-red") + square(C, A, B, 9, "s-grey");
      out += wedge(A, C, B, 26) + svg.text(A[0] + 32, A[1] - 6, "θ", "t-orange");
      out += svg.text((A[0] + C[0]) / 2, y0 + 20, `adjacent ${fmt(adj)}`, "t-blue t-small", "middle");
      out += svg.text(C[0] + 8, (C[1] + B[1]) / 2 + 4, `opposite ${fmt(opp)}`, "t-red t-small");
      out += svg.text((A[0] + B[0]) / 2 - 12 * sin(v.th), (A[1] + B[1]) / 2 - 12 * cos(v.th), `hypotenuse ${fmt(v.hyp)}`, "t-ink t-small", "end");
      return out;
    },
    work(v) {
      const adj = v.hyp * cos(v.th), opp = v.hyp * sin(v.th), s = sin(v.th), c = cos(v.th);
      return [
        `sin ${v.th}° = opposite ÷ hypotenuse = ${fmt(opp)} ÷ ${fmt(v.hyp)} = <b>${fmt(s, 4)}</b>`,
        `cos = adjacent ÷ hypotenuse = <b>${fmt(c, 4)}</b>; tan = opposite ÷ adjacent = <b>${fmt(s / c, 4)}</b>`,
        `sin² + cos² = ${fmt(s * s, 4)} + ${fmt(c * c, 4)} = 1, whatever the hypotenuse`,
      ];
    },
  });

  // ---------- 2. the table of values, read off a quarter circle of radius 1
  APT.sim("q12-quarter", {
    title: "the table: sin is the height, cos the width",
    controls: { th: { label: "angle", min: 0, max: 90, step: 15, v: 30, unit: "°" } },
    height: 9,
    play: 4,
    draw(v, t, W) {
      const a = t > 0 ? 90 * t : v.th, side = W >= 560;
      const R = side ? 200 : Math.min(136, W - 70), O = [34, side ? 236 : 22 + R];
      const P = [O[0] + R * cos(a), O[1] - R * sin(a)], F = [P[0], O[1]];
      let out = svg.line(O[0] - 10, O[1], O[0] + R + 16, O[1], "s-grey") + svg.line(O[0], O[1] + 10, O[0], O[1] - R - 16, "s-grey");
      out += svg.arc(O[0], O[1], R, 0, 90, "s-ink") + svg.text(O[0] + R, O[1] + 18, "1", "t-grey t-small", "middle") + svg.text(O[0] - 8, O[1] - R + 4, "1", "t-grey t-small", "end");
      out += svg.line(...O, ...P, "s-ink") + svg.line(...O, ...F, "s-blue") + svg.line(...F, ...P, "s-red") + svg.dot(...P, 4);
      if (a > 1) out += wedge(O, F, P, 26);
      if (a < 89 && a > 1) out += square(F, O, P, 8, "s-grey");
      out += svg.text((O[0] + F[0]) / 2, O[1] + 18, `cos = ${fmt(cos(a), 3)}`, "t-blue t-small", "middle");
      out += svg.text(P[0] + 8, (P[1] + O[1]) / 2 + 4, `sin = ${fmt(sin(a), 3)}`, "t-red t-small");
      // the table, beside the drawing or under it
      const tx = side ? O[0] + R + 70 : 34, ty = side ? 40 : O[1] + 46, cw = Math.min(56, (W - tx - 40) / 5);
      const col = TABLE.indexOf(Math.round(a));
      if (col >= 0 && Math.abs(a - Math.round(a)) < 1e-9) out += svg.rect(tx + 34 + col * cw, ty - 18, cw, 98, "s-orange", "f-yellow");
      TABLE.forEach((d, i) => { out += svg.text(tx + 34 + (i + 0.5) * cw, ty, `${d}°`, "t-grey t-small", "middle"); });
      ["sin", "cos", "tan"].forEach((f, r) => {
        out += svg.text(tx + 28, ty + 26 * (r + 1), f, f === "sin" ? "t-red t-small" : f === "cos" ? "t-blue t-small" : "t-ink t-small", "end");
        EXACT[f].forEach((s, i) => { out += svg.text(tx + 34 + (i + 0.5) * cw, ty + 26 * (r + 1), s === "none" ? "-" : s, "t-ink t-small", "middle"); });
      });
      return out;
    },
    work(v, t) {
      const a = t > 0 ? 90 * t : v.th, r = Math.round(a), exact = whole(a) && TABLE.includes(r);
      return [
        exact ? `sin ${r}° = <b>${ex("sin", r)}</b>, cos ${r}° = <b>${ex("cos", r)}</b>, tan ${r}° = <b>${ex("tan", r) === "none" ? "none (÷ 0)" : ex("tan", r)}</b>`
          : `sin ${fmt(a, 1)}° ≈ ${fmt(sin(a), 3)}, cos ${fmt(a, 1)}° ≈ ${fmt(cos(a), 3)}`,
        "as the angle opens, sin climbs from 0 to 1 and cos falls from 1 to 0",
        "sin row: √0/2, √1/2, √2/2, √3/2, √4/2; cos is it backwards",
      ];
    },
  });

  // ---------- 3. one tower: elevation from the ground, depression from the top
  APT.sim("q12-tower", {
    title: "one tower: elevation from below, depression from the top",
    controls: {
      th: { label: "angle", min: 10, max: 80, step: 5, v: 60, unit: "°" },
      d: { label: "distance", min: 5, max: 100, step: 5, v: 30, unit: "m" },
    },
    height: 7,
    draw(v, t, W) {
      const h = v.d * tan(v.th), F = fitter([[0, 0], [v.d, 0], [v.d, h]], 50, 34, W - 130, 156);
      const O = F([0, 0]), B = F([v.d, 0]), T = F([v.d, h]);
      let out = svg.line(16, O[1], W - 16, O[1], "s-grey") + tower(B[0] + 7, T[1], B[1]);
      out += svg.line(...O, ...T, "s-red") + person(O[0], O[1]);
      out += svg.dashed(T[0], T[1], Math.max(O[0] - 10, T[0] - 140), T[1], "s-grey");
      out += wedge(O, B, T, 30, "f-yellow") + wedge(T, [T[0] - 50, T[1]], O, 30, "f-green", "s-green");
      out += svg.text(O[0] + 40, O[1] - 8, `${v.th}°`, "t-orange t-small");
      out += svg.text(...inside(T, [T[0] - 50, T[1]], O, 46), `${v.th}°`, "t-green t-small", "middle");
      out += svg.text((O[0] + B[0]) / 2, O[1] + 22, `${fmt(v.d)} m`, "t-blue t-small", "middle");
      out += svg.text(B[0] + 22, (B[1] + T[1]) / 2 + 4, `h = ${fmt(h)} m`, "t-brown t-small");
      return out;
    },
    work(v) {
      const h = v.d * tan(v.th);
      return [
        `height = distance × tan ${v.th}° = ${fmt(v.d)} × ${fmt(tan(v.th), 4)} = <b>${nice(h)} m</b>`,
        `from the top, the angle of depression is also ${v.th}° (alternate angles)`,
        `back again: distance = ${fmt(h)} ÷ tan ${v.th}° = ${fmt(v.d)} m`,
      ];
    },
  });

  // ---------- 4. two points of observation
  APT.sim("q12-two", {
    title: "two points in line with a tower",
    controls: {
      far: { label: "angle at P", min: 10, max: 70, step: 5, v: 30, unit: "°" },
      near: { label: "angle at Q", min: 15, max: 80, step: 5, v: 60, unit: "°" },
      d: { label: "PQ", min: 10, max: 100, step: 10, v: 40, unit: "m" },
    },
    height: 7,
    play: 4,
    draw(v, t, W) {
      if (v.near <= v.far) {
        return svg.line(16, 180, W - 16, 180, "s-grey") + tower(W - 60, 60, 180) + person(60, 180) + person(140, 180, "s-green") +
          svg.text(W / 2 - 20, 40, "Q is nearer, so it must see a bigger angle", "t-red t-small", "middle");
      }
      const h = v.d / (cot(v.far) - cot(v.near)), q = h * cot(v.near), p = q + v.d;   // distances from the foot
      const F = fitter([[-p, 0], [0, 0], [0, h]], 40, 30, W - 150, 156);   // room on the right for the "h = ..." label
      const P = F([-p, 0]), Q = F([-q, 0]), B = F([0, 0]), T = F([0, h]);
      const now = -p + v.d * t, N = F([now, 0]), a = Math.atan2(h, -now) / RAD;
      let out = svg.line(16, B[1], W - 16, B[1], "s-grey") + tower(B[0] + 7, T[1], B[1]);
      out += svg.line(...P, ...T, "s-blue") + svg.line(...Q, ...T, "s-green");
      out += wedge(P, B, T, 40, "f-blue", "s-blue") + wedge(Q, B, T, 26, "f-green", "s-green");
      out += svg.text(P[0], P[1] + 22, "P", "t-blue", "middle") + svg.text(Q[0], Q[1] + 22, "Q", "t-green", "middle");
      out += svg.text(P[0] + 46, P[1] - 6, `${v.far}°`, "t-blue t-small") + svg.text(Q[0] + 30, Q[1] - 6, `${v.near}°`, "t-green t-small");
      out += svg.span(P[0], Q[0], B[1] + 32, `${fmt(v.d)} m`);
      if (t > 0) out += svg.dashed(...N, ...T, "s-red") + person(N[0], N[1], "s-red") + svg.text(N[0], N[1] - 36, `${fmt(a, 1)}°`, "t-red t-small", "middle");
      out += svg.text(B[0] + 22, (B[1] + T[1]) / 2 + 4, `h = ${fmt(h)} m`, "t-brown t-small");
      return out;
    },
    work(v, t) {
      if (v.near <= v.far) return [`the angle at Q (${v.near}°) must be bigger than at P (${v.far}°)`, "the closer you stand, the steeper you look up", "make the angle at Q bigger"];
      const cf = cot(v.far), cn = cot(v.near), h = v.d / (cf - cn), q = h * cn;
      return [
        `to the foot = h × cot(angle): h × ${fmt(cf, 4)} from P, h × ${fmt(cn, 4)} from Q`,
        `PQ = h × (${fmt(cf, 4)} - ${fmt(cn, 4)}) = ${fmt(v.d)}, so h = <b>${nice(h)} m</b>`,
        `Q is ${fmt(q)} m from the foot and P is ${fmt(q + v.d)} m`,
      ];
    },
  });

  // ---------- 5. shadows
  APT.sim("q12-shadow", {
    title: "the lower the sun, the longer the shadow",
    controls: {
      h: { label: "pole", min: 1, max: 50, step: 1, v: 10, unit: "m" },
      a1: { label: "sun first at", min: 10, max: 80, step: 5, v: 60, unit: "°" },
      a2: { label: "then at", min: 10, max: 80, step: 5, v: 30, unit: "°" },
    },
    height: 6,
    play: 4,
    draw(v, t, W) {
      const a = v.a1 + (v.a2 - v.a1) * t, s1 = v.h * cot(v.a1), s2 = v.h * cot(v.a2), s = v.h * cot(a);
      const F = fitter([[0, 0], [0, v.h], [-Math.max(s1, s2), 0]], 30, 30, W - 100, 110);
      const B = F([0, 0]), T = F([0, v.h]), S = F([-s, 0]), S1 = F([-s1, 0]), S2 = F([-s2, 0]);
      let out = svg.line(16, B[1], W - 16, B[1], "s-grey");
      out += svg.line(S1[0], B[1] + 14, S1[0], B[1] + 22, "s-grey") + svg.line(S2[0], B[1] + 14, S2[0], B[1] + 22, "s-grey");
      out += svg.line(...S, ...B, "s-ink thick") + svg.line(...B, ...T, "s-brown thick");
      const ux = cos(a), uy = -sin(a), far = Math.min((W - 24 - T[0]) / ux, (T[1] - 16) / -uy, 140);
      const sun = [T[0] + ux * far, T[1] + uy * far];
      out += svg.dashed(...S, ...sun, "s-orange") + svg.circle(sun[0], sun[1], 11, "s-orange", "f-yellow");
      out += wedge(S, B, T, 26) + svg.text(S[0] + 30, S[1] - 6, `${fmt(a, 1)}°`, "t-orange t-small");
      out += svg.text((S[0] + B[0]) / 2, B[1] + 38, `shadow ${fmt(s)} m`, "t-ink t-small", "middle");
      out += svg.text(B[0] + 8, (B[1] + T[1]) / 2, `${fmt(v.h)} m`, "t-brown t-small");
      return out;
    },
    work(v, t) {
      const a = v.a1 + (v.a2 - v.a1) * t, s1 = v.h * cot(v.a1), s2 = v.h * cot(v.a2), d = s2 - s1;
      return [
        `shadow = pole ÷ tan(sun's angle) = ${fmt(v.h)} ÷ tan ${fmt(a, 1)}° = ${fmt(v.h * cot(a))} m`,
        `at ${v.a1}°: ${nice(s1)} m; at ${v.a2}°: ${nice(s2)} m`,
        `the shadow ${d >= 0 ? "grows" : "shrinks"} by <b>${nice(Math.abs(d))} m</b>`,
      ];
    },
  });

  // ---------- 6. a ladder against a wall
  APT.sim("q12-ladder", {
    title: "a ladder against a wall",
    controls: {
      L: { label: "ladder", min: 2, max: 30, step: 1, v: 10, unit: "m" },
      foot: { label: "foot from wall", min: 1, max: 29, step: 1, v: 5, unit: "m" },
      slip: { label: "foot slides out", min: 0, max: 20, step: 1, v: 0, unit: "m" },
    },
    height: 7,
    play: 3,
    draw(v, t, W) {
      const s = Math.min((W - 90) / v.L, 176 / v.L), wall = W - 40, y0 = 200;
      let out = svg.line(16, y0, W - 16, y0, "s-grey") + svg.line(wall, y0, wall, 14, "s-brown") + svg.line(wall + 6, y0, wall + 6, 14, "s-brown");
      if (v.foot >= v.L) return out + svg.text(W / 2, 60, "the foot cannot be farther out than the ladder is long", "t-red t-small", "middle");
      const f = Math.min(v.L, v.foot + v.slip * t), top = Math.sqrt(Math.max(0, v.L * v.L - f * f));
      const A = [wall - f * s, y0], B = [wall, y0 - top * s];
      out += svg.line(...A, ...B, "s-blue thick");
      const every = Math.ceil(10 / s);   // a rung every metre, or every few metres on a small drawing
      for (let m = every; m < v.L; m += every) {
        const k = m / v.L, x = A[0] + (B[0] - A[0]) * k, y = A[1] + (B[1] - A[1]) * k, nx = 5 * (top / v.L), ny = 5 * (f / v.L);
        out += svg.line(x - nx, y - ny, x + nx, y + ny, "s-blue");
      }
      if (top > 0.01) out += wedge(A, [wall, y0], B, 26) + square([wall, y0], A, B, 9, "s-grey");
      out += svg.text((A[0] + wall) / 2, y0 + 22, `foot ${fmt(f)} m`, "t-ink t-small", "middle");
      out += svg.text((A[0] + B[0]) / 2 - 14, (y0 + B[1]) / 2, `top ${fmt(top)} m`, "t-ink t-small", "end");
      if (top > 0.01) out += svg.text(A[0] - 10, y0 - 8, `${fmt(Math.acos(f / v.L) / RAD, 1)}°`, "t-orange t-small", "end");
      return out;
    },
    work(v) {
      if (v.foot >= v.L) return [`a ${fmt(v.L)} m ladder cannot have its foot ${fmt(v.foot)} m out`, "the ladder is the longest side", "make the ladder longer or the foot closer"];
      const top = Math.sqrt(v.L * v.L - v.foot * v.foot), f2 = Math.min(v.L, v.foot + v.slip), top2 = Math.sqrt(v.L * v.L - f2 * f2);
      return [
        `top = √(${fmt(v.L)}² - ${fmt(v.foot)}²) = <b>${nice(top)} m</b>; angle with the ground ${fmt(Math.acos(v.foot / v.L) / RAD, 1)}°`,
        v.slip ? `foot ${fmt(f2)} m out: top = √(${fmt(v.L)}² - ${fmt(f2)}²) = ${nice(top2)} m` : "slide the foot out to watch the top come down",
        v.slip ? `the top comes down ${nice(top - top2)} m, not ${fmt(v.slip)} m` : "the ladder is the hypotenuse: its length never changes",
      ];
    },
  });
})();
