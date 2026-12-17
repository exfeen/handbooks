// Fill in the Blanks: put each option into the sentence and see whether it fits, watch a clue word
// turn a sentence, and rule out the options of a two-blank question one blank at a time.
(() => {
  const { esc } = APT;
  const tile = (id, text, cls = "tile") => `<span class="${cls}" data-hit="${esc(id)}" role="button" tabindex="0">${esc(text)}</span>`;
  const mark = (text, good) => `<span style="color:var(--${good ? "green" : "accent"})">${esc(text)}</span>`;
  const fill = (sentence, put) => esc(sentence).replace("___", put);

  // a sentence with one blank, and each option: [text, fits?, why]
  const ONE = {
    since: ["She has been living in Pune ___ 2019.", [
      ["for", false, "for needs a length of time (for five years), and 2019 is a point in time"],
      ["since", true, "fits: since goes with the point in time when something began, and has been ... since is the usual pattern"],
      ["from", false, "from needs an end as well (from 2019 to 2022); with has been the pattern is since"],
      ["at", false, "at is for a point in the day (at 6 o'clock), not a year"],
    ]],
    article: ["He is ___ honest man.", [
      ["a", false, "a goes before a consonant sound, but the h in honest is silent: it starts with an 'o' sound"],
      ["an", true, "fits: honest begins with a vowel sound (the h is silent), and an goes before a vowel sound"],
      ["the", false, "the would point to one man we already know about; nothing in the sentence does that"],
      ["no article", false, "man is a single countable noun, so it needs an article in front"],
    ]],
    tense: ["By the time we reached the station, the train ___.", [
      ["has left", false, "has left joins the past to now, but the sentence is all in the past (we reached)"],
      ["leaves", false, "leaves is the present, but the sentence is about the past"],
      ["had left", true, "fits: of two past actions, the one that happened first takes had: the train left, then we reached"],
      ["will leave", false, "will leave is the future, but we reached is already in the past"],
    ]],
    contrast: ["Although he studied hard, he ___ the exam.", [
      ["passed", false, "although promises a surprise, and passing after hard study is no surprise"],
      ["topped", false, "coming first after hard study is no surprise either, so although has nothing to turn against"],
      ["failed", true, "fits: although means the second half goes against what the first half leads you to expect"],
      ["prepared for", false, "he had already studied: preparing is the same direction, not a turn"],
    ]],
    result: ["The roads were flooded, so the school ___ for the day.", [
      ["closed", true, "fits: so brings a result, and flooded roads lead to a closed school"],
      ["reopened", false, "so needs a result of the flooding, and floods do not make a school open"],
      ["celebrated", false, "the flooding gives no reason to celebrate: it is not a result"],
      ["expanded", false, "a school does not grow because of one day's flood"],
    ]],
  };

  APT.sim("v07-try", {
    title: "put each option into the sentence",
    html: true,
    init(v) {
      if (!ONE[v.ex]) v.ex = "since";
      v.put = -1;
      v.tried = [];
    },
    draw(v) {
      const [sentence, opts] = ONE[v.ex], o = opts[v.put];
      const asks = Object.keys(ONE).map((k) => tile("x:" + k, k, k === v.ex ? "tile on" : "tile")).join("");
      const tiles = opts.map(([t, ok], i) => tile("o:" + i, t, v.tried.includes(i) ? (ok ? "tile on" : "tile bad") : "tile")).join("");
      const shown = o ? fill(sentence, mark(o[0] === "no article" ? "(nothing)" : o[0], o[1])) : fill(sentence, "_____");
      return `<p>${asks}</p><p>${shown}</p><p>${tiles}</p>`;
    },
    work(v) {
      const [, opts] = ONE[v.ex], o = opts[v.put];
      return [
        o ? `<b>${esc(o[0])}</b>: ${esc(o[2])}` : `before you tap, say what kind of word the gap needs, then try each option`,
        `${v.tried.length} of 4 tried` + (v.tried.some((i) => opts[i][1]) ? `; the one that fits is <b>${esc(opts.find((x) => x[1])[0])}</b>` : ""),
      ];
    },
    click(v, id) {
      const [kind, key] = id.split(":");
      if (kind === "x" && ONE[key]) { v.ex = key; v.put = -1; v.tried = []; }
      else if (kind === "o") {
        const i = Number(key);
        v.put = i;
        if (!v.tried.includes(i)) v.tried.push(i);
      }
    },
  });

  // a clue word decides whether the second half goes the same way or turns
  const CLUES = {
    team: { right: ["won", "lost"], said: {
      and: ["The team trained every day and ___ the final.", 0],
      so: ["The team trained every day, so it ___ the final.", 0],
      because: ["The team ___ the final because it trained every day.", 0],
      but: ["The team trained every day, but it ___ the final.", 1],
      although: ["Although the team trained every day, it ___ the final.", 1],
      however: ["The team trained every day; however, it ___ the final.", 1],
    } },
    rain: { right: ["cancelled", "played"], said: {
      and: ["It rained all day and the match was ___.", 0],
      so: ["It rained all day, so the match was ___.", 0],
      because: ["The match was ___ because it rained all day.", 0],
      but: ["It rained all day, but the match was ___.", 1],
      although: ["Although it rained all day, the match was ___.", 1],
      however: ["It rained all day; however, the match was ___.", 1],
    } },
  };
  const TURNS = { and: "adds more in the same direction", so: "brings a result", because: "gives a reason",
    but: "turns against the first half", although: "turns against what you expect", however: "turns against the first half" };

  APT.sim("v07-clue", {
    title: "one clue word decides the blank",
    html: true,
    init(v) {
      if (!CLUES[v.ex]) v.ex = "team";
      if (!TURNS[v.word]) v.word = "but";
    },
    draw(v) {
      const c = CLUES[v.ex], [sentence, k] = c.said[v.word];
      const exs = Object.keys(CLUES).map((e) => tile("x:" + e, e, e === v.ex ? "tile on" : "tile")).join("");
      const words = Object.keys(TURNS).map((w) => tile("w:" + w, w, w === v.word ? "tile on" : "tile")).join("");
      const ends = c.right.map((r, i) => `<span class="${i === k ? "tile on" : "tile used"}">${esc(r)}</span>`).join("");
      return `<p>${exs}</p><p>${words}</p><p>${fill(sentence, mark(c.right[k], true))}</p><p>${ends}</p>`;
    },
    work(v) {
      const k = CLUES[v.ex].said[v.word][1];
      return [
        `<b>${esc(v.word)}</b> ${esc(TURNS[v.word])}`,
        k ? `so the blank goes against the other half: a turn` : `so the blank goes the same way as the other half: no turn`,
      ];
    },
    click(v, id) {
      const [kind, key] = id.split(":");
      if (kind === "x" && CLUES[key]) v.ex = key;
      else if (kind === "w" && TURNS[key]) v.word = key;
    },
  });

  // two blanks: each option is a pair, checked blank by blank
  // [sentence, which blank has the stronger clue, options: [first, second, fits 1?, fits 2?, why 1, why 2]]
  const TWO = {
    film: ["Though the critics ___ the film, audiences ___ it, and it ran in cinemas for a year.", 2, [
      ["praised", "loved", false, true, "though needs the critics to go against the audiences; praised and loved go the same way", "a film that runs for a year is liked"],
      ["panned", "avoided", true, false, "panned means criticised harshly, which turns against the audiences", "a film nobody watched would not run for a year"],
      ["panned", "loved", true, true, "panned turns against the audiences, as though needs", "a film that runs for a year is liked"],
      ["ignored", "hated", true, false, "ignored could just about go against the audiences", "a film people hate does not run for a year"],
    ]],
    scientist: ["The scientist was ___ by the early failures; she ___ her experiments until they worked.", 2, [
      ["discouraged", "abandoned", true, false, "on its own it makes sense: failures can discourage", "if she gave them up, they never worked"],
      ["undeterred", "continued", true, true, "undeterred means not put off, and she kept going", "she went on until they worked"],
      ["delighted", "continued", false, true, "nobody is delighted by failures", "she went on until they worked"],
      ["undeterred", "stopped", true, false, "undeterred means not put off, which makes sense on its own", "if she stopped, they never worked"],
    ]],
    grammar: ["Neither the teacher ___ the students ___ aware of the change.", 1, [
      ["or", "were", false, true, "neither always pairs with nor, never with or", "the verb agrees with the nearer subject, students, which is plural"],
      ["nor", "was", true, false, "neither pairs with nor", "the nearer subject, students, is plural"],
      ["nor", "were", true, true, "neither pairs with nor", "it agrees with students, the subject next to it"],
      ["and", "was", false, false, "neither always pairs with nor, never with and", "the nearer subject, students, is plural"],
    ]],
  };

  APT.sim("v07-two", {
    title: "two blanks: rule options out one blank at a time",
    html: true,
    init(v) {
      if (!TWO[v.ex]) v.ex = "film";
      v.done = [];
      v.look = -1;
    },
    draw(v) {
      const [sentence, first, opts] = TWO[v.ex];
      const exs = Object.keys(TWO).map((e) => tile("x:" + e, e, e === v.ex ? "tile on" : "tile")).join("");
      const out = (o) => v.done.some((b) => !o[b + 1]);
      const tiles = opts.map((o, i) => `<p>${tile("o:" + i, `${"abcd"[i]}) ${o[0]}, ${o[1]}`, out(o) ? "tile used" : v.done.length === 2 ? "tile on" : "tile")}</p>`).join("");
      const btn = (b) => tile("b:" + b, `test blank ${b}` + (b === first ? " (stronger clue)" : ""), v.done.includes(b) ? "tile on" : "tile");
      return `<p>${exs}</p><p>${esc(sentence)}</p>${tiles}<p>${btn(first)}${btn(3 - first)}</p>`;
    },
    work(v) {
      const [, first, opts] = TWO[v.ex], o = opts[v.look];
      const left = opts.filter((x) => !v.done.some((b) => !x[b + 1]));
      return [
        o ? `blank 1, <b>${esc(o[0])}</b> ${o[2] ? "fits" : "does not fit"}: ${esc(o[4])}` : `start with blank ${first}: its clue is the stronger one`,
        o ? `blank 2, <b>${esc(o[1])}</b> ${o[3] ? "fits" : "does not fit"}: ${esc(o[5])}` : `tap "test blank ${first}" to strike out every pair whose word there does not fit`,
        left.length === 1 ? `only one pair is left: <b>${esc(left[0][0])}, ${esc(left[0][1])}</b>` : `${left.length} pairs still in the running`,
      ];
    },
    click(v, id) {
      const [kind, key] = id.split(":");
      if (kind === "x" && TWO[key]) { v.ex = key; v.done = []; v.look = -1; }
      else if (kind === "b" && !v.done.includes(Number(key))) v.done.push(Number(key));
      else if (kind === "o") v.look = Number(key);
    },
  });
})();
