// Data Sufficiency: the five standard answers as a path of three questions, and every possible answer crossed out by each statement.
(() => {
  const { svg, esc } = APT;
  const ANSWERS = [
    ["a", "I", "I alone is enough"],
    ["b", "II", "II alone is enough"],
    ["c", "either", "Either alone is enough"],
    ["d", "both", "Both together are needed"],
    ["e", "neither", "Not enough even together"],
  ];
  const pick = (one, two, both) => (one && two ? 2 : one ? 0 : two ? 1 : both ? 3 : 4);

  // ---------- the path to one of the five answers
  APT.sim("l10-flow", {
    title: "three questions lead to one of the five answers",
    controls: {
      one: { label: "I alone enough?", pick: ["yes", "no"], v: "no" },
      two: { label: "II alone enough?", pick: ["yes", "no"], v: "no" },
      both: { label: "together enough?", pick: ["yes", "no"], v: "yes" },
    },
    height: 7,
    draw(v, t, W) {
      const one = v.one === "yes", two = v.two === "yes", both = v.both === "yes", k = pick(one, two, both), need = !one && !two;
      const ask = (y, text, ans, live) => svg.text(10, y, text, live ? "t-ink" : "t-grey") +
        svg.text(W - 10, y, live ? ans : "not needed", live ? (ans === "yes" ? "t-green" : "t-red") : "t-grey t-small", "end");
      let out = ask(30, "1. Is I alone enough?", v.one, true) + ask(64, "2. Is II alone enough?", v.two, true) + ask(98, "3. Together enough?", v.both, need);
      const bw = (W - 20) / 5;
      ANSWERS.forEach(([letter, short], i) => {
        const x = 10 + i * bw, on = i === k;
        out += svg.rect(x + 3, 132, bw - 6, 64, on ? "s-ink" : "s-grey", on ? "f-yellow" : undefined);
        out += svg.text(x + bw / 2, 158, `(${letter})`, on ? "t-ink" : "t-grey", "middle");
        out += svg.text(x + bw / 2, 182, short, on ? "t-ink t-small" : "t-grey t-small", "middle");
      });
      return out;
    },
    work(v) {
      const one = v.one === "yes", two = v.two === "yes", both = v.both === "yes", k = pick(one, two, both);
      const why = [
        "I settles the question by itself and II does not",
        "II settles the question by itself and I does not",
        "each statement settles the question by itself, so question 3 is never asked",
        "neither settles it alone, but the two facts together do",
        "even with both facts there is more than one possible answer",
      ][k];
      return [`the answer is <b>(${ANSWERS[k][0]}) ${ANSWERS[k][2]}</b>: ${why}`, `you only decide whether each one is enough; you never need the value itself`];
    },
  });

  // ---------- every possible answer, crossed out by the statements
  const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  const CASES = {
    ages: {
      ask: "What is A's age?", one: "I: A's age + B's age = 20", two: "II: A is 4 years older than B", yesNo: false, dots: true, cols: 20, rows: 20,
      items: range(1, 20).flatMap((a) => range(1, 20).map((b) => ({ gx: a - 1, gy: 20 - b, val: a, s1: a + b === 20, s2: a - b === 4, show: `A ${a}, B ${b}` }))),
    },
    digits: {
      ask: "What is the two-digit number?", one: "I: its digits add up to 9", two: "II: its tens digit is twice its units digit", yesNo: false, cols: 10, rows: 9,
      items: range(10, 99).map((n) => ({ gx: n % 10, gy: Math.floor(n / 10) - 1, val: n, label: n, s1: Math.floor(n / 10) + (n % 10) === 9, s2: Math.floor(n / 10) === 2 * (n % 10) })),
    },
    square: {
      ask: "What is the two-digit number?", one: "I: it is a square and also a cube", two: "II: it is even and its digits add up to 10", yesNo: false, cols: 10, rows: 9,
      items: range(10, 99).map((n) => ({ gx: n % 10, gy: Math.floor(n / 10) - 1, val: n, label: n,
        s1: Number.isInteger(Math.round(Math.sqrt(n))) && Math.round(Math.sqrt(n)) ** 2 === n && Math.round(Math.cbrt(n)) ** 3 === n,
        s2: n % 2 === 0 && Math.floor(n / 10) + (n % 10) === 10 })),
    },
    even: {
      ask: "Is n even? (n is a whole number)", one: "I: n + 1 is odd", two: "II: 3n is even", yesNo: true, cols: 10, rows: 6,
      items: range(1, 60).map((n) => ({ gx: (n - 1) % 10, gy: Math.floor((n - 1) / 10), val: n % 2 === 0 ? "yes" : "no", label: n, s1: (n + 1) % 2 === 1, s2: (3 * n) % 2 === 0 })),
    },
    "by-24": {
      ask: "Is n divisible by 24?", one: "I: n is divisible by 4", two: "II: n is divisible by 6", yesNo: true, cols: 10, rows: 12,
      items: range(1, 120).map((n) => ({ gx: (n - 1) % 10, gy: Math.floor((n - 1) / 10), val: n % 24 === 0 ? "yes" : "no", label: n, s1: n % 4 === 0, s2: n % 6 === 0 })),
    },
  };
  const keep = (it, use) => (use === "I" ? it.s1 : use === "II" ? it.s2 : use === "both" ? it.s1 && it.s2 : true);
  function judge(C, use) {
    const left = C.items.filter((it) => keep(it, use)), vals = [...new Set(left.map((it) => it.val))];
    return { left, vals, enough: vals.length === 1 };
  }
  function tell(C, use, name) {
    const { left, vals, enough } = judge(C, use);
    if (C.yesNo) {
      const all = vals.length === 1 ? `every one left says ${vals[0]}` : `some left say yes, some say no`;
      return `${name}: ${left.length} numbers left, ${all}: <b>${enough ? "enough" : "not enough"}</b>`;
    }
    const shown = vals.length <= 4 ? vals.join(", ") : vals.slice(0, 3).join(", ") + " and more";
    return `${name}: ${vals.length} possible answer${vals.length === 1 ? "" : "s"} (${shown}): <b>${enough ? "enough" : "not enough"}</b>`;
  }

  APT.sim("l10-candidates", {
    title: "every possible answer: which ones does each statement leave?",
    controls: {
      case: { label: "question", pick: Object.keys(CASES), v: "digits" },
      use: { label: "use", pick: ["none", "I", "II", "both"], v: "I" },
    },
    height: 10,
    draw(v, t, W) {
      const C = CASES[v.case], top = 80, left = C.dots ? 34 : 10, cw = (W - left - 10) / C.cols, ch = Math.min(24, (300 - top) / C.rows);
      let out = svg.text(10, 18, C.ask, "t-ink t-small") + svg.text(10, 42, C.one, "t-blue t-small") + svg.text(10, 64, C.two, "t-red t-small");
      for (const it of C.items) {
        const x = left + cw * (it.gx + 0.5), y = top + ch * (it.gy + 0.5), on = keep(it, v.use);
        const colour = !on ? "t-grey" : C.yesNo ? (it.val === "yes" ? "t-green" : "t-red") : "t-ink";
        if (C.dots) out += svg.dot(x, y, on ? 3.5 : 1.3, on ? "f-ink" : "f-grey");
        else {
          if (on && v.use !== "none") out += `<rect class="f-yellow" x="${(x - cw / 2 + 1).toFixed(1)}" y="${(y - ch / 2 + 1).toFixed(1)}" width="${(cw - 2).toFixed(1)}" height="${(ch - 2).toFixed(1)}" rx="4"/>`;
          out += svg.text(x, y + 5, on || cw > 24 ? String(it.label) : "·", "t-small " + colour, "middle");
        }
      }
      if (C.dots) {
        out += svg.text(left + cw * 10, top + ch * 20 + 14, "A's age → (1 to 20)", "t-grey t-small", "middle");
        out += svg.text(2, top + 10, "B 20", "t-grey t-small") + svg.text(2, top + ch * 20, "B 1", "t-grey t-small");
      }
      return out;
    },
    work(v) {
      const C = CASES[v.case], a = judge(C, "I").enough, b = judge(C, "II").enough, both = judge(C, "both").enough, k = pick(a, b, both);
      return [tell(C, "I", "I alone"), tell(C, "II", "II alone"), tell(C, "both", "I and II together"), `so the answer is <b>(${ANSWERS[k][0]}) ${ANSWERS[k][2]}</b>`];
    },
  });
})();
