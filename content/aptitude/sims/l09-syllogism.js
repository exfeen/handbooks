// Syllogism: what one statement allows between two groups, and a three-circle drawing where every possible case can be tried.
(() => {
  const { svg, esc } = APT;
  const BIT = { A: 1, B: 2, C: 4 };

  // "all-A-B", "some-not-A-B", "no-B-C-maybe" -> { kind, x, y, maybe }
  function parse(text) {
    const p = String(text || "").split("-");
    const maybe = p[p.length - 1] === "maybe";
    if (maybe) p.pop();
    let kind = p[0];
    if (kind === "some" && p[1] === "not") { kind = "some-not"; p.splice(1, 1); }
    if (!["all", "some", "no", "some-not"].includes(kind) || !BIT[p[1]] || !BIT[p[2]]) return null;
    return { kind, x: BIT[p[1]], y: BIT[p[2]], X: p[1], Y: p[2], maybe };
  }
  // is the statement true when the regions in mask m have members? Region r holds the groups whose bits are in r.
  function holds(s, m, regions = 7) {
    const find = (wantY) => { for (let r = 1; r <= regions; r++) if ((m >> (r - 1)) & 1 && r & s.x && Boolean(r & s.y) === wantY) return true; return false; };
    if (s.kind === "all") return !find(false);
    if (s.kind === "no") return !find(true);
    if (s.kind === "some") return find(true);
    return find(false);
  }
  const nameOf = (v, X) => String(v[X.toLowerCase()] || X).replace(/-/g, " ");
  function say(v, s) {
    const x = nameOf(v, s.X), y = nameOf(v, s.Y);
    const plain = s.kind === "all" ? `All ${x} are ${y}` : s.kind === "some" ? `Some ${x} are ${y}` : s.kind === "no" ? `No ${x} are ${y}` : `Some ${x} are not ${y}`;
    return s.maybe ? `${plain}: is it possible?` : plain;
  }
  const mark = (ok) => (ok ? "✓" : "✗");

  // ---------- one statement, two groups: the five ways two circles can sit
  const PICS = [
    { m: 6, name: "A in B" }, { m: 5, name: "B in A" }, { m: 4, name: "same" }, { m: 7, name: "overlap" }, { m: 3, name: "apart" },
  ];
  function picture(i, cx, cy, r, live) {
    const a = live ? "s-blue" : "s-grey", b = live ? "s-red" : "s-grey", ta = live ? "t-blue t-small" : "t-grey t-small", tb = live ? "t-red t-small" : "t-grey t-small";
    if (i === 0) return svg.circle(cx, cy, r * 1.3, b) + svg.circle(cx - r * 0.3, cy + r * 0.2, r * 0.6, a) + svg.text(cx - r * 0.3, cy + r * 0.2 + 5, "A", ta, "middle") + svg.text(cx + r * 0.7, cy - r * 0.55, "B", tb, "middle");
    if (i === 1) return svg.circle(cx, cy, r * 1.3, a) + svg.circle(cx - r * 0.3, cy + r * 0.2, r * 0.6, b) + svg.text(cx - r * 0.3, cy + r * 0.2 + 5, "B", tb, "middle") + svg.text(cx + r * 0.7, cy - r * 0.55, "A", ta, "middle");
    if (i === 2) return svg.circle(cx - 1.5, cy, r, a) + svg.circle(cx + 1.5, cy, r, b) + svg.text(cx, cy + 5, "A = B", "t-ink t-small", "middle");
    const d = i === 3 ? 0.6 : 1.15;
    return svg.circle(cx - d * r, cy, r, a) + svg.circle(cx + d * r, cy, r, b) +
      svg.text(cx - d * r - (i === 3 ? r * 0.4 : 0), cy + 5, "A", ta, "middle") + svg.text(cx + d * r + (i === 3 ? r * 0.4 : 0), cy + 5, "B", tb, "middle");
  }
  function twoGroups(v) {
    const s = parse(`${v.kind}-A-B`), cs = [v.c1, v.c2].map(parse);
    const ok = PICS.map((p) => holds(s, p.m, 3));
    return { s, cs, ok };
  }

  APT.sim("l09-venn", {
    title: "one statement allows some drawings and rules out the rest",
    controls: { kind: { label: "statement", pick: ["all", "some", "no", "some-not"], v: "all" } },
    height: 8,
    draw(v, t, W) {
      const { cs, ok } = twoGroups(v), cols = W >= 600 ? 5 : 3, cw = (W - 10) / cols, r = Math.min(24, cw / 4.6);
      let out = "";
      PICS.forEach((p, i) => {
        const row = Math.floor(i / cols), inRow = row ? PICS.length - cols : Math.min(cols, PICS.length);
        const col = i - row * cols, cx = 5 + (W - 10 - inRow * cw) / 2 + cw * (col + 0.5), cy = 46 + row * 124;
        out += picture(i, cx, cy, r, ok[i]);
        if (!ok[i]) out += svg.line(cx - cw * 0.35, cy - 34, cx + cw * 0.35, cy + 34, "s-red") + svg.line(cx - cw * 0.35, cy + 34, cx + cw * 0.35, cy - 34, "s-red");
        out += svg.text(cx, cy + 52, p.name, ok[i] ? "t-ink t-small" : "t-grey t-small", "middle");
        if (ok[i] && (cs[0] || cs[1])) {
          const bits = cs.map((c, k) => (c ? `${k ? "II" : "I"} ${mark(holds(c, p.m, 3))}` : "")).filter(Boolean).join("  ");
          out += svg.text(cx, cy + 72, bits, "t-green t-small", "middle");
        }
      });
      return out;
    },
    work(v) {
      const { s, cs, ok } = twoGroups(v), n = ok.filter(Boolean).length;
      const names = `A = ${esc(nameOf(v, "A"))}, B = ${esc(nameOf(v, "B"))}`;
      const line = (c, k) => {
        if (!c) return k ? `the drawings it rules out are crossed out` : `a conclusion follows only if it is true in every drawing the statement allows`;
        const yes = PICS.filter((p, i) => ok[i] && holds(c, p.m, 3)).length;
        return `${k ? "II" : "I"}. ${esc(say(v, c))}: true in ${yes} of the ${n} allowed drawing${n === 1 ? "" : "s"}, so <b>${yes === n ? "it follows" : "it does not follow"}</b>`;
      };
      return [`<b>${esc(say(v, s))}</b> (${names}) allows ${n} of the 5 drawings`, line(cs[0], 0), line(cs[1], 1)];
    },
  });

  // ---------- three groups: tap the spots to put members in each part of the drawing
  function setup(v) {
    const P = [v.p1, v.p2].map(parse).filter(Boolean), C = [v.c1, v.c2].map(parse);
    const valid = [];
    for (let m = 1; m < 128; m++) if ([1, 2, 4].every((b) => holds({ kind: "some", x: b, y: b }, m)) && P.every((s) => holds(s, m))) valid.push(m);
    return { P, C, valid };
  }
  const ok = (P, m) => [1, 2, 4].every((b) => holds({ kind: "some", x: b, y: b }, m)) && P.every((s) => holds(s, m));
  // a conclusion "holds" in a drawing; it follows if it holds in all of them (or, for "possible", in at least one)
  const verdict = (c, valid) => {
    const yes = valid.filter((m) => holds(c, m)).length;
    return { yes, n: valid.length, follows: c.maybe ? yes > 0 : yes === valid.length };
  };
  const S = 38, R = 62, U = { A: [-0.866, -0.5], B: [0.866, -0.5], C: [0, 1] };
  function spot(r, ox, oy) {
    const one = { 1: "A", 2: "B", 4: "C" }[r];
    if (one) return [ox + 1.88 * S * U[one][0], oy + 1.88 * S * U[one][1]];
    if (r === 7) return [ox, oy];
    const away = { 3: "C", 5: "B", 6: "A" }[r];
    return [ox - 0.9 * S * U[away][0], oy - 0.9 * S * U[away][1]];
  }

  APT.sim("l09-test", {
    title: "tap a spot to put members there: can you make the conclusion false?",
    height: 9,
    init(v) {
      const { valid } = setup(v);
      v.m = valid.length ? valid.reduce((a, b) => (b.toString(2).split("1").length > a.toString(2).split("1").length ? b : a)) : 7;
      v.k = 0; v.j0 = 0; v.j1 = 0;
    },
    draw(v, t, W) {
      const { P, C, valid } = setup(v), wide = W >= 560, ox = wide ? 110 : W / 2, oy = 108;
      const never = [1, 2, 3, 4, 5, 6, 7].filter((r) => valid.every((m) => !((m >> (r - 1)) & 1)));
      let out = "";
      const col = { A: ["s-blue", "t-blue"], B: ["s-red", "t-red"], C: ["s-green", "t-green"] };
      for (const X of ["A", "B", "C"]) out += svg.circle(ox + S * U[X][0], oy + S * U[X][1], R, col[X][0]);
      out += svg.text(ox - 30, 22, nameOf(v, "A"), col.A[1] + " t-small", "end") + svg.text(ox + 30, 22, nameOf(v, "B"), col.B[1] + " t-small");
      out += svg.text(ox, oy + S + R + 18, nameOf(v, "C"), col.C[1] + " t-small", "middle");
      for (let r = 1; r <= 7; r++) {
        const [x, y] = spot(r, ox, oy), on = (v.m >> (r - 1)) & 1;
        let inner = svg.circle(x, y, 11, on ? "s-ink" : "s-grey", "f-paper");
        if (on) inner += svg.dot(x, y, 6);
        else if (never.includes(r)) inner += svg.line(x - 5, y - 5, x + 5, y + 5, "s-grey") + svg.line(x - 5, y + 5, x + 5, y - 5, "s-grey");
        out += svg.hit("r" + r, inner);
      }
      if (wide) {
        const x0 = 236;
        P.forEach((s, i) => { out += svg.text(x0, 34 + i * 30, `${i + 1}. ${say(v, s)}  ${mark(holds(s, v.m))}`, "t-ink"); });
        C.forEach((c, i) => { if (c) out += svg.text(x0, 112 + i * 30, `${i ? "II" : "I"}. ${say(v, c)}  ${mark(holds(c, v.m))}`, i ? "t-brown" : "t-orange"); });
        out += svg.text(x0, 190, "in this drawing", "t-grey t-small");
      }
      const labels = [["next", "next drawing"], ...C.map((c, i) => (c ? [`c${i}`, `${c.maybe ? "make" : "break"} ${i ? "II" : "I"}`] : null)).filter(Boolean)];
      const left = wide ? 236 : 10, bw = Math.min(118, (W - left - 10) / labels.length - 8);
      labels.forEach(([id, text], i) => {
        const x = left + i * (bw + 8);
        out += svg.hit(id, svg.rect(x, 248, bw, 30, "s-blue", "f-paper") + svg.text(x + bw / 2, 268, text, "t-blue t-small", "middle"));
      });
      return out;
    },
    work(v) {
      const { P, C, valid } = setup(v), m = v.m;
      const empty = [1, 2, 4].find((b) => !holds({ kind: "some", x: b, y: b }, m));
      const broke = P.findIndex((s) => !holds(s, m));
      const first = empty ? `every circle needs at least one member: put a dot in ${esc(nameOf(v, { 1: "A", 2: "B", 4: "C" }[empty]))}`
        : broke >= 0 ? `this drawing breaks statement ${broke + 1} (${esc(say(v, P[broke]))}): it is not allowed`
        : `${P.length === 1 ? "the statement is" : "both statements are"} true in this drawing: it is one of ${valid.length} allowed drawings`;
      const line = (c, i) => {
        if (!c) return `no conclusion ${i ? "II" : "I"} given`;
        const d = verdict(c, valid), name = i ? "II" : "I", here = ok(P, m) ? `${holds(c, m) ? "true" : "false"} here; ` : "";
        if (c.maybe) return `${name}. ${esc(say(v, c))} ${here}true in ${d.yes} of ${d.n} drawings, so <b>${d.follows ? "it is possible: it follows" : "it is never true: it does not follow"}</b>`;
        return `${name}. ${esc(say(v, c))}: ${here}false in ${d.n - d.yes} of ${d.n} drawings, so <b>${d.follows ? "it follows" : "it does not follow"}</b>`;
      };
      const pair = C[0] && C[1] && !C[0].maybe && !C[1].maybe && !verdict(C[0], valid).follows && !verdict(C[1], valid).follows &&
        valid.length && valid.every((x) => holds(C[0], x) || holds(C[1], x));
      return [first, line(C[0], 0), line(C[1], 1) + (pair ? `. But in every drawing I or II is true: <b>either I or II follows</b>` : "")];
    },
    click(v, id) {
      const { C, valid } = setup(v);
      if (id[0] === "r") { v.m ^= 1 << (Number(id.slice(1)) - 1); return; }
      if (!valid.length) return;
      if (id === "next") { v.k = (v.k + 1) % valid.length; v.m = valid[v.k]; return; }
      const i = Number(id.slice(1)), c = C[i];
      if (!c) return;
      const list = valid.filter((m) => holds(c, m) === c.maybe);
      if (!list.length) return;
      const j = "j" + i;
      v[j] = (v[j] + 1) % list.length;
      v.m = list[v[j]];
    },
  });
})();
