// Puzzles: a table to tick and cross for matching puzzles, slots to fill for order, day and floor
// puzzles, and a row of people counted from both ends. The boards try every way the puzzle could
// go, so they can say how many ways still fit your marks and which clue your marks break.
(() => {
  const { svg, esc } = APT;
  const COL = { yes: "var(--green)", no: "var(--accent)", open: "var(--ink-3)" };
  const nth = (n) => n + (n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th");

  // every order of 0..n-1, worked out once for each n
  const PERMS = {};
  function perms(n) {
    if (PERMS[n]) return PERMS[n];
    const out = [], a = [...Array(n).keys()];
    const go = (k) => {
      if (k === n) { out.push(a.slice()); return; }
      for (let i = k; i < n; i++) { [a[k], a[i]] = [a[i], a[k]]; go(k + 1); [a[k], a[i]] = [a[i], a[k]]; }
    };
    go(0);
    return (PERMS[n] = out);
  }

  // what the clues say about the ways that fit the marks: for each clue, true in all, in none, or in some
  function judge(clues, ways, test) {
    const seen = clues.map(() => [false, false]);
    let fit = 0;
    for (const w of ways) {
      let all = true;
      clues.forEach((c, i) => { const ok = !!test(c, w); seen[i][ok ? 0 : 1] = true; if (!ok) all = false; });
      if (all) fit++;
    }
    return { fit, state: seen.map(([t, f]) => (t && !f ? "yes" : f && !t ? "no" : "open")) };
  }
  function clueLines(clues, state) {
    const mark = { yes: "✓", no: "✗", open: "·" };
    return clues.map((c, i) => `<p><span style="color:${COL[state[i]]}">${mark[state[i]]}</span> ${i + 1}. ${esc(c[0])}</p>`).join("");
  }
  const say = (k) => `${k} ${k === 1 ? "way fits" : "ways fit"}`;

  // ---------- matching puzzles: rows are the things to match, columns are the people
  const MATCH = {
    colours: {
      people: ["Asha", "Bala", "Chitra", "Dev"],
      cats: [["colour", ["red", "blue", "green", "yellow"]]],
      clues: [
        ["Bala likes neither red nor green.", (g) => !["red", "green"].includes(g.colour("Bala"))],
        ["Chitra likes blue.", (g) => g.colour("Chitra") === "blue"],
        ["Dev does not like red.", (g) => g.colour("Dev") !== "red"],
        ["Asha does not like yellow.", (g) => g.colour("Asha") !== "yellow"],
      ],
    },
    jobs: {
      people: ["Arun", "Bina", "Chetan", "Deepa", "Esha"],
      cats: [["job", ["doctor", "engineer", "lawyer", "pilot", "teacher"]], ["city", ["Delhi", "Jaipur", "Kochi", "Pune", "Surat"]]],
      clues: [
        ["The pilot lives in Kochi.", (g) => g.city(g.who("job", "pilot")) === "Kochi"],
        ["Bina lives in Pune, but she is not the doctor.", (g) => g.city("Bina") === "Pune" && g.job("Bina") !== "doctor"],
        ["Chetan is the teacher and lives in neither Delhi nor Surat.", (g) => g.job("Chetan") === "teacher" && !["Delhi", "Surat"].includes(g.city("Chetan"))],
        ["Arun lives in Delhi and is neither the pilot nor the lawyer.", (g) => g.city("Arun") === "Delhi" && !["pilot", "lawyer"].includes(g.job("Arun"))],
        ["The doctor lives in Surat.", (g) => g.city(g.who("job", "doctor")) === "Surat"],
        ["Deepa does not live in Kochi.", (g) => g.city("Deepa") !== "Kochi"],
      ],
    },
  };
  // every full answer to a matching puzzle: for each kind, which value each person has
  function matchWays(P) {
    if (P.all) return P.all;
    const n = P.people.length, lists = P.cats.map(() => perms(n));
    let ways = [[]];
    for (const l of lists) ways = ways.flatMap((w) => l.map((p) => [...w, p]));
    return (P.all = ways.map((w) => {
      const g = { who: (cat, val) => { const c = P.cats.findIndex((x) => x[0] === cat), j = P.cats[c][1].indexOf(val); return P.people[w[c].indexOf(j)]; }, w };
      P.cats.forEach(([name, vals], c) => { g[name] = (person) => vals[w[c][P.people.indexOf(person)]]; });
      return g;
    }));
  }

  APT.sim("l06-match", {
    title: "tap a box: once for a tick, twice for a cross, three times to clear",
    html: true,
    init(v) {
      if (!MATCH[v.puzzle]) v.puzzle = "colours";
      v.marks = {};
    },
    draw(v, t, W) {
      const P = MATCH[v.puzzle], n = P.people.length, left = 84;
      const cw = Math.max(36, Math.min(56, Math.floor((W - left - 8) / n)));
      const rows = 1 + P.cats.reduce((s, c) => s + 1 + c[1].length, 0), H = rows * 32;
      let out = "", y = 0;
      P.people.forEach((p, i) => { out += svg.text(left + cw * i + cw / 2, 22, cw > 50 ? p : p[0], "t-blue", "middle"); });
      y = 32;
      P.cats.forEach(([name, vals], c) => {
        out += svg.text(4, y + 22, name, "t-grey t-small");
        y += 32;
        vals.forEach((val, j) => {
          out += svg.text(left - 8, y + 21, val, "t-ink t-small", "end");
          P.people.forEach((p, i) => {
            const k = `${c}:${j}:${i}`, m = v.marks[k] || 0, x = left + cw * i;
            // a tick in the same row or column rules this box out: show that as a faint cross
            const ruled = !m && vals.some((_, jj) => jj !== j && v.marks[`${c}:${jj}:${i}`] === 1) || !m && P.people.some((_, ii) => ii !== i && v.marks[`${c}:${j}:${ii}`] === 1);
            const box = svg.rect(x + 3, y + 3, cw - 6, 26, "s-grey", m === 1 ? "f-green" : m === 2 ? "f-red" : "f-paper") +
              (m === 1 ? svg.text(x + cw / 2, y + 22, "✓", "t-green", "middle") : m === 2 ? svg.text(x + cw / 2, y + 22, "✗", "t-red", "middle") :
                ruled ? svg.text(x + cw / 2, y + 22, "✗", "t-grey", "middle") : "");
            out += svg.hit("c:" + k, box);
          });
          y += 32;
        });
      });
      const key = cw > 50 ? "" : `<p style="color:var(--ink-3)">${P.people.map((p) => esc(p[0] + " = " + p)).join(", ")}</p>`;
      const r = this.state(v);
      return key + `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${out}</svg>` + clueLines(P.clues, r.state);
    },
    state(v) {
      const P = MATCH[v.puzzle], marks = Object.entries(v.marks).filter(([, m]) => m);
      const ways = matchWays(P).filter((g) => marks.every(([k, m]) => {
        const [c, j, i] = k.split(":").map(Number);
        return (g.w[c][i] === j) === (m === 1);
      }));
      return { ...judge(P.clues, ways, (c, g) => c[1](g)), marks: marks.length };
    },
    work(v) {
      const r = this.state(v), broken = r.state.indexOf("no");
      return [
        r.marks ? `${say(r.fit)} every clue and your marks` : `no marks yet: the clues allow ${r.fit} ${r.fit === 1 ? "way" : "ways"} in all`,
        r.fit === 0 ? `clue ${broken + 1 || "?"} cannot hold with your marks: clear the last mark you made` :
          r.state.every((s) => s === "yes") && r.fit === 1 ? `<b>solved</b>: every clue holds, and nothing else could` :
          `start with clues that say "is"; then cross what the "not" clues rule out, and look for a row with one box left (a grey cross is one a tick already rules out)`,
      ];
    },
    click(v, id) {
      const k = id.slice(2);
      v.marks[k] = ((v.marks[k] || 0) + 1) % 3;
    },
  });

  // ---------- order, day and floor puzzles: tap a name, then the place it goes
  const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const ORDER = {
    heights: {
      layout: "stack", people: ["P", "Q", "R", "S", "T"], label: (k) => (k === 1 ? "tallest" : k === 5 ? "shortest" : nth(k)),
      top: 1,
      clues: [
        ["P is taller than Q.", (s) => s.P < s.Q],
        ["R is taller than P but shorter than S.", (s) => s.S < s.R && s.R < s.P],
        ["S is not the tallest.", (s) => s.S !== 1],
      ],
    },
    unsure: {
      layout: "stack", people: ["P", "Q", "R", "S", "T"], label: (k) => (k === 1 ? "tallest" : k === 5 ? "shortest" : nth(k)),
      top: 1,
      clues: [
        ["P is taller than Q and R.", (s) => s.P < s.Q && s.P < s.R],
        ["S is taller than P.", (s) => s.S < s.P],
        ["T is shorter than S.", (s) => s.T > s.S],
      ],
    },
    days: {
      layout: "row", people: ["J", "K", "L", "M", "N"], label: (k) => DAYS[k - 1],
      clues: [
        ["K goes on the day just after J.", (s) => s.K === s.J + 1],
        ["L goes on Wednesday or Friday.", (s) => s.L === 3 || s.L === 5],
        ["M goes later than N, but not on the day just after N.", (s) => s.M > s.N + 1],
        ["L does not go on a day next to K's.", (s) => Math.abs(s.L - s.K) !== 1],
      ],
    },
    floors: {
      layout: "stack", people: ["U", "V", "W", "X", "Y"], label: (k) => "floor " + k,
      top: 5,
      clues: [
        ["W lives on an odd-numbered floor, somewhere above V.", (s) => s.W % 2 === 1 && s.W > s.V],
        ["X lives on the floor just below Y.", (s) => s.X === s.Y - 1],
        ["U and W live on floors next to each other.", (s) => Math.abs(s.U - s.W) === 1],
        ["V does not live on floor 1, the lowest.", (s) => s.V !== 1],
      ],
    },
  };

  APT.sim("l06-order", {
    title: "tap a name, then the place it goes; tap a placed name to take it back",
    html: true,
    init(v) {
      if (!ORDER[v.puzzle]) v.puzzle = "heights";
      v.at = {};
      v.sel = "";
    },
    draw(v, t, W) {
      const P = ORDER[v.puzzle], n = P.people.length;
      const tiles = P.people.map((p) => {
        if (v.at[p]) return `<span class="tile used">${esc(p)}</span>`;
        return `<span class="tile${v.sel === p ? " on" : ""}" data-hit="p:${p}" role="button" tabindex="0">${esc(p)}</span>`;
      }).join("");
      const who = {};
      for (const [p, k] of Object.entries(v.at)) who[k] = p;
      let out = "", H;
      if (P.layout === "row") {
        const bw = Math.min(90, Math.floor((W - 8) / n));
        H = 96;
        for (let k = 1; k <= n; k++) {
          const x = 4 + (k - 1) * bw;
          out += svg.text(x + bw / 2, 22, P.label(k), "t-grey t-small", "middle");
          out += svg.hit("s:" + k, svg.rect(x + 3, 34, bw - 6, 54, "s-ink", who[k] ? "f-blue" : "f-paper") +
            (who[k] ? svg.text(x + bw / 2, 68, who[k], "t-blue t-big", "middle") : ""));
        }
      } else {
        H = n * 32 + 16;
        const lw = 84, bw = Math.min(160, W - lw - 12);
        for (let r = 0; r < n; r++) {
          const k = P.top === 1 ? r + 1 : n - r, y = 8 + r * 32;
          out += svg.text(lw - 10, y + 21, P.label(k), "t-grey t-small", "end");
          out += svg.hit("s:" + k, svg.rect(lw, y + 2, bw, 28, "s-ink", who[k] ? "f-blue" : "f-paper") +
            (who[k] ? svg.text(lw + bw / 2, y + 22, who[k], "t-blue", "middle") : ""));
        }
      }
      const r = this.state(v);
      return `<p>${tiles}</p><svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${out}</svg>` + clueLines(P.clues, r.state);
    },
    state(v) {
      const P = ORDER[v.puzzle], placed = Object.entries(v.at);
      const ways = perms(P.people.length).map((p) => Object.fromEntries(P.people.map((x, i) => [x, p[i] + 1])))
        .filter((s) => placed.every(([x, k]) => s[x] === k));
      return { ...judge(P.clues, ways, (c, s) => c[1](s)), placed: placed.length, n: P.people.length };
    },
    work(v) {
      const r = this.state(v), broken = r.state.indexOf("no");
      return [
        r.placed ? `${r.placed} of ${r.n} placed: ${say(r.fit)} every clue and your places` : `nothing placed yet: the clues allow ${r.fit} ${r.fit === 1 ? "way" : "ways"} in all`,
        r.fit === 0 ? `clue ${broken + 1 || "?"} cannot hold now: take back the last name you placed` :
          r.placed === r.n ? `<b>solved</b>: every clue holds` :
          r.fit === 1 && r.placed && !v.sel ? `only one way is left, so every other place is now forced` :
          v.sel ? `now tap the place for ${esc(v.sel)}` : `tap a name first. Start with the clue that leaves the fewest places open`,
      ];
    },
    click(v, id) {
      const [kind, x] = id.split(":");
      if (kind === "p") { v.sel = v.sel === x ? "" : x; return; }
      const k = Number(x), there = Object.keys(v.at).find((p) => v.at[p] === k);
      if (there) delete v.at[there];
      if (v.sel) { v.at[v.sel] = k; v.sel = ""; }
    },
  });

  // ---------- a row of people counted from both ends
  APT.sim("l06-rank", {
    title: "rank from the left and from the right: total = left + right - 1",
    controls: {
      n: { label: "people", min: 5, max: 50, step: 1, v: 20 },
      a: { label: "A from left", min: 1, max: 50, step: 1, v: 6 },
      b: { label: "B from right", min: 1, max: 50, step: 1, v: 8 },
    },
    height: 5,
    play: 5,
    draw(v, t, W) {
      const n = Math.round(v.n), a = Math.min(Math.round(v.a), n), b = Math.min(Math.round(v.b), n), bl = n - b + 1;
      const x0 = 16, gap = (W - 32) / Math.max(1, n - 1), y = 76, r = Math.max(2.5, Math.min(7, gap / 2.6));
      const xs = (i) => x0 + (i - 1) * gap;
      let out = svg.text(x0, 24, "left end", "t-grey t-small") + svg.text(W - 16, 24, "right end", "t-grey t-small", "end");
      const lo = Math.min(a, bl), hi = Math.max(a, bl);
      if (hi - lo > 1) out += svg.rect(xs(lo) + r + 2, y - 14, xs(hi) - xs(lo) - 2 * r - 4, 28, "s-grey", "f-yellow");
      for (let i = 1; i <= n; i++) {
        const isA = i === a, isB = i === bl;
        out += svg.dot(xs(i), y, isA || isB ? r + 1.5 : r, isA && isB ? "f-ink" : isA ? "t-blue" : isB ? "t-red" : "f-grey");
      }
      out += svg.text(xs(a), y - 22, "A", "t-blue", "middle");
      out += svg.text(xs(bl), y + 34, "B", "t-red", "middle");
      // counting: first from the left up to A, then from the right up to B
      const half = t <= 0.5, k = half ? Math.max(1, Math.round((t / 0.5) * a)) : Math.max(1, Math.round(((t - 0.5) / 0.5) * b));
      const pos = half ? k : n - k + 1;
      if (t > 0 && t < 1) out += svg.arrow(xs(pos), y + 66, xs(pos), y + 16, half ? "s-blue" : "s-red") + svg.text(xs(pos), y + 82, String(k), half ? "t-blue t-small" : "t-red t-small", "middle");
      return out;
    },
    work(v) {
      const n = Math.round(v.n), a = Math.round(v.a), b = Math.round(v.b);
      if (a > n || b > n) return [`a row of ${n} has no ${nth(Math.max(a, b))} place: make the row longer`, `a rank can never be more than the number of people`, `slide "people" up to at least ${Math.max(a, b)}`];
      const bl = n - b + 1, between = Math.abs(bl - a) - 1;
      return [
        `A is ${nth(a)} from the left, so ${n} - ${a} + 1 = <b>${nth(n - a + 1)} from the right</b> (the +1: A is counted from both ends)`,
        `B is ${nth(b)} from the right, so ${n} - ${b} + 1 = ${nth(bl)} from the left`,
        a === bl ? `A and B are the same person, so the row has ${a} + ${b} - 1 = <b>${a + b - 1}</b> people` :
          `between them: ${Math.max(a, bl)} - ${Math.min(a, bl)} - 1 = <b>${between}</b> ${between === 1 ? "person" : "people"}${a > bl ? " (they have passed each other)" : ""}`,
      ];
    },
  });

})();
