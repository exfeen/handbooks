// Probability: many random trials settling on the probability, the 36 outcomes of two dice,
// the 52 cards of a pack, and a tree for drawing two balls from a bag.
(() => {
  const { svg, fmt, gcd } = APT;
  const int = (x) => Math.round(Number(x));
  // a fraction cut down: 6/36 -> "1/6"
  const frac = (a, b) => { const g = gcd(a, b) || 1; return b / g === 1 ? String(a / g) : `${a / g}/${b / g}`; };
  // "6/36 = 1/6", or just "11/36" when it does not cut down
  const cut = (a, b, bold) => { const r = frac(a, b), w = bold ? `<b>${r}</b>` : r; return r === `${a}/${b}` ? w : `${a}/${b} = ${w}`; };
  // the same random numbers every time for the same seed
  function rng(seed) {
    let s = (seed * 2654435761) >>> 0;
    return () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let x = Math.imul(s ^ (s >>> 15), 1 | s);
      x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    };
  }

  const EVENTS = {
    head: { p: [1, 2], say: "a coin lands heads", one: (r) => r() < 0.5 },
    six: { p: [1, 6], say: "a die shows 6", one: (r) => Math.floor(r() * 6) === 5 },
    sum7: { p: [6, 36], say: "two dice add up to 7", one: (r) => Math.floor(r() * 6) + Math.floor(r() * 6) + 2 === 7 },
    heart: { p: [13, 52], say: "a card from a full pack is a heart", one: (r) => Math.floor(r() * 52) < 13 },
    "red-ball": { p: [3, 8], say: "a ball from 3 red and 5 blue is red", one: (r) => Math.floor(r() * 8) < 3 },
  };

  APT.sim("q08-trials", {
    title: "run it many times: the share of hits settles near the probability",
    controls: {
      event: { label: "test", pick: Object.keys(EVENTS), v: "six" },
      n: { label: "trials", min: 10, max: 2000, step: 10, v: 600 },
    },
    height: 6,
    play: 8,
    init(v) { v.seed = v.seed || 1; },
    draw(v, t, W) {
      const e = EVENTS[v.event], n = int(v.n), done = Math.round(t * n), p = e.p[0] / e.p[1], r = rng(v.seed + n);
      const x0 = 44, x1 = W - 14, y0 = 46, y1 = 150, X = (i) => x0 + (i / n) * (x1 - x0), Y = (s) => y1 - s * (y1 - y0);
      let out = svg.line(x0, y1, x1, y1, "s-grey") + svg.line(x0, y0, x0, y1, "s-grey");
      out += svg.text(x0 - 6, Y(1) + 5, "1", "t-grey t-small", "end") + svg.text(x0 - 6, Y(0) + 5, "0", "t-grey t-small", "end");
      out += svg.dashed(x0, Y(p), x1, Y(p), "s-red") + svg.text(x0 - 6, Y(p) + 5, frac(...e.p), "t-red t-small", "end");
      let hits = 0;
      const pts = [], every = Math.max(1, Math.floor(n / 150));
      for (let i = 1; i <= done; i++) {
        if (e.one(r)) hits++;
        if (i % every === 0 || i === done) pts.push([X(i), Y(hits / i)]);
      }
      if (pts.length > 1) out += svg.path(pts, "s-blue");
      out += svg.text(x0, 184, done ? `${done} trials, ${hits} hits, share ${fmt(hits / done, 3)}` : "press play to run the trials", "t-blue t-small");
      out += svg.hit("again", svg.rect(W - 96, 8, 84, 26, "s-ink", "f-yellow") + svg.text(W - 54, 26, "new run", "t-small", "middle"));
      out += svg.text(x1, 168, `${n} trials`, "t-grey t-small", "end");
      return out;
    },
    work(v, t) {
      const e = EVENTS[v.event], n = int(v.n), done = Math.round(t * n), r = rng(v.seed + n);
      let hits = 0;
      for (let i = 0; i < done; i++) if (e.one(r)) hits++;
      return [
        `${e.say}: favourable ÷ total = ${cut(...e.p, true)}, about ${fmt(e.p[0] / e.p[1], 3)}`,
        done ? `after ${done} trials: ${hits} hits, a share of ${hits}/${done} = ${fmt(hits / done, 3)}` : `no trials yet`,
        `the share jumps about at first, then settles near ${fmt(e.p[0] / e.p[1], 3)}: that long-run share is what a probability means`,
      ];
    },
    click(v, id) { if (id === "again") v.seed = (v.seed || 1) + 1; },
  });

  // ---------- two dice: the 36 outcomes
  const DICE = {
    sum: { ok: (a, b, s) => a + b === s, say: (s) => `the sum is ${s}` },
    "sum-or-more": { ok: (a, b, s) => a + b >= s, say: (s) => `the sum is ${s} or more` },
    double: { ok: (a, b) => a === b, say: () => "both dice show the same number" },
    "has-a-6": { ok: (a, b) => a === 6 || b === 6, say: () => "at least one die shows 6" },
    "both-odd": { ok: (a, b) => a % 2 === 1 && b % 2 === 1, say: () => "both dice are odd (so the product is odd)" },
    "first-bigger": { ok: (a, b) => a > b, say: () => "the first die is bigger than the second" },
  };
  APT.sim("q08-dice", {
    title: "two dice: 36 outcomes, each as likely as any other",
    controls: {
      event: { label: "event", pick: Object.keys(DICE), v: "sum" },
      s: { label: "sum", min: 2, max: 12, step: 1, v: 7 },
    },
    height: 6,
    draw(v, t, W) {
      const d = DICE[v.event], s = int(v.s), wide = W >= 520;
      const cw = Math.min(44, ((wide ? 300 : W) - 50) / 6), ch = 25, x0 = 40, y0 = 30;
      let out = svg.text(x0 + 3 * cw, 16, "first die →", "t-blue t-small", "middle") + svg.text(2, y0 - 8, "second", "t-red t-small");
      let k = 0;
      for (let b = 1; b <= 6; b++) {
        out += svg.text(x0 - 6, y0 + (b - 0.5) * ch + 5, String(b), "t-red t-small", "end");
        for (let a = 1; a <= 6; a++) {
          const ok = d.ok(a, b, s), x = x0 + (a - 1) * cw, y = y0 + (b - 1) * ch;
          if (ok) k++;
          out += svg.rect(x + 1, y + 1, cw - 2, ch - 2, ok ? "s-orange" : "s-grey", ok ? "f-yellow" : null);
          out += svg.text(x + cw / 2, y + ch / 2 + 5, `${a},${b}`, ok ? "t-small" : "t-grey t-small", "middle");
        }
      }
      if (wide) {
        out += svg.text(370, 60, d.say(s), "t-small");
        out += svg.text(370, 92, `favourable: ${k}`, "t-orange t-small") + svg.text(370, 124, "total: 36", "t-small");
        out += svg.text(370, 156, `P = ${cut(k, 36)}`, "t-big");
      }
      return out;
    },
    work(v) {
      const d = DICE[v.event], s = int(v.s);
      let k = 0;
      for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (d.ok(a, b, s)) k++;
      return [
        `each die has 6 faces, so two dice give 6 × 6 = 36 outcomes; (2,5) and (5,2) are different outcomes`,
        `${d.say(s)}: ${k} of the 36, so P = ${cut(k, 36, true)}, and P(not) = ${cut(36 - k, 36)}`,
      ];
    },
  });

  // ---------- a pack of 52 cards
  const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
  const SUITS = [["♠", "spades", false], ["♥", "hearts", true], ["♦", "diamonds", true], ["♣", "clubs", false]];
  const CARDS = {
    heart: { a: (r, s) => s === 1, say: "a heart", how: "13 hearts" },
    red: { a: (r, s) => SUITS[s][2], say: "a red card", how: "13 hearts + 13 diamonds = 26" },
    king: { a: (r) => r === 12, say: "a king", how: "one king in each suit: 4" },
    ace: { a: (r) => r === 0, say: "an ace", how: "one ace in each suit: 4" },
    face: { a: (r) => r >= 10, say: "a face card (J, Q or K)", how: "3 in each suit: 3 × 4 = 12" },
    "king-or-heart": { a: (r, s) => s === 1, b: (r) => r === 12, say: "a king or a heart", how: "13 hearts + 4 kings - 1 king of hearts counted twice = 16" },
    "red-king": { a: (r, s) => r === 12 && SUITS[s][2], say: "a red king", how: "king of hearts and king of diamonds: 2" },
  };
  APT.sim("q08-cards", {
    title: "a pack of 52 cards: 4 suits of 13",
    controls: { event: { label: "draw", pick: Object.keys(CARDS), v: "king-or-heart" } },
    height: 6,
    draw(v, t, W) {
      const e = CARDS[v.event], x0 = 30, cw = (W - x0 - 8) / 13, ch = 30, y0 = 34;
      let out = "", k = 0;
      RANKS.forEach((r, i) => out += svg.text(x0 + (i + 0.5) * cw, y0 - 8, r, "t-grey t-small", "middle"));
      SUITS.forEach(([sym, , red], s) => {
        const y = y0 + s * ch;
        out += svg.text(14, y + 20, sym, red ? "t-red" : "t-ink", "middle");
        RANKS.forEach((r, i) => {
          const inA = e.a(i, s), inB = e.b ? e.b(i, s) : false, on = inA || inB;
          if (on) k++;
          const fill = inA && inB ? "f-orange" : inA ? "f-yellow" : inB ? "f-blue" : null;
          out += svg.rect(x0 + i * cw + 1, y + 2, cw - 2, ch - 4, on ? "s-ink" : "s-grey", fill);
          if (cw >= 26 || on) out += svg.text(x0 + (i + 0.5) * cw, y + 20, cw >= 26 ? r + sym : sym, red ? "t-red t-small" : "t-small", "middle");
        });
      });
      out += svg.text(x0, y0 + 4 * ch + 24, `${k} of the 52 cards` + (e.b ? ", orange counted once" : ""), "t-small");
      return out;
    },
    work(v) {
      const e = CARDS[v.event];
      let k = 0;
      for (let s = 0; s < 4; s++) for (let i = 0; i < 13; i++) if (e.a(i, s) || (e.b && e.b(i, s))) k++;
      return [
        `a pack has 4 suits of 13 cards: spades ♠ and clubs ♣ are black, hearts ♥ and diamonds ♦ are red; each suit runs A, 2 to 10, J, Q, K`,
        `${e.say}: ${e.how}, so P = ${cut(k, 52, true)}`,
      ];
    },
  });

  // ---------- two balls from a bag: a tree
  APT.sim("q08-bag", {
    title: "two balls from a bag: multiply along a branch, add the branches",
    controls: {
      red: { label: "red", min: 1, max: 8, step: 1, v: 3 },
      blue: { label: "blue", min: 1, max: 8, step: 1, v: 5 },
      how: { label: "first ball", pick: ["put-back", "keep-out"], v: "keep-out" },
    },
    height: 7,
    draw(v, t, W) {
      const R = int(v.red), B = int(v.blue), N = R + B, back = v.how === "put-back", M = back ? N : N - 1;
      const x0 = 14, x1 = W * 0.3, x2 = W * 0.62, ys = [28, 84, 140, 196], yR = 56, yB = 168, y0 = 112;
      const second = { R: back ? [R, B] : [R - 1, B], B: back ? [R, B] : [R, B - 1] };
      let out = svg.dot(x0, y0, 4);
      const branch = (xa, ya, xb, yb, label, cls) => svg.line(xa, ya, xb, yb, cls) + svg.text((xa + xb) / 2, (ya + yb) / 2 + (yb < ya ? -6 : 16), label, "t-small", "middle");
      out += branch(x0, y0, x1, yR, `${R}/${N}`, "s-red") + branch(x0, y0, x1, yB, `${B}/${N}`, "s-blue");
      out += svg.circle(x1, yR, 9, "s-red", "f-red") + svg.circle(x1, yB, 9, "s-blue", "f-blue");
      [["R", yR], ["B", yB]].forEach(([first, y], f) => {
        const [r2, b2] = second[first];
        out += branch(x1 + 9, y, x2, ys[2 * f], `${r2}/${M}`, "s-red") + branch(x1 + 9, y, x2, ys[2 * f + 1], `${b2}/${M}`, "s-blue");
        const p1 = first === "R" ? R : B;
        [[r2, "R"], [b2, "B"]].forEach(([c, s2], j) => {
          const y2 = ys[2 * f + j];
          out += svg.circle(x2, y2, 8, s2 === "R" ? "s-red" : "s-blue", s2 === "R" ? "f-red" : "f-blue");
          out += svg.text(x2 + 16, y2 + 5, `${first}${s2}: ${frac(p1 * c, N * M)}`, first + s2 === "RR" ? "t-red t-small" : "t-small");
        });
      });
      return out;
    },
    work(v) {
      const R = int(v.red), B = int(v.blue), N = R + B, back = v.how === "put-back", M = back ? N : N - 1;
      const rr = R * (back ? R : R - 1), mix = 2 * R * B;
      return [
        `first ball: ${R} red of ${N}, so P(red) = ${R}/${N}`,
        back ? `it goes back, so the second draw sees the same bag: P(red) is ${R}/${N} again` : `it stays out: if it was red, ${R - 1} red are left of ${N - 1}`,
        `both red = ${R}/${N} × ${back ? R : R - 1}/${M} = <b>${frac(rr, N * M)}</b>; one of each = RB + BR = ${frac(mix, N * M)}`,
      ];
    },
  });
})();
