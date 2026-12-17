// Dice: a die to tip over, views of one die and the common face rule, and nets folded into a die.
(() => {
  const { svg, esc } = APT;

  // a die drawn from its near top corner: top, front (lower left) and right (lower right).
  // Clockwise round the near corner the faces read top, right, front.
  function cube(cx, cy, s, top, front, right, fills = {}, hit = false) {
    const k = 0.866 * s;
    const faces = [
      ["top", top, [[cx, cy - s], [cx + k, cy - s / 2], [cx, cy], [cx - k, cy - s / 2]], [cx, cy - s / 2]],
      ["front", front, [[cx - k, cy - s / 2], [cx, cy], [cx, cy + s], [cx - k, cy + s / 2]], [cx - k / 2, cy + s / 4]],
      ["right", right, [[cx, cy], [cx + k, cy - s / 2], [cx + k, cy + s / 2], [cx, cy + s]], [cx + k / 2, cy + s / 4]],
    ];
    return faces.map(([place, label, pts, [x, y]]) => {
      const L = String(label), shape = svg.poly(pts, "s-ink", fills[place] || (place === "top" ? "f-paper" : "f-grey")) +
        svg.text(x, y + 5, L, L.length > 2 ? "t-ink t-small" : "t-ink", "middle");
      return hit ? svg.hit(L, shape) : shape;
    }).join("");
  }

  // ---------- a standard die to tip over
  // d holds the faces as [top, bottom, front, back, right, left]
  const MOVES = {
    right: { say: "tip right", did: "tipped right: the top went to the right side and the left face came up", f: ([t, b, f, k, r, l]) => [l, r, f, k, t, b] },
    left: { say: "tip left", did: "tipped left: the top went to the left side and the right face came up", f: ([t, b, f, k, r, l]) => [r, l, f, k, b, t] },
    forward: { say: "tip forward", did: "tipped forward: the top came down to the front and the back face came up", f: ([t, b, f, k, r, l]) => [k, f, t, b, r, l] },
    back: { say: "tip back", did: "tipped back: the top went to the back and the front face came up", f: ([t, b, f, k, r, l]) => [f, k, b, t, r, l] },
    turn: { say: "turn a quarter", did: "turned a quarter on the table: top and bottom stay, the sides move round", f: ([t, b, f, k, r, l]) => [t, b, l, r, f, k] },
  };
  APT.sim("l07-die", {
    title: "tip a standard die over: opposite faces add to 7",
    height: 7,
    init(v) {
      const t = Number(v.top) || 1, f = Number(v.front) || 2, r = Number(v.right) || 3;
      v.d = [t, 7 - t, f, 7 - f, r, 7 - r];
      v.last = "";
    },
    draw(v, t, W) {
      const s = 46, cx = 16 + 0.866 * s, cy = 92, d = v.d;
      let out = cube(cx, cy, s, d[0], d[2], d[4]);
      out += svg.text(cx, cy + s + 30, `hidden: bottom ${d[1]}`, "t-grey t-small", "middle");
      out += svg.text(cx, cy + s + 50, `back ${d[3]}, left ${d[5]}`, "t-grey t-small", "middle");
      const x0 = cx + 0.866 * s + 34, bw = Math.min(150, W - x0 - 8);
      Object.entries(MOVES).forEach(([id, m], i) => {
        const y = 10 + i * 42;
        out += svg.hit(id, svg.rect(x0, y, bw, 32, id === v.last ? "s-red" : "s-grey", id === v.last ? "f-yellow" : "f-paper") +
          svg.text(x0 + bw / 2, y + 21, m.say, "t-blue t-small", "middle"));
      });
      return out;
    },
    work(v) {
      const d = v.d;
      return [
        `you see top ${d[0]}, front ${d[2]}, right ${d[4]}; hidden are bottom ${d[1]}, back ${d[3]}, left ${d[5]}`,
        `each hidden face is opposite a face you see: ${d[0]} + ${d[1]} = ${d[2]} + ${d[3]} = ${d[4]} + ${d[5]} = 7`,
        v.last ? MOVES[v.last].did : "tap a button to tip the die over and watch which face comes up",
      ];
    },
    click(v, id) {
      v.d = MOVES[id].f(v.d);
      v.last = id;
    },
  });

  // ---------- views of one die: which faces are opposite?
  const parse = (x) => String(x || "").split(",").map((s) => s.trim()).filter(Boolean);
  const cyc = (view) => [view[0], view[2], view[1]];        // clockwise: top, right, front
  const from = (list, c) => { const i = list.indexOf(c); return list.slice(i).concat(list.slice(0, i)); };
  function solve(views, all = []) {
    const labels = [...new Set([...views.flat(), ...all])], near = {}, opp = {}, why = [], because = {};
    for (const L of labels) near[L] = new Set(views.filter((w) => w.includes(L)).flat().filter((x) => x !== L));
    const pair = (x, y, reason) => { if (!opp[x] && !opp[y] && x !== y) { opp[x] = y; opp[y] = x; why.push(reason); because[x] = because[y] = reason || why.filter(Boolean).slice(-1)[0]; } };
    for (let i = 0; i < views.length; i++) for (let j = i + 1; j < views.length; j++) {
      const A = cyc(views[i]), B = cyc(views[j]), common = A.filter((x) => B.includes(x));
      if (common.length === 1) {
        const ra = from(A, common[0]), rb = from(B, common[0]);
        pair(ra[1], rb[1], `one common face ${common[0]}: clockwise from it, view ${i + 1} reads ${ra.join(", ")} and view ${j + 1} reads ${rb.join(", ")}`);
        pair(ra[2], rb[2], "");
      } else if (common.length === 2) {
        const x = A.find((q) => !common.includes(q)), y = B.find((q) => !common.includes(q));
        pair(x, y, `views ${i + 1} and ${j + 1} share ${common.join(" and ")}, so the faces left over, ${x} and ${y}, are opposite`);
      }
    }
    for (let round = 0; round < 3; round++) {
      if (labels.length === 6) for (const L of labels) {
        if (near[L].size === 4 && !opp[L]) {
          const o = labels.find((x) => x !== L && !near[L].has(x));
          pair(L, o, `${L} is seen with four faces (${[...near[L]].join(", ")}), so it is opposite the sixth, ${o}`);
        }
        if (!opp[L]) {
          const left = labels.filter((x) => x !== L && !near[L].has(x) && !opp[x]);
          if (left.length === 1) pair(L, left[0], `${L} touches ${[...near[L]].join(", ")}, and every other face already has its pair, so ${L} is opposite ${left[0]}`);
        }
      }
    }
    return { labels, near, opp, because, why: why.filter(Boolean) };
  }
  APT.sim("l07-views", {
    title: "views of one die: find the opposite faces (tap a face)",
    height: 7,
    play: 4,
    init(v) {
      v.views = [parse(v.a), parse(v.b), parse(v.c)].filter((w) => w.length === 3);
      if (v.views.length < 2) v.views = [["1", "2", "3"], ["1", "4", "6"]];
      v.all = parse(v.all);
      v.ask = v.ask == null ? "" : String(v.ask);
    },
    draw(v, t, W) {
      const n = v.views.length, sol = solve(v.views, v.all), s = Math.min(52, (W / n - 14) / 1.732), cy = 82;
      const common = n === 2 ? cyc(v.views[0]).filter((x) => v.views[1].includes(x)) : [];
      let out = "";
      v.views.forEach((w, i) => {
        const cx = (W * (i + 0.5)) / n, fills = {};
        ["top", "front", "right"].forEach((place, k) => {
          const L = w[k];
          if (L === v.ask) fills[place] = "f-yellow";
          else if (v.ask && sol.opp[v.ask] === L && t >= 0.66) fills[place] = "f-blue";
          else if (t >= 0.33 && common.includes(L)) fills[place] = "f-green";
        });
        out += cube(cx, cy, s, w[0], w[1], w[2], fills, true);
        out += svg.text(cx, cy + s + 22, `view ${i + 1}`, "t-grey t-small", "middle");
        // the clockwise reading order from the common face
        if (t >= 0.33 && common.length === 1) {
          const order = from(cyc(w), common[0]), spot = { [w[0]]: [cx + s * 0.62, cy - s * 0.92], [w[2]]: [cx + s * 1.0, cy + s * 0.72], [w[1]]: [cx - s * 1.0, cy + s * 0.72] };
          order.forEach((L, k) => out += svg.text(spot[L][0], spot[L][1], String(k + 1), "t-orange t-small", "middle"));
        }
      });
      if (t >= 0.66) {
        const shown = [], done = new Set();
        for (const [x, y] of Object.entries(sol.opp)) if (!done.has(x)) { done.add(y); shown.push(`${x} ↔ ${y}`); }
        out += svg.text(W / 2, 212, shown.length ? `opposite: ${shown.join(", ")}` : "these views do not show any pair", "t-blue t-small", "middle");
      }
      return out;
    },
    work(v) {
      const sol = solve(v.views, v.all), ask = v.ask, labels = sol.labels;
      const first = ask && labels.includes(ask)
        ? `${esc(ask)} is seen with ${[...sol.near[ask]].map(esc).join(", ")}: faces seen together touch, so none of them is opposite ${esc(ask)}`
        : "tap any face to ask what is opposite it; faces seen together touch and are never opposite";
      const four = ask && labels.includes(ask) && !sol.opp[ask] && sol.near[ask].size === 4;
      const reason = ask && sol.because[ask] ? sol.because[ask] : four ? `${ask} is seen with four different faces, so it is opposite the sixth, the one no view shows` : sol.why[0];
      const rule = reason ? esc(reason) : "no rule applies to these views";
      const last = ask && sol.opp[ask] ? `so ${esc(ask)} is opposite <b>${esc(sol.opp[ask])}</b>` : ask && labels.length === 5 ? `so ${esc(ask)} is opposite <b>the face that no view shows</b>` : `press play to pair up the opposite faces`;
      return [first, rule, last];
    },
    click(v, id) {
      v.ask = id;
    },
  });

  // ---------- nets: roll a die over the squares to fold it
  const NETS = {
    cross: [[1, 0], [0, 1], [1, 1], [2, 1], [3, 1], [1, 2]],
    T: [[0, 0], [1, 0], [2, 0], [1, 1], [1, 2], [1, 3]],
    steps: [[0, 0], [1, 0], [1, 1], [2, 1], [2, 2], [3, 2]],
    "3-3": [[0, 0], [1, 0], [2, 0], [2, 1], [3, 1], [4, 1]],
    U: [[0, 0], [3, 0], [0, 1], [1, 1], [2, 1], [3, 1]],
  };
  // the die's faces 0 to 5 point down, up, north, south, east, west when it sits on the first square
  const DIR = [[0, 0, -1], [0, 0, 1], [0, 1, 0], [0, -1, 0], [1, 0, 0], [-1, 0, 0]];
  const ROLL = {
    E: (o) => ({ ...o, B: o.E, W: o.B, T: o.W, E: o.T }), W: (o) => ({ ...o, B: o.W, E: o.B, T: o.E, W: o.T }),
    N: (o) => ({ ...o, B: o.N, S: o.B, T: o.S, N: o.T }), S: (o) => ({ ...o, B: o.S, N: o.B, T: o.N, S: o.T }),
  };
  function fold(cells) {
    const id = new Array(cells.length).fill(-1), at = (x, y) => cells.findIndex(([a, b]) => a === x && b === y);
    const go = (i, o) => {
      id[i] = o.B;
      for (const [d, dx, dy] of [["E", 1, 0], ["W", -1, 0], ["N", 0, -1], ["S", 0, 1]]) {
        const j = at(cells[i][0] + dx, cells[i][1] + dy);
        if (j >= 0 && id[j] < 0) go(j, ROLL[d](o));
      }
    };
    go(0, { B: 0, T: 1, N: 2, S: 3, E: 4, W: 5 });
    return id;
  }
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const same = (a, b) => a.every((x, i) => x === b[i]);
  function study(v) {
    const cells = NETS[v.net], labels = parse(v.faces).concat(["1", "2", "3", "4", "5", "6"]).slice(0, 6), ids = fold(cells);
    const valid = new Set(ids).size === 6;
    let sel = labels.indexOf(String(v.sel));
    if (sel < 0) sel = 0;
    const opp = valid ? ids.findIndex((x) => Math.floor(x / 2) === Math.floor(ids[sel] / 2) && x !== ids[sel]) : -1;
    return { cells, labels, ids, valid, sel, opp };
  }
  // the folded die with the chosen square on top, turned k quarters
  function folded(st, k) {
    const top = DIR[st.ids[st.sel]], label = (vec) => st.labels[st.ids.indexOf(DIR.findIndex((d) => same(d, vec)))];
    let front = DIR.find((d) => d.every((x, i) => x * top[i] === 0));
    for (let i = 0; i < k; i++) front = cross(front, top);
    return { top: st.labels[st.sel], front: label(front), right: label(cross(front, top)) };
  }
  APT.sim("l07-net", {
    title: "fold a net: tap a square to put it on top",
    controls: { net: { label: "net", pick: Object.keys(NETS), v: "cross" } },
    height: 8,
    play: 4,
    draw(v, t, W) {
      const st = study(v), cols = Math.max(...st.cells.map((c) => c[0])) + 1, rows = Math.max(...st.cells.map((c) => c[1])) + 1;
      const wide = W >= 520, areaW = wide ? W - 220 : W - 16;
      const c = Math.min(wide ? 50 : 38, areaW / cols, (wide ? 236 : 148) / rows);
      const x0 = (wide ? 8 : (W - cols * c) / 2), y0 = wide ? (256 - rows * c) / 2 : 6;
      const twice = st.valid ? [] : st.ids.map((x, i) => (st.ids.indexOf(x) !== i || st.ids.lastIndexOf(x) !== i ? i : -1)).filter((i) => i >= 0);
      let out = "";
      st.cells.forEach(([cx, cy], i) => {
        const x = x0 + cx * c, y = y0 + cy * c;
        const fill = twice.includes(i) ? "f-red" : i === st.sel ? "f-yellow" : i === st.opp ? "f-blue" : "f-paper";
        out += svg.hit(st.labels[i], svg.rect(x, y, c, c, i === st.sel ? "s-red" : "s-ink", fill) +
          svg.text(x + c / 2, y + c / 2 + 6, st.labels[i], i === st.sel ? "t-red" : i === st.opp ? "t-blue" : "t-ink", "middle"));
      });
      const bx = wide ? W - 110 : W / 2, by = wide ? 128 : 206, s = wide ? 50 : 36;
      if (st.valid) {
        const f = folded(st, t >= 1 ? 0 : Math.min(3, Math.floor(t * 4)));
        out += cube(bx, by, s, f.top, f.front, f.right, { top: "f-yellow" });
        if (wide) out += svg.text(bx, by + s + 26, "folded, with your square on top", "t-grey t-small", "middle");
      } else {
        out += svg.text(bx, by - 8, "two squares land on", "t-red t-small", "middle") + svg.text(bx, by + 14, "the same face: no cube", "t-red t-small", "middle");
      }
      return out;
    },
    work(v, t) {
      const st = study(v), L = st.labels;
      if (!st.valid) {
        const twice = st.ids.map((x, i) => (st.ids.indexOf(x) !== i ? i : -1)).filter((i) => i >= 0).map((i) => L[st.ids.indexOf(st.ids[i])] + " and " + L[i]);
        return ["this net does not fold into a cube", `${twice.join(", ")} fold onto the same face, and one face is left uncovered`, "a row of four folds into the four sides, so it needs one square on each side of the row, not two on the same side"];
      }
      const sel = L[st.sel], opp = L[st.opp], nb = L.filter((_, i) => i !== st.sel && i !== st.opp);
      const [ax, ay] = st.cells[st.sel], [bx, by] = st.cells[st.opp];
      const mid = st.cells.some(([x, y]) => x === (ax + bx) / 2 && y === (ay + by) / 2);
      const line = mid && ((ax === bx && Math.abs(ay - by) === 2) || (ay === by && Math.abs(ax - bx) === 2));
      const f = folded(st, t >= 1 ? 0 : Math.min(3, Math.floor(t * 4)));
      return [
        `${esc(sel)} is opposite <b>${esc(opp)}</b>; it touches ${nb.map(esc).join(", ")}`,
        line ? `${esc(sel)} and ${esc(opp)} are in a straight line with one square between them, so they fold onto opposite sides`
          : `${esc(sel)} and ${esc(opp)} are not in one straight line here: fold it in your head, or rule out the four squares that touch ${esc(sel)}`,
        `folded with ${esc(f.top)} on top: ${esc(f.front)} at the front and ${esc(f.right)} on the right (press play to turn it)`,
      ];
    },
    click(v, id) {
      v.sel = id;
    },
  });
})();
