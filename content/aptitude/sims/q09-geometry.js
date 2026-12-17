// Geometry: angles at parallel lines, triangles, Pythagoras, similar triangles, polygons, circles and points on a grid.
(() => {
  const { svg, fmt, mixed, gcd } = APT;
  const RAD = Math.PI / 180;
  const sin = (d) => Math.sin(d * RAD), cos = (d) => Math.cos(d * RAD), tan = (d) => Math.tan(d * RAD);
  const deg = (x) => `${mixed(x)}°`;

  // ---------- drawing helpers, all in screen coordinates (y grows downwards)
  // the direction from p to q, in degrees clockwise from 12 o'clock
  const bearing = (p, q) => (Math.atan2(q[0] - p[0], -(q[1] - p[1])) / RAD + 360) % 360;
  const toward = (p, b, r) => [p[0] + r * sin(b), p[1] - r * cos(b)];
  // the angle at V between the rays to P and Q (the side under 180°), shaded
  function wedge(V, P, Q, r = 24, fill = "f-yellow", cls = "s-orange") {
    let a = bearing(V, P), b = bearing(V, Q), d = (b - a + 360) % 360;
    if (d > 180) { [a, b] = [b, a]; d = 360 - d; }
    if (d < 0.5) return "";
    return svg.g(svg.sector(0, 0, r, a, a + d, fill) + svg.arc(0, 0, r, a, a + d, cls), V[0], V[1]);
  }
  // where to write the size of that angle: on the line that cuts it in half
  function inside(V, P, Q, r) {
    let a = bearing(V, P), b = bearing(V, Q), d = (b - a + 360) % 360;
    if (d > 180) { [a, b] = [b, a]; d = 360 - d; }
    const p = toward(V, a + d / 2, r);
    return [p[0], p[1] + 5];
  }
  const say = (p, s, cls = "t-ink t-small") => svg.text(p[0], p[1], s, cls, "middle");
  // the small square that marks a right angle at V
  function square(V, P, Q, s = 10, cls = "s-red") {
    const u = (X) => { const dx = X[0] - V[0], dy = X[1] - V[1], l = Math.hypot(dx, dy) || 1; return [(dx / l) * s, (dy / l) * s]; };
    const [a, b] = [u(P), u(Q)];
    return svg.path([[V[0] + a[0], V[1] + a[1]], [V[0] + a[0] + b[0], V[1] + a[1] + b[1]], [V[0] + b[0], V[1] + b[1]]], cls);
  }
  // half a turn (or any turn, clockwise in degrees) of point p about c
  function turn(p, c, d) {
    const x = p[0] - c[0], y = p[1] - c[1];
    return [c[0] + x * cos(d) - y * sin(d), c[1] + x * sin(d) + y * cos(d)];
  }
  const shift = (p, dx, dy) => [p[0] + dx, p[1] + dy];
  const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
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
  // √50 -> 5√2, √49 -> 7
  function surd(n) {
    n = Math.round(n);
    if (n === 0) return "0";
    let k = 1;
    for (let i = 2; i * i <= n; i++) if (n % (i * i) === 0) k = i;
    const rest = n / (k * k);
    return rest === 1 ? String(k) : (k === 1 ? "" : k) + "√" + rest;
  }
  function frac(p, q) {
    if (q === 0) return "none";
    const g = gcd(p, q) || 1, sign = p * q < 0 ? "-" : "", a = Math.abs(p) / g, b = Math.abs(q) / g;
    return sign + (b === 1 ? a : `${a}/${b}`);
  }
  const par = (n) => (n < 0 ? `(${fmt(n)})` : fmt(n));

  // ---------- 1. parallel lines and a transversal
  APT.sim("q09-lines", {
    title: "parallel lines and a transversal: two sizes of angle",
    controls: {
      a: { label: "angle", min: 30, max: 150, step: 5, v: 60, unit: "°" },
      show: { label: "pair", pick: ["X", "F", "Z", "C"], v: "F" },
    },
    height: 6,
    play: 3,
    draw(v, t, W) {
      const tt = t || 1, y1 = 60, y2 = 140, dx = (y2 - y1) / tan(v.a);
      const P1 = [W / 2 + dx / 2, y1], P2 = [W / 2 - dx / 2, y2], M = mid(P1, P2);
      const up = 90 - v.a;   // the bearing up the transversal
      let out = svg.line(14, y1, W - 14, y1) + svg.line(14, y2, W - 14, y2);
      for (const y of [y1, y2]) out += svg.path([[26, y - 5], [33, y], [26, y + 5]], "s-grey");
      out += svg.line(...toward(P2, up + 180, 46), ...toward(P1, up, 46), "s-blue");
      // the four corners at a crossing V, each as [V, ray, ray]
      const corner = (V, c) => {
        const r = (b) => toward(V, b, 30);
        return { ur: [V, r(up), r(90)], ul: [V, r(270), r(up)], ll: [V, r(up + 180), r(270)], lr: [V, r(90), r(up + 180)] }[c];
      };
      const size = (c) => (c === "ur" || c === "ll" ? v.a : 180 - v.a);
      const pairs = { X: [[P1, "ur"], [P1, "ll"]], F: [[P1, "ur"], [P2, "ur"]], Z: [[P1, "ll"], [P2, "ur"]], C: [[P1, "lr"], [P2, "ur"]] };
      const [first, second] = pairs[v.show];
      // every angle, small and grey; the chosen pair coloured
      for (const V of [P1, P2]) {
        for (const c of ["ur", "ul", "ll", "lr"]) {
          const chosen = (first[0] === V && first[1] === c) || (second[0] === V && second[1] === c);
          const [X, A, B] = corner(V, c), s = size(c), r = s < 50 ? 44 : 34;
          if (chosen) out += wedge(X, A, B, 24, first[0] === V && first[1] === c ? "f-yellow" : "f-green", "s-orange");
          out += say(inside(X, A, B, r), deg(s), chosen ? "t-ink t-small" : "t-grey t-small");
        }
      }
      // the moving copy: a half turn, a slide, or a slide that lands next to its partner
      const [X, A, B] = corner(...(v.show === "C" ? second : first));
      let move;
      if (v.show === "X") move = (p) => turn(p, P1, 180 * tt);
      else if (v.show === "F") move = (p) => shift(p, (P2[0] - P1[0]) * tt, (P2[1] - P1[1]) * tt);
      else if (v.show === "Z") move = (p) => turn(p, M, 180 * tt);
      else move = (p) => shift(p, (P1[0] - P2[0]) * tt, (P1[1] - P2[1]) * tt);
      out += wedge(move(X), move(A), move(B), 18, "f-red", "s-red");
      return out;
    },
    work(v) {
      const b = 180 - v.a;
      const rule = {
        X: ["vertically opposite (X): across one crossing", `half a turn about the crossing: both are <b>${deg(v.a)}</b>`],
        F: ["corresponding (F): the same corner at each crossing", `slide the top crossing down: both are <b>${deg(v.a)}</b>`],
        Z: ["alternate (Z): between the lines, on opposite sides", `half a turn about the middle: both are <b>${deg(v.a)}</b>`],
        C: ["co-interior (C): between the lines, on the same side", `side by side they make a straight line: ${deg(b)} + ${deg(v.a)} = <b>180°</b>`],
      }[v.show];
      return [...rule, `all 8 angles are ${deg(v.a)} or ${deg(b)}`];
    },
  });

  // ---------- 2. a triangle from two of its angles
  APT.sim("q09-triangle", {
    title: "a triangle's angles fill a straight line",
    controls: {
      A: { label: "angle A", min: 10, max: 150, step: 5, v: 60, unit: "°" },
      B: { label: "angle B", min: 10, max: 150, step: 5, v: 70, unit: "°" },
      show: { label: "show", pick: ["sum", "exterior"], v: "sum" },
    },
    height: 7,
    play: 3,
    draw(v, t, W) {
      const tt = t || 1, C = 180 - v.A - v.B, H = 224, ext = v.show === "exterior";
      if (C < 1) {
        const y = 170, a = [60, y], b = [W - 60, y];
        let out = svg.line(a[0], y, b[0], y) + svg.text(a[0], y + 24, "A", "t-ink", "middle") + svg.text(b[0], y + 24, "B", "t-ink", "middle");
        out += svg.line(...a, ...toward(a, 90 - v.A, 130), "s-blue") + svg.line(...b, ...toward(b, 270 + v.B, 130), "s-blue");
        return out + svg.text(W / 2, 40, `A + B = ${v.A + v.B}°: the sides never meet`, "t-red t-small", "middle");
      }
      const b = sin(v.B) / sin(C), apex = [b * cos(v.A), b * sin(v.A)];
      const F = fitter([[0, 0], [1, 0], apex], 50, 40, W - 100 - (ext ? 40 : 0), H - 80);
      const A = F([0, 0]), B = F([1, 0]), K = F(apex);
      let out = svg.poly([A, B, K], "s-ink", "f-grey");
      out += wedge(A, B, K, 22, "f-yellow") + wedge(B, A, K, 22, "f-green") + wedge(K, A, B, 22, "f-blue");
      const g = [(A[0] + B[0] + K[0]) / 3, (A[1] + B[1] + K[1]) / 3];
      const name = (P, s) => { const d = Math.hypot(P[0] - g[0], P[1] - g[1]) || 1; return svg.text(P[0] + ((P[0] - g[0]) / d) * 16, P[1] + ((P[1] - g[1]) / d) * 16 + 5, s, "t-ink", "middle"); };
      out += name(A, "A") + name(B, "B") + name(K, "C");
      out += say(inside(A, B, K, 36), deg(v.A)) + say(inside(B, A, K, 36), deg(v.B)) + say(inside(K, A, B, 36), deg(C));
      if (!ext) {
        // a line through C parallel to AB; A and B turned half a turn about the middles of the sides land there
        out += svg.dashed(Math.max(6, K[0] - 90), K[1], Math.min(W - 6, K[0] + 90), K[1], "s-grey");
        const mA = mid(A, K), mB = mid(B, K);
        const a3 = [A, B, K].map((p) => turn(p, mA, 180 * tt)), b3 = [B, A, K].map((p) => turn(p, mB, -180 * tt));
        out += wedge(...a3, 22, "f-yellow", "s-red") + wedge(...b3, 22, "f-green", "s-red");
        out += say(inside(...a3, 34), deg(v.A), "t-red t-small") + say(inside(...b3, 34), deg(v.B), "t-red t-small");
      } else {
        const far = [B[0] + 70, B[1]];
        out += svg.dashed(B[0], B[1], far[0], far[1], "s-ink");
        out += svg.text(B[0] + 40, B[1] + 36, `outside: ${deg(180 - v.B)}`, "t-red t-small", "middle");
        // A slides along AB to B; C turns half a turn about the middle of BC
        const d = [(B[0] - A[0]) * tt, (B[1] - A[1]) * tt], mK = mid(B, K);
        const a3 = [A, far, K].map((p) => shift(p, ...d)), c3 = [K, A, B].map((p) => turn(p, mK, 180 * tt));
        out += wedge(...a3, 22, "f-yellow", "s-red") + wedge(...c3, 22, "f-blue", "s-red");
        out += say(inside(...a3, 36), deg(v.A), "t-red t-small") + say(inside(...c3, 36), deg(180 - v.A - v.B), "t-red t-small");
      }
      return out;
    },
    work(v) {
      const C = 180 - v.A - v.B;
      if (C < 1) return [`A + B = ${v.A + v.B}°, which leaves nothing for C`,
        "the two sides never meet",
        "no triangle has two angles adding to 180° or more"];
      const big = Math.max(v.A, v.B, C);
      const kind = big === 90 ? "right-angled" : big > 90 ? "obtuse (one angle over 90°)" : "acute (all angles under 90°)";
      const sides = v.A === 60 && v.B === 60 ? "equilateral (all sides equal)" : v.A === v.B || v.A === C || v.B === C ? "isosceles (two equal sides)" : "scalene (no equal sides)";
      return [
        `A + B + C = 180°, so C = 180 - ${v.A} - ${v.B} = <b>${deg(C)}</b>`,
        v.show === "sum" ? "A and B reappear at C as alternate angles, and the three fill a straight line"
          : `outside angle at B = 180 - ${v.B} = <b>${deg(180 - v.B)}</b> = A + C`,
        `${kind}, ${sides}`,
      ];
    },
  });

  // ---------- 3. Pythagoras: squares on the three sides
  APT.sim("q09-pyth", {
    title: "the square on the longest side equals the other two squares",
    controls: {
      a: { label: "side a", min: 1, max: 12, step: 1, v: 3 },
      b: { label: "side b", min: 1, max: 12, step: 1, v: 4 },
    },
    height: 8,
    draw(v, t, W) {
      const a = Math.round(v.a), b = Math.round(v.b), F = fitter([[-a, -b], [a + b, a + b]], 12, 10, W - 24, 236);
      const O = F([0, 0]), P = F([0, a]), Q = F([b, 0]);
      let out = svg.poly([F([0, 0]), F([b, 0]), F([b, -b]), F([0, -b])], "s-green", "f-green");
      out += svg.poly([F([0, 0]), F([0, a]), F([-a, a]), F([-a, 0])], "s-blue", "f-blue");
      out += svg.poly([P, Q, F([b + a, b]), F([a, a + b])], "s-red", "f-red");
      // unit squares, so a² and b² can be counted
      if (F.s >= 7) {
        for (let i = 1; i < b; i++) out += svg.line(...F([i, 0]), ...F([i, -b]), "s-grey") + svg.line(...F([0, -i]), ...F([b, -i]), "s-grey");
        for (let i = 1; i < a; i++) out += svg.line(...F([0, i]), ...F([-a, i]), "s-grey") + svg.line(...F([-i, 0]), ...F([-i, a]), "s-grey");
      }
      out += svg.poly([O, P, Q], "s-ink", "f-paper") + square(O, P, Q);
      const c2 = a * a + b * b, near = (p, q, cen, d) => { const m = mid(p, q), l = Math.hypot(cen[0] - m[0], cen[1] - m[1]) || 1; return [m[0] + ((cen[0] - m[0]) / l) * d, m[1] + ((cen[1] - m[1]) / l) * d + 5]; };
      const cb = F([b / 2, -b / 2]), ca = F([-a / 2, a / 2]), cc = F([(a + b) / 2, (a + b) / 2]);
      const tag = (cen, side, s, n, cls) => svg.text(cen[0], cen[1] + 5, side * F.s >= 80 ? `${s}² = ${n}` : side * F.s >= 30 ? String(n) : "", cls, "middle");
      out += tag(cb, b, "b", b * b, "t-green t-small") + tag(ca, a, "a", a * a, "t-blue t-small") + tag(cc, Math.sqrt(c2), "c", c2, "t-red t-small");
      out += svg.text(...near(O, P, ca, 9), "a", "t-blue", "middle") + svg.text(...near(O, Q, cb, 10), "b", "t-green", "middle") + svg.text(...near(P, Q, cc, 16), "c", "t-red", "middle");
      return out;
    },
    work(v) {
      const a = Math.round(v.a), b = Math.round(v.b), c2 = a * a + b * b, c = Math.sqrt(c2), whole = Number.isInteger(c), g = gcd(gcd(a, b), whole ? c : 0) || 1;
      return [
        `c² = ${a}² + ${b}² = ${a * a} + ${b * b} = ${c2}, so c = <b>${surd(c2)}</b>` + (whole ? "" : ` ≈ ${fmt(c)}`),
        whole ? `${a}, ${b}, ${c} is a triple` + (g > 1 ? `: ${a / g}, ${b / g}, ${c / g} times ${g}` : "") : "c is not whole: not a triple",
        `area = ½ × ${a} × ${b} = ${fmt((a * b) / 2)}`,
      ];
    },
  });

  // ---------- 4. similar triangles: a line parallel to the base
  APT.sim("q09-similar", {
    title: "a line parallel to one side cuts off a smaller copy of the triangle",
    controls: {
      AD: { label: "AD", min: 1, max: 12, step: 1, v: 4 },
      DB: { label: "DB", min: 1, max: 12, step: 1, v: 6 },
      BC: { label: "BC", min: 2, max: 30, step: 1, v: 15 },
    },
    height: 7,
    draw(v, t, W) {
      const AB = v.AD + v.DB, k = v.AD / AB;
      const a = [AB * cos(65), AB * sin(65)], b = [0, 0], c = [v.BC, 0];
      const F = fitter([a, b, c], 40, 26, W - 80, 168);
      const A = F(a), B = F(b), C = F(c), D = F([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]), E = F([a[0] + (c[0] - a[0]) * k, a[1] + (c[1] - a[1]) * k]);
      let out = svg.poly([D, B, C, E], "s-blue", "f-blue") + svg.poly([A, D, E], "s-orange", "f-yellow");
      out += svg.line(...D, ...E, "s-red");
      out += svg.text(A[0], A[1] - 8, "A", "t-ink", "middle") + svg.text(B[0] - 12, B[1] + 6, "B", "t-ink", "middle") + svg.text(C[0] + 12, C[1] + 6, "C", "t-ink", "middle");
      out += svg.text(D[0] - 12, D[1] + 4, "D", "t-ink", "middle") + svg.text(E[0] + 12, E[1] + 4, "E", "t-ink", "middle");
      out += say(shift(mid(A, D), -22, 0), String(v.AD), "t-orange t-small") + say(shift(mid(D, B), -22, 0), String(v.DB), "t-blue t-small");
      out += say(shift(mid(B, C), 0, 22), `BC = ${v.BC}`, "t-blue t-small") + say(shift(mid(D, E), 0, -6), `DE = ${mixed(k * v.BC)}`, "t-red t-small");
      return out;
    },
    work(v) {
      const AB = v.AD + v.DB, a2 = v.AD * v.AD, b2 = AB * AB, g = gcd(a2, b2 - a2) || 1;
      return [
        "DE ∥ BC, so ADE has the same angles as ABC: a smaller copy",
        `sides shrink by AD/AB = ${v.AD}/${AB}: DE = ${frac(v.AD, AB)} × ${v.BC} = <b>${mixed((v.AD / AB) * v.BC)}</b>`,
        `areas by the square: ADE : ABC = ${a2} : ${b2}, so ADE : DBCE = ${a2 / g} : ${(b2 - a2) / g}`,
      ];
    },
  });

  // ---------- 5. polygons: triangles inside, a full turn outside
  const NAMES = { 3: "triangle", 4: "quadrilateral", 5: "pentagon", 6: "hexagon", 7: "heptagon", 8: "octagon", 9: "nonagon", 10: "decagon", 11: "11-sided shape", 12: "dodecagon" };
  APT.sim("q09-polygon", {
    title: "a polygon's angles: triangles inside, one full turn outside",
    controls: {
      n: { label: "sides", min: 3, max: 12, step: 1, v: 5 },
      show: { label: "angles", pick: ["inside", "outside"], v: "inside" },
    },
    height: 7,
    play: 3,
    draw(v, t, W) {
      const tt = t || 1, n = Math.round(v.n), r = Math.min(80, (W - 90) / 2), c = [W / 2, 112];
      const V = [...Array(n)].map((_, i) => toward(c, 180 + 180 / n + (i * 360) / n, r));
      let out = "";
      if (v.show === "inside") {
        const shown = Math.ceil((n - 2) * tt - 1e-9);
        for (let i = 1; i <= n - 2; i++) {
          if (i <= shown) out += svg.poly([V[0], V[i], V[i + 1]], "s-grey", i % 2 ? "f-yellow" : "f-blue");
          if (n <= 8 && i <= shown) out += say([(V[0][0] + V[i][0] + V[i + 1][0]) / 3, (V[0][1] + V[i][1] + V[i + 1][1]) / 3 + 4], "180°", "t-grey t-small");
        }
        out += svg.poly(V, "s-ink");
        for (let i = 2; i < n - 1; i++) out += svg.line(...V[0], ...V[i], "s-orange");
        out += svg.dot(...V[0], 4, "f-ink");
      } else {
        out += svg.poly(V, "s-ink", "f-grey");
        const fills = ["f-yellow", "f-blue", "f-green", "f-red", "f-orange"];
        for (let i = 0; i < n; i++) {
          const P = V[i], Q = V[(i + 1) % n], S = V[(i + 2) % n], l = Math.hypot(Q[0] - P[0], Q[1] - P[1]);
          const out1 = [Q[0] + ((Q[0] - P[0]) / l) * 30, Q[1] + ((Q[1] - P[1]) / l) * 30];
          out += svg.dashed(...Q, ...out1, "s-grey");
          out += wedge(Q, out1, S, 16, "f-paper", "s-grey");
          const d = [(c[0] - Q[0]) * tt, (c[1] - Q[1]) * tt];
          out += wedge(shift(Q, ...d), shift(out1, ...d), shift(S, ...d), 24, fills[i % (n % 5 === 1 ? 4 : 5)], "s-orange");
        }
        if (tt === 1) out += say([c[0], c[1] + 44], "together: 360°", "t-red t-small");
      }
      return out;
    },
    work(v) {
      const n = Math.round(v.n), sum = (n - 2) * 180;
      if (v.show === "inside") return [
        `a ${NAMES[n]}: ${n - 2} triangle${n === 3 ? "" : "s"} from one corner`,
        `angle sum = ${n - 2} × 180 = <b>${sum}°</b>; if regular, each = ${deg(sum / n)}`,
        `diagonals = n(n - 3)/2 = ${n} × ${n - 3} / 2 = ${(n * (n - 3)) / 2}`,
      ];
      return [
        "walk round the edge, turning at each corner: one full turn",
        `so the exterior angles add to <b>360°</b>; if regular, each = 360 ÷ ${n} = ${deg(360 / n)}`,
        `inside + outside = 180°: ${deg(180 - 360 / n)} + ${deg(360 / n)}`,
      ];
    },
  });

  // ---------- 6. circles
  APT.sim("q09-circle", {
    title: "angles in a circle",
    controls: {
      rule: { label: "rule", pick: ["centre", "semi", "cyclic", "tangent"], v: "centre" },
      arc: { label: "angle at O", min: 40, max: 140, step: 10, v: 100, unit: "°" },
      p: { label: "move P", min: -80, max: 80, step: 5, v: 20 },
    },
    height: 8,
    draw(v, t, W) {
      const u = (b, d = 1) => [d * sin(b), d * cos(b)];   // a point on the circle (y up)
      const half = v.arc / 2, mode = v.rule;
      const model = { O: [0, 0] };
      if (mode === "centre") Object.assign(model, { A: u(180 + half), B: u(180 - half), P: u(v.p), Q: u(v.p > 0 ? v.p - 70 : v.p + 70), M: u(180, cos(half)) });
      if (mode === "semi") Object.assign(model, { A: u(270), B: u(90), P: u(v.p) });
      if (mode === "cyclic") Object.assign(model, { A: u(v.p), B: u(180 - half), C: u(180), D: u(180 + half) });
      if (mode === "tangent") Object.assign(model, { T: u(v.p - half), S: u(v.p + half), X: u(v.p, 1 / cos(half)) });
      const F = fitter([...Object.values(model), [-1, -1], [1, 1]], 30, 22, W - 60, 212);
      const p = {};
      for (const [k, m] of Object.entries(model)) p[k] = F(m);
      const R = F.s, O = p.O;
      let out = svg.circle(O[0], O[1], R, "s-ink") + svg.dot(...O, 3);
      const name = (k, s = k) => { const q = p[k], d = Math.hypot(q[0] - O[0], q[1] - O[1]) || 1; return svg.text(q[0] + ((q[0] - O[0]) / d) * 15, q[1] + ((q[1] - O[1]) / d) * 15 + 5, s, "t-ink", "middle"); };
      const seg = (a, b, cls = "s-ink") => svg.line(...p[a], ...p[b], cls);
      if (mode === "centre") {
        out += seg("A", "B", "s-grey") + seg("O", "A", "s-blue") + seg("O", "B", "s-blue") + seg("P", "A") + seg("P", "B") + seg("Q", "A", "s-grey") + seg("Q", "B", "s-grey");
        out += svg.dashed(...O, ...p.M, "s-grey") + square(p.M, O, p.B, 8, "s-grey");
        out += wedge(O, p.A, p.B, 20, "f-blue", "s-blue") + wedge(p.P, p.A, p.B, 22, "f-yellow") + wedge(p.Q, p.A, p.B, 16, "f-yellow", "s-grey");
        out += say(inside(O, p.A, p.B, 34), deg(v.arc), "t-blue t-small") + say(inside(p.P, p.A, p.B, 38), deg(half), "t-orange t-small") + say(inside(p.Q, p.A, p.B, 32), deg(half), "t-grey t-small");
        out += name("A") + name("B") + name("P") + name("Q") + svg.text(O[0] + 10, O[1] - 6, "O", "t-grey t-small");
      } else if (mode === "semi") {
        out += seg("A", "B", "s-blue") + seg("P", "A") + seg("P", "B") + seg("O", "P", "s-grey") + square(p.P, p.A, p.B, 11);
        out += name("A") + name("B") + name("P") + svg.text(O[0], O[1] + 20, "O", "t-grey t-small", "middle");
      } else if (mode === "cyclic") {
        out += svg.poly([p.A, p.B, p.C, p.D], "s-ink", "f-grey");
        out += wedge(p.A, p.D, p.B, 22, "f-yellow") + wedge(p.C, p.B, p.D, 22, "f-green");
        out += say(inside(p.A, p.D, p.B, 38), deg(half), "t-orange t-small") + say(inside(p.C, p.B, p.D, 36), deg(180 - half), "t-green t-small");
        out += name("A") + name("B") + name("C") + name("D");
      } else {
        out += seg("O", "T", "s-blue") + seg("O", "S", "s-blue") + seg("X", "T", "s-red") + seg("X", "S", "s-red") + svg.dashed(...O, ...p.X, "s-grey");
        out += square(p.T, O, p.X, 9) + square(p.S, O, p.X, 9);
        out += wedge(p.X, p.T, p.S, 22, "f-yellow") + wedge(O, p.T, p.S, 18, "f-blue", "s-blue");
        out += say(inside(p.X, p.T, p.S, 40), deg(180 - v.arc), "t-orange t-small") + say(inside(O, p.T, p.S, 32), deg(v.arc), "t-blue t-small");
        out += name("T", "T1") + name("S", "T2") + svg.text(p.X[0], p.X[1] + (p.X[1] > O[1] ? 20 : -10), "X", "t-ink", "middle");
      }
      return out;
    },
    work(v) {
      const half = v.arc / 2;
      if (v.rule === "centre") return [
        "angle at the centre = 2 × angle at the edge, on the same arc",
        `AOB = ${deg(v.arc)}, so APB = <b>${deg(half)}</b>; AQB = ${deg(half)} too (same arc)`,
        "why: OA, OP, OB are radii, so both triangles at P are isosceles",
        "the dashed line from O meets chord AB at 90° and halves it",
      ];
      if (v.rule === "semi") {
        const pab = (90 - v.p) / 2;
        return [
          "AB is a diameter: the angle at the centre is 180°",
          "so the angle in a semicircle, APB, is <b>90°</b>",
          `here PAB = ${deg(pab)} and PBA = ${deg(90 - pab)}: they add to 90°`,
          "move P: the right angle stays",
        ];
      }
      if (v.rule === "cyclic") return [
        "ABCD has all four corners on the circle (cyclic)",
        `opposite angles add to 180°: A = ${deg(half)}, so C = <b>${deg(180 - half)}</b>`,
        "why: each is half its arc, and the two arcs make 360°",
        "so an outside angle equals the inside angle opposite it",
      ];
      return [
        "a radius meets the tangent at its touching point at 90°",
        `O, T1, X, T2 add to 360°: X = 360 - 90 - 90 - ${v.arc} = <b>${deg(180 - v.arc)}</b>`,
        "the two tangents from X are equal: XT1 = XT2",
        "OX² = radius² + XT1², by Pythagoras",
      ];
    },
  });

  // ---------- 7. two points on a grid
  APT.sim("q09-coords", {
    title: "two points on a grid: distance, midpoint and slope",
    controls: {
      x1: { label: "A across", min: -6, max: 6, step: 1, v: 1 },
      y1: { label: "A up", min: -6, max: 6, step: 1, v: 2 },
      x2: { label: "B across", min: -6, max: 6, step: 1, v: 4 },
      y2: { label: "B up", min: -6, max: 6, step: 1, v: 6 },
    },
    height: 9,
    draw(v, t, W) {
      const g = Math.min((W - 24) / 14, 19), cx = W / 2, cy = 144, P = (x, y) => [cx + x * g, cy - y * g];
      let out = "";
      for (let i = -7; i <= 7; i++) {
        out += `<path class="s-grey" style="opacity:.35" d="M${cx + i * g} ${cy - 7 * g}V${cy + 7 * g}M${cx - 7 * g} ${cy + i * g}H${cx + 7 * g}"/>`;
        if (i && i % 2 === 0) out += svg.text(cx + i * g, cy + 14, String(i), "t-grey t-small", "middle") + svg.text(cx - 5, cy - i * g + 4, String(i), "t-grey t-small", "end");
      }
      out += svg.line(...P(-7, 0), ...P(7, 0), "s-ink") + svg.line(...P(0, -7), ...P(0, 7), "s-ink");
      const A = P(v.x1, v.y1), B = P(v.x2, v.y2), K = P(v.x2, v.y1), M = P((v.x1 + v.x2) / 2, (v.y1 + v.y2) / 2);
      out += svg.dashed(...A, ...K, "s-blue") + svg.dashed(...K, ...B, "s-green") + svg.line(...A, ...B, "s-red");
      out += svg.dot(...A, 5, "f-ink") + svg.dot(...B, 5, "f-ink") + svg.dot(...M, 4, "f-ink");
      out += svg.text(A[0] - 8, A[1] - 8, "A", "t-ink", "end") + svg.text(B[0] + 8, B[1] - 8, "B", "t-ink") + svg.text(M[0] + 8, M[1] + 16, "M", "t-green t-small");
      return out;
    },
    work(v) {
      const dx = v.x2 - v.x1, dy = v.y2 - v.y1, d2 = dx * dx + dy * dy;
      return [
        `across = ${fmt(v.x2)} - ${par(v.x1)} = ${dx}, up = ${fmt(v.y2)} - ${par(v.y1)} = ${dy}`,
        `AB = √(${par(dx)}² + ${par(dy)}²) = √${d2} = <b>${surd(d2)}</b>` + (Number.isInteger(Math.sqrt(d2)) ? "" : ` ≈ ${fmt(Math.sqrt(d2))}`),
        `midpoint M = (average x, average y) = <b>(${fmt((v.x1 + v.x2) / 2)}, ${fmt((v.y1 + v.y2) / 2)})</b>`,
        dx === 0 ? "slope: across is 0, so the line is upright, with no slope" : `slope = up ÷ across = ${dy}/${dx} = <b>${frac(dy, dx)}</b>`,
      ];
    },
  });
})();
