// Spotting errors: test a sentence part by part, and find the word a verb must agree with.
// In a question's "sim:" line a space is written as _ (the line is split at spaces).
(() => {
  const { esc } = APT;
  const un = (s) => String(s ?? "").replace(/_/g, " ").replace(/\s+/g, " ").trim();
  const split = (s) => String(s ?? "").split("|").map(un).filter(Boolean);
  const grey = (s) => `<span style="color:var(--ink-3)">${s}</span>`;

  // Tap a part to test it: a part that is fine is crossed out with the reason, the wrong one shows the fix.
  //   parts=Each_of_the_boys|have_been_given|a_new_book.   the parts (a), (b), (c); "No error" is added as the last
  //   ans=b                                                the letter of the part with the error (or the last for no error)
  //   notes=...|...|...|...                                one note for each part, "No error" last
  //   fix=Each_of_the_boys_has_been_given_a_new_book.      the sentence put right
  APT.sim("v03-parts", {
    title: "tap a part to test it against the rules",
    html: true,
    init(v) {
      v.parts = [...split(v.parts), "No error"];
      if (v.parts.length < 3) throw new Error("v03-parts needs parts=a|b|c");
      v.notes = split(v.notes);
      if (v.notes.length !== v.parts.length) throw new Error("give one note for each part and one for No error");
      v.right = "abcde".indexOf(String(v.ans || "").toLowerCase());
      if (v.right < 0 || v.right >= v.parts.length) throw new Error("ans is the letter of a part");
      v.fixed = un(v.fix);
      v.seen = [];
    },
    draw(v) {
      const found = v.seen.includes(v.right);
      const tiles = v.parts.map((p, i) => {
        const seen = v.seen.includes(i), cls = !seen ? "tile" : i === v.right ? "tile on" : "tile used";
        return `<span class="${cls}"${seen ? "" : ` data-hit="${i}" role="button" tabindex="0"`}>${esc(`(${"abcde"[i]}) ${p}`)}</span>`;
      }).join("");
      let out = `<p>${tiles}</p>`;
      for (const i of v.seen) {
        const tag = i === v.right ? (i === v.parts.length - 1 ? "right: every part passes" : "here is the error") : "fine";
        out += `<p>(${"abcde"[i]}) <b>${tag}</b>: ${esc(v.notes[i])}</p>`;
      }
      if (found) out += `<p>${v.right === v.parts.length - 1 ? "the sentence is right as it stands" : "put right"}: <b>${esc(v.fixed)}</b></p>`;
      else if (!v.seen.length) out += `<p>${grey("read the whole sentence once, then tap the part you think is wrong")}</p>`;
      return out;
    },
    work(v) {
      const found = v.seen.includes(v.right), out = v.seen.filter((i) => i !== v.right).length;
      if (found) return [`found it: the answer is <b>(${"abcde"[v.right]})</b>` + (out ? `, after ruling out ${out} ${out === 1 ? "part" : "parts"}` : "")];
      return [out ? `${out} ${out === 1 ? "part is" : "parts are"} fine and crossed out: test the next one` : `test each part: subject and verb, tense, articles, prepositions, pronouns`];
    },
    click(v, id) {
      const i = Number(id);
      if (!v.seen.includes(i)) v.seen.push(i);
    },
  });

  // The verb agrees with one word in the subject. Cover the words that only describe or add.
  // Each example: [words to cover before, the word that decides, words to cover after, 1 or 2, why]
  const EX = [
    ["", "The boy", "", 1, "one boy"],
    ["", "The boys", "", 2, "more than one boy"],
    ["", "One", "of my friends", 1, "'of my friends' only says which one: cover it and one person is left"],
    ["", "Each", "of the students", 1, "each means one at a time, so it is singular"],
    ["", "The teacher", "along with her students", 1, "along with, as well as, with and besides add no one to the subject"],
    ["", "Ram and Shyam", "", 2, "and joins two people into one plural subject"],
    ["Neither Ram nor", "his friends", "", 2, "with or and nor, the subject nearer the verb decides"],
    ["Either the boys or", "their father", "", 1, "with or and nor, the subject nearer the verb decides"],
    ["", "The number", "of cars", 1, "'the number' is one number"],
    ["", "A number of cars", "", 2, "'a number of' means many, so it is plural"],
    ["", "The quality", "of these mangoes", 1, "the verb goes with 'quality', not with 'mangoes'"],
    ["", "Mathematics", "", 1, "the name of a subject ending in s is still one subject"],
    ["", "Ten kilometres", "", 1, "an amount taken as one whole is singular"],
    ["", "Everybody", "", 1, "everybody, someone, nobody, anyone are singular"],
    ["", "The rich", "", 2, "'the' + a describing word means those people, so it is plural"],
    ["", "The furniture", "in these rooms", 1, "furniture, advice, news and luggage cannot be counted, so they are singular"],
  ];
  const VERB = { be: ["is", "are"], have: ["has", "have"], play: ["plays", "play"] };
  APT.sim("v03-agree", {
    title: "cover the extra words: what does the verb agree with?",
    controls: {
      ex: { label: "example", min: 1, max: EX.length, step: 1, v: 3 },
      verb: { label: "verb", pick: ["be", "have", "play"], v: "be" },
    },
    html: true,
    draw(v) {
      const [pre, head, post, n] = EX[Math.round(v.ex) - 1], [one, many] = VERB[v.verb] || VERB.be;
      const form = n === 1 ? one : many;
      const cover = (s) => (s ? `<span class="tile used">${esc(s)}</span>` : "");
      return `<p>${cover(pre)}<span class="tile on">${esc(head)}</span>${cover(post)} <b>${form}</b> ...</p>` +
        `<p>${grey("the whole subject: " + esc([pre, head, post].filter(Boolean).join(" ")) + " " + form + " ...")}</p>`;
    },
    work(v) {
      const [, head, , n, why] = EX[Math.round(v.ex) - 1], [one, many] = VERB[v.verb] || VERB.be;
      return [
        `the word that decides: "${esc(head)}", which is ${n === 1 ? "singular (one)" : "plural (more than one)"}`,
        `${esc(why)}: <b>${n === 1 ? one : many}</b>, not ${n === 1 ? many : one}`,
      ];
    },
  });
})();
