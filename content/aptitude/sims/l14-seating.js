// Seating Arrangement: whose left is whose (in a row and in a circle, facing in or out), a board
// to seat people and see which clues still fail, and why a circle has (n - 1)! seatings.
(() => {
  const { svg, esc } = APT;
  const COL = { yes: "var(--green)", no: "var(--accent)", open: "var(--ink-3)" };
  const nth = (n) => n + (n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th");
  const fact = (n) => (n <= 1 ? 1 : n * fact(n - 1));
  const LETTERS = "ABCDEFGH";

  // every order of 0..n-1, worked out once for each n
  const PERMS = {};
  function perms(n) {
    if (PERMS[n]) return PERMS[n];
    const out = [], a = [...Array(n).keys()];
    const go = (k) => {
      if (k === n) { out.push(a.slice()); return; }
      for (let i = k; i < n; i++) { [a[k], a[i]] = [a[i], a[k]]; go(k + 1); [a[k], a[i]] = [a[i], a[k]]; }
    };
    go(0);
    return (PERMS[n] = out);
  }

  // Seats are numbered 0, 1, 2... from your left along a row, or clockwise from the top of a circle.
  // "Their left" is one way along the seats or the other, by which way they face:
  //   row facing north: left is your left (-1)    row facing south: left is your right (+1)
  //   circle facing the centre: left is clockwise (+1)    circle facing out: left is anticlockwise (-1)
  const LEFT = { north: -1, south: 1, centre: 1, out: -1 };
  const round = (face) => face === "centre" || face === "out";
  function seatOf(n, face, seat, step) {
    const k = seat + step;
    if (round(face)) return ((k % n) + n) % n;
    return k >= 0 && k < n ? k : -1;
  }

  // the helpers every clue is written with, for one way of seating everyone
  function helpers(P, s) {
    const n = P.people.length, at = [], d = LEFT[P.face];
    for (const [x, k] of Object.entries(s)) at[k] = x;
    const to = (x, k) => { const j = seatOf(n, P.face, s[x], k); return j < 0 ? null : at[j]; };
    return {
      s, at,
      L: (x, k = 1) => to(x, d * k),                     // the person k seats to x's left
      R: (x, k = 1) => to(x, -d * k),                    // the person k seats to x's right
      nb: (x, y) => to(x, 1) === y || to(x, -1) === y,   // next to each other
      opp: (x, y) => round(P.face) && (s[x] - s[y] + n) % n === n / 2,
      end: (x) => s[x] === 0 || s[x] === n - 1,
    };
  }

  const PUZZLES = {
    row: {
      face: "north", people: ["A", "B", "C", "D", "E", "F"],
      clues: [
        ["C sits third to the left of F.", (g) => g.L("F", 3) === "C"],
        ["A sits at one of the two ends.", (g) => g.end("A")],
        ["E sits to the immediate right of C.", (g) => g.R("C") === "E"],
        ["B does not sit next to F.", (g) => !g.nb("B", "F")],
        ["F does not sit at either end.", (g) => !g.end("F")],
      ],
    },
    ring: {
      face: "centre", people: ["P", "Q", "R", "S", "T", "U", "V", "W"],
      clues: [
        ["Q sits second to the left of P.", (g) => g.L("P", 2) === "Q"],
        ["R sits between P and W.", (g) => g.nb("R", "P") && g.nb("R", "W")],
        ["U sits third to the left of Q.", (g) => g.L("Q", 3) === "U"],
        ["S sits to the immediate right of T.", (g) => g.R("T") === "S"],
      ],
    },
    out: {
      face: "out", people: ["A", "B", "C", "D", "E", "F"],
      clues: [
        ["B sits second to the right of A.", (g) => g.R("A", 2) === "B"],
        ["C sits opposite A.", (g) => g.opp("C", "A")],
        ["D does not sit next to C.", (g) => !g.nb("D", "C")],
        ["E sits to the immediate left of B.", (g) => g.L("B") === "E"],
      ],
    },
  };

  // where each seat is drawn, and an arrow for the way its person faces
  function layout(n, face, W) {
    if (round(face)) {
      const R = Math.min(92, W / 2 - 44), cx = W / 2, cy = R + 40;
      const seats = [...Array(n).keys()].map((i) => {
        const a = (i / n) * 2 * Math.PI;
        return [cx + R * Math.sin(a), cy - R * Math.cos(a), Math.sin(a), -Math.cos(a)];
      });
      return { seats, r: Math.min(17, (Math.PI * R) / n - 4), H: Math.ceil((2 * R + (face === "out" ? 80 : 64)) / 32) * 32, cx, cy, R };
    }
    const bw = Math.min(80, (W - 16) / n), x0 = (W - bw * n) / 2;
    const seats = [...Array(n).keys()].map((i) => [x0 + bw * i + bw / 2, 72, 0, face === "north" ? -1 : 1]);
    return { seats, r: Math.min(17, bw / 2 - 4), H: 128 };
  }
  function facing(L, face) {
    let out = "";
    for (const [x, y, dx, dy] of L.seats) {
      const sx = round(face) ? (face === "out" ? dx : -dx) : 0, sy = round(face) ? (face === "out" ? dy : -dy) : dy;
      out += svg.arrow(x + sx * (L.r + 3), y + sy * (L.r + 3), x + sx * (L.r + 15), y + sy * (L.r + 15), "s-grey");
    }
    return out;
  }
  function judge(P, ways, test) {
    const seen = P.clues.map(() => [false, false]);
    let fit = 0;
    for (const w of ways) {
      let all = true;
      P.clues.forEach((c, i) => { const ok = !!test(c, w); seen[i][ok ? 0 : 1] = true; if (!ok) all = false; });
      if (all) fit++;
    }
    return { fit, state: seen.map(([t, f]) => (t && !f ? "yes" : f && !t ? "no" : "open")) };
  }

  APT.sim("l14-seat", {
    title: "tap a name, then a seat; tap a seated name to stand them up",
    html: true,
    init(v) {
      if (!PUZZLES[v.puzzle]) v.puzzle = "row";
      v.at = {};
      v.sel = "";
    },
    draw(v, t, W) {
      const P = PUZZLES[v.puzzle], n = P.people.length, L = layout(n, P.face, W);
      const who = {};
      for (const [p, k] of Object.entries(v.at)) who[k] = p;
      const tiles = P.people.map((p) => (v.at[p] != null ? `<span class="tile used">${esc(p)}</span>` :
        `<span class="tile${v.sel === p ? " on" : ""}" data-hit="p:${p}" role="button" tabindex="0">${esc(p)}</span>`)).join("");
      let out = round(P.face) ? svg.circle(L.cx, L.cy, L.R - L.r - 22, "s-grey", "f-grey") + svg.text(L.cx, L.cy + 5, "table", "t-grey t-small", "middle")
        : svg.text(4, 18, P.face === "north" ? "everyone faces north ↑" : "everyone faces south ↓", "t-grey t-small") +
          svg.text(4, 124, "your left", "t-grey t-small") + svg.text(W - 4, 124, "your right", "t-grey t-small", "end");
      out += facing(L, P.face);
      L.seats.forEach(([x, y], k) => {
        out += svg.hit("s:" + k, svg.circle(x, y, L.r, who[k] ? "s-blue" : "s-ink", who[k] ? "f-blue" : "f-paper") +
          (who[k] ? svg.text(x, y + 6, who[k], "t-blue", "middle") : ""));
      });
      const r = this.state(v), mark = { yes: "✓", no: "✗", open: "·" };
      const clues = P.clues.map((c, i) => `<p><span style="color:${COL[r.state[i]]}">${mark[r.state[i]]}</span> ${i + 1}. ${esc(c[0])}</p>`).join("");
      return `<p>${tiles}</p><svg viewBox="0 0 ${W} ${L.H}" width="${W}" height="${L.H}">${out}</svg>` + clues;
    },
    state(v) {
      const P = PUZZLES[v.puzzle], placed = Object.entries(v.at), n = P.people.length;
      const ways = [];
      for (const p of perms(n)) {
        const s = {};
        P.people.forEach((x, i) => { s[x] = p[i]; });
        if (placed.every(([x, k]) => s[x] === k)) ways.push(s);
      }
      const r = judge(P, ways, (c, s) => c[1](helpers(P, s)));
      // with nobody seated, a circle's seatings come in groups of n that are one seating turned round
      const same = round(P.face) && !placed.length ? n : 1;
      return { ...r, fit: r.fit / same, placed: placed.length, n, round: round(P.face) };
    },
    work(v) {
      const r = this.state(v), broken = r.state.indexOf("no"), w = (k) => `${k} ${k === 1 ? "seating" : "seatings"}`;
      return [
        r.placed ? `${r.placed} of ${r.n} seated: ${w(r.fit)} still fit every clue` :
          `nobody seated yet: the clues allow ${w(r.fit)}` + (r.round ? ` (turning the table round does not count as new)` : ""),
        r.fit === 0 ? `clue ${broken + 1 || "?"} cannot hold now: stand up the last person you seated` :
          r.placed === r.n ? `<b>solved</b>: every clue holds` :
          v.sel ? `now tap a seat for ${esc(v.sel)}` :
          r.placed === 0 && r.round ? `in a circle, seat the person named most often first: any seat will do` :
          r.fit === 1 && r.placed ? `only one seating is left, so every other seat is now forced` :
          `tap a name, then a seat. Start from a clue that names a fixed place`,
      ];
    },
    click(v, id) {
      const [kind, x] = id.split(":");
      if (kind === "p") { v.sel = v.sel === x ? "" : x; return; }
      const k = Number(x), there = Object.keys(v.at).find((p) => v.at[p] === k);
      if (there) delete v.at[there];
      if (v.sel) { v.at[v.sel] = k; v.sel = ""; }
    },
  });

  // ---------- whose left is whose
  APT.sim("l14-sides", {
    title: "k seats to the left and to the right, for each way of facing",
    controls: {
      face: { label: "facing", pick: ["north", "south", "centre", "out"], v: "north" },
      n: { label: "people", min: 4, max: 8, step: 1, v: 6 },
      who: { label: "from", min: 1, max: 8, step: 1, v: 3 },
      k: { label: "seats", min: 1, max: 7, step: 1, v: 2 },
    },
    height: 8,
    play: 4,
    find(v) {
      const n = Math.round(v.n), x = Math.min(Math.round(v.who), n) - 1, d = LEFT[v.face], k = Math.round(v.k);
      return { n, x, d, k, l: seatOf(n, v.face, x, d * k), r: seatOf(n, v.face, x, -d * k) };
    },
    draw(v, t, W) {
      const f = this.find(v), L = layout(f.n, v.face, W), dy = round(v.face) ? 0 : 40;
      let out = round(v.face) ? svg.text(L.cx, L.cy + 5, v.face === "out" ? "facing out" : "facing in", "t-grey t-small", "middle")
        : svg.text(4, 18, v.face === "north" ? "everyone faces north ↑ (away from you)" : "everyone faces south ↓ (towards you)", "t-grey t-small");
      out += svg.g(facing(L, v.face), 0, dy);
      L.seats.forEach(([x, y], k) => {
        const me = k === f.x, isL = k === f.l, isR = k === f.r;
        const fill = me ? "f-yellow" : isL ? "f-blue" : isR ? "f-red" : "f-paper";
        out += svg.circle(x, y + dy, L.r, isL ? "s-blue" : isR ? "s-red" : "s-ink", fill) + svg.text(x, y + dy + 6, LETTERS[k], me ? "t-ink" : isL ? "t-blue" : isR ? "t-red" : "t-grey", "middle");
      });
      if (!round(v.face)) out += svg.text(4, 200, "your left", "t-grey t-small") + svg.text(W - 4, 200, "your right", "t-grey t-small", "end");
      // a pencil dot walks from the chosen person: first to the left, then to the right
      const half = t <= 0.5, goal = half ? f.l : f.r, p = half ? t / 0.5 : (t - 0.5) / 0.5;
      if (t > 0 && t < 1 && goal >= 0) {
        const steps = Math.round(p * f.k), dir = half ? f.d : -f.d, k = seatOf(f.n, v.face, f.x, dir * steps);
        if (k >= 0) { const [x, y] = L.seats[k]; out += svg.dot(x, y + dy - L.r - 8, 5, half ? "t-blue" : "t-red"); }
      }
      return out;
    },
    work(v) {
      const f = this.find(v), X = LETTERS[f.x], k = f.k;
      const why = {
        north: "facing north, away from you: their left is your left",
        south: "facing south, towards you: their left is your right, so left and right swap",
        centre: "facing the centre: their left is clockwise, their right anticlockwise",
        out: "facing out: their left is anticlockwise, their right clockwise (the opposite of facing in)",
      }[v.face];
      const name = (j) => (j < 0 ? "nobody, the row ends first" : `<b>${LETTERS[j]}</b>`);
      const last = round(v.face) ? `in a circle of ${f.n}, ${nth(k)} to the left is the same seat as ${nth(((f.n - k) % f.n + f.n) % f.n || f.n)} to the right` :
        `${X} has ${v.face === "north" ? f.x : f.n - 1 - f.x} on their left and ${v.face === "north" ? f.n - 1 - f.x : f.x} on their right`;
      return [why, `${nth(k)} to the left of ${X}: ${name(f.l)}; ${nth(k)} to the right: ${name(f.r)}`, last];
    },
  });

  // ---------- counting the seatings
  APT.sim("l14-count", {
    title: "why a row has n! seatings and a circle only (n - 1)!",
    controls: {
      n: { label: "people", min: 3, max: 7, step: 1, v: 5 },
      shape: { label: "seats", pick: ["row", "circle"], v: "circle" },
    },
    height: 8,
    play: 6,
    draw(v, t, W) {
      const n = Math.round(v.n), circle = v.shape === "circle", bw = Math.min(56, (W - 20) / n);
      let out = "";
      // one box per seat with the number of people left to choose from
      for (let i = 0; i < n; i++) {
        const choices = circle ? (i === 0 ? 1 : n - i) : n - i, x = 10 + i * bw;
        out += svg.rect(x + 2, 8, bw - 4, 28, i === 0 && circle ? "s-orange" : "s-ink", i === 0 && circle ? "f-yellow" : "f-paper");
        out += svg.text(x + bw / 2, 28, String(choices), "t-ink", "middle");
        if (i < n - 1) out += svg.text(x + bw, 28, "×", "t-grey t-small", "middle");
      }
      out += svg.text(10, 56, circle ? "A sits first: every seat is the same, so 1 way" : "seat 1 has n people to pick from, seat 2 has n - 1...", "t-grey t-small");
      // the seating, turned round one seat at a time as it plays
      const turn = Math.min(n - 1, Math.floor(t * n));
      if (circle) {
        const R = Math.min(56, W / 4), cx = W / 2, cy = 146;
        out += svg.circle(cx, cy, R - 24, "s-grey", "f-grey");
        for (let i = 0; i < n; i++) {
          const a = ((i + turn) / n) * 2 * Math.PI, x = cx + R * Math.sin(a), y = cy - R * Math.cos(a);
          out += svg.circle(x, y, 13, i === 0 ? "s-orange" : "s-ink", i === 0 ? "f-yellow" : "f-paper") + svg.text(x, y + 5, LETTERS[i], "t-ink", "middle");
        }
        out += svg.text(cx, 244, turn ? `turned ${turn} ${turn === 1 ? "seat" : "seats"}: everyone has the same neighbours` : "press play to turn the table", "t-grey t-small", "middle");
      } else {
        const sw = Math.min(48, (W - 20) / n), x0 = (W - sw * n) / 2;
        for (let i = 0; i < n; i++) {
          const who = (i - turn + n) % n, x = x0 + sw * i + sw / 2;
          out += svg.circle(x, 136, 13, who === 0 ? "s-orange" : "s-ink", who === 0 ? "f-yellow" : "f-paper") + svg.text(x, 141, LETTERS[who], "t-ink", "middle");
        }
        out += svg.text(W / 2, 188, turn ? `slid ${turn} along: a new seating (the ends have changed)` : "press play to slide everyone along", "t-grey t-small", "middle");
      }
      return out;
    },
    work(v) {
      const n = Math.round(v.n), list = [...Array(n).keys()].map((i) => n - i).join(" × ");
      if (v.shape === "row") {
        return [
          `a row of ${n}: ${list} = ${n}! = <b>${fact(n).toLocaleString("en-US")}</b>`,
          `in a row, sliding everyone along changes who sits at the ends, so every order is a different seating`,
          `A and B always together: glue them into one block, (${n} - 1)! × 2 = ${fact(n - 1) * 2} (× 2 because the block can be AB or BA)`,
        ];
      }
      return [
        `a circle of ${n}: fix A, then ${list.split(" × ").slice(1).join(" × ") || "1"} = (${n} - 1)! = <b>${fact(n - 1).toLocaleString("en-US")}</b>`,
        `the ${fact(n).toLocaleString("en-US")} row orders fall into groups of ${n}, each one seating turned round: ${fact(n).toLocaleString("en-US")} ÷ ${n} = ${fact(n - 1).toLocaleString("en-US")}`,
        `a necklace or garland can also be turned over, so halve it again: ${fact(n - 1)} ÷ 2 = ${fact(n - 1) / 2}`,
      ];
    },
  });
})();
