// Sentence correction: put each option into the sentence and read it, and see how the place of a
// describing word changes what a sentence means.
// In a question's "sim:" line a space is written as _ (the line is split at spaces).
(() => {
  const { esc } = APT;
  const un = (s) => String(s ?? "").replace(/_/g, " ").replace(/\s+/g, " ").trim();
  const split = (s) => String(s ?? "").split("|").map(un).filter(Boolean);
  const grey = (s) => `<span style="color:var(--ink-3)">${s}</span>`;

  // Try each option in place of the marked part.
  //   pre=The_manager,  part=were_present  post=at_the_meeting.   the sentence around the marked part
  //   opts=was_present|have_been_present|...|No_improvement      the four options
  //   ans=a   why=...|...|...|...                                 the right letter and one reason for each option
  APT.sim("v05-swap", {
    title: "put each option into the sentence and read it",
    html: true,
    controls: { option: { label: "try option", pick: ["a", "b", "c", "d"], v: "a" } },
    init(v) {
      v.before = un(v.pre);
      v.marked = un(v.part);
      v.after = un(v.post);
      v.choices = split(v.opts);
      v.reasons = split(v.why);
      if (!v.marked) throw new Error("v05-swap needs part=");
      if (v.choices.length !== 4 || v.reasons.length !== 4) throw new Error("give four options and four reasons");
      v.right = "abcd".indexOf(String(v.ans || "").toLowerCase());
      if (v.right < 0) throw new Error("ans is a letter from a to d");
    },
    draw(v) {
      const k = "abcd".indexOf(v.option), pick = v.choices[k] ?? v.choices[0];
      const same = /^no improvement/i.test(pick), put = same ? v.marked : pick, ok = k === v.right;
      const mark = `<span style="color:var(${ok ? "--green" : "--accent"})">${ok ? "✓" : "✗"}</span>`;
      const tail = esc(/^[.,?!]/.test(v.after) ? v.after : " " + v.after), head = v.before ? esc(v.before) + " " : "";
      return `<p>${grey("as written:")} ${head}<u>${esc(v.marked)}</u>${tail}</p>` +
        `<p>${grey(`with (${v.option}):`)} ${head}<b>${esc(put)}</b>${tail} ${mark}</p>` +
        `<p>${grey(esc(v.reasons[k] ?? ""))}</p>`;
    },
    work(v) {
      const k = "abcd".indexOf(v.option);
      return [k === v.right ? `(${v.option}) is the answer: the sentence now breaks no rule` : `(${v.option}) does not work: try the other options`];
    },
  });

  // Where a describing word sits decides what it describes. Tap a gap to put the word there.
  const EX = {
    only: {
      words: ["She", "told", "him", "the", "secret"],
      put: "only",
      gaps: {
        0: ["she", "nobody else told him the secret"],
        1: ["told", "telling him is all she did: she did not, say, write it down for him"],
        2: ["him", "he is the one person she told"],
        3: ["the secret", "the secret is all she told him, nothing else"],
        4: ["secret", "there was just one secret, and she told it to him"],
      },
    },
    phrase: {
      words: ["The", "girl", "gave", "a", "flower", "to", "the", "boy"],
      put: "in a red dress",
      gaps: {
        2: ["the girl", "the girl is the one wearing the red dress"],
        5: ["the flower", "the flower is wearing a red dress, which is nonsense: wrong place"],
        8: ["the boy", "the boy is the one wearing the red dress"],
      },
    },
  };
  //   ex=only  pos=2     the example and the gap the word starts in (0 is before the first word)
  APT.sim("v05-place", {
    title: "a describing word describes what it sits next to",
    html: true,
    controls: { ex: { label: "word", pick: ["only", "phrase"], v: "only" } },
    init(v) {
      v.at = {};
      for (const [k, e] of Object.entries(EX)) v.at[k] = Number(Object.keys(e.gaps)[0]);
      const p = Number(v.pos);
      if (v.pos != null && EX[v.ex] && EX[v.ex].gaps[p]) v.at[v.ex] = p;
    },
    draw(v) {
      const e = EX[v.ex] || EX.only, at = v.at[v.ex] ?? Number(Object.keys(e.gaps)[0]);
      const gap = (g) => (g === at ? `<span class="tile on">${esc(e.put)}</span>` : e.gaps[g] ? `<span class="tile" data-hit="${g}" role="button" tabindex="0">+</span>` : "");
      const line = e.words.map((w, i) => gap(i) + esc(w) + " ").join("") + gap(e.words.length) + ".";
      return `<p>${grey("tap a + to move it:")}</p><p>${line}</p><p>${grey("the sentence:")} <b>${esc(sentence(e, at))}</b></p>` +
        `<p>${grey("it means:")} ${esc(e.gaps[at][1])}</p>`;
    },
    work(v) {
      const e = EX[v.ex] || EX.only, at = v.at[v.ex] ?? Number(Object.keys(e.gaps)[0]);
      return [`"${esc(e.put)}" sits next to <b>${esc(e.gaps[at][0])}</b>, so that is what it describes. Put it next to the word you mean.`];
    },
    click(v, id) {
      const e = EX[v.ex] || EX.only, g = Number(id);
      if (e.gaps[g]) v.at[v.ex] = g;
    },
  });
  function sentence(e, at) {
    const ws = e.words.slice();
    ws.splice(at, 0, e.put);
    if (at === 0) { ws[0] = ws[0].charAt(0).toUpperCase() + ws[0].slice(1); ws[1] = ws[1].charAt(0).toLowerCase() + ws[1].slice(1); }
    return ws.join(" ") + ".";
  }
})();
