// Cubes and Cuboids: a painted cube cut into small cubes, a cuboid, faces in three colours, and cuts.
(() => {
  const { svg, fmt } = APT;

  // a box of small cubes seen from its top front corner; x runs to the lower right, y to the lower left, z up
  function view(a, b, c, box) {
    const u = Math.min(box.w / ((a + b) * 0.866), box.h / (c + (a + b) / 2));
    const ox = box.x + (box.w - (a + b) * 0.866 * u) / 2 + b * 0.866 * u, oy = box.y + (box.h - (c + (a + b) / 2) * u) / 2 + c * u;
    return (x, y, z) => [ox + (x - y) * 0.866 * u, oy + (x + y) * 0.5 * u - z * u];
  }
  // the three visible faces of the block x0..x1, y0..y1, z0..z1, one square per small cube;
  // look(x, y, z, face) gives [pencil, fill] for the small cube at x, y, z
  function block(P, [x0, x1], [y0, y1], [z0, z1], look) {
    let out = "";
    for (let i = x0; i < x1; i++) for (let j = y0; j < y1; j++) {
      const [s, f] = look(i, j, z1 - 1, "top");
      out += svg.poly([P(i, j, z1), P(i + 1, j, z1), P(i + 1, j + 1, z1), P(i, j + 1, z1)], s, f);
    }
    for (let i = x0; i < x1; i++) for (let k = z0; k < z1; k++) {
      const [s, f] = look(i, y1 - 1, k, "front");
      out += svg.poly([P(i, y1, k), P(i + 1, y1, k), P(i + 1, y1, k + 1), P(i, y1, k + 1)], s, f);
    }
    for (let j = y0; j < y1; j++) for (let k = z0; k < z1; k++) {
      const [s, f] = look(x1 - 1, j, k, "right");
      out += svg.poly([P(x1, j, k), P(x1, j + 1, k), P(x1, j + 1, k + 1), P(x1, j, k + 1)], s, f);
    }
    return out;
  }
  // the outline of the whole block, dashed, for when the outside is peeled away
  function hull(P, a, b, c) {
    const pts = [P(0, 0, c), P(a, 0, c), P(a, 0, 0), P(a, b, 0), P(0, b, 0), P(0, b, c)], near = P(a, b, c);
    let out = pts.map((p, i) => svg.dashed(p[0], p[1], pts[(i + 1) % 6][0], pts[(i + 1) % 6][1], "s-grey")).join("");
    for (const p of [P(a, 0, c), P(0, b, c), P(a, b, 0)]) out += svg.dashed(near[0], near[1], p[0], p[1], "s-grey");
    return out;
  }
  const painted = (a, b, c) => (x, y, z) => (x === 0) + (x === a - 1) + (y === 0) + (y === b - 1) + (z === 0) + (z === c - 1);
  function counts(a, b, c) {
    const k = [0, 0, 0, 0], p = painted(a, b, c);
    for (let x = 0; x < a; x++) for (let y = 0; y < b; y++) for (let z = 0; z < c; z++) k[Math.min(3, p(x, y, z))]++;
    return k;
  }
  const FILL = ["f-grey", "f-green", "f-yellow", "f-red"];
  const NAME = ["0 faces", "1 face", "2 faces", "3 faces"];
  const WHERE = ["inside", "face middles", "edges", "corners"];

  // the painted block with the chosen kind of small cube coloured in
  function paintedBlock(a, b, c, show, box) {
    const P = view(a, b, c, box), p = painted(a, b, c);
    if (show === 0) {
      if (a < 3 || b < 3 || c < 3) {
        const m = P(a / 2, b / 2, c / 2);
        return hull(P, a, b, c) + svg.text(m[0], m[1], "nothing inside", "t-red t-small", "middle");
      }
      return hull(P, a, b, c) + block(P, [1, a - 1], [1, b - 1], [1, c - 1], () => ["s-ink", "f-grey"]);
    }
    return block(P, [0, a], [0, b], [0, c], (x, y, z) => {
      const k = Math.min(3, p(x, y, z));
      return show === "all" || show === k ? ["s-ink", FILL[k]] : ["s-grey", "f-paper"];
    });
  }
  function legend(k, show, x) {
    return [3, 2, 1, 0].map((f, i) => {
      const y = 40 + i * 44, on = show === "all" || show === f;
      return svg.rect(x, y - 16, 22, 22, "s-ink", FILL[f]) + svg.text(x + 34, y, `${NAME[f]}: ${k[f]} (${WHERE[f]})`, on ? "t-ink t-small" : "t-grey t-small");
    }).join("");
  }
  const SHOW = { label: "show cubes with", pick: ["all", 3, 2, 1, 0], v: "all" };

  APT.sim("l12-cut", {
    title: "cut a painted cube into n × n × n small cubes",
    controls: { n: { label: "cuts per edge make n =", min: 2, max: 8, step: 1, v: 4 }, show: SHOW },
    height: 8,
    draw(v, t, W) {
      const n = Math.round(v.n), wide = W >= 520, box = { x: 6, y: 8, w: wide ? Math.min(300, W / 2) : W - 12, h: 240 };
      let out = paintedBlock(n, n, n, v.show, box);
      if (wide) out += legend(counts(n, n, n), v.show, box.x + box.w + 30);
      return out;
    },
    work(v) {
      const n = Math.round(v.n), m = n - 2, k = counts(n, n, n), b = (f, s) => (v.show === f ? `<b>${s}</b>` : s);
      return [
        `${n} × ${n} × ${n} = ${n ** 3} small cubes; each edge has ${n} - 2 = ${m} cube${m === 1 ? "" : "s"} between its two corners`,
        `${b(3, `3 faces: the 8 corners`)}; ${b(2, `2 faces: 12 edges × ${m} = ${k[2]}`)}`,
        `${b(1, `1 face: 6 faces × ${m}² = ${k[1]}`)}; ${b(0, `0 faces: the inside block ${m}³ = ${k[0]}`)}`,
        `check: 8 + ${k[2]} + ${k[1]} + ${k[0]} = ${n ** 3}`,
      ];
    },
  });

  APT.sim("l12-cuboid", {
    title: "a painted cuboid cut into 1 cm cubes",
    controls: {
      a: { label: "length", min: 2, max: 7, step: 1, v: 4 },
      b: { label: "width", min: 2, max: 7, step: 1, v: 3 },
      c: { label: "height", min: 2, max: 7, step: 1, v: 2 },
      show: SHOW,
    },
    height: 8,
    draw(v, t, W) {
      const [a, b, c] = [v.a, v.b, v.c].map(Math.round), wide = W >= 520, box = { x: 6, y: 8, w: wide ? Math.min(320, W / 2) : W - 12, h: 240 };
      let out = paintedBlock(a, b, c, v.show, box);
      if (wide) out += legend(counts(a, b, c), v.show, box.x + box.w + 30);
      return out;
    },
    work(v) {
      const [a, b, c] = [v.a, v.b, v.c].map(Math.round), k = counts(a, b, c), x = (s) => `(${s} - 2)`;
      return [
        `${a} × ${b} × ${c} = ${a * b * c} small cubes; 3 faces: the 8 corners`,
        `2 faces, 4 edges of each length: 4 × [${x(a)} + ${x(b)} + ${x(c)}] = <b>${k[2]}</b>`,
        `1 face, 2 faces of each size: 2 × [${x(a)}${x(b)} + ${x(b)}${x(c)} + ${x(a)}${x(c)}] = <b>${k[1]}</b>`,
        `0 faces, the inside: ${x(a)}${x(b)}${x(c)} = <b>${k[0]}</b>; check: 8 + ${k[2]} + ${k[1]} + ${k[0]} = ${a * b * c}`,
      ];
    },
  });

  // ---------- red top and bottom, blue front and back, green left and right
  const FIND = {
    "red+blue": { test: (zE, yE, xE) => zE && yE && !xE, say: ["red and blue meet along 4 edges: top front, top back, bottom front, bottom back", "leave out the corners of those edges (they touch green too): 4 × (n - 2)"] },
    "red-only": { test: (zE, yE, xE) => zE && !yE && !xE, say: ["only red: the middle of the top face and of the bottom face", "two red faces, each with an (n - 2) × (n - 2) middle: 2 × (n - 2)²"] },
    "no-red": { test: (zE) => !zE, say: ["no red: every cube that is not in the top layer or the bottom layer", "n - 2 middle layers of n × n cubes each: n² × (n - 2)"] },
    unpainted: { test: (zE, yE, xE) => !zE && !yE && !xE, say: ["no paint at all: the cubes that touch no outside face", "the inside block: (n - 2)³"] },
  };
  APT.sim("l12-colours", {
    title: "opposite faces in one colour: red top and bottom, blue front and back, green sides",
    controls: { n: { label: "n", min: 2, max: 8, step: 1, v: 4 }, find: { label: "find", pick: Object.keys(FIND), v: "red+blue" } },
    height: 8,
    draw(v, t, W) {
      const n = Math.round(v.n), box = { x: 6, y: 8, w: W >= 520 ? Math.min(300, W / 2) : W - 12, h: 240 }, P = view(n, n, n, box);
      const E = (q) => q === 0 || q === n - 1, test = FIND[v.find].test;
      if (v.find === "unpainted") {
        if (n < 3) { const m = P(n / 2, n / 2, n / 2); return hull(P, n, n, n) + svg.text(m[0], m[1], "nothing inside", "t-red t-small", "middle"); }
        return hull(P, n, n, n) + block(P, [1, n - 1], [1, n - 1], [1, n - 1], () => ["s-red", "f-yellow"]);
      }
      let out = block(P, [0, n], [0, n], [0, n], (x, y, z, face) =>
        test(E(z), E(y), E(x)) ? ["s-red", "f-yellow"] : ["s-grey", { top: "f-red", front: "f-blue", right: "f-green" }[face]]);
      if (W >= 520) {
        const x = box.x + box.w + 30;
        out += svg.rect(x, 30, 22, 22, "s-ink", "f-red") + svg.text(x + 34, 46, "red: top and bottom", "t-small");
        out += svg.rect(x, 70, 22, 22, "s-ink", "f-blue") + svg.text(x + 34, 86, "blue: front and back", "t-small");
        out += svg.rect(x, 110, 22, 22, "s-ink", "f-green") + svg.text(x + 34, 126, "green: left and right", "t-small");
        out += svg.rect(x, 150, 22, 22, "s-red", "f-yellow") + svg.text(x + 34, 166, "the small cubes you want", "t-small");
      }
      return out;
    },
    work(v) {
      const n = Math.round(v.n), E = (q) => q === 0 || q === n - 1, f = FIND[v.find];
      let k = 0;
      for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) for (let z = 0; z < n; z++) if (f.test(E(z), E(y), E(x))) k++;
      return [f.say[0], `${f.say[1]}, with n = ${n}: <b>${k}</b> small cube${k === 1 ? "" : "s"}`];
    },
  });

  // ---------- straight cuts in three directions
  function most(total) {
    let best = [0, 0, total];
    for (let a = 0; a <= total; a++) for (let b = 0; a + b <= total; b++) {
      const c = total - a - b;
      if ((a + 1) * (b + 1) * (c + 1) > (best[0] + 1) * (best[1] + 1) * (best[2] + 1)) best = [a, b, c];
    }
    return best;
  }
  APT.sim("l12-cuts", {
    title: "straight cuts in three directions",
    controls: {
      x: { label: "red cuts", min: 0, max: 6, step: 1, v: 3 },
      y: { label: "blue cuts", min: 0, max: 6, step: 1, v: 3 },
      z: { label: "green cuts", min: 0, max: 6, step: 1, v: 3 },
    },
    height: 7,
    draw(v, t, W) {
      const [x, y, z] = [v.x, v.y, v.z].map(Math.round), wide = W >= 520, box = { x: 6, y: 8, w: wide ? Math.min(280, W / 2) : W - 12, h: 208 };
      const P = view(1, 1, 1, box), L = (p, q, cls) => svg.line(p[0], p[1], q[0], q[1], cls);
      let out = block(P, [0, 1], [0, 1], [0, 1], () => ["s-ink", "f-paper"]);
      for (let k = 1; k <= x; k++) { const s = k / (x + 1); out += L(P(s, 0, 1), P(s, 1, 1), "s-red") + L(P(s, 1, 0), P(s, 1, 1), "s-red"); }
      for (let k = 1; k <= y; k++) { const s = k / (y + 1); out += L(P(0, s, 1), P(1, s, 1), "s-blue") + L(P(1, s, 0), P(1, s, 1), "s-blue"); }
      for (let k = 1; k <= z; k++) { const s = k / (z + 1); out += L(P(0, 1, s), P(1, 1, s), "s-green") + L(P(1, 0, s), P(1, 1, s), "s-green"); }
      if (wide) {
        const tx = box.x + box.w + 30;
        out += svg.text(tx, 70, `${(x + 1) * (y + 1) * (z + 1)} pieces`, "t-big");
        out += svg.text(tx, 104, `from ${x + y + z} cuts`, "t-ink t-small");
        out += svg.text(tx, 136, `(${x} + 1) × (${y} + 1) × (${z} + 1)`, "t-grey t-small");
      }
      return out;
    },
    work(v) {
      const [x, y, z] = [v.x, v.y, v.z].map(Math.round), n = x + y + z, best = most(n), bp = best.reduce((p, q) => p * (q + 1), 1);
      return [
        `${x} cuts one way make ${x + 1} slices; the pieces are (${x} + 1) × (${y} + 1) × (${z} + 1) = <b>${(x + 1) * (y + 1) * (z + 1)}</b>`,
        `cuts used: ${x} + ${y} + ${z} = ${n}`,
        `the most pieces from ${n} cuts: share them out as evenly as you can, ${best.join(", ")}, giving ${bp}`,
      ];
    },
  });
})();
