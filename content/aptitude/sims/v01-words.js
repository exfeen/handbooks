// Ordering of words: build a sentence from labelled pieces, and the fixed order of describing words.
// In a question's "sim:" line a space is written as _ (the line is split at spaces).
(() => {
  const { esc } = APT;
  const un = (s) => String(s ?? "").replace(/_/g, " ").replace(/\s+/g, " ").trim();
  const split = (s) => String(s ?? "").split("|").map(un).filter(Boolean);
  const L = (i) => String.fromCharCode(80 + i);   // 0 -> P, 1 -> Q ...

  // Labelled pieces P, Q, R... in the order the question gives them; tap them in the right order.
  //   items=was_caught|last_night|the_thief|by_the_police   the pieces, P first
  //   order=RPSQ                                             the right order
  //   roles=verb|time|subject|by_whom                        optional: what each piece does
  //   start=The_old_man  end=quietly.                        optional: fixed words before and after
  APT.sim("v01-build", {
    title: "build the sentence: subject, verb, then the rest",
    html: true,
    init(v) {
      v.list = split(v.items);
      if (v.list.length < 2) throw new Error("v01-build needs items=P|Q|R");
      v.want = String(v.order || "").replace(/[^A-Z]/g, "").split("").map((c) => c.charCodeAt(0) - 80);
      if (v.want.length !== v.list.length || new Set(v.want).size !== v.want.length || v.want.some((i) => i < 0 || i >= v.list.length)) {
        throw new Error("order must use each piece's letter once");
      }
      v.role = split(v.roles);
      if (v.role.length && v.role.length !== v.list.length) throw new Error("give one role for each piece");
      v.first = un(v.start);
      v.last = un(v.end);
      v.built = [];
      v.bad = -1;
    },
    draw(v) {
      const tiles = v.list.map((p, i) => {
        const used = v.built.includes(i), cls = used ? "tile used" : i === v.bad ? "tile bad" : "tile";
        return `<span class="${cls}"${used ? "" : ` data-hit="${i}" role="button" tabindex="0"`}>${esc(L(i) + ": " + p)}</span>`;
      }).join("");
      const done = v.built.length === v.list.length;
      const words = [v.first, ...v.built.map((i) => v.list[i])].filter(Boolean).join(" ");
      const tail = v.last ? (/^[.,?!]/.test(v.last) ? v.last : " " + v.last) : "";
      const rest = done ? tail + "  ✓" : " ___" + tail;
      let out = `<p>${tiles}</p><p class="slot">${done ? "the sentence: " : "so far: "}${esc(words)}${esc(rest)}</p>`;
      if (v.role.length) {
        const roles = v.built.map((i) => `${L(i)} ${v.role[i]}`).join(", ");
        out += `<p class="slot">jobs: ${esc(roles || "each piece shows its job once it is placed")}</p>`;
      }
      return out;
    },
    work(v) {
      const n = v.built.length, rule = "the usual order: subject, verb, object, then how, where and when";
      if (n === v.list.length) return [rule, `the order is <b>${v.built.map(L).join(" ")}</b>`];
      if (v.bad >= 0) {
        const need = v.want[n];
        if (v.role.length) return [rule, `not yet: ${L(v.bad)} (${esc(v.role[v.bad])}) does not come next. The piece needed now is the ${esc(v.role[need])}.`];
        return [rule, `not yet: "${esc(v.list[v.bad])}" does not come next`];
      }
      const before = n ? v.list[v.built[n - 1]] : v.first;
      return [rule, before ? `good. Which piece follows "${esc(before)}"?` : `find the verb, then its subject: which piece starts the sentence?`];
    },
    click(v, id) {
      const i = Number(id);
      if (i === v.want[v.built.length]) { v.built.push(i); v.bad = -1; } else v.bad = i;
    },
  });

  // Describing words before a noun: tap words, and they always take their group's place.
  //   words=old|lovely|wooden     optional: the words chosen at the start
  const GROUPS = [
    ["opinion", ["lovely", "ugly"]],
    ["size", ["big", "small"]],
    ["age", ["old", "new"]],
    ["shape", ["round", "square"]],
    ["colour", ["brown", "white"]],
    ["origin", ["Indian", "Italian"]],
    ["material", ["wooden", "glass"]],
    ["purpose", ["dining", "coffee"]],
  ];
  const ALL = GROUPS.flatMap(([g, ws], gi) => ws.map((w) => ({ w, g, gi })));
  const SHOWN = APT.shuffle(ALL.map((_, i) => i), 11);
  APT.sim("v01-adj", {
    title: "describing words take their places: opinion, size, age, shape, colour, origin, material, purpose",
    html: true,
    init(v) {
      v.on = {};
      for (const w of split(v.words)) {
        const k = ALL.findIndex((x) => x.w.toLowerCase() === w.toLowerCase());
        if (k < 0) throw new Error(`no describing word ${w} here`);
        v.on[ALL[k].gi] = k;
      }
    },
    draw(v) {
      const tiles = SHOWN.map((k) => {
        const on = v.on[ALL[k].gi] === k;
        return `<span class="${on ? "tile on" : "tile"}" data-hit="${k}" role="button" tabindex="0">${esc(ALL[k].w)}</span>`;
      }).join("");
      const order = GROUPS.map(([g], i) => `${i + 1} ${g}`).join(", ");
      return `<p>${tiles}</p><p class="slot">the places: ${order}, then the noun</p>` +
        `<p>the phrase: <b>${esc(phrase(v))}</b></p>`;
    },
    work(v) {
      const chosen = GROUPS.map((_, gi) => v.on[gi]).filter((k) => k != null);
      return [
        `tap words to add or take away; one word per group, and each group has a fixed place (say OSASCOMP to remember it)`,
        chosen.length ? `here: ${chosen.map((k) => `${ALL[k].w} (${ALL[k].gi + 1} ${ALL[k].g})`).join(", ")}, so <b>${esc(phrase(v))}</b>` : `no words yet: tap two or three and watch where each one goes`,
      ];
    },
    click(v, id) {
      const k = Number(id), gi = ALL[k].gi;
      if (v.on[gi] === k) delete v.on[gi]; else v.on[gi] = k;
    },
  });
  function phrase(v) {
    const ws = GROUPS.map((_, gi) => v.on[gi]).filter((k) => k != null).map((k) => ALL[k].w);
    const next = ws.length ? ws[0] : "table";
    return [/^[aeiou]/i.test(next) ? "an" : "a", ...ws, "table"].join(" ");
  }
})();
