// Coding and Decoding: the alphabet folded in half, letters moving along it, and sentence codes.
(() => {
  const { svg, esc } = APT;
  const AB = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const mod26 = (n) => ((n % 26) + 26) % 26;
  const MARKS = [5, 10, 15, 20, 25];

  // ---------- A to M over Z to N: every column adds to 27
  APT.sim("l05-strip", {
    title: "letter positions, EJOTY and opposite letters (tap a letter)",
    controls: { n: { label: "letter", min: 1, max: 26, step: 1, v: 11 } },
    height: 5,
    draw(v, t, W) {
      const n = Math.round(v.n), pair = 27 - n, cw = Math.min(50, (W - 8) / 13), x0 = (W - 13 * cw) / 2;
      let out = "";
      for (let i = 0; i < 13; i++) {
        const x = x0 + i * cw, cx = x + cw / 2;
        for (const [pos, top] of [[i + 1, true], [26 - i, false]]) {
          const y = top ? 26 : 74, on = pos === n, opp = pos === pair, mark = MARKS.includes(pos);
          const box = svg.rect(x + 2, y, cw - 4, 32, on ? "s-red" : opp ? "s-blue" : "s-grey", on ? "f-yellow" : opp ? "f-blue" : null) +
            svg.text(cx, y + 22, AB[pos - 1], on ? "t-red" : opp ? "t-blue" : "t-ink", "middle") +
            svg.text(cx, top ? 18 : 124, String(pos), mark ? "t-red t-small" : "t-grey t-small", "middle");
          out += svg.hit(String(pos), box);
        }
        if (i === Math.min(n, pair) - 1) out += svg.line(cx, 58, cx, 74, "s-red");
      }
      out += svg.text(W / 2, 152, `${AB[n - 1]} = ${n}, its opposite ${AB[pair - 1]} = ${pair}: ${n} + ${pair} = 27`, "t-ink t-small", "middle");
      return out;
    },
    work(v) {
      const n = Math.round(v.n), pair = 27 - n, L = AB[n - 1];
      const near = MARKS.reduce((a, b) => (Math.abs(b - n) < Math.abs(a - n) ? b : a)), d = n - near;
      return [
        d === 0 ? `${L} is a landmark: E J O T Y are 5, 10, 15, 20, 25, so ${L} = <b>${n}</b>` :
          `the nearest landmark is ${AB[near - 1]} = ${near}, and ${L} is ${Math.abs(d)} ${d > 0 ? "after" : "before"} it: ${L} = <b>${n}</b>`,
        `the opposite of ${L} is ${AB[pair - 1]}: ${n} + ${pair} = 27, so the opposite of letter n is letter 27 - n`,
        `counted from Z, ${L} is the ${pair}${pair % 10 === 1 && pair !== 11 ? "st" : pair % 10 === 2 && pair !== 12 ? "nd" : pair % 10 === 3 && pair !== 13 ? "rd" : "th"} letter (27 - ${n})`,
      ];
    },
    click(v, id) {
      v.n = Number(id);
    },
  });

  // ---------- every letter of a word moved along the alphabet
  function code(v) {
    const word = v.word, k = Math.round(v.k), src = v.mode === "backwards" ? word.split("").reverse().join("") : word;
    const rows = src.split("").map((L, i) => {
      const s = AB.indexOf(L), delta = v.mode === "opposite" ? 25 - 2 * s : v.mode === "growing" ? k + i : k;
      return { L, s, delta, f: mod26(s + delta) };
    });
    return { src, rows, out: rows.map((r) => AB[r.f]).join("") };
  }
  APT.sim("l05-shift", {
    title: "move every letter along the alphabet",
    controls: {
      k: { label: "move", min: -13, max: 13, step: 1, v: 1 },
      mode: { label: "code", pick: ["move", "growing", "opposite", "backwards"], v: "move" },
    },
    height: 5,
    play: 3,
    init(v) {
      v.word = String(v.word || "CAT").toUpperCase().replace(/[^A-Z]/g, "").slice(0, 9) || "CAT";
    },
    draw(v, t, W) {
      const c = code(v), n = c.rows.length, cw = Math.min(72, (W - 16) / n), x0 = (W - n * cw) / 2;
      let out = "";
      c.rows.forEach((r, i) => {
        const cx = x0 + i * cw + cw / 2, now = mod26(r.s + Math.round(t * r.delta)), done = t >= 1;
        out += svg.text(cx, 30, r.L, "t-big", "middle") + svg.text(cx, 50, String(r.s + 1), "t-grey t-small", "middle");
        out += svg.arrow(cx, 58, cx, 96, "s-grey");
        const label = v.mode === "opposite" ? "↔" : (r.delta >= 0 ? "+" : "-") + Math.abs(r.delta);
        if (cw > 30 || i % 2 === 0) out += svg.text(cx + 5, 82, label, "t-orange t-small");
        out += svg.text(cx, 122, AB[now], done ? "t-big t-red" : "t-big t-blue", "middle") + svg.text(cx, 142, String(now + 1), "t-grey t-small", "middle");
      });
      return out;
    },
    work(v) {
      const c = code(v), k = Math.round(v.k);
      const rule = {
        move: `every letter moves ${Math.abs(k)} place${Math.abs(k) === 1 ? "" : "s"} ${k < 0 ? "back" : "forward"}; after Z comes A again, before A comes Z`,
        growing: `the moves grow: the 1st letter moves ${k}, the 2nd ${k + 1}, the 3rd ${k + 2}, and so on`,
        opposite: `every letter swaps with its opposite, the one whose position adds with it to 27`,
        backwards: `turn the word round first (${v.word} becomes ${c.src}), then move each letter ${k}`,
      }[v.mode];
      const sums = c.rows.map((r) => {
        if (v.mode === "opposite") return `${r.L} ${r.s + 1} → 27 - ${r.s + 1} = ${r.f + 1} ${AB[r.f]}`;
        const raw = r.s + 1 + r.delta, fix = raw > 26 ? ` - 26 = ${raw - 26}` : raw < 1 ? ` + 26 = ${raw + 26}` : "";
        return `${r.L} ${r.s + 1} ${r.delta < 0 ? "-" : "+"} ${Math.abs(r.delta)} = ${raw}${fix} ${AB[r.f]}`;
      });
      return [rule, sums.join(", "), `${v.word} → <b>${c.out}</b>`];
    },
  });

  // ---------- sentence codes: a word's code is in every sentence that has the word
  const SETS = {
    A: [["green tea is hot", "pa ki ro mu"], ["tea was hot", "ki ne mu"], ["hot green leaf", "mu pa so"]],
    B: [["sky is blue", "ta lo vi"], ["blue sea", "vi ka"], ["sea is deep", "ka ta su"]],
  };
  function study(set) {
    const s = SETS[set].map(([w, c]) => ({ words: w.split(" "), codes: c.split(" ") }));
    const words = [...new Set(s.flatMap((x) => x.words))];
    const common = (w) => s.filter((x) => x.words.includes(w)).map((x) => x.codes).reduce((a, b) => a.filter((c) => b.includes(c)));
    const known = {};
    for (let round = 0; round < 8; round++) {
      for (const w of words) {
        if (known[w]) continue;
        const left = common(w).filter((c) => !Object.entries(known).some(([u, k]) => u !== w && k === c));
        if (left.length === 1) known[w] = left[0];
      }
    }
    return { s, words, common, known };
  }
  APT.sim("l05-words", {
    title: "tap a word to find its code",
    controls: { set: { label: "sentences", pick: Object.keys(SETS), v: "A" } },
    html: true,
    draw(v) {
      const st = study(v.set), w = st.words.includes(v.word) ? v.word : "", cand = w ? st.common(w) : [];
      return st.s.map((x, i) => {
        const has = w && x.words.includes(w);
        const words = x.words.map((u) => `<span class="${u === w ? "tile on" : "tile"}" data-hit="${esc(u)}" role="button" tabindex="0">${esc(u)}</span>`).join("");
        const codes = x.codes.map((c) => {
          const cls = !w ? "tile" : !has ? "tile used" : c === st.known[w] ? "tile on" : cand.includes(c) ? "tile bad" : "tile";
          return `<span class="${cls}">${esc(c)}</span>`;
        }).join("");
        return `<p>${i + 1}. ${words} → ${codes}</p>`;
      }).join("");
    },
    work(v) {
      const st = study(v.set), w = st.words.includes(v.word) ? v.word : "";
      if (!w) return ["tap any word in the sentences above", "its code must appear in the code of every sentence that has the word"];
      const where = st.s.map((x, i) => (x.words.includes(w) ? i + 1 : 0)).filter(Boolean), cand = st.common(w);
      const others = cand.filter((c) => c !== st.known[w]).map((c) => `${c} is "${Object.keys(st.known).find((u) => st.known[u] === c)}"`);
      return [
        `"${esc(w)}" is in sentence${where.length > 1 ? "s" : ""} ${where.join(" and ")}; the codes in ${where.length > 1 ? "all of them" : "it"}: ${cand.join(", ")}`,
        (others.length ? `cross out the codes that belong to other words (${others.join(", ")}), so ` : `only one code fits, so `) + `"${esc(w)}" = <b>${st.known[w]}</b>`,
      ];
    },
    click(v, id) {
      v.word = id;
    },
  });
})();
