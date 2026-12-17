// Mensuration: areas by cutting and moving, Heron's formula, circles and sectors, paths, solids, melting and scaling.
(() => {
  const { svg, fmt, mixed } = APT;
  const RAD = Math.PI / 180;
  const sin = (d) => Math.sin(d * RAD), cos = (d) => Math.cos(d * RAD);
  const PI = 22 / 7;
  const m = (x) => mixed(x, 21);
  const f1 = (n) => String(Math.round(n * 10) / 10);   // a coordinate   // 22/7 answers come out in sevenths or halves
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
  const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  const say = (p, s, cls = "t-ink t-small", dy = 5) => svg.text(p[0], p[1] + dy, s, cls, "middle");
  // an oval drawn by hand; "front" is the lower half, "back" the upper half
  function oval(cx, cy, rx, ry, cls = "s-ink", fill, part = "all") {
    const [a0, a1] = part === "front" ? [0, 180] : part === "back" ? [180, 360] : [0, 372], pts = [];
    for (let a = a0; a <= a1; a += 12) pts.push(`${f1(cx + rx * cos(a) * (a > 360 ? 1.02 : 1))} ${f1(cy + ry * sin(a))}`);
    return (fill ? `<ellipse class="${fill}" cx="${f1(cx)}" cy="${f1(cy)}" rx="${f1(rx)}" ry="${f1(ry)}"/>` : "") +
      `<path class="${cls}" d="M${pts.join("L")}"/>`;
  }
  // √n, simplified when it can be: 7056 -> 84, 50 -> 5√2
  function root(n) {
    if (Math.abs(n - Math.round(n)) > 1e-9) return `√${fmt(n)} ≈ ${fmt(Math.sqrt(Math.max(0, n)))}`;
    n = Math.round(n);
    if (n <= 0) return "0";
    let k = 1;
    for (let i = 2; i * i <= n; i++) if (n % (i * i) === 0) k = i;
    const rest = n / (k * k);
    return rest === 1 ? String(k) : `${k === 1 ? "" : k}√${rest} ≈ ${fmt(Math.sqrt(n))}`;
  }

  // ---------- 1. a parallelogram and a trapezium, cut and moved into shapes we know
  APT.sim("q21-cut", {
    title: "cut and move: every area comes from base × height",
    controls: {
      shape: { label: "shape", pick: ["parallelogram", "trapezium"], v: "parallelogram" },
      b: { label: "base", min: 2, max: 20, step: 1, v: 12 },
      a: { label: "top", min: 0, max: 20, step: 1, v: 6 },
      h: { label: "height", min: 1, max: 12, step: 1, v: 6 },
    },
    height: 7,
    play: 3,
    draw(v, t, W) {
      const tt = t || 1, { b, h } = v;
      let out = "";
      if (v.shape === "parallelogram") {
        const s = Math.min(h * 0.6, b * 0.45);
        const F = fitter([[0, 0], [b + s, h]], 30, 26, W - 60, 160);
        const piece = [[0, 0], [s, 0], [s, h]].map(([x, y]) => F([x + b * tt, y]));
        out += svg.poly([[s, 0], [b, 0], [b + s, h], [s, h]].map(F), "s-ink", "f-blue");
        out += svg.poly([[0, 0], [s, 0], [s, h]].map(F), "s-grey dash");
        out += svg.poly(piece, "s-red", "f-red");
        if (F.s >= 9) for (let i = 1; i < b; i++) out += svg.line(...F([s + i, 0]), ...F([s + i, h]), "s-grey");
        if (F.s >= 9) for (let j = 1; j < h; j++) out += svg.line(...F([s, j]), ...F([b + s, j]), "s-grey");
        out += svg.span(F([s, 0])[0], F([b + s, 0])[0], F([0, 0])[1] + 28, `base ${b}`);
        out += svg.dashed(...F([s, 0]), ...F([s, h]), "s-orange") + say(mid(F([s, 0]), F([s, h])).map((x, i) => x - (i ? 0 : 26)), `h ${h}`, "t-orange t-small");
        return out;
      }
      const a = v.a, s = (b - a) / 2;
      const A = [0, 0], B = [b, 0], C = [s + a, h], D = [s, h], M = mid(B, C);
      // the copy, turned upside down (half a turn about the middle of BC), slides in from the right and sits on BC
      const off = 0.35 * (a + b), fin = (p) => [2 * M[0] - p[0], 2 * M[1] - p[1]];
      const copy = (p) => { const q = fin(p); return [q[0] + off * (1 - tt), q[1]]; };
      const F = fitter([A, B, C, D, fin(A), fin(D), [fin(A)[0] + off, h], [fin(D)[0] + off, 0]], 30, 20, W - 60, 166);
      out += svg.poly([A, B, C, D].map(F), "s-ink", "f-blue");
      out += svg.poly([A, B, C, D].map(copy).map(F), "s-red", "f-red");
      out += svg.span(F(A)[0], F(B)[0], Math.min(F(A)[1] + 28, 216), `base ${b}`);
      if (a > 0) out += say(mid(F(D), F(C)), `top ${a}`, "t-blue t-small", -8);
      out += svg.dashed(...F([s + (a > 0 ? a / 2 : 0), 0]), ...F([s + (a > 0 ? a / 2 : 0), h]), "s-orange");
      return out;
    },
    work(v) {
      const { a, b, h } = v;
      if (v.shape === "parallelogram") return [
        "cut the red triangle off one end and slide it to the other: a rectangle",
        `area = base × height = ${b} × ${h} = <b>${b * h}</b>`,
        "the slanting side does not count, only the upright height",
      ];
      return [
        `a turned copy fits on to make a parallelogram with base ${a} + ${b}`,
        `area = ½ × (${a} + ${b}) × ${h} = <b>${fmt(((a + b) * h) / 2)}</b>`,
        a === 0 ? "with the top at 0 it is a triangle: ½ × base × height" : a === b ? "top = base: it is a parallelogram, base × height" : "half of that parallelogram: ½ × (sum of parallel sides) × height",
      ];
    },
  });

  // ---------- 2. Heron's formula
  APT.sim("q21-heron", {
    title: "a triangle from its three sides: Heron's formula",
    controls: {
      a: { label: "a", min: 1, max: 20, step: 1, v: 13 },
      b: { label: "b", min: 1, max: 20, step: 1, v: 14 },
      c: { label: "c (base)", min: 1, max: 20, step: 1, v: 15 },
    },
    height: 6,
    draw(v, t, W) {
      const { a, b, c } = v;
      if (a + b <= c || a + c <= b || b + c <= a) {
        const big = Math.max(a, b, c);
        return svg.line(40, 150, W - 40, 150, "s-ink") + svg.text(W / 2, 70, `the two short sides must add to more than ${big}`, "t-red t-small", "middle");
      }
      const x = (b * b - a * a + c * c) / (2 * c), y = Math.sqrt(Math.max(0, b * b - x * x));
      const F = fitter([[0, 0], [c, 0], [x, y]], 40, 24, W - 80, 136);
      const P = F([0, 0]), Q = F([c, 0]), T = F([x, y]), foot = F([x, 0]);
      let out = svg.poly([P, Q, T], "s-ink", "f-yellow");
      if (x < 0 || x > c) out += svg.dashed(...(x < 0 ? P : Q), ...foot, "s-grey");
      out += svg.dashed(...T, ...foot, "s-orange") + svg.line(foot[0] - 7, foot[1], foot[0] - 7, foot[1] - 7, "s-grey") + svg.line(foot[0] - 7, foot[1] - 7, foot[0], foot[1] - 7, "s-grey");
      out += say(mid(P, Q), `c = ${c}`, "t-blue t-small", 20) + say(mid(P, T).map((q, i) => q - (i ? 0 : 22)), `b = ${b}`, "t-blue t-small") + say(mid(Q, T).map((q, i) => q + (i ? 0 : 22)), `a = ${a}`, "t-blue t-small");
      out += svg.text(foot[0] + 6, foot[1] - 12, `h ${fmt(y)}`, "t-orange t-small");
      return out;
    },
    work(v) {
      const { a, b, c } = v;
      if (a + b <= c || a + c <= b || b + c <= a) return [`${a}, ${b}, ${c} cannot make a triangle`, "any two sides must add to more than the third", "lay the two short sides flat: they do not reach across"];
      const s = (a + b + c) / 2, sq = s * (s - a) * (s - b) * (s - c), area = Math.sqrt(sq);
      return [
        `s = half the perimeter = (${a} + ${b} + ${c}) ÷ 2 = ${fmt(s)}`,
        `area = √(s(s - a)(s - b)(s - c)) = √(${fmt(s)} × ${fmt(s - a)} × ${fmt(s - b)} × ${fmt(s - c)}) = <b>${root(sq)}</b>`,
        `check: the height on c is ${fmt((2 * area) / c)}, and ½ × ${c} × ${fmt((2 * area) / c)} = ${fmt(area)}`,
      ];
    },
  });

  // ---------- 3. circle and sector
  APT.sim("q21-circle", {
    title: "a sector is a slice: its share of 360° is its share of everything",
    controls: {
      r: { label: "radius", min: 1, max: 28, step: 1, v: 14 },
      th: { label: "angle", min: 10, max: 360, step: 5, v: 90, unit: "°" },
    },
    height: 7,
    draw(v, t, W) {
      const R = Math.min(90, (W - 80) / 2), c = [W / 2, 112];
      let out = svg.circle(c[0], c[1], R, "s-grey", "f-paper");
      out += v.th >= 360 ? svg.circle(c[0], c[1], R, "s-red", "f-yellow") : svg.sector(c[0], c[1], R, 0, v.th, "f-yellow") + svg.line(...c, c[0], c[1] - R, "s-ink") +
        svg.line(...c, c[0] + R * sin(v.th), c[1] - R * cos(v.th), "s-ink") + `<g class="thick">${svg.arc(c[0], c[1], R, 0, v.th, "s-red")}</g>`;
      out += svg.dot(...c, 3) + svg.text(c[0] - 8, c[1] - R / 2, `r = ${v.r}`, "t-ink t-small", "end");
      if (v.th < 360) out += svg.arc(c[0], c[1], 18, 0, v.th, "s-orange") + svg.text(c[0] + 22 * sin(v.th / 2) + 6, c[1] - 22 * cos(v.th / 2) + 14, `${v.th}°`, "t-orange t-small");
      return out;
    },
    work(v) {
      const C = 2 * PI * v.r, A = PI * v.r * v.r, k = v.th / 360, arc = C * k;
      return [
        `circumference = 2πr = 2 × 22/7 × ${v.r} = ${m(C)}; area = πr² = 22/7 × ${v.r}² = ${m(A)}`,
        `the sector is ${v.th}/360 of it: arc = ${m(arc)}, area = <b>${m(A * k)}</b>`,
        `perimeter of the sector = arc + 2 radii = ${m(arc)} + ${2 * v.r} = ${m(arc + 2 * v.r)}`,
      ];
    },
  });

  // ---------- 4. why the area of a circle is πr²
  APT.sim("q21-pizza", {
    title: "why a circle's area is πr²: slice it and lay the slices top to tail",
    controls: { n: { label: "slices", pick: [8, 16, 32], v: 16 } },
    height: 6,
    play: 4,
    draw(v, t, W) {
      const tt = t || 1, n = Number(v.n), d = 360 / n, R = Math.min((W - 40) / (Math.PI * (1 + 1 / n)), 72);
      const w = (2 * Math.PI * R) / n, total = (n / 2 + 0.5) * w, x0 = W / 2 - total / 2, yBot = 96 + R / 2, yTop = yBot - R, cc = [W / 2, 96];
      let out = "";
      for (let k = 0; k < n; k++) {
        const r0 = (k + 0.5) * d, bear = r0 > 180 ? r0 - 360 : r0, down = Math.abs(bear) < 90;   // down: arc on top, point at the bottom
        const j = down ? Math.floor((bear + 90) / d) : Math.floor((270 - (r0 < 90 ? r0 + 360 : r0)) / d);
        const to = down ? [x0 + (j + 1) * w, yBot] : [x0 + (j + 0.5) * w, yTop];
        const base = down ? 0 : 180, r1 = base + 360 * Math.round((r0 - base) / 360);
        const x = cc[0] + (to[0] - cc[0]) * tt, y = cc[1] + (to[1] - cc[1]) * tt, rot = r0 + (r1 - r0) * tt;
        const slice = svg.sector(0, 0, R, -d / 2, d / 2, down ? "f-yellow" : "f-blue") + svg.arc(0, 0, R, -d / 2, d / 2, down ? "s-orange" : "s-blue") +
          svg.line(0, 0, R * sin(-d / 2), -R * cos(-d / 2), "s-grey") + svg.line(0, 0, R * sin(d / 2), -R * cos(d / 2), "s-grey");
        out += `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${f1(rot)})">${slice}</g>`;
      }
      if (tt === 1) {
        out += svg.span(x0 + w / 2, x0 + total, yBot + 22, "") + svg.text(W / 2, yBot + 46, "half the circumference: πr", "t-ink t-small", "middle");
        out += svg.line(x0 - 6, yTop, x0 - 6, yBot, "s-grey") + svg.text(x0 - 10, (yTop + yBot) / 2 + 4, "r", "t-ink t-small", "end");
      }
      return out;
    },
    work(v) {
      return [
        `cut the circle into ${v.n} slices and lay them point up, point down, side by side`,
        "the slices make a near-rectangle: r tall, and as long as half the circumference, πr",
        "so the area = πr × r = <b>πr²</b>; more slices make the edges straighter",
      ];
    },
  });

  // ---------- 5. paths round and across a field
  APT.sim("q21-path", {
    title: "a path round a field, inside it, or two roads across it",
    controls: {
      where: { label: "path", pick: ["outside", "inside", "cross"], v: "outside" },
      L: { label: "length", min: 10, max: 100, step: 5, v: 40, unit: "m" },
      B: { label: "breadth", min: 10, max: 80, step: 5, v: 30, unit: "m" },
      w: { label: "path width", min: 1, max: 10, step: 0.5, v: 2, unit: "m" },
    },
    height: 7,
    draw(v, t, W) {
      const { L, B, w } = v, out2 = v.where === "outside";
      if (v.where === "inside" && 2 * w >= Math.min(L, B)) return svg.text(W / 2, 100, "the path is too wide: it would fill the field", "t-red t-small", "middle");
      const oL = out2 ? L + 2 * w : L, oB = out2 ? B + 2 * w : B, F = fitter([[0, 0], [oL, oB]], 30, 16, W - 100, 164);
      const R = (x, y, l, b) => [F([x, y]), F([x + l, y]), F([x + l, y + b]), F([x, y + b])];
      let out = "";
      if (v.where === "cross") {
        out += svg.poly(R(0, 0, L, B), "s-green", "f-green");
        out += svg.poly(R(0, (B - w) / 2, L, w), "s-brown", "f-orange") + svg.poly(R((L - w) / 2, 0, w, B), "s-brown", "f-orange");
        out += svg.poly(R((L - w) / 2, (B - w) / 2, w, w), "s-red", "f-red");
      } else {
        out += svg.poly(R(0, 0, oL, oB), "s-brown", "f-orange");
        const inL = out2 ? L : L - 2 * w, inB = out2 ? B : B - 2 * w;
        out += svg.poly(R(w, w, inL, inB), "s-green", "f-paper") + svg.poly(R(w, w, inL, inB), "s-green", "f-green");
        for (const [x, y] of [[0, 0], [oL - w, 0], [0, oB - w], [oL - w, oB - w]]) out += svg.poly(R(x, y, w, w), "s-red", "f-red");
      }
      out += svg.span(F([0, 0])[0], F([oL, 0])[0], F([0, 0])[1] + 26, `${fmt(oL)} m`);
      out += svg.text(F([oL, oB / 2])[0] + 8, F([0, oB / 2])[1] + 4, `${fmt(oB)} m`, "t-grey t-small");
      return out;
    },
    work(v) {
      const { L, B, w } = v;
      if (v.where === "outside") return [
        `outer rectangle - field = ${fmt(L + 2 * w)} × ${fmt(B + 2 * w)} - ${fmt(L)} × ${fmt(B)} = <b>${fmt((L + 2 * w) * (B + 2 * w) - L * B)} m²</b>`,
        `the same as 2w(L + B) + 4w² = ${fmt(2 * w * (L + B))} + ${fmt(4 * w * w)}`,
        "the 4w² is the four red corner squares: easy to forget",
      ];
      if (v.where === "inside") {
        if (2 * w >= Math.min(L, B)) return ["the path is wider than half the field", "make the path narrower", "or the field bigger"];
        return [
          `field - inner rectangle = ${fmt(L)} × ${fmt(B)} - ${fmt(L - 2 * w)} × ${fmt(B - 2 * w)} = <b>${fmt(L * B - (L - 2 * w) * (B - 2 * w))} m²</b>`,
          `the same as 2w(L + B) - 4w² = ${fmt(2 * w * (L + B))} - ${fmt(4 * w * w)}`,
          "inside, the four red corners would be counted twice: take them away",
        ];
      }
      return [
        `roads = L × w + B × w - w² = ${fmt(L * w)} + ${fmt(B * w)} - ${fmt(w * w)} = <b>${fmt(L * w + B * w - w * w)} m²</b>`,
        "the red square in the middle is in both roads: count it once",
        `grass left = (L - w)(B - w) = ${fmt(L - w)} × ${fmt(B - w)} = ${fmt((L - w) * (B - w))} m²`,
      ];
    },
  });

  // ---------- 6. solids: cuboid, cylinder, cone
  APT.sim("q21-solid", {
    title: "volume and surface of a cuboid, a cylinder and a cone",
    controls: {
      solid: { label: "solid", pick: ["cuboid", "cylinder", "cone"], v: "cylinder" },
      r: { label: "r or length", min: 1, max: 21, step: 1, v: 7 },
      b: { label: "breadth", min: 1, max: 20, step: 1, v: 5 },
      h: { label: "height", min: 1, max: 24, step: 1, v: 10 },
    },
    height: 7,
    draw(v, t, W) {
      const { r, b, h } = v, H = 224;
      let out = "";
      if (v.solid === "cuboid") {
        const k = Math.min((W - 120) / (r + 0.35 * b), (H - 60) / (h + 0.35 * b)), l = r * k, hh = h * k, dx = 0.35 * b * k;
        const x0 = (W - l - dx) / 2, y0 = (H - hh + dx) / 2 + 4;
        out += svg.dashed(x0 + dx, y0 + hh - dx, x0 + dx, y0 - dx) + svg.dashed(x0 + dx, y0 + hh - dx, x0, y0 + hh) + svg.dashed(x0 + dx, y0 + hh - dx, x0 + l + dx, y0 + hh - dx);
        out += svg.poly([[x0, y0], [x0 + dx, y0 - dx], [x0 + l + dx, y0 - dx], [x0 + l, y0]], "s-ink", "f-blue");
        out += svg.poly([[x0 + l, y0], [x0 + l + dx, y0 - dx], [x0 + l + dx, y0 + hh - dx], [x0 + l, y0 + hh]], "s-ink", "f-grey");
        out += svg.rect(x0, y0, l, hh, "s-ink", "f-yellow");
        out += say([x0 + l / 2, y0 + hh + 18], `length ${r}`, "t-blue t-small") + svg.text(x0 - 8, y0 + hh / 2 + 4, `height ${h}`, "t-blue t-small", "end");
        out += svg.text(x0 + l + dx / 2 + 8, y0 + hh - dx / 2 + 16, `breadth ${b}`, "t-blue t-small");
        return out;
      }
      const k = Math.min((W - 140) / (2 * r), (H - 60) / (h + 0.56 * r)), R = r * k, ry = 0.28 * R, hh = h * k, cx = W / 2, yb = (H + hh) / 2 + 6, yt = yb - hh;
      if (v.solid === "cylinder") {
        out += `<rect class="f-blue" x="${f1(cx - R)}" y="${f1(yt)}" width="${f1(2 * R)}" height="${f1(hh)}"/>`;
        out += oval(cx, yb, R, ry, "s-ink", "f-blue", "front") + oval(cx, yb, R, ry, "s-grey dash", null, "back");
        out += svg.line(cx - R, yt, cx - R, yb) + svg.line(cx + R, yt, cx + R, yb) + oval(cx, yt, R, ry, "s-ink", "f-yellow");
        out += svg.line(cx, yt, cx + R, yt, "s-red") + say([cx + R / 2, yt], `r ${r}`, "t-red t-small", -8);
      } else {
        out += `<path class="f-blue" d="M${f1(cx - R)} ${f1(yb)}L${f1(cx)} ${f1(yt)}L${f1(cx + R)} ${f1(yb)}Z"/>`;
        out += oval(cx, yb, R, ry, "s-ink", "f-blue", "front") + oval(cx, yb, R, ry, "s-grey dash", null, "back");
        out += svg.line(cx - R, yb, cx, yt) + svg.line(cx, yt, cx + R, yb) + svg.dashed(cx, yt, cx, yb, "s-orange") + svg.line(cx, yb, cx + R, yb, "s-red");
        out += say([cx + R / 2, yb], `r ${r}`, "t-red t-small", -6) + svg.text(cx - R / 2 - 10, (yt + yb) / 2, `slant ${fmt(Math.hypot(r, h))}`, "t-ink t-small", "end");
      }
      out += svg.text(cx + R + 10, (yt + yb) / 2 + 4, `height ${h}`, "t-blue t-small");
      return out;
    },
    work(v) {
      const { r, b, h } = v;
      if (v.solid === "cuboid") return [
        `volume = l × b × h = ${r} × ${b} × ${h} = <b>${r * b * h}</b>` + (r === b && b === h ? ` (a cube: side³)` : ""),
        `total surface = 2(lb + bh + hl) = 2(${r * b} + ${b * h} + ${h * r}) = ${2 * (r * b + b * h + h * r)}; the four walls = 2(l + b)h = ${2 * (r + b) * h}`,
        `longest rod inside = √(l² + b² + h²) = ${root(r * r + b * b + h * h)}`,
      ];
      if (v.solid === "cylinder") return [
        `volume = base × height = πr²h = 22/7 × ${r}² × ${h} = <b>${m(PI * r * r * h)}</b>`,
        `curved surface = 2πrh = ${m(2 * PI * r * h)}: unrolled, it is a rectangle 2πr long and h tall`,
        `total surface = curved + 2 circles = 2πr(r + h) = ${m(2 * PI * r * (r + h))}`,
      ];
      const l = Math.hypot(r, h);
      return [
        `volume = ⅓πr²h = ⅓ × 22/7 × ${r}² × ${h} = <b>${m((PI * r * r * h) / 3)}</b>: a third of the cylinder`,
        `slant l = √(r² + h²) = ${root(r * r + h * h)}; curved surface = πrl = ${fmt(PI * r * l)}`,
        `total surface = πr(l + r) = ${fmt(PI * r * (l + r))}`,
      ];
    },
  });

  // ---------- 7. melting a big ball into small ones
  APT.sim("q21-melt", {
    title: "melt a big ball into small balls: the volume stays the same",
    controls: {
      R: { label: "big radius", min: 2, max: 12, step: 1, v: 6 },
      r: { label: "small radius", min: 1, max: 6, step: 1, v: 2 },
    },
    height: 6,
    play: 4,
    draw(v, t, W) {
      const tt = t || 1, n = (v.R / v.r) ** 3, whole = Math.floor(n + 1e-9), made = Math.floor(whole * tt + 1e-9);
      // shrink the whole picture (both balls alike) until every small ball fits, if it can
      let big = Math.min(70, W / 4 - 10), small, per, rows;
      for (let k = 1; ; k *= 0.9) {
        big = Math.min(70, W / 4 - 10) * k;
        small = Math.max(2, big * (v.r / v.R));
        per = Math.max(1, Math.floor((W - 2 * big - 56) / (2 * small + 4)));
        rows = Math.max(1, Math.floor(150 / (2 * small + 4)));
        if (per * rows >= whole || k < 0.35) break;
      }
      const left = 1 - made / Math.max(n, 1e-9), x0 = 2 * big + 44;
      let out = "";
      if (left > 1e-6) out += svg.circle(big + 16, 96, big * Math.cbrt(left), "s-blue", "f-blue");
      out += svg.circle(big + 16, 96, big, "s-grey dash");
      const show = Math.min(made, per * rows);
      for (let i = 0; i < show; i++) {
        const row = Math.floor(i / per), col = i % per;
        out += svg.circle(x0 + small + col * (2 * small + 4), 20 + small + row * (2 * small + 4), small, "s-orange", "f-yellow");
      }
      if (show < made) out += svg.text(W - 12, 188, `${made - show} more not drawn`, "t-grey t-small", "end");
      return out;
    },
    work(v, t) {
      const n = (v.R / v.r) ** 3, whole = Math.floor(n + 1e-9);
      return [
        `big ball 4/3 × π × ${v.R}³, small ball 4/3 × π × ${v.r}³: the 4/3 × π is on both sides`,
        `number of balls = ${v.R}³ ÷ ${v.r}³ = (${v.R}/${v.r})³ = <b>${fmt(n, 2)}</b>` + (Math.abs(n - whole) > 1e-9 ? ` (${whole} whole balls)` : ""),
        "surface: a sphere 4πr², a hemisphere 3πr² (curved 2πr² plus the flat circle πr²)",
      ];
    },
  });

  // ---------- 8. percentage change in area
  APT.sim("q21-scale", {
    title: "change both sides of a rectangle: where the extra area comes from",
    controls: {
      x: { label: "length by", min: -50, max: 100, step: 5, v: 20, unit: "%" },
      y: { label: "breadth by", min: -50, max: 100, step: 5, v: 20, unit: "%" },
    },
    height: 7,
    draw(v, t, W) {
      const p = 1 + v.x / 100, q = 1 + v.y / 100, k = Math.min((W - 60) / (1.5 * Math.max(1, p)), 176 / Math.max(1, q));
      const x0 = 30, y0 = 200, L = 1.5 * k, B = k;   // the old rectangle is 1.5 by 1
      const box = (x, y, w, h, cls, fill) => (w > 0.5 && h > 0.5 ? svg.rect(x0 + x, y0 - y - h, w, h, cls, fill) : "");
      let out = box(0, 0, Math.min(L, L * p), Math.min(B, B * q), "s-grey", "f-grey");
      if (p > 1) out += box(L, 0, L * (p - 1), Math.min(B, B * q), "s-blue", "f-blue");
      if (q > 1) out += box(0, B, Math.min(L, L * p), B * (q - 1), "s-green", "f-green");
      if (p > 1 && q > 1) out += box(L, B, L * (p - 1), B * (q - 1), "s-red", "f-red");
      out += svg.rect(x0, y0 - B, L, B, "s-ink dash") + svg.rect(x0, y0 - B * q, L * p, B * q, "s-ink");
      out += svg.text(x0 + L / 2, y0 + 18, "old length", "t-grey t-small", "middle");
      if (p > 1 && q > 1 && L * (p - 1) > 30) out += svg.text(x0 + L + (L * (p - 1)) / 2, y0 - B - (B * (q - 1)) / 2 + 4, "xy", "t-red t-small", "middle");
      return out;
    },
    work(v) {
      const p = 1 + v.x / 100, q = 1 + v.y / 100, c = v.x + v.y + (v.x * v.y) / 100;
      return [
        `new area = ${fmt(p)} × ${fmt(q)} = ${fmt(p * q, 4)} of the old one`,
        `change = x + y + xy/100 = ${v.x} + ${v.y} + (${fmt((v.x * v.y) / 100)}) = <b>${fmt(c)}%</b>`,
        `the red corner is the xy/100 part; a cube with every side ${v.x > 0 ? "+" : ""}${v.x}% changes by ${fmt((p ** 3 - 1) * 100)}%`,
      ];
    },
  });
})();
