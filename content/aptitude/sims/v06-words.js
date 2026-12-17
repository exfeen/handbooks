// Synonyms and Antonyms: a word split into its parts, words on a scale from one end to the other,
// and a test question whose options can each be tried.
(() => {
  const { esc } = APT;
  const tile = (id, text, cls = "tile") => `<span class="${cls}" data-hit="${esc(id)}" role="button" tabindex="0">${esc(text)}</span>`;
  const COLOUR = { p: "accent", r: "topic", s: "green" };
  const KIND = { p: "prefix", r: "root", s: "suffix" };

  // a word: its parts [text, kind (p prefix, r root, s suffix), meaning], what it means, its opposite and why
  const WORDS = {
    benevolent: [[["bene", "p", "well, good"], ["vol", "r", "wish"], ["ent", "s", "being, doing"]], "wishing good to others, kind", "malevolent", "swap bene (good) for mal (bad)"],
    malevolent: [[["male", "p", "bad, evil"], ["vol", "r", "wish"], ["ent", "s", "being, doing"]], "wishing harm to others", "benevolent", "swap mal (bad) for bene (good)"],
    benefactor: [[["bene", "p", "well, good"], ["fact", "r", "do, make"], ["or", "s", "one who"]], "one who does good, often by giving money", "malefactor", "one who does wrong"],
    illegible: [[["il", "p", "not"], ["leg", "r", "read"], ["ible", "s", "able to be"]], "impossible to read", "legible", "drop il- (not)"],
    incredible: [[["in", "p", "not"], ["cred", "r", "believe"], ["ible", "s", "able to be"]], "impossible to believe", "credible", "drop in- (not)"],
    impeccable: [[["im", "p", "not"], ["pecc", "r", "sin, fault"], ["able", "s", "able to"]], "without any fault, perfect", "faulty, flawed", "no word without im-: say it plainly"],
    irrevocable: [[["ir", "p", "not"], ["re", "p", "back"], ["voc", "r", "call"], ["able", "s", "able to be"]], "cannot be called back or undone, final", "reversible", "a choice that can be undone"],
    antipathy: [[["anti", "p", "against"], ["path", "r", "feeling"], ["y", "s", "the state of"]], "a strong dislike", "sympathy", "sym- means with: feeling with someone"],
    unanimous: [[["un", "p", "one (from unus, not un- = not)"], ["anim", "r", "mind"], ["ous", "s", "having"]], "all of one mind, everyone agreeing", "divided", "no word made from the parts: say it plainly"],
    loquacious: [[["loqu", "r", "speak"], ["acious", "s", "full of, given to"]], "talking a great deal", "taciturn", "a person who says very little"],
    dishonest: [[["dis", "p", "not, the opposite of"], ["honest", "r", "truthful"]], "not truthful", "honest", "drop dis-"],
    malnutrition: [[["mal", "p", "bad, badly"], ["nutrit", "r", "feed"], ["ion", "s", "the act of"]], "poor feeding: too little or the wrong food", "good nutrition", "the root alone, without mal-"],
  };

  APT.sim("v06-parts", {
    title: "split a word into its parts to find its meaning and its opposite",
    html: true,
    init(v) { if (!WORDS[v.word]) v.word = "benevolent"; },
    draw(v) {
      const [parts, meaning] = WORDS[v.word];
      const list = Object.keys(WORDS).map((w) => tile("w:" + w, w, w === v.word ? "tile on" : "tile")).join("");
      const split = parts.map(([t, k]) => `<span style="color:var(--${COLOUR[k]})">${esc(t)}</span>`).join(" + ");
      const keys = parts.map(([t, k, m]) => `<span style="color:var(--${COLOUR[k]})">${esc(t)}</span> (${KIND[k]}): ${esc(m)}`).join("; ");
      return `<p>${list}</p><p>${split} = <b>${esc(v.word)}</b>: ${esc(meaning)}</p><p>${keys}</p>`;
    },
    work(v) {
      const [, meaning, opposite, how] = WORDS[v.word];
      return [
        `the parts say: <b>${esc(v.word)}</b> means ${esc(meaning)}`,
        `its opposite: <b>${esc(opposite)}</b> (${esc(how)})`,
      ];
    },
    click(v, id) {
      const w = id.slice(2);
      if (WORDS[w]) v.word = w;
    },
  });

  // a scale from one end to the other: [word, what it says, its opposite]
  const SCALES = {
    temperature: [
      ["freezing", "so cold that water turns to ice", "scorching"],
      ["cold", "low in heat", "hot"],
      ["cool", "a little cold, often pleasant", "warm"],
      ["lukewarm", "only just warm, neither hot nor cold", ""],
      ["warm", "a little hot, often pleasant", "cool"],
      ["hot", "high in heat", "cold"],
      ["scorching", "so hot it burns", "freezing"],
    ],
    courage: [
      ["reckless", "brave without thinking of the danger: a fault", "cautious"],
      ["daring", "ready to take bold risks", "timid"],
      ["brave", "ready to face danger or pain", "cowardly"],
      ["cautious", "careful to avoid danger: neither brave nor afraid", "reckless"],
      ["timid", "easily frightened, shy", "daring"],
      ["cowardly", "too afraid to face danger: a fault", "brave"],
    ],
    money: [
      ["extravagant", "spends far too much", "thrifty"],
      ["generous", "gives freely: praise", "stingy"],
      ["thrifty", "careful with money: praise", "extravagant"],
      ["stingy", "unwilling to spend or give: blame", "generous"],
      ["miserly", "hoards money and lives poorly to keep it: strong blame", "extravagant"],
    ],
    anger: [
      ["calm", "not upset at all", "furious"],
      ["annoyed", "a little angry", "pleased"],
      ["angry", "strongly displeased", "calm"],
      ["furious", "extremely angry", "calm"],
    ],
  };

  APT.sim("v06-scale", {
    title: "words on a scale: close is not the same",
    html: true,
    init(v) {
      if (!SCALES[v.scale]) v.scale = "temperature";
      v.at = Math.max(0, SCALES[v.scale].findIndex(([w]) => w === v.word));
    },
    draw(v) {
      const list = SCALES[v.scale];
      const scales = Object.keys(SCALES).map((s) => tile("s:" + s, s, s === v.scale ? "tile on" : "tile")).join("");
      const words = list.map(([w], i) => tile("w:" + i, w, i === v.at ? "tile on" : "tile")).join("→ ");
      return `<p>${scales}</p><p>${words}</p>`;
    },
    work(v) {
      const list = SCALES[v.scale], [w, says, opp] = list[v.at];
      const near = [list[v.at - 1], list[v.at + 1]].filter(Boolean).map((x) => x[0]).join(" and ");
      return [
        `<b>${esc(w)}</b>: ${esc(says)}`,
        `next to it on the scale: ${esc(near)}. Words side by side differ in amount, or in praise and blame`,
        opp ? `its opposite: <b>${esc(opp)}</b>` : `it sits in the middle, so it has no clear opposite on this scale`,
      ];
    },
    click(v, id) {
      const [kind, key] = id.split(":");
      if (kind === "s" && SCALES[key]) { v.scale = key; v.at = 0; }
      else if (kind === "w" && SCALES[v.scale][Number(key)]) v.at = Number(key);
    },
  });

  // a test question: [the word, synonym or antonym, options: [text, right?, why]]
  const ASKS = {
    candid: ["CANDID", "the opposite", [
      ["frank", false, "the trap: frank means the same as candid. The question asked for the opposite."],
      ["evasive", true, "right: evasive means avoiding a straight answer, the opposite of open and honest"],
      ["candied", false, "only looks alike: candied means coated in sugar"],
      ["rude", false, "related but not the same: plain speaking can feel rude, but candid is about honesty, not manners"],
    ]],
    abundant: ["ABUNDANT", "the opposite", [
      ["plentiful", false, "the trap: plentiful means the same as abundant. The question asked for the opposite."],
      ["abandoned", false, "only looks and sounds alike: abandoned means left behind"],
      ["scarce", true, "right: scarce means there is too little, the opposite of more than enough"],
      ["costly", false, "related but not the same: scarce things are often costly, but costly is about price, not amount"],
    ]],
    eminent: ["EMINENT", "the same meaning", [
      ["imminent", false, "only sounds alike: imminent means about to happen"],
      ["obscure", false, "the trap: obscure means little known, the opposite of eminent"],
      ["wealthy", false, "related but not the same: famous people may be rich, but eminent is about standing, not money"],
      ["distinguished", true, "right: distinguished means famous and respected, as eminent does"],
    ]],
    ostentatious: ["OSTENTATIOUS", "the same meaning", [
      ["ostensible", false, "only looks alike: ostensible means seeming or claimed to be true"],
      ["showy", true, "right: ostentatious means made to impress others, showy"],
      ["modest", false, "the trap: modest is the opposite of showy"],
      ["obstinate", false, "only sounds a little alike: obstinate means stubborn"],
    ]],
  };

  APT.sim("v06-options", {
    title: "tap each option: right, or which trap is it?",
    html: true,
    init(v) {
      if (!ASKS[v.ex]) v.ex = "candid";
      v.tried = [];
      v.last = -1;
    },
    draw(v) {
      const [word, want, opts] = ASKS[v.ex];
      const asks = Object.keys(ASKS).map((k) => tile("x:" + k, k, k === v.ex ? "tile on" : "tile")).join("");
      const tiles = opts.map(([o, ok], i) => tile("o:" + i, o, v.tried.includes(i) ? (ok ? "tile on" : "tile bad") : "tile")).join("");
      return `<p>${asks}</p><p>Choose the word that means ${esc(want)} of <b>${esc(word)}</b>.</p><p>${tiles}</p>`;
    },
    work(v) {
      const [, , opts] = ASKS[v.ex], o = opts[v.last];
      const found = opts.findIndex(([, ok]) => ok);
      return [
        o ? `<b>${esc(o[0])}</b>: ${esc(o[2])}` : `try every option, not just the right one: the traps are what the test is made of`,
        v.tried.includes(found) ? `the answer is <b>${esc(opts[found][0])}</b>; ${v.tried.length} of 4 options tried` : `${v.tried.length} of 4 options tried`,
      ];
    },
    click(v, id) {
      const [kind, key] = id.split(":");
      if (kind === "x" && ASKS[key]) { v.ex = key; v.tried = []; v.last = -1; }
      else if (kind === "o") {
        const i = Number(key);
        if (!v.tried.includes(i)) v.tried.push(i);
        v.last = i;
      }
    },
  });
})();
