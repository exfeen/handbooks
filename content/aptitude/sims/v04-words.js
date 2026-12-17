// One Word Substitutes: build a word from its parts, and cards that hide the word until tapped.
(() => {
  const { esc } = APT;
  const tag = (s, colour) => `<span style="color:var(--${colour})">${esc(s)}</span>`;
  const tile = (id, text, cls = "tile") => `<span class="${cls}" data-hit="${esc(id)}" role="button" tabindex="0">${esc(text)}</span>`;

  // each ending, what it means, and the first parts it goes with:
  // first part: [what the part means, the word, what the word means]
  const ENDS = {
    logy: {
      means: "the study of",
      roots: {
        bio: ["life", "biology", "the study of living things"],
        geo: ["the earth", "geology", "the study of the earth's rocks and how they formed"],
        zoo: ["animals", "zoology", "the study of animals"],
        ornitho: ["bird", "ornithology", "the study of birds"],
        entomo: ["insect", "entomology", "the study of insects"],
        etymo: ["the true sense of a word", "etymology", "the study of where words come from"],
        psycho: ["the mind", "psychology", "the study of the mind and behaviour"],
        seismo: ["shaking", "seismology", "the study of earthquakes"],
        geronto: ["old man", "gerontology", "the study of old age"],
        dermato: ["skin", "dermatology", "the branch of medicine that deals with the skin"],
      },
    },
    graphy: {
      means: "writing or drawing",
      roots: {
        bio: ["life", "biography", "the story of a person's life, written by someone else"],
        autobio: ["self + life", "autobiography", "the story of a person's life, written by that person"],
        geo: ["the earth", "geography", "the study and description of the earth's surface"],
        calli: ["beautiful", "calligraphy", "the art of beautiful handwriting"],
        carto: ["map", "cartography", "the making of maps"],
        ortho: ["correct", "orthography", "the correct way of spelling words"],
      },
    },
    cracy: {
      means: "rule by",
      roots: {
        demo: ["the people", "democracy", "government by the people, through the people they elect"],
        auto: ["self", "autocracy", "rule by one person who holds all the power"],
        theo: ["god", "theocracy", "rule by religious leaders in the name of god"],
        pluto: ["wealth", "plutocracy", "rule by the rich"],
        aristo: ["the best (by birth)", "aristocracy", "rule by a noble class, born to rank"],
        bureau: ["office (French)", "bureaucracy", "rule by officials and their rules"],
        geronto: ["old man", "gerontocracy", "rule by old people"],
        merito: ["merit, worth", "meritocracy", "rule by people chosen for their ability"],
      },
    },
    archy: {
      means: "rule, ruler",
      roots: {
        mon: ["one", "monarchy", "rule by a king or queen"],
        olig: ["few", "oligarchy", "rule by a small group"],
        an: ["without", "anarchy", "no government at all: disorder"],
        patri: ["father", "patriarchy", "a society led by men, with power passed down the male line"],
        matri: ["mother", "matriarchy", "a society led by women, with power passed down the female line"],
      },
    },
    phobia: {
      means: "fear of",
      roots: {
        hydro: ["water", "hydrophobia", "fear of water"],
        acro: ["height, top", "acrophobia", "fear of heights"],
        claustro: ["closed in", "claustrophobia", "fear of closed or narrow spaces"],
        agora: ["market place", "agoraphobia", "fear of open or crowded public places"],
        xeno: ["stranger", "xenophobia", "fear or dislike of foreigners"],
        nycto: ["night", "nyctophobia", "fear of the dark"],
        arachno: ["spider", "arachnophobia", "fear of spiders"],
        glosso: ["tongue", "glossophobia", "fear of speaking in public"],
      },
    },
    phile: {
      means: "lover of",
      roots: {
        biblio: ["book", "bibliophile", "a person who loves or collects books"],
        cine: ["moving picture", "cinephile", "a person who loves films"],
        audio: ["hearing", "audiophile", "a person who loves high quality sound"],
        anglo: ["English", "anglophile", "a person who admires England and its ways"],
      },
    },
    mania: {
      means: "madness, a wild urge",
      roots: {
        klepto: ["steal", "kleptomania", "an urge to steal that a person cannot control"],
        pyro: ["fire", "pyromania", "an urge to start fires"],
        megalo: ["great", "megalomania", "a belief in one's own power and greatness"],
        biblio: ["book", "bibliomania", "a wild passion for collecting books"],
      },
    },
    cide: {
      means: "killing of",
      roots: {
        homi: ["human being", "homicide", "the killing of one person by another"],
        sui: ["oneself", "suicide", "the killing of oneself"],
        patri: ["father", "patricide", "the killing of one's father"],
        matri: ["mother", "matricide", "the killing of one's mother"],
        fratri: ["brother", "fratricide", "the killing of one's brother"],
        sorori: ["sister", "sororicide", "the killing of one's sister"],
        infanti: ["infant", "infanticide", "the killing of a baby"],
        regi: ["king", "regicide", "the killing of a king"],
        geno: ["race, kind", "genocide", "the killing of a whole race or group of people"],
        insecti: ["insect", "insecticide", "a chemical that kills insects"],
      },
    },
  };

  APT.sim("v04-build", {
    title: "build a word: first part + ending = meaning",
    html: true,
    init(v) {
      if (!ENDS[v.end]) v.end = "phobia";
      if (!ENDS[v.end].roots[v.root]) v.root = Object.keys(ENDS[v.end].roots)[0];
    },
    draw(v) {
      const end = ENDS[v.end], [rm, word] = end.roots[v.root];
      const ends = Object.keys(ENDS).map((e) => tile("e:" + e, "-" + e, e === v.end ? "tile on" : "tile")).join("");
      const roots = Object.keys(end.roots).map((r) => tile("r:" + r, r, r === v.root ? "tile on" : "tile")).join("");
      return `<p>ending: ${ends}</p><p>first part: ${roots}</p>` +
        `<p>${tag(v.root, "topic")} (${esc(rm)}) + ${tag("-" + v.end, "accent")} (${esc(end.means)}) = <b>${esc(word)}</b></p>`;
    },
    work(v) {
      const end = ENDS[v.end], [rm, word, meaning] = end.roots[v.root];
      return [
        `"${esc(v.root)}" means ${esc(rm)} and "-${esc(v.end)}" means ${esc(end.means)}`,
        `so <b>${esc(word)}</b> is ${esc(meaning)}`,
      ];
    },
    click(v, id) {
      const [kind, key] = id.split(":");
      if (kind === "e" && ENDS[key]) {
        v.end = key;
        if (!ENDS[key].roots[v.root]) v.root = Object.keys(ENDS[key].roots)[0];
      } else if (kind === "r" && ENDS[v.end].roots[key]) v.root = key;
    },
  });

  // [the phrase, the word, how to remember it]
  const CARDS = {
    people: [
      ["one who can speak many languages", "polyglot", "poly (many) + glot (tongue)"],
      ["one who hates mankind", "misanthrope", "mis (hate) + anthrope (human)"],
      ["one who loves mankind and gives to help others", "philanthropist", "phil (love) + anthrop (human)"],
      ["one who hates women", "misogynist", "mis (hate) + gyn (woman)"],
      ["one who does not believe in god", "atheist", "a (without) + theos (god)"],
      ["one who believes nothing can be known about god", "agnostic", "a (without) + gnosis (knowledge)"],
      ["one who collects coins", "numismatist", "numisma is Greek for coin"],
      ["one who collects stamps", "philatelist", "no helpful parts: learn it as it is"],
      ["one who leaves his country to live in another", "emigrant", "e- (out of), as in exit"],
      ["one who comes into a country to live there", "immigrant", "im- (into), as in import"],
      ["one who walks in his sleep", "somnambulist", "somnus (sleep) + ambulare (to walk)"],
      ["one who eats too much", "glutton", "no helpful parts: learn it as it is"],
    ],
    fears: [
      ["fear of heights", "acrophobia", "acro (top), as in acrobat"],
      ["fear of water", "hydrophobia", "hydro (water), as in hydro power"],
      ["fear of closed spaces", "claustrophobia", "claustro (closed), as in cloister"],
      ["fear of open or crowded places", "agoraphobia", "agora: the open market of a Greek town"],
      ["fear or dislike of foreigners", "xenophobia", "xeno (stranger)"],
      ["fear of the dark", "nyctophobia", "nycto (night)"],
      ["an urge to steal", "kleptomania", "klepto (steal) + mania (wild urge)"],
      ["an urge to set things on fire", "pyromania", "pyro (fire), as in pyre"],
    ],
    government: [
      ["rule by the people", "democracy", "demos (people) + kratos (rule)"],
      ["rule by one person with total power", "autocracy", "auto (self)"],
      ["rule by a king or queen", "monarchy", "mono (one) + archy (rule)"],
      ["rule by a few", "oligarchy", "oligos (few)"],
      ["rule by the rich", "plutocracy", "ploutos (wealth)"],
      ["rule by religious leaders", "theocracy", "theos (god)"],
      ["rule by a noble class", "aristocracy", "aristos (best, by birth)"],
      ["rule by officials", "bureaucracy", "bureau (office)"],
      ["no government at all", "anarchy", "an (without) + archy (rule)"],
    ],
    killing: [
      ["killing of a human being", "homicide", "homo (man)"],
      ["killing of oneself", "suicide", "sui (of oneself)"],
      ["killing of one's father", "patricide", "pater (father)"],
      ["killing of one's mother", "matricide", "mater (mother)"],
      ["killing of one's brother", "fratricide", "frater (brother), as in fraternity"],
      ["killing of a king", "regicide", "rex, regis (king), as in regal"],
      ["killing of a baby", "infanticide", "infant (baby)"],
      ["killing of a whole race or group", "genocide", "genos (race, kind)"],
    ],
    studies: [
      ["study of birds", "ornithology", "ornis (bird)"],
      ["study of insects", "entomology", "entomon (insect)"],
      ["study of the origin of words", "etymology", "etymon (true sense)"],
      ["study of earthquakes", "seismology", "seismos (shaking)"],
      ["study of old age", "gerontology", "geron (old man)"],
      ["study of mankind and its cultures", "anthropology", "anthropos (human)"],
      ["art of beautiful handwriting", "calligraphy", "kallos (beauty) + graphy (writing)"],
      ["making of maps", "cartography", "carta (map, chart)"],
    ],
    places: [
      ["a place where bees are kept", "apiary", "apis (bee)"],
      ["a place where birds are kept", "aviary", "avis (bird), as in aviation"],
      ["a place where grain is stored", "granary", "grain"],
      ["a place where weapons are stored", "arsenal", "no helpful parts: learn it as it is"],
      ["a place where aircraft are kept", "hangar", "not hanger, which holds clothes"],
      ["a place where coins are made", "mint", "no helpful parts: learn it as it is"],
      ["a place where dead bodies are kept", "mortuary", "mors, mortis (death), as in mortal"],
      ["a place where monks live", "monastery", "monk"],
      ["a place where old records are kept", "archives", "no helpful parts: learn it as it is"],
    ],
    groups: [
      ["a group of lions", "pride", "learn the pair as it is"],
      ["a group of bees", "swarm", "learn the pair as it is"],
      ["a group of wolves", "pack", "learn the pair as it is"],
      ["a group of fish", "school", "learn the pair as it is"],
      ["a group of ships", "fleet", "learn the pair as it is"],
      ["a group of sailors on a ship", "crew", "learn the pair as it is"],
      ["a group of actors or dancers", "troupe", "not troop, which is soldiers"],
      ["a group of judges", "bench", "they sit on the bench of a court"],
      ["a group of cattle", "herd", "learn the pair as it is"],
    ],
  };

  APT.sim("v04-cards", {
    title: "say the word, then tap the card to check",
    html: true,
    init(v) {
      if (!CARDS[v.theme]) v.theme = "people";
      v.open = [];
      v.last = -1;
    },
    draw(v) {
      const themes = Object.keys(CARDS).map((k) => tile("t:" + k, k, k === v.theme ? "tile on" : "tile")).join("");
      const cards = CARDS[v.theme].map(([clue, word], i) =>
        `<p>${tile("c:" + i, v.open.includes(i) ? `${clue}: ${word}` : clue, v.open.includes(i) ? "tile on" : "tile")}</p>`).join("");
      return `<p>${themes}</p>${cards}<p>${tile("hide", "hide them all")}</p>`;
    },
    work(v) {
      const list = CARDS[v.theme], card = list[v.last];
      return [
        `${v.open.length} of ${list.length} open. Say the word to yourself before you tap: that is what makes it stick.`,
        card ? `<b>${esc(card[1])}</b>: ${esc(card[2])}` : `tap a card to see the word and the part that gives it away`,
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
})();
