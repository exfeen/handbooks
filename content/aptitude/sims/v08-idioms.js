// Idioms and Phrases: idiom cards to tap open, guessing an idiom from the clues around it,
// and a phrasal verb made from a verb and a small word.
(() => {
  const { esc } = APT;
  const tile = (id, text, cls = "tile") => `<span class="${cls}" data-hit="${esc(id)}" role="button" tabindex="0">${esc(text)}</span>`;

  // [idiom, meaning, an example sentence]
  const CARDS = {
    talk: [
      ["beat around the bush", "avoid saying something directly", "Stop beating around the bush and tell me what happened."],
      ["spill the beans", "tell a secret", "Someone spilled the beans about the surprise party."],
      ["let the cat out of the bag", "give away a secret by mistake", "He let the cat out of the bag when he mentioned the gift."],
      ["hit the nail on the head", "say exactly the right thing", "You hit the nail on the head: the plan was the problem."],
      ["break the ice", "end an awkward silence and get people talking", "Her joke broke the ice at the meeting."],
      ["turn a deaf ear", "refuse to listen", "The owner turned a deaf ear to the workers' requests."],
      ["take with a pinch of salt", "not believe something fully", "Take his stories with a pinch of salt."],
    ],
    effort: [
      ["burn the midnight oil", "work or study late into the night", "Before the exam she burnt the midnight oil all week."],
      ["go the extra mile", "do more than is asked", "The nurse went the extra mile for every patient."],
      ["throw in the towel", "give up", "After three failures he was ready to throw in the towel."],
      ["by the skin of one's teeth", "only just, by a very small margin", "He caught the train by the skin of his teeth."],
      ["bell the cat", "take on a risky task for the good of everyone", "Who will bell the cat and complain to the boss?"],
      ["a piece of cake", "something very easy", "The first paper was a piece of cake."],
      ["pull one's socks up", "make more effort to improve", "You will have to pull your socks up to pass."],
    ],
    trouble: [
      ["in hot water", "in trouble", "He was in hot water for missing the deadline."],
      ["a blessing in disguise", "something that seems bad but turns out well", "Missing that bus was a blessing in disguise."],
      ["a white elephant", "a costly thing that is more trouble than it is worth", "The huge stadium became a white elephant."],
      ["the last straw", "the last of many problems, which makes someone lose patience", "The rude reply was the last straw."],
      ["in the same boat", "in the same difficult position as others", "All the new staff are in the same boat."],
      ["cry over spilt milk", "be sad about something that cannot be undone", "The match is lost; no use crying over spilt milk."],
      ["a double-edged sword", "something with good and bad effects", "Fame is a double-edged sword."],
    ],
    people: [
      ["a wet blanket", "a person who spoils others' fun", "Don't be a wet blanket: come and dance."],
      ["a dark horse", "a little-known person who does unexpectedly well", "The quiet girl was the dark horse of the contest."],
      ["a black sheep", "a member who brings shame to a family or group", "He was the black sheep of the family."],
      ["the apple of one's eye", "a person someone loves most", "Her grandson is the apple of her eye."],
      ["a fair-weather friend", "a friend only in good times", "When he lost his job, his fair-weather friends left."],
      ["a bookworm", "a person who loves reading", "As a child she was a real bookworm."],
    ],
    time: [
      ["once in a blue moon", "very rarely", "He visits us once in a blue moon."],
      ["at the eleventh hour", "at the last possible moment", "The deal was signed at the eleventh hour."],
      ["in the nick of time", "just in time", "The doctor arrived in the nick of time."],
      ["call it a day", "stop working for now", "It is late, so let's call it a day."],
      ["kill time", "do something just to pass the time", "We played cards to kill time at the airport."],
    ],
  };

  APT.sim("v08-cards", {
    title: "guess the meaning, then tap the card",
    html: true,
    init(v) {
      if (!CARDS[v.theme]) v.theme = "talk";
      v.open = [];
      v.last = -1;
    },
    draw(v) {
      const themes = Object.keys(CARDS).map((k) => tile("t:" + k, k, k === v.theme ? "tile on" : "tile")).join("");
      const cards = CARDS[v.theme].map(([idiom, meaning], i) =>
        `<p>${tile("c:" + i, v.open.includes(i) ? `${idiom}: ${meaning}` : idiom, v.open.includes(i) ? "tile on" : "tile")}</p>`).join("");
      return `<p>${themes}</p>${cards}<p>${tile("hide", "hide them all")}</p>`;
    },
    work(v) {
      const list = CARDS[v.theme], card = list[v.last];
      return [
        `${v.open.length} of ${list.length} open. Say a meaning out loud before you tap.`,
        card ? `in a sentence: <b>${esc(card[2])}</b>` : `tap a card to see its meaning and the idiom used in a sentence`,
      ];
    },
    click(v, id) {
      const [kind, key] = id.split(":");
      if (kind === "t" && CARDS[key]) { v.theme = key; v.open = []; v.last = -1; }
      else if (kind === "hide") { v.open = []; v.last = -1; }
      else if (kind === "c") {
        const i = Number(key);
        if (v.open.includes(i)) { v.open = v.open.filter((x) => x !== i); v.last = -1; }
        else { v.open.push(i); v.last = i; }
      }
    },
  });

  // [sentence, the idiom in it, clues in the order to show them, options: [text, right?, why]]
  const GUESS = {
    hatchet: ["After weeks of arguing, the two brothers finally decided to bury the hatchet and sat down to dinner together.", "bury the hatchet",
      ["After weeks of arguing", "finally", "sat down to dinner together"], [
        ["hide a weapon", false, "that is only what the words say; nothing in the sentence is about weapons"],
        ["make peace", true, "right: the arguing ends and they eat together, so they made peace"],
        ["close a business", false, "nothing in the sentence is about business"],
        ["start a new fight", false, "the opposite: they sat down to dinner together"],
      ]],
    sword: ["The new rules are a double-edged sword: they cut costs but also slow down the work.", "a double-edged sword",
      ["cut costs", "but also slow down the work"], [
        ["a dangerous weapon", false, "that is only what the words say; rules are not weapons"],
        ["a clever plan", false, "the sentence does not praise the rules; it weighs them"],
        ["a strict rule", false, "nothing says the rules are strict, only what they do"],
        ["something with good and bad effects", true, "right: cutting costs is good, slowing the work is bad"],
      ]],
    teeth: ["Rahul passed the exam by the skin of his teeth; one mark less and he would have failed.", "by the skin of his teeth",
      ["passed", "one mark less and he would have failed"], [
        ["with full marks", false, "the opposite: one mark less and he would have failed"],
        ["by cheating", false, "nothing in the sentence says he did anything wrong"],
        ["only just", true, "right: he passed with one mark to spare"],
        ["after many attempts", false, "the sentence speaks of one exam, not many tries"],
      ]],
  };

  APT.sim("v08-guess", {
    title: "find the clues, then guess the idiom's meaning",
    html: true,
    init(v) {
      if (!GUESS[v.ex]) v.ex = "hatchet";
      v.shown = 0;
      v.tried = [];
      v.last = -1;
    },
    draw(v) {
      const [sentence, idiom, clues, opts] = GUESS[v.ex];
      let text = esc(sentence).replace(esc(idiom), `<b>${esc(idiom)}</b>`);
      for (const c of clues.slice(0, v.shown)) text = text.replace(esc(c), `<span style="color:var(--green);text-decoration:underline">${esc(c)}</span>`);
      const exs = Object.keys(GUESS).map((k) => tile("x:" + k, k, k === v.ex ? "tile on" : "tile")).join("");
      const tiles = opts.map(([o, ok], i) => tile("o:" + i, o, v.tried.includes(i) ? (ok ? "tile on" : "tile bad") : "tile")).join("");
      const more = v.shown < clues.length ? tile("clue", "show the next clue") : `<span class="tile used">all clues shown</span>`;
      return `<p>${exs}</p><p>${text}</p><p>${more}</p><p>${tiles}</p>`;
    },
    work(v) {
      const [, , clues, opts] = GUESS[v.ex], o = opts[v.last];
      return [
        v.shown ? `clue: "${esc(clues[v.shown - 1])}" (${v.shown} of ${clues.length} shown)` : `the idiom's own words mislead: the clues are in the rest of the sentence`,
        o ? `<b>${esc(o[0])}</b>: ${esc(o[2])}` : `when the clues make sense to you, tap the meaning that agrees with all of them`,
      ];
    },
    click(v, id) {
      const [kind, key] = id.split(":");
      if (kind === "x" && GUESS[key]) { v.ex = key; v.shown = 0; v.tried = []; v.last = -1; }
      else if (kind === "clue") v.shown = Math.min(v.shown + 1, GUESS[v.ex][2].length);
      else if (kind === "o") {
        const i = Number(key);
        if (!v.tried.includes(i)) v.tried.push(i);
        v.last = i;
      }
    },
  });

  // phrasal verbs: verb + small word = a new meaning
  const PAIRS = {
    look: { after: "take care of", for: "search for", into: "examine, investigate", up: "find in a book or a list", out: "be careful", over: "check quickly", on: "watch without taking part" },
    take: { after: "look or behave like an older relative", off: "leave the ground (a plane), or remove clothes", up: "start a hobby or a job", over: "take control of", in: "deceive, or give someone a home", out: "remove, or take someone to a meal", down: "write down", on: "accept work or a challenge", for: "wrongly think someone is (took him for a doctor)" },
    put: { off: "postpone", out: "stop a fire", up: "raise, or give someone a place to stay", on: "wear, or switch on", down: "write down, or crush a revolt", in: "give time or effort" },
    call: { off: "cancel", on: "visit", up: "phone", out: "shout, or criticise in public", for: "need, demand (the job calls for patience)", in: "ask an expert to come and help", after: "name after someone" },
    give: { up: "stop doing, or stop trying", in: "stop fighting, agree at last", out: "hand out, or run out (supplies)", off: "send out a smell, heat or light" },
    turn: { down: "refuse, or lower the volume", up: "arrive, or raise the volume", off: "stop a machine or a light", on: "start a machine, or attack suddenly", out: "prove to be, or come to an event", into: "change into", over: "hand to someone", in: "go to bed, or hand in work" },
    break: { down: "stop working, or lose control of one's feelings", out: "start suddenly (a war, a fire), or escape", up: "end a relationship", into: "enter by force", in: "enter by force, or interrupt", off: "end suddenly (talks)" },
  };
  const SMALL = { up: "up, complete", off: "away, stopping", out: "out, away, to the end", down: "down, less, onto paper", over: "across, control", in: "inside, giving way", on: "on, going on", after: "following", into: "inside, a change", for: "aim, looking" };

  APT.sim("v08-phrasal", {
    title: "a verb + a small word makes a new meaning",
    html: true,
    init(v) {
      if (!PAIRS[v.verb]) v.verb = "look";
      if (!SMALL[v.small]) v.small = "after";
    },
    draw(v) {
      const verbs = Object.keys(PAIRS).map((k) => tile("v:" + k, k, k === v.verb ? "tile on" : "tile")).join("");
      const smalls = Object.keys(SMALL).map((k) => tile("s:" + k, k, k === v.small ? "tile on" : PAIRS[v.verb][k] ? "tile" : "tile used")).join("");
      const m = PAIRS[v.verb][v.small];
      return `<p>verb: ${verbs}</p><p>small word: ${smalls}</p>` +
        `<p><b>${esc(v.verb)} ${esc(v.small)}</b> = ${m ? esc(m) : "not a common pair"}</p>`;
    },
    work(v) {
      const m = PAIRS[v.verb][v.small], n = Object.keys(PAIRS[v.verb]).length;
      return [
        m ? `<b>${esc(v.verb)} ${esc(v.small)}</b> means ${esc(m)}: it is not "${esc(v.verb)}" plus "${esc(v.small)}", it is a new word` : `"${esc(v.verb)} ${esc(v.small)}" is not a common phrasal verb: try a word that is not crossed out`,
        `"${esc(v.small)}" often carries the sense of ${esc(SMALL[v.small])}; "${esc(v.verb)}" pairs with ${n} small words here`,
      ];
    },
    click(v, id) {
      const [kind, key] = id.split(":");
      if (kind === "v" && PAIRS[key]) v.verb = key;
      else if (kind === "s" && SMALL[key]) v.small = key;
    },
  });
})();
