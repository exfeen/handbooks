// Analogy: the one sentence that links a pair, a rule tested on number pairs, letters moved along the alphabet.
(() => {
  const { svg, esc, fmt } = APT;
  const ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const pos = (ch) => ABC.indexOf(ch) + 1;                       // A = 1 ... Z = 26
  const letter = (n) => ABC[(((Math.round(n) - 1) % 26) + 26) % 26];
  const signed = (k) => (k >= 0 ? "+" + k : String(k));

  // ---------- word pairs: name the link in one sentence, then test it on each choice
  const LINKS = {
    tool: {
      pair: "Painter : Brush", say: "A painter works with a brush.",
      tries: [
        ["Writer : Pen", true, "A writer works with a pen. Same sentence, so this is the match."],
        ["Chef : Kitchen", false, "A chef works in a kitchen, not with it: that is a place, not a tool."],
        ["Farmer : Crop", false, "A farmer grows a crop: that is what he makes, not his tool."],
        ["Doctor : Patient", false, "A doctor treats a patient: that is the person served, not a tool."],
      ],
    },
    part: {
      pair: "Petal : Flower", say: "A petal is one part of a flower.",
      tries: [
        ["Water : Glass", false, "Water is held in a glass. It is not a part of the glass."],
        ["Page : Book", true, "A page is one part of a book. Same sentence, so this is the match."],
        ["Leaf : Green", false, "Green is the colour of a leaf, not the whole it belongs to."],
        ["Wheel : Road", false, "A wheel runs on a road. It is a part of a car, not of the road."],
      ],
    },
    cause: {
      pair: "Virus : Illness", say: "A virus causes an illness.",
      tries: [
        ["Doctor : Medicine", false, "A doctor gives medicine. Giving is not causing."],
        ["Rain : Umbrella", false, "Rain makes us use an umbrella, but it does not cause the umbrella."],
        ["Fire : Burn", true, "Fire causes a burn. Same sentence, so this is the match."],
        ["Fever : Thermometer", false, "A thermometer measures a fever. It is not caused by it."],
      ],
    },
    use: {
      pair: "Knife : Cut", say: "A knife is used to cut.",
      tries: [
        ["Chair : Wood", false, "A chair is made from wood. That is its raw material, not its use."],
        ["Bat : Ball", false, "A bat is used with a ball. The ball is a thing, not an action."],
        ["Shoe : Foot", false, "A shoe is worn on the foot. That is where it goes, not what it does."],
        ["Pen : Write", true, "A pen is used to write. Same sentence, so this is the match."],
      ],
    },
    degree: {
      pair: "Warm : Hot", say: "Hot is a stronger degree of warm.",
      tries: [
        ["Big : Small", false, "Small is the opposite of big, not a stronger big."],
        ["Happy : Overjoyed", true, "Overjoyed is a stronger degree of happy. Same sentence, so this is the match."],
        ["Cold : Winter", false, "Winter is a cold season. That is a thing, not a degree."],
        ["Fast : Quick", false, "Quick means the same as fast. It is not a stronger fast."],
      ],
    },
  };

  APT.sim("l04-bridge", {
    title: "say the link in one sentence, then test it on each pair",
    controls: { link: { label: "link", pick: Object.keys(LINKS), v: "tool" } },
    html: true,
    init(v) { v.tried = -1; v.was = v.link; },
    draw(v) {
      if (v.was !== v.link) { v.tried = -1; v.was = v.link; }
      const L = LINKS[v.link];
      const tiles = L.tries.map(([pair, ok], i) => {
        const cls = i === v.tried ? (ok ? "tile on" : "tile bad") : "tile";
        return `<span class="${cls}" data-hit="${i}" role="button" tabindex="0">${esc(pair)}</span>`;
      });
      return `<p>${esc(L.pair)} is like which pair?</p><p>${tiles.join("")}</p>`;
    },
    work(v) {
      const L = LINKS[v.link], t = L.tries[v.tried];
      return [
        `the link, in one sentence: <b>${esc(L.say)}</b>`,
        t ? `${t[1] ? "✓" : "✗"} ${esc(t[2])}` : `tap a pair and say the same sentence with its words. Only one pair keeps the sentence true.`,
      ];
    },
    click(v, id) { v.tried = Number(id); v.was = v.link; },
  });

  // ---------- number pairs: one rule must fit every pair
  const BASE = {
    "n²": (n) => n * n,
    "n³": (n) => n * n * n,
    "n(n+1)": (n) => n * (n + 1),
    "2n": (n) => 2 * n,
  };
  // the rule with the number put in: 3² + 1, 7 × 8
  const worked = (b, add, n) => ({ "n²": `${n}²`, "n³": `${n}³`, "n(n+1)": `${n} × ${n + 1}`, "2n": `2 × ${n}` })[b] +
    (add ? (add > 0 ? " + " + add : " - " + -add) : "");
  const ruleText = (b, add) => b + (add ? (add > 0 ? " + " + add : " - " + -add) : "");
  function pairsOf(v) {
    return String(v.pairs || "3:10,5:?").split(",").map((p) => {
      const [a, b] = p.split(":").map((s) => s.trim());
      return { a: Number(a), b: b === "?" ? null : Number(b) };
    }).filter((p) => isFinite(p.a));
  }

  APT.sim("l04-number", {
    title: "a number analogy is one rule that fits both pairs",
    controls: {
      base: { label: "start from", pick: Object.keys(BASE), v: "n²" },
      add: { label: "then add", min: -3, max: 3, step: 1, v: 1 },
    },
    height: 6,
    draw(v, t, W) {
      const P = pairsOf(v), f = (n) => BASE[v.base](n) + Math.round(v.add);
      const rule = ruleText(v.base, Math.round(v.add));
      const bx = W / 2 - 75;
      let out = svg.rect(bx, 10, 150, 40, "s-ink", "f-yellow") + svg.text(bx + 75, 36, "rule: " + rule, "t-ink", "middle");
      out += svg.arrow(bx - 40, 30, bx - 5, 30, "s-blue") + svg.text(bx - 44, 35, "n", "t-blue", "end");
      out += svg.arrow(bx + 155, 30, bx + 190, 30, "s-red") + svg.text(bx + 194, 35, "out", "t-red");
      P.slice(0, 4).forEach((p, i) => {
        const y = 86 + i * 28, got = f(p.a), nx = Math.max(170, W * 0.5);
        const sum = `${fmt(p.a)} → ${worked(v.base, Math.round(v.add), p.a)} = ${fmt(got)}`;
        let note;
        if (p.b === null) note = svg.text(nx, y, `so ? = ${fmt(got)}`, "t-red t-small");
        else note = svg.text(nx, y, got === p.b ? `✓ wanted ${fmt(p.b)}` : `✗ wanted ${fmt(p.b)}`, got === p.b ? "t-green t-small" : "t-red t-small");
        out += svg.text(20, y, sum, "t-ink t-small") + note;
      });
      return out;
    },
    work(v) {
      const P = pairsOf(v), f = (n) => BASE[v.base](n) + Math.round(v.add);
      const known = P.filter((p) => p.b !== null), fit = known.filter((p) => f(p.a) === p.b).length, ask = P.find((p) => p.b === null);
      return [
        fit === known.length ? `rule ${esc(ruleText(v.base, Math.round(v.add)))} fits every given pair (${fit} of ${known.length})`
          : `rule ${esc(ruleText(v.base, Math.round(v.add)))} fits ${fit} of ${known.length} given pairs: change it until every pair gets a ✓`,
        ask ? (fit === known.length ? `then the missing one is ${fmt(ask.a)} → <b>${fmt(f(ask.a))}</b>` : `only a rule that fits every pair may be used on ${fmt(ask.a)}`) : `a rule that fits only one pair is a guess, not the link`,
      ];
    },
  });

  // ---------- letters: move each letter along the alphabet
  const RULES = ["same", "growing", "alternate", "opposite"];
  function moved(v) {
    const word = String(v.word || "CAT").toUpperCase().replace(/[^A-Z]/g, "") || "CAT", k = Math.round(v.shift);
    return [...word].map((ch, i) => {
      const n = pos(ch);
      let step;
      if (v.rule === "opposite") step = 27 - n - n;
      else if (v.rule === "growing") step = k + i;
      else if (v.rule === "alternate") step = i % 2 ? -k : k;
      else step = k;
      return { ch, n, step, to: letter(n + step), m: pos(letter(n + step)) };
    });
  }
  // where letter number p (1 to 26, can be part way) sits on the strip
  function cell(p, W) {
    const per = W >= 600 ? 26 : 13, cw = (W - 20) / per, i = (((p - 1) % 26) + 26) % 26;
    const row = Math.floor(i / per), col = i - row * per;
    return { x: 10 + cw * (col + 0.5), y: 30 + row * 58, cw };
  }

  APT.sim("l04-letters", {
    title: "letter analogies: number the letters, then move them",
    controls: {
      rule: { label: "each letter", pick: RULES, v: "same" },
      shift: { label: "moves by", min: -6, max: 6, step: 1, v: 1 },
    },
    height: 8,
    play: 3,
    draw(v, t, W) {
      const M = moved(v);
      let out = "";
      for (let n = 1; n <= 26; n++) {
        const c = cell(n, W), from = M.some((x) => x.n === n), to = t >= 1 && M.some((x) => x.m === n);
        if (from) out += svg.circle(c.x, c.y - 5, 11, "s-blue", "f-blue");
        if (to) out += svg.circle(c.x, c.y - 5, 11, "s-red", "f-red");
        out += svg.text(c.x, c.y, ABC[n - 1], "t-ink", "middle") + svg.text(c.x, c.y + 20, String(n), "t-grey t-small", "middle");
      }
      // a dot runs from each letter to where it lands
      if (t > 0 && t < 1) for (const x of M) { const c = cell(x.n + x.step * t, W); out += svg.dot(c.x, c.y - 5, 5, "f-ink"); }
      const y0 = W >= 600 ? 110 : 160, cw = Math.min(70, (W - 20) / M.length);
      M.forEach((x, i) => {
        const cx = 10 + cw * (i + 0.5);
        out += svg.text(cx, y0, x.ch, "t-blue", "middle") + svg.text(cx, y0 + 22, `${x.n} ${signed(x.step)} → ${x.m}`, "t-grey t-small", "middle");
        out += svg.text(cx, y0 + 46, t >= 1 ? x.to : "?", "t-red", "middle");
      });
      return out;
    },
    work(v, t) {
      const M = moved(v), word = M.map((x) => x.ch).join(""), res = M.map((x) => x.to).join("");
      const target = String(v.target || "").toUpperCase();
      const how = v.rule === "opposite" ? `each letter goes to its opposite, 27 minus its number (the slider is not used)`
        : v.rule === "growing" ? `the moves grow by one each time: ${M.map((x) => signed(x.step)).join(", ")}`
        : v.rule === "alternate" ? `the moves swap direction each time: ${M.map((x) => signed(x.step)).join(", ")}`
        : `every letter moves the same: ${signed(Math.round(v.shift))}`;
      return [
        `numbers: ${M.map((x) => `${x.ch} = ${x.n}`).join(", ")}`,
        how,
        t >= 1 ? `${word} becomes <b>${res}</b>` + (target ? (res === target ? `, the same as ${esc(target)} ✓` : `, not ${esc(target)} ✗`) : "")
          : `press play to move the letters`,
      ];
    },
  });
})();
