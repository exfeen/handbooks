// Permutation and Combination: filling places, words with repeated letters, a block that stays
// together, round tables and necklaces, teams with "at least", and handshakes and diagonals.
(() => {
  const { svg, fmt } = APT;
  const fact = (n) => { let p = 1; for (let i = 2; i <= n; i++) p *= i; return p; };
  const P = (n, r) => (r < 0 || r > n ? 0 : fact(n) / fact(n - r));
  const C = (n, r) => (r < 0 || r > n ? 0 : Math.round(P(n, r) / fact(r)));
  const L = (i) => String.fromCharCode(65 + i);
  const int = (x) => Math.round(Number(x));

  APT.sim("q07-slots", {
    title: "fill the places one at a time and multiply the choices",
    controls: {
      n: { label: "things", min: 1, max: 10, step: 1, v: 5 },
      r: { label: "places", min: 1, max: 8, step: 1, v: 3 },
      how: { label: "count", pick: ["arrange", "choose", "repeat"], v: "arrange" },
    },
    height: 5,
    play: 4,
    draw(v, t, W) {
      const n = int(v.n), r = int(v.r), rep = v.how === "repeat", rr = rep ? r : Math.min(r, n);
      const filled = Math.min(rr, Math.floor(t * (rr + 1)));
      // the things to pick from
      const s1 = Math.min(44, (W - 20) / n), r1 = Math.min(14, s1 / 2 - 2), x1 = (W - n * s1) / 2 + s1 / 2;
      let out = "";
      for (let i = 0; i < n; i++) {
        const used = !rep && i < filled;
        out += svg.circle(x1 + i * s1, 24, r1, used ? "s-grey" : "s-ink", used ? "f-grey" : "f-yellow");
        out += svg.text(x1 + i * s1, 29, L(i), used ? "t-grey t-small" : "t-small", "middle");
      }
      // the places, with the choices each one has
      const s2 = Math.min(64, (W - 20) / rr), bw = s2 - 12, x2 = (W - rr * s2) / 2;
      for (let i = 0; i < rr; i++) {
        const x = x2 + i * s2 + 6;
        out += svg.rect(x, 54, bw, 36, i < filled ? "s-blue" : "s-grey", i < filled ? "f-blue" : null);
        if (i < filled) out += svg.text(x + bw / 2, 78, L(rep ? (i * 3) % n : i), "t-blue", "middle");
        out += svg.text(x + bw / 2, 114, String(rep ? n : n - i), "t-orange t-small", "middle");
        if (i) out += svg.text(x - 6, 114, "×", "t-grey t-small", "middle");
      }
      const note = !rep && r > n ? `only ${n} things, so only ${n} places can be filled`
        : v.how === "choose" ? `then ÷ ${rr}!, the orders of each group`
        : rep ? "a thing can be picked again" : "each thing used once";
      out += svg.text(W / 2, 146, note, !rep && r > n ? "t-red t-small" : "t-grey t-small", "middle");
      return out;
    },
    work(v) {
      const n = int(v.n), r = int(v.r), rep = v.how === "repeat", rr = rep ? r : Math.min(r, n);
      const chain = Array.from({ length: rr }, (_, i) => (rep ? n : n - i)).join(" × ");
      if (rep) return [
        `a thing can be used again, so every place has all ${n} choices`,
        `${chain} = ${n}^${r} = <b>${fmt(n ** r)}</b>`,
        `like a lock whose rings each turn through the same digits`,
      ];
      const first = `place 1 has ${n} choices, place 2 has one fewer, and so on: multiply, because each choice goes with each`;
      if (v.how === "arrange") return [first, `${n}P${rr} = ${chain} = <b>${fmt(P(n, rr))}</b>`, `order matters: AB and BA are different, like a captain and a vice-captain`];
      return [first, `${n}C${rr} = ${n}P${rr} ÷ ${rr}! = ${fmt(P(n, rr))} ÷ ${fact(rr)} = <b>${fmt(C(n, rr))}</b>`,
        `order does not matter: each group of ${rr} was counted ${rr}! times, once in each of its orders`];
    },
  });

  // ---------- words from letters
  // the next arrangement in dictionary order, or false after the last one
  function next(a) {
    let i = a.length - 2;
    while (i >= 0 && a[i] >= a[i + 1]) i--;
    if (i < 0) return false;
    let j = a.length - 1;
    while (a[j] <= a[i]) j--;
    [a[i], a[j]] = [a[j], a[i]];
    for (let l = i + 1, r = a.length - 1; l < r; l++, r--) [a[l], a[r]] = [a[r], a[l]];
    return true;
  }
  const SUB = "₀₁₂₃₄₅₆₇₈₉";
  const COLS = ["t-red", "t-blue", "t-green", "t-brown"];

  APT.sim("q07-letters", {
    title: "words from letters: identical letters swap without making a new word",
    controls: {
      word: { label: "word", pick: ["BOOK", "LEVEL", "APPLE", "BANANA", "SUCCESS", "ORANGE"], v: "BANANA" },
      copies: { label: "copies", pick: ["same", "tagged"], v: "same" },
    },
    height: 6,
    draw(v, t, W) {
      const w = String(v.word), n = w.length, tagged = v.copies === "tagged";
      const counts = {};
      for (const c of w) counts[c] = (counts[c] || 0) + 1;
      const reps = Object.keys(counts).filter((c) => counts[c] > 1);
      const cls = (c) => (counts[c] > 1 ? COLS[reps.indexOf(c) % COLS.length] : "t-ink");
      const seen = {}, tag = [...w].map((c) => (counts[c] > 1 ? (seen[c] = (seen[c] || 0) + 1) : 0));
      const s = Math.min(40, (W - 20) / n), x0 = (W - n * s) / 2 + s / 2;
      let out = "";
      [...w].forEach((c, i) => {
        out += svg.rect(x0 + i * s - 13, 8, 26, 30, "s-grey", "f-paper") + svg.text(x0 + i * s, 30, c, cls(c), "middle");
        if (tagged && tag[i]) out += svg.text(x0 + i * s + 9, 44, String(tag[i]), cls(c) + " t-small", "middle");
      });
      // the first few arrangements in dictionary order
      // tagged: every copy is its own thing, so arrange the ranks 0..n-1 of the letters in order
      const order = [...w].map((_, i) => i).sort((p, q) => (w[p] < w[q] ? -1 : w[p] > w[q] ? 1 : tag[p] - tag[q]));
      const label = tagged ? (k) => w[order[k]] + (tag[order[k]] ? SUB[tag[order[k]]] : "") : (c) => c;
      const a = tagged ? order.map((_, k) => k) : [...w].sort();
      const cw = n * (tagged ? 17 : 12) + 18, cols = Math.max(1, Math.floor((W - 20) / cw)), max = cols * 4;
      const list = [];
      do list.push(a.map(label).join("")); while (list.length < max && next(a));
      list.forEach((s2, k) => out += svg.text(10 + (k % cols) * cw, 76 + Math.floor(k / cols) * 26, s2, "t-small"));
      const total = tagged ? fact(n) : fact(n) / reps.reduce((p, c) => p * fact(counts[c]), 1);
      out += svg.text(10, 184, `the first ${list.length} of ${fmt(total)}, in dictionary order`, "t-grey t-small");
      return out;
    },
    work(v) {
      const w = String(v.word), n = w.length, counts = {};
      for (const c of w) counts[c] = (counts[c] || 0) + 1;
      const reps = Object.keys(counts).filter((c) => counts[c] > 1);
      const den = reps.reduce((p, c) => p * fact(counts[c]), 1);
      if (v.copies === "tagged") return [
        `with each copy tagged, all ${n} letters are different: ${n}! = <b>${fmt(fact(n))}</b>`,
        reps.length ? `take the tags off and the copies can swap places unseen: every word shows up ${reps.map((c) => counts[c] + "!").join(" × ")} = ${den} times` : `no letter repeats, so taking the tags off changes nothing`,
      ];
      return [
        `${n} letters: ${n}! = ${fmt(fact(n))} if every letter were different`,
        reps.length ? `${reps.map((c) => `${c} is there ${counts[c]} times`).join(", ")}: ${n}! ÷ (${reps.map((c) => counts[c] + "!").join(" × ")}) = ${fmt(fact(n))} ÷ ${den} = <b>${fmt(fact(n) / den)}</b>`
          : `no letter repeats, so there is nothing to divide by: <b>${fmt(fact(n))}</b>`,
      ];
    },
  });

  // ---------- some people must stay together
  APT.sim("q07-block", {
    title: "together: tie them into one block, then count",
    controls: {
      n: { label: "people", min: 3, max: 8, step: 1, v: 6 },
      k: { label: "together", min: 2, max: 5, step: 1, v: 3 },
    },
    height: 4,
    play: 6,
    draw(v, t, W) {
      const n = int(v.n), k = Math.min(int(v.k), n), units = n - k + 1;
      const step = Math.min(t * units, units - 1e-9), at = Math.floor(step);   // where the block sits now
      const s = Math.min(56, (W - 20) / n), x0 = (W - n * s) / 2;
      const inside = Array.from({ length: k }, (_, i) => i);
      // inside the block the order changes too: turn it once for each move
      for (let m = 0; m < at % k; m++) inside.push(inside.shift());
      let out = "", other = k;
      for (let p = 0; p < n; p++) {
        const x = x0 + p * s + s / 2, inBlock = p >= at && p < at + k;
        const who = inBlock ? inside[p - at] : other++;
        out += svg.circle(x, 56, Math.min(16, s / 2 - 3), inBlock ? "s-red" : "s-ink", inBlock ? "f-red" : "f-paper");
        out += svg.text(x, 61, L(who), inBlock ? "t-red t-small" : "t-small", "middle");
      }
      out += svg.rect(x0 + at * s + 2, 32, k * s - 4, 48, "s-red");
      out += svg.text(W / 2, 20, `block in place ${at + 1} of ${units}`, "t-grey t-small", "middle");
      out += svg.text(W / 2, 108, `${units} units in a row: the block and ${n - k} others`, "t-grey t-small", "middle");
      return out;
    },
    work(v) {
      const n = int(v.n), k = Math.min(int(v.k), n), units = n - k + 1, tog = fact(units) * fact(k);
      return [
        `tie the ${k} together and count the block as one: ${n} - ${k} + 1 = ${units} units, which line up in ${units}! = ${fmt(fact(units))} ways`,
        `inside the block the ${k} can stand in ${k}! = ${fact(k)} orders, so together: ${fmt(fact(units))} × ${fact(k)} = <b>${fmt(tog)}</b>`,
        `not all ${k} together: everything minus that, ${n}! - ${fmt(tog)} = ${fmt(fact(n) - tog)}`,
      ];
    },
  });

  // ---------- round tables and necklaces
  APT.sim("q07-circle", {
    title: "in a circle, turning everyone round gives the same seating",
    controls: {
      n: { label: "people", min: 3, max: 8, step: 1, v: 5 },
      kind: { label: "round a", pick: ["table", "necklace"], v: "table" },
    },
    height: 6,
    play: 6,
    draw(v, t, W) {
      const n = int(v.n), neck = v.kind === "necklace", wide = W >= 440;
      const cx = wide ? 120 : W / 2, cy = 96, R = 64;
      // a table turns once; a necklace turns, then flips over
      const turn = neck ? Math.min(1, t * 2) * 360 : t * 360, flip = neck ? Math.cos(Math.PI * Math.max(0, t * 2 - 1)) : 1;
      let out = neck ? svg.circle(cx, cy, R, "s-grey") : svg.circle(cx, cy, R - 26, "s-brown", "f-paper");
      for (let i = 0; i < n; i++) {
        const a = ((360 * i) / n + turn) * Math.PI / 180, x = cx + R * Math.sin(a) * flip, y = cy - R * Math.cos(a);
        out += svg.g(svg.circle(0, 0, 14, "s-ink", neck ? "f-blue" : "f-yellow") + svg.text(0, 5, L(i), "t-small", "middle"), x, y);
      }
      if (wide) {
        const x = 240;
        out += svg.text(x, 44, `in a row: ${n}! = ${fmt(fact(n))}`, "t-small");
        out += svg.text(x, 76, `turns: ÷ ${n}, so (${n}-1)! = ${fmt(fact(n - 1))}`, "t-small");
        out += svg.text(x, 108, neck ? `flips: ÷ 2, so ${fmt(fact(n - 1) / 2)}` : "a table cannot flip over", neck ? "t-small" : "t-grey t-small");
        out += svg.text(x, 140, `${L(0)} keeps the same neighbours all the way round`, "t-grey t-small");
      }
      return out;
    },
    work(v) {
      const n = int(v.n), neck = v.kind === "necklace";
      return [
        `in a row: ${n}! = ${fmt(fact(n))} orders`,
        `round a circle, moving everyone one place on changes nothing, so each seating was counted ${n} times: ${n}! ÷ ${n} = (${n}-1)! = ` + (neck ? fmt(fact(n - 1)) : `<b>${fmt(fact(n - 1))}</b>`),
        neck ? `a necklace can also be turned over, so clockwise and anticlockwise are the same: ${fmt(fact(n - 1))} ÷ 2 = <b>${fmt(fact(n - 1) / 2)}</b>`
          : `a table cannot be turned over: A, B, C clockwise and A, C, B clockwise are different seatings`,
      ];
    },
  });

  // ---------- teams with at least (or at most) some women
  const allowed = (v, w) => (v.rule === "at-most" ? w <= int(v.k) : w >= int(v.k));
  APT.sim("q07-team", {
    title: "at least, at most: add up the cases that are allowed",
    controls: {
      men: { label: "men", min: 1, max: 10, step: 1, v: 6 },
      women: { label: "women", min: 1, max: 10, step: 1, v: 4 },
      size: { label: "team of", min: 1, max: 6, step: 1, v: 5 },
      rule: { label: "rule", pick: ["at-least", "at-most"], v: "at-least" },
      k: { label: "women", min: 0, max: 6, step: 1, v: 2 },
    },
    height: 7,
    draw(v, t, W) {
      const M = int(v.men), F = int(v.women), S = int(v.size), wide = W >= 520;
      const rows = Array.from({ length: S + 1 }, (_, w) => ({ w, ways: C(F, w) * C(M, S - w) }));
      const most = Math.max(1, ...rows.map((r) => r.ways)), bx = wide ? 250 : 96, k = (W - bx - 60) / most;
      let out = svg.text(8, 18, "women + men", "t-grey t-small") + svg.text(bx, 18, "ways", "t-grey t-small");
      if (wide) out += svg.text(110, 18, "choose women × men", "t-grey t-small");
      for (const { w, ways } of rows) {
        const y = 44 + w * 26, ok = allowed(v, w) && ways > 0, tc = ok ? "t-small" : "t-grey t-small";
        out += svg.text(8, y, `${w} + ${S - w}`, tc);
        if (wide) out += svg.text(110, y, `${F}C${w} × ${M}C${S - w} = ${C(F, w)} × ${C(M, S - w)}`, tc);
        if (ways) out += svg.rect(bx, y - 13, Math.max(2, ways * k), 16, ok ? "s-green" : "s-grey", ok ? "f-green" : "f-grey");
        out += svg.text(bx + ways * k + 8, y, fmt(ways), ok ? "t-green t-small" : "t-grey t-small");
      }
      return out;
    },
    work(v) {
      const M = int(v.men), F = int(v.women), S = int(v.size), K = int(v.k), rule = v.rule === "at-most" ? "at most" : "at least";
      const ok = Array.from({ length: S + 1 }, (_, w) => w).filter((w) => allowed(v, w) && C(F, w) * C(M, S - w) > 0);
      const total = ok.reduce((s, w) => s + C(F, w) * C(M, S - w), 0), all = C(M + F, S);
      return [
        ok.length ? `${rule} ${K} ${K === 1 ? "woman" : "women"}: add the cases with ${ok.join(", ")} women: ${ok.map((w) => fmt(C(F, w) * C(M, S - w))).join(" + ")} = <b>${fmt(total)}</b>`
          : `no team of ${S} from these people fits "${rule} ${K} ${K === 1 ? "woman" : "women"}": <b>0</b> ways`,
        `the other way round: all teams ${M + F}C${S} = ${fmt(all)}, take away the ${fmt(all - total)} that break the rule, and ${fmt(total)} are left`,
      ];
    },
  });

  // ---------- handshakes and diagonals
  APT.sim("q07-shake", {
    title: "every pair once: handshakes, lines and diagonals",
    controls: {
      n: { label: "people or corners", min: 3, max: 14, step: 1, v: 6 },
      show: { label: "count", pick: ["handshakes", "diagonals"], v: "handshakes" },
    },
    height: 6,
    play: 5,
    draw(v, t, W) {
      const n = int(v.n), diag = v.show === "diagonals", cx = W / 2, cy = 100, R = Math.min(80, W / 2 - 30);
      const pt = (i) => [cx + R * Math.sin((2 * Math.PI * i) / n), cy - R * Math.cos((2 * Math.PI * i) / n)];
      const pairs = [];
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
        const side = j === i + 1 || (i === 0 && j === n - 1);
        if (!diag || !side) pairs.push([i, j]);
      }
      let out = "";
      if (diag) for (let i = 0; i < n; i++) out += svg.line(...pt(i), ...pt((i + 1) % n), "s-grey");
      const shown = Math.floor(t * pairs.length + 1e-9);
      pairs.slice(0, shown).forEach(([i, j]) => out += svg.line(...pt(i), ...pt(j), diag ? "s-red" : "s-blue"));
      for (let i = 0; i < n; i++) out += svg.dot(...pt(i), 4.5);
      out += svg.text(8, 20, `${shown} of ${pairs.length}`, "t-grey t-small");
      return out;
    },
    work(v) {
      const n = int(v.n);
      if (v.show === "diagonals") return [
        `any 2 corners make a line: ${n}C2 = ${C(n, 2)} lines, and ${n} of them are the sides`,
        `diagonals = ${C(n, 2)} - ${n} = <b>${C(n, 2) - n}</b>, the same as n(n - 3)/2 = ${n} × ${n - 3} / 2`,
      ];
      return [
        `each of the ${n} shakes ${n - 1} hands: ${n} × ${n - 1} = ${n * (n - 1)}, but that counts every handshake twice, once from each end`,
        `${n} × ${n - 1} ÷ 2 = ${n}C2 = <b>${C(n, 2)}</b>`,
      ];
    },
  });
})();
