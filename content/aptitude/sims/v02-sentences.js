// Ordering of sentences: test an option link by link. Each sentence leans on the one before it,
// and the right order is the one where every sentence sits right after the sentence it leans on.
// In a question's "sim:" line a space is written as _ (the line is split at spaces).
(() => {
  const { esc } = APT;
  const un = (s) => String(s ?? "").replace(/_/g, " ").replace(/\s+/g, " ").trim();
  const split = (s) => String(s ?? "").split("|").map(un).filter(Boolean);
  const L = (i) => String.fromCharCode(80 + i);   // 0 -> P, 1 -> Q ...
  const idx = (word, n) => {
    const out = String(word || "").replace(/[^A-Z]/g, "").split("").map((c) => c.charCodeAt(0) - 80);
    if (out.length !== n || new Set(out).size !== n || out.some((i) => i < 0 || i >= n)) throw new Error(`${word}: use each letter P, Q, R... once`);
    return out;
  };
  const mark = (ok) => `<span style="color:var(${ok ? "--green" : "--accent"})">${ok ? "✓" : "✗"}</span>`;
  const grey = (s) => `<span style="color:var(--ink-3)">${s}</span>`;

  //   s=Sentence P|Sentence Q|...      the sentences, P first
  //   order=QSPR                       the right order
  //   opts=QSPR|QPSR|SQPR|QSRP         the four options, (a) to (d)
  //   clue=why P sits where it does|...  one clue for each sentence, P first
  //   first=...  last=...              optional: a fixed first and last sentence (S1 and S6)
  APT.sim("v02-links", {
    title: "test an option: does each sentence sit right after the one it leans on?",
    html: true,
    controls: { option: { label: "option", pick: ["a", "b", "c", "d"], v: "a" } },
    init(v) {
      v.lines = split(v.s);
      const n = v.lines.length;
      if (n < 3) throw new Error("v02-links needs s=P|Q|R...");
      v.clues = split(v.clue);
      if (v.clues.length !== n) throw new Error("give one clue for each sentence");
      v.right = idx(v.order, n);
      v.options = split(v.opts).map((o) => idx(o, n));
      if (v.options.length !== 4) throw new Error("give four options");
      v.top = un(v.first);
      v.end = un(v.last);
    },
    draw(v) {
      const res = check(v);
      let out = v.top ? `<p>${grey("S1: " + esc(v.top))}</p>` : "";
      for (const r of res) out += `<p>${mark(r.ok)} ${esc(L(r.k) + ": " + v.lines[r.k])} ${grey("(" + esc(r.why) + ")")}</p>`;
      if (v.end) out += `<p>${grey("S6: " + esc(v.end))}</p>`;
      return out;
    },
    work(v) {
      const res = check(v), bad = res.filter((r) => !r.ok).length;
      const word = v.options["abcd".indexOf(v.option)].map(L).join(" ");
      return [
        `a sentence that leans on another (with he, it, this, but, so, then) must come right after it`,
        `option (${v.option}) reads ${word}: ` + (bad ? `${bad} ${bad === 1 ? "link breaks" : "links break"}, so cross it out` : `<b>every link holds, so this is the answer</b>`),
      ];
    },
  });

  function check(v) {
    const ord = v.options["abcd".indexOf(v.option)] || v.options[0];
    const before = {};
    v.right.forEach((k, i) => { before[k] = i ? v.right[i - 1] : -1; });
    return ord.map((k, pos) => {
      const prev = pos ? ord[pos - 1] : -1, clue = v.clues[k], opener = before[k] === -1;
      if (prev === before[k]) return { k, ok: true, why: pos || v.top ? clue : "opens: " + clue };
      if (opener) return { k, ok: false, why: (v.top ? "must come right after S1: " : "this is the opener, so it goes first: ") + clue };
      if (!pos) return { k, ok: false, why: (v.top ? "cannot follow S1: " : "cannot open: ") + clue };
      return { k, ok: false, why: `needs ${L(before[k])} right before it: ${clue}` };
    });
  }
})();
