// Blood Relations: a family tree to tap through, and sentences (photo and coded) drawn one fact at a time.
(() => {
  const { svg, esc } = APT;

  // ---------- drawing people: a square is a man, a circle a woman, a dashed box an unknown gender
  function person(x, y, g, label, tone) {
    const s = tone === "a" ? "s-blue" : tone === "b" ? "s-red" : "s-ink";
    const fill = tone === "a" ? "f-blue" : tone === "b" ? "f-yellow" : "f-paper";
    let out;
    if (g === "M") out = svg.rect(x - 13, y - 13, 26, 26, s, fill);
    else if (g === "F") out = svg.circle(x, y, 14, s, fill);
    else out = `<rect class="f-paper" x="${x - 13}" y="${y - 13}" width="26" height="26"/>` + svg.dashed(x - 13, y - 13, x + 13, y - 13, s) +
      svg.dashed(x + 13, y - 13, x + 13, y + 13, s) + svg.dashed(x + 13, y + 13, x - 13, y + 13, s) + svg.dashed(x - 13, y + 13, x - 13, y - 13, s) +
      svg.text(x, y + 5, "?", "t-grey t-small", "middle");
    const t = tone === "a" ? "t-blue" : tone === "b" ? "t-red" : "t-ink";
    return out + svg.text(x, y + 32, label, t + " t-small", "middle");
  }
  const married = (x1, x2, y) => svg.line(x1 + 15, y - 3, x2 - 15, y - 3, "s-ink") + svg.line(x1 + 15, y + 3, x2 - 15, y + 3, "s-ink");
  // a parent (or a couple's middle, at symbol height) down to a child
  function down(x1, y1, x2, y2, fromCouple) {
    const top = fromCouple ? y1 + 3 : y1 + 38, mid = (top + y2 - 14) / 2;
    return svg.path([[x1, top], [x1, mid], [x2, mid], [x2, y2 - 14]], "s-ink");
  }
  const siblings = (x1, x2, y) => svg.path([[x1, y - 14], [x1, y - 24], [x2, y - 24], [x2, y - 14]], "s-green");

  // ---------- the family to tap through
  const FAM = {
    Ravi: { g: "M", col: 1, row: 0, parents: [] },
    Meera: { g: "F", col: 2, row: 0, parents: [] },
    Priya: { g: "F", col: 0, row: 1, parents: [] },
    Arun: { g: "M", col: 1, row: 1, parents: ["Ravi", "Meera"] },
    Sita: { g: "F", col: 2, row: 1, parents: ["Ravi", "Meera"] },
    Kiran: { g: "M", col: 3, row: 1, parents: [] },
    Dev: { g: "M", col: 0, row: 2, parents: ["Arun", "Priya"] },
    Asha: { g: "F", col: 1, row: 2, parents: ["Arun", "Priya"] },
    Neel: { g: "M", col: 2.5, row: 2, parents: ["Sita", "Kiran"] },
  };
  const COUPLES = [["Ravi", "Meera"], ["Priya", "Arun"], ["Sita", "Kiran"]];
  const spouse = (p) => { const c = COUPLES.find((c) => c.includes(p)); return c ? c[0] === p ? c[1] : c[0] : ""; };
  const children = (p) => Object.keys(FAM).filter((k) => FAM[k].parents.includes(p));
  const sibs = (p) => FAM[p].parents.length ? Object.keys(FAM).filter((k) => k !== p && FAM[k].parents[0] === FAM[p].parents[0]) : [];
  const WORD = { parent: ["father", "mother"], child: ["son", "daughter"], spouse: ["husband", "wife"], sibling: ["brother", "sister"] };
  const say = (rel, p) => WORD[rel][FAM[p].g === "M" ? 0 : 1];
  function route(a, b) {
    const seen = { [a]: null }, queue = [a];
    while (queue.length) {
      const p = queue.shift();
      if (p === b) break;
      const next = [...FAM[p].parents.map((q) => ["parent", q]), ...sibs(p).map((q) => ["sibling", q]),
        ...(spouse(p) ? [["spouse", spouse(p)]] : []), ...children(p).map((q) => ["child", q])];
      for (const [rel, q] of next) if (!(q in seen)) { seen[q] = { from: p, rel }; queue.push(q); }
    }
    const steps = [];
    for (let p = b; seen[p]; p = seen[p].from) steps.unshift({ rel: seen[p].rel, to: p });
    return steps;
  }
  function name(steps, b) {
    const key = steps.map((s) => s.rel).join(" "), m = FAM[b].g === "M", side = steps.length && FAM[steps[0].to].g === "M" ? "paternal" : "maternal";
    const table = {
      parent: m ? "father" : "mother", child: m ? "son" : "daughter", spouse: m ? "husband" : "wife", sibling: m ? "brother" : "sister",
      "parent parent": `${side} ${m ? "grandfather" : "grandmother"}`, "child child": m ? "grandson" : "granddaughter",
      "parent sibling": `${side} ${m ? "uncle" : "aunt"}`, "parent sibling spouse": `${m ? "uncle" : "aunt"} (by marriage)`,
      "sibling child": m ? "nephew" : "niece", "spouse sibling child": m ? "nephew" : "niece", "parent sibling child": "cousin",
      "spouse parent": m ? "father-in-law" : "mother-in-law", "child spouse": m ? "son-in-law" : "daughter-in-law",
      "spouse sibling": m ? "brother-in-law" : "sister-in-law", "sibling spouse": m ? "brother-in-law" : "sister-in-law",
    };
    return table[key] || "";
  }

  APT.sim("l03-tree", {
    title: "tap one person, then another: what is the second to the first?",
    height: 7,
    init(v) {
      if (!(v.a in FAM)) v.a = "";
      if (!(v.b in FAM)) v.b = "";
    },
    draw(v, t, W) {
      const X = (c) => 12 + ((W - 24) * (c + 0.5)) / 4, Y = (r) => 30 + r * 78;
      let out = "";
      for (const [p, q] of COUPLES) {
        const x1 = X(FAM[p].col), x2 = X(FAM[q].col), y = Y(FAM[p].row);
        out += married(x1, x2, y);
        const kids = children(p);
        if (kids.length) {
          const mx = (x1 + x2) / 2, bar = y + 50;
          out += svg.line(mx, y + 3, mx, bar, "s-ink");
          const xs = kids.map((k) => X(FAM[k].col));
          if (xs.length > 1) out += svg.line(Math.min(...xs), bar, Math.max(...xs), bar, "s-ink");
          for (const x of xs) out += svg.line(x, bar, x, Y(FAM[p].row + 1) - 14, "s-ink");
          if (xs.length === 1 && xs[0] !== mx) out += svg.line(mx, bar, xs[0], bar, "s-ink");
        }
      }
      // the chain from the first person to the second
      if (v.a && v.b) {
        const pts = [v.a, ...route(v.a, v.b).map((s) => s.to)].map((p) => [X(FAM[p].col), Y(FAM[p].row)]);
        for (let i = 1; i < pts.length; i++) out += svg.dashed(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], "s-red");
      }
      for (const [p, f] of Object.entries(FAM)) {
        out += svg.hit(p, person(X(f.col), Y(f.row), f.g, p, p === v.a ? "a" : p === v.b ? "b" : ""));
      }
      return out;
    },
    work(v) {
      if (!v.a) return ["tap a person to start from", "then tap a second person to see what they are to the first"];
      if (!v.b) return [`starting from <b>${esc(v.a)}</b>: now tap a second person`, `the working will walk from ${esc(v.a)} to them one family step at a time`];
      if (v.a === v.b) return ["tap two different people", "a person is not their own relative"];
      const steps = route(v.a, v.b), chain = steps.map((s, i) => say(s.rel, s.to) + (i < steps.length - 1 ? "'s" : "")).join(" ");
      const word = name(steps, v.b);
      return [
        `walk from ${esc(v.a)}: ${esc(v.b)} is ${esc(v.a)}'s ${chain}`,
        word ? `so ${esc(v.b)} is ${esc(v.a)}'s <b>${word}</b>` : `there is no one family word for this: say it as the chain`,
      ];
    },
    click(v, id) {
      if (!v.a || v.b) { v.a = id; v.b = ""; } else if (id !== v.a) v.b = id;
    },
  });

  // ---------- a sentence drawn one fact at a time
  // people: id -> [column, row, gender, label, the step from which the gender is known]
  // each step adds people and solid lines (kept), or dashed hints (shown in that step only)
  function family(c, k, W) {
    const X = (col) => 12 + ((W - 24) * (col + 0.5)) / c.cols, Y = (r) => 30 + r * 76;
    const shown = new Set(), solid = [];
    let hints = [];
    for (let i = 0; i <= k; i++) {
      for (const p of c.steps[i].add) shown.add(p);
      solid.push(...c.steps[i].lines.filter((l) => l[0] !== "d"));
      hints = c.steps[i].lines.filter((l) => l[0] === "d");
    }
    const P = (id) => c.people[id], at = (id) => [X(P(id)[0]), Y(P(id)[1])];
    let out = "";
    for (const [kind, a, b, label] of [...solid, ...hints]) {
      const [x1, y1] = at(a), [x2, y2] = at(b);
      if (kind === "m") out += married(Math.min(x1, x2), Math.max(x1, x2), y1);
      else if (kind === "c") out += down(x1, y1, x2, y2, false);
      else if (kind === "s") out += siblings(x1, x2, y1);
      else {
        out += svg.dashed(x1, y1, x2, y2, "s-orange");
        out += svg.text(x1 + (x2 - x1) * 0.62 + 8, y1 + (y2 - y1) * 0.62 + 4, label, "t-orange t-small");
      }
    }
    for (const id of shown) {
      const [col, row, g, label, from = 0] = P(id);
      out += person(X(col), Y(row), k >= from ? g : "?", label, id === c.me ? "a" : id === c.them ? "b" : "");
    }
    return out;
  }
  const stepAt = (c, t) => (t >= 1 ? c.steps.length - 1 : Math.min(c.steps.length - 1, Math.floor(t * c.steps.length)));

  const PHOTO = {
    Riya: {
      cols: 3, me: "r", them: "man", text: `Riya: "He is the son of my grandfather's only son."`,
      people: { gf: [1, 0, "M", "grandfather"], fa: [1, 1, "M", "father"], r: [0, 2, "F", "Riya"], man: [2, 2, "M", "the man"] },
      steps: [
        { add: ["r", "gf"], lines: [["d", "gf", "r", "grandfather"]], say: `start from the speaker: Riya's grandfather is two generations above her` },
        { add: ["fa"], lines: [["c", "gf", "fa"], ["c", "fa", "r"]], say: `"my grandfather's only son": the only son of Riya's grandfather is Riya's father` },
        { add: ["man"], lines: [["c", "fa", "man"], ["s", "r", "man"]], say: `"the son of" her father: Riya is a girl, so this son is not her` },
      ],
      answer: `the man is Riya's <b>brother</b>`,
    },
    Aman: {
      cols: 3, me: "aman", them: "w", text: `Aman: "Her mother is the only daughter of my mother."`,
      people: { mo: [1, 0, "F", "Aman's mother"], aman: [0, 1, "M", "Aman"], sis: [2, 1, "F", "Aman's sister"], w: [2, 2, "F", "the woman"] },
      steps: [
        { add: ["aman", "mo"], lines: [["c", "mo", "aman"]], say: `start from the speaker: "my mother" is one generation above Aman` },
        { add: ["sis"], lines: [["c", "mo", "sis"], ["s", "aman", "sis"]], say: `"the only daughter of my mother" is Aman's sister` },
        { add: ["w"], lines: [["c", "sis", "w"]], say: `that sister is the woman's mother, so the woman is her daughter` },
      ],
      answer: `the woman is Aman's <b>niece</b>, and Aman is her maternal uncle`,
    },
    Vikram: {
      cols: 3, me: "vik", them: "man", text: `Vikram: "His mother's only daughter is my mother."`,
      people: { gm: [1, 0, "F", "his mother"], man: [0, 1, "M", "the man"], vm: [2, 1, "F", "Vikram's mother"], vik: [2, 2, "M", "Vikram"] },
      steps: [
        { add: ["man", "gm"], lines: [["c", "gm", "man"]], say: `this chain starts from the man: "his mother" is one generation above him` },
        { add: ["vm"], lines: [["c", "gm", "vm"], ["s", "man", "vm"]], say: `"his mother's only daughter" is the man's sister, and she is Vikram's mother` },
        { add: ["vik"], lines: [["c", "vm", "vik"]], say: `Vikram is her son, so the man is the brother of Vikram's mother` },
      ],
      answer: `the man is Vikram's <b>maternal uncle</b>`,
    },
    Tara: {
      cols: 3, me: "tara", them: "boy", text: `Tara: "He is the son of the daughter of the father of my uncle."`,
      people: { gf: [1, 0, "M", "grandfather"], un: [0, 1, "M", "uncle"], d: [2, 1, "F", "his daughter"], tara: [0.6, 2, "F", "Tara"], boy: [2, 2, "M", "the boy"] },
      steps: [
        { add: ["tara", "un"], lines: [["d", "un", "tara", "uncle"]], say: `start from the speaker: Tara's uncle, a brother of one of her parents` },
        { add: ["gf"], lines: [["c", "gf", "un"]], say: `"the father of my uncle" is Tara's grandfather` },
        { add: ["d"], lines: [["c", "gf", "d"], ["s", "un", "d"], ["d", "d", "tara", "mother?"]], say: `"his daughter" is Tara's mother or one of her aunts: the words do not say which` },
        { add: ["boy"], lines: [["c", "d", "boy"], ["d", "d", "tara", "mother?"]], say: `her son: Tara's brother if she is Tara's mother, Tara's cousin if she is an aunt` },
      ],
      answer: `the boy is Tara's <b>brother or cousin</b>: both trees fit the words`,
    },
  };
  APT.sim("l03-photo", {
    title: "a photo sentence, one piece at a time",
    controls: { case: { label: "speaker", pick: Object.keys(PHOTO), v: "Riya" } },
    height: 7,
    play: 6,
    draw(v, t, W) {
      return family(PHOTO[v.case], stepAt(PHOTO[v.case], t), W);
    },
    work(v, t) {
      const c = PHOTO[v.case], k = stepAt(c, t), last = k === c.steps.length - 1;
      return [esc(c.text), `step ${k + 1} of ${c.steps.length}: ${c.steps[k].say}`, last ? c.answer : "press play to add the next piece of the sentence"];
    },
  });

  // ---------- coded relations: + father of, - wife of, × brother of, ÷ daughter of
  const KEY = { "+": "the father of", "-": "the wife of", "×": "the brother of", "÷": "the daughter of" };
  const CODE = {
    "P+Q×R": {
      cols: 3, me: "R", them: "P", ask: "how is P related to R?",
      people: { P: [1, 0, "M", "P"], Q: [0, 1, "M", "Q", 1], R: [2, 1, "?", "R"] },
      steps: [{ add: ["P", "Q"], lines: [["c", "P", "Q"]] }, { add: ["R"], lines: [["s", "Q", "R"], ["c", "P", "R"]] }],
      answer: `R is another child of P: P is R's <b>father</b>`,
    },
    "P-Q+R": {
      cols: 2, me: "R", them: "P", ask: "how is P related to R?",
      people: { P: [0, 0, "F", "P"], Q: [1, 0, "M", "Q"], R: [0.5, 1, "?", "R"] },
      steps: [{ add: ["P", "Q"], lines: [["m", "P", "Q"]] }, { add: ["R"], lines: [["c", "Q", "R"]] }],
      answer: `the wife of R's father: P is R's <b>mother</b>`,
    },
    "P÷Q-R": {
      cols: 2, me: "P", them: "R", ask: "how is R related to P?",
      people: { Q: [0, 0, "F", "Q", 1], R: [1, 0, "M", "R"], P: [0.5, 1, "F", "P"] },
      steps: [{ add: ["P", "Q"], lines: [["c", "Q", "P"]] }, { add: ["R"], lines: [["m", "Q", "R"]] }],
      answer: `the husband of P's mother: R is P's <b>father</b>`,
    },
    "P+Q÷R": {
      cols: 2, me: "P", them: "R", ask: "how is R related to P?",
      people: { P: [0, 0, "M", "P"], R: [1, 0, "F", "R"], Q: [0.5, 1, "F", "Q", 1] },
      steps: [{ add: ["P", "Q"], lines: [["c", "P", "Q"]] }, { add: ["R"], lines: [["c", "R", "Q"], ["m", "P", "R"]] }],
      answer: `Q's father is P, so R is Q's mother: R is P's <b>wife</b>`,
    },
    "P+Q+S": {
      cols: 2, me: "S", them: "P", ask: "how is P related to S?",
      people: { P: [0.5, 0, "M", "P"], Q: [0.5, 1, "M", "Q", 1], S: [0.5, 2, "?", "S"] },
      steps: [{ add: ["P", "Q"], lines: [["c", "P", "Q"]] }, { add: ["S"], lines: [["c", "Q", "S"]] }],
      answer: `two generations above S: P is S's <b>grandfather</b>`,
    },
    "P×Q÷R+S": {
      cols: 3, me: "S", them: "P", ask: "how is P related to S?",
      people: { R: [1, 0, "M", "R", 2], P: [0, 1, "M", "P"], Q: [1, 1, "F", "Q", 1], S: [2, 1, "?", "S"] },
      steps: [{ add: ["P", "Q"], lines: [["s", "P", "Q"]] }, { add: ["R"], lines: [["c", "R", "P"], ["c", "R", "Q"]] }, { add: ["S"], lines: [["c", "R", "S"]] }],
      answer: `P and S have the same father and P is a man: P is S's <b>brother</b>`,
    },
    "P-Q×R÷S": {
      cols: 3, me: "P", them: "S", ask: "how is S related to P?",
      people: { S: [1.5, 0, "?", "S"], P: [0, 1, "F", "P"], Q: [1, 1, "M", "Q"], R: [2, 1, "F", "R", 2] },
      steps: [{ add: ["P", "Q"], lines: [["m", "P", "Q"]] }, { add: ["R"], lines: [["s", "Q", "R"]] }, { add: ["S"], lines: [["c", "S", "R"], ["c", "S", "Q"]] }],
      answer: `S is the parent of P's husband, gender not given: P's <b>mother-in-law or father-in-law</b>`,
    },
  };
  // the facts in a code: "P×Q÷R" -> [["P","×","Q"], ["Q","÷","R"]]
  const facts = (code) => { const out = []; for (let i = 0; i + 2 < code.length; i += 2) out.push([code[i], code[i + 1], code[i + 2]]); return out; };
  APT.sim("l03-code", {
    title: "a coded relation, one symbol at a time",
    controls: { code: { label: "code", pick: Object.keys(CODE), v: "P+Q×R" } },
    height: 7,
    play: 5,
    draw(v, t, W) {
      return family(CODE[v.code], stepAt(CODE[v.code], t), W);
    },
    work(v, t) {
      const c = CODE[v.code], k = stepAt(c, t), f = facts(v.code), last = k === c.steps.length - 1;
      const read = f.slice(0, k + 1).map(([a, s, b]) => `${a} ${s} ${b}: ${a} is ${KEY[s]} ${b}`).join("; ");
      return [
        `key: + father of, - wife of, × brother of, ÷ daughter of. ${v.code.split("").join(" ")}: ${c.ask}`,
        read,
        last ? c.answer : "press play to add the next fact",
      ];
    },
  });
})();
