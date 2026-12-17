// Algebra: an equation as a balance, two equations as two lines, a quadratic as a curve, identities as areas.
(() => {
  const { svg, fmt, mixed } = APT;
  const sign = (n) => (n < 0 ? `- ${fmt(-n)}` : `+ ${fmt(n)}`);

  // ---------- ax + b = c on a balance
  const STEPS = ["start", "subtract", "divide"];
  APT.sim("q11-balance", {
    title: "an equation is a balance: do the same to both sides",
    controls: {
      a: { label: "a", min: 1, max: 6, step: 1, v: 3 },
      b: { label: "b", min: 0, max: 20, step: 1, v: 5 },
      c: { label: "c", min: 0, max: 60, step: 1, v: 20 },
      step: { label: "step", pick: STEPS, v: "start" },
    },
    height: 7,
    draw(v, t, W) {
      const a = Math.max(1, Math.round(v.a)), b = Math.max(0, Math.round(v.b)), c = Math.max(0, Math.round(v.c)), k = STEPS.indexOf(v.step);
      const mid = W / 2, beamY = 150, half = Math.min(170, W / 2 - 14), s = Math.min(12, (half - 20) / 10);
      let out = svg.poly([[mid, beamY], [mid - 16, beamY + 40], [mid + 16, beamY + 40]], "s-ink", "f-grey");
      out += svg.line(mid - half, beamY, mid + half, beamY, "s-ink");
      // squares in rows of 10, stacked up from a base line; gone ones are dashed
      const units = (n, gone, x0, base) => {
        let o = "";
        for (let i = 0; i < n; i++) {
          const x = x0 + (i % 10) * s, y = base - s - Math.floor(i / 10) * s;
          o += i < gone ? svg.dashed(x, y, x + s - 2, y + s - 2, "s-grey") : svg.rect(x, y, s - 2, s - 2, "s-orange", "f-yellow");
        }
        return o;
      };
      const bags = k === 2 ? 1 : a, left = mid - half + 6, bw = Math.min(27, (half - 16) / a);
      for (let i = 0; i < bags; i++) out += svg.rect(left + i * bw, beamY - 34, bw - 3, 30, "s-blue", "f-blue") + svg.text(left + i * bw + (bw - 3) / 2, beamY - 13, "x", "t-blue", "middle");
      const goneB = k >= 1 ? b : 0;
      if (k < 2) out += units(b, goneB, left, beamY - 40);
      const right = mid + 16;
      if (k < 2) out += units(c, goneB, right, beamY - 4);
      else {
        const x = (c - b) / a;
        if (x >= 0 && Number.isInteger(x) && x <= 60) out += units(x, 0, right, beamY - 4);
        else out += svg.text(right, beamY - 14, `${mixed(x)} units`, "t-orange", "start");
      }
      out += svg.text(mid, 24, k === 0 ? `${a}x + ${b} = ${c}` : k === 1 ? `${a}x = ${c} - ${b} = ${c - b}` : `x = ${c - b} ÷ ${a} = ${mixed((c - b) / a)}`, "t-big", "middle");
      return out;
    },
    work(v) {
      const a = Math.max(1, Math.round(v.a)), b = Math.max(0, Math.round(v.b)), c = Math.max(0, Math.round(v.c)), k = STEPS.indexOf(v.step);
      return [
        `the two sides weigh the same; whatever you do to one side, do to the other and it stays level`,
        k === 0 ? `start: ${a} bags of x and ${b} units on the left, ${c} units on the right` : k === 1 ? `take ${b} units off both sides: ${a}x = ${c - b}` : `share both sides into ${a} equal parts: one bag x = ${c - b} ÷ ${a} = <b>${mixed((c - b) / a)}</b>`,
        `check: ${a} × ${mixed((c - b) / a)} + ${b} = ${fmt(a * ((c - b) / a) + b)}, the same as ${c}`,
      ];
    },
  });

  // ---------- x + y = s and x - y = d as two lines
  APT.sim("q11-pair", {
    title: "two equations, two lines: the answer is where they cross",
    controls: {
      s: { label: "x + y =", min: 2, max: 30, step: 1, v: 20 },
      d: { label: "x - y =", min: 0, max: 20, step: 1, v: 6 },
    },
    height: 7,
    draw(v, t, W) {
      const H = 7 * 32, top = Math.max(v.s, v.d + 2), size = Math.min(W - 70, H - 40), k = size / top, x0 = 40, y0 = H - 24;
      const P = (x, y) => [x0 + x * k, y0 - y * k];
      let out = svg.arrow(x0, y0, x0 + size + 12, y0, "s-grey") + svg.arrow(x0, y0, x0, y0 - size - 12, "s-grey");
      out += svg.text(x0 + size + 14, y0 + 16, "x", "t-grey t-small", "end") + svg.text(x0 - 10, y0 - size, "y", "t-grey t-small", "end");
      out += svg.line(...P(0, v.s), ...P(v.s, 0), "s-blue");
      out += svg.line(...P(v.d, 0), ...P(top, top - v.d), "s-green");
      out += svg.text(...P(0.15 * v.s, 0.85 * v.s + top * 0.06), `x + y = ${v.s}`, "t-blue t-small");
      out += svg.text(...P(top * 0.98, top - v.d - top * 0.1), `x - y = ${v.d}`, "t-green t-small", "end");
      const x = (v.s + v.d) / 2, y = (v.s - v.d) / 2;
      if (y >= 0) {
        out += svg.dashed(...P(x, 0), ...P(x, y)) + svg.dashed(...P(0, y), ...P(x, y));
        out += svg.dot(...P(x, y), 5, "f-ink") + svg.text(P(x, y)[0] + 10, P(x, y)[1] - 8, `(${mixed(x)}, ${mixed(y)})`, "t-red");
      }
      return out;
    },
    work(v) {
      const x = (v.s + v.d) / 2, y = (v.s - v.d) / 2;
      return [
        `add the two equations: the y's cancel, 2x = ${v.s} + ${v.d} = ${v.s + v.d}, so x = <b>${mixed(x)}</b>`,
        `take the second from the first: the x's cancel, 2y = ${v.s} - ${v.d} = ${v.s - v.d}, so y = <b>${mixed(y)}</b>`,
        `the point (${mixed(x)}, ${mixed(y)}) is on both lines: the only pair that makes both equations true`,
      ];
    },
  });

  // ---------- ax² + bx + c = 0 as a curve that crosses the line y = 0
  APT.sim("q11-curve", {
    title: "a quadratic: its roots are where the curve crosses the axis",
    controls: {
      a: { label: "a", pick: [1, 2, 3], v: 1 },
      b: { label: "b", min: -12, max: 12, step: 1, v: -5 },
      c: { label: "c", min: -12, max: 20, step: 1, v: 6 },
    },
    height: 7,
    draw(v, t, W) {
      const { a, b, c } = v, H = 7 * 32, D = b * b - 4 * a * c, vx = -b / (2 * a), vy = c - (b * b) / (4 * a);
      const R = Math.max(3, D > 0 ? Math.sqrt(D) / (2 * a) + 1.5 : 3), xl = vx - R, xr = vx + R;
      const f = (x) => a * x * x + b * x + c, yTop = Math.max(f(xl), 1), yBot = Math.min(vy, -1);
      const X = (x) => 20 + ((x - xl) / (xr - xl)) * (W - 40), Y = (y) => 16 + ((yTop - y) / (yTop - yBot)) * (H - 40);
      let out = svg.line(10, Y(0), W - 10, Y(0), "s-grey");
      if (xl < 0 && xr > 0) out += svg.line(X(0), 8, X(0), H - 8, "s-grey");
      const pts = [];
      for (let i = 0; i <= 40; i++) { const x = xl + ((xr - xl) * i) / 40; pts.push([X(x), Y(f(x))]); }
      out += svg.path(pts, "s-blue");
      if (D >= 0) {
        const r1 = (-b - Math.sqrt(D)) / (2 * a), r2 = (-b + Math.sqrt(D)) / (2 * a);
        for (const r of D === 0 ? [r1] : [r1, r2]) out += svg.dot(X(r), Y(0), 5, "f-ink") + svg.text(X(r), Y(0) + 22, fmt(r), "t-red t-small", "middle");
      } else out += svg.text(W / 2, Y(0) + 22, "the curve never reaches the axis: no real roots", "t-red t-small", "middle");
      return out;
    },
    work(v) {
      const { a, b, c } = v, D = b * b - 4 * a * c;
      const roots = D < 0 ? "no real roots" : D === 0 ? `one repeated root x = ${mixed(-b / (2 * a))}` : `two roots, x = (${fmt(-b)} ± √${D}) ÷ ${2 * a} = ${mixed((-b - Math.sqrt(D)) / (2 * a))} and ${mixed((-b + Math.sqrt(D)) / (2 * a))}`;
      return [
        `${a === 1 ? "" : a}x² ${sign(b)}x ${sign(c)} = 0: discriminant b² - 4ac = ${b * b} - ${4 * a * c} = ${D}, so ${D > 0 ? "positive" : D === 0 ? "zero" : "negative"}`,
        `${roots}`,
        `sum of roots = -b/a = ${mixed(-b / a)}, product of roots = c/a = ${mixed(c / a)}` + (D < 0 ? " (true even when the roots are not real)" : ""),
      ];
    },
  });

  // ---------- (a + b)², (a - b)² and a² - b² as areas
  const KINDS = ["(a+b)²", "(a-b)²", "a²-b²"];
  APT.sim("q11-square", {
    title: "the identities are areas of squares",
    controls: {
      a: { label: "a", min: 2, max: 10, step: 1, v: 5 },
      b: { label: "b", min: 1, max: 6, step: 1, v: 3 },
      kind: { label: "show", pick: KINDS, v: "(a+b)²" },
    },
    height: 7,
    play: 3,
    draw(v, t, W) {
      const H = 7 * 32, a = v.a, b = v.kind === "(a+b)²" ? v.b : Math.min(v.b, a - 1), x0 = 24, y0 = 20;
      let out = "";
      if (v.kind === "(a+b)²") {
        const u = Math.min((H - 40) / (a + b), (W - 48) / (a + b));
        out += svg.rect(x0, y0, a * u, a * u, "s-blue", "f-blue") + svg.rect(x0 + a * u, y0, b * u, a * u, "s-orange", "f-yellow");
        out += svg.rect(x0, y0 + a * u, a * u, b * u, "s-orange", "f-yellow") + svg.rect(x0 + a * u, y0 + a * u, b * u, b * u, "s-green", "f-green");
        out += svg.text(x0 + (a * u) / 2, y0 + (a * u) / 2 + 5, "a²", "t-blue", "middle");
        if (b * u >= 22) {
          out += svg.text(x0 + a * u + (b * u) / 2, y0 + (a * u) / 2 + 5, "ab", "t-orange", "middle") + svg.text(x0 + (a * u) / 2, y0 + a * u + (b * u) / 2 + 5, "ab", "t-orange", "middle");
          out += svg.text(x0 + a * u + (b * u) / 2, y0 + a * u + (b * u) / 2 + 5, "b²", "t-green", "middle");
        }
        out += svg.text(x0 + (a * u) / 2, y0 - 6, `a = ${a}`, "t-grey t-small", "middle") + svg.text(x0 + a * u + (b * u) / 2, y0 - 6, `b = ${b}`, "t-grey t-small", "middle");
      } else if (v.kind === "(a-b)²") {
        const u = Math.min((H - 40) / a, (W - 48) / a), c = a - b;
        out += svg.rect(x0, y0, a * u, a * u, "s-grey", "f-paper") + svg.rect(x0, y0, c * u, c * u, "s-blue", "f-blue");
        out += svg.rect(x0 + c * u, y0, b * u, a * u, "s-red", "f-red") + svg.rect(x0, y0 + c * u, a * u, b * u, "s-red", "f-red");
        out += svg.rect(x0 + c * u, y0 + c * u, b * u, b * u, "s-green", "f-green");
        out += svg.text(x0 + (c * u) / 2, y0 + (c * u) / 2 + 5, "(a-b)²", "t-blue", "middle");
        if (b * u >= 22) out += svg.text(x0 + c * u + (b * u) / 2, y0 + a * u - (b * u) / 2 + 5, "b²", "t-green", "middle");
        if (W > 420) {
          const x = x0 + a * u + 24;
          out += svg.text(x, 50, "start with a² (the whole square)", "t-small") + svg.text(x, 80, "take off two red a × b strips", "t-red t-small");
          out += svg.text(x, 110, "the green corner went twice: add b² back", "t-green t-small");
        }
      } else {
        const c = a - b, u = Math.min((H - 40) / a, (W - 48) / (2 * a + b + 2)), p = t <= 0 ? 0 : Math.min(1, t * 1.2);
        if (p < 1) {
          out += svg.rect(x0, y0, a * u, a * u, "s-grey") + svg.dashed(x0 + c * u, y0 + c * u, x0 + a * u, y0 + a * u);
          if (b * u >= 22) out += svg.text(x0 + c * u + (b * u) / 2, y0 + c * u + (b * u) / 2 + 5, "b² cut out", "t-grey t-small", "middle");
        }
        // piece A stays: a wide, a - b tall; piece B (a - b wide, b tall) turns and goes to the right of A
        out += svg.rect(x0, y0, a * u, c * u, "s-blue", "f-blue");
        const bw = APT.lerp(c, b, p) * u, bh = APT.lerp(b, c, p) * u, bx = APT.lerp(x0, x0 + a * u, p), by = APT.lerp(y0 + c * u, y0, p);
        out += svg.g(svg.rect(0, 0, bw, bh, "s-green", "f-green"), bx, by);
        if (p >= 1) out += svg.text(x0 + ((a + b) * u) / 2, y0 + c * u + 20, `${a + b} by ${c}: (a + b)(a - b)`, "t-red t-small", "middle");
      }
      return out;
    },
    work(v) {
      const a = v.a, b = v.kind === "(a+b)²" ? v.b : Math.min(v.b, a - 1);
      if (v.kind === "(a+b)²") return [
        `the big square has side a + b = ${a + b}: one a² square, two a × b strips and one b² square`,
        `(a + b)² = a² + 2ab + b² = ${a * a} + ${2 * a * b} + ${b * b} = <b>${(a + b) ** 2}</b>`,
      ];
      if (v.kind === "(a-b)²") return [
        `a² minus two a × b strips takes the b² corner off twice, so add it back once (b is kept below a here: b = ${b})`,
        `(a - b)² = a² - 2ab + b² = ${a * a} - ${2 * a * b} + ${b * b} = <b>${(a - b) ** 2}</b>`,
      ];
      return [
        `cut the b² corner out of a², then move the green strip round: a rectangle ${a + b} wide and ${a - b} tall (b = ${b})`,
        `a² - b² = (a + b)(a - b) = ${a + b} × ${a - b} = <b>${(a + b) * (a - b)}</b>, the same as ${a * a} - ${b * b}`,
      ];
    },
  });
})();
