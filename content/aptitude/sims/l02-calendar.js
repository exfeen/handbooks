// Calendar: odd days on a week wheel, the day of any date in blocks of odd days, years with the same calendar.
(() => {
  const { svg } = APT;
  const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const SHORT = DAYS.map((d) => d.slice(0, 3));
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const isLeap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  const monthDays = (m, y) => [31, isLeap(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
  // odd days from 1 January of year 1 (a Monday) to the date: 0 is Sunday
  function weekday(y, m, d) {
    const Y = y - 1;
    let total = Y + Math.floor(Y / 4) - Math.floor(Y / 100) + Math.floor(Y / 400);
    for (let k = 1; k < m; k++) total += monthDays(k, y);
    return (total + d) % 7;
  }
  const mod7 = (n) => ((n % 7) + 7) % 7;

  // ---------- the week as a wheel: n days later, only the odd days move you on
  APT.sim("l02-week", {
    title: "after n days, only the days left over after whole weeks count",
    controls: {
      start: { label: "today", pick: SHORT, v: "Mon" },
      n: { label: "days", min: 0, max: 100, step: 1, v: 61 },
      way: { label: "go", pick: ["after", "before"], v: "after" },
    },
    height: 7,
    play: 6,
    draw(v, t, W) {
      const s = SHORT.indexOf(v.start), sign = v.way === "before" ? -1 : 1, n = Math.round(v.n);
      const r = Math.min(86, W / 2 - 46), cx = W > 520 ? r + 60 : W / 2, cy = 112;
      const done = Math.round(n * t), ans = mod7(s + sign * n);
      let out = svg.circle(cx, cy, r, "s-grey");
      for (let i = 0; i < 7; i++) {
        const a = (i * 2 * Math.PI) / 7, x = cx + r * Math.sin(a), y = cy - r * Math.cos(a);
        const day = mod7(s + i);
        const cls = day === ans ? "t-red" : day === s ? "t-blue" : "t-ink";
        out += svg.circle(x, y, 20, day === ans ? "s-red" : day === s ? "s-blue" : "s-grey", day === ans ? "f-yellow" : "f-paper");
        out += svg.text(x, y + 5, SHORT[day], cls + " t-small", "middle");
      }
      // the marker hops round, one place for each day: press play to count them
      const off = sign * (done % 7), a = (off * 2 * Math.PI) / 7;
      out += svg.arrow(cx, cy, cx + (r - 26) * Math.sin(a), cy - (r - 26) * Math.cos(a), "s-red");
      out += svg.dot(cx, cy, 3.5) + svg.text(cx, cy + 26, `day ${done}`, "t-grey t-small", "middle");
      const laps = Math.floor(n / 7);
      if (W > 520) {
        const x = cx + r + 50;
        out += svg.text(x, 56, `${n} days ${v.way}`, "t-big");
        out += svg.text(x, 90, `= ${laps} whole week${laps === 1 ? "" : "s"} + ${n % 7} day${n % 7 === 1 ? "" : "s"}`, "t-ink t-small");
        out += svg.text(x, 122, `whole weeks: back to ${DAYS[s]}`, "t-blue t-small");
        out += svg.text(x, 154, `${n % 7} odd day${n % 7 === 1 ? "" : "s"} ${v.way === "before" ? "back" : "on"}: ${DAYS[ans]}`, "t-red t-small");
      }
      return out;
    },
    work(v) {
      const s = SHORT.indexOf(v.start), sign = v.way === "before" ? -1 : 1, n = Math.round(v.n);
      const q = Math.floor(n / 7), r = n % 7, at = mod7(s + sign * n);
      return [
        `${n} = 7 × ${q} + ${r}: ${q} whole week${q === 1 ? "" : "s"} and <b>${r} odd day${r === 1 ? "" : "s"}</b>`,
        `the whole weeks bring you back to ${DAYS[s]} (press play to count them); only the ${r} odd day${r === 1 ? "" : "s"} move${r === 1 ? "s" : ""} you ${v.way === "before" ? "back" : "on"}`,
        `${DAYS[s]} ${v.way === "before" ? "-" : "+"} ${r} = <b>${DAYS[at]}</b>`,
      ];
    },
  });

  // ---------- the day of any date: count odd days in blocks
  function blocks(v) {
    const y = Math.round(v.y), m = Math.round(v.m), d = Math.min(Math.round(v.d), monthDays(m, y)), Y = y - 1;
    const fours = Math.floor(Y / 400) * 400, hundreds = Math.floor((Y % 400) / 100), rest = Y % 100;
    const leaps = Math.floor(rest / 4), plain = rest - leaps;
    let monthTotal = 0;
    for (let k = 1; k < m; k++) monthTotal += monthDays(k, y);
    const rows = [
      { say: `${fours} years: blocks of 400`, odd: 0 },
      { say: hundreds ? `${hundreds * 100} more years` : `no extra hundreds`, odd: [0, 5, 3, 1][hundreds] },
      { say: `${rest} years: ${leaps} leap, ${plain} ordinary`, odd: (leaps * 2 + plain) % 7, raw: leaps * 2 + plain },
      { say: m > 1 ? `${MONTHS[0].slice(0, 3)} to ${MONTHS[m - 2].slice(0, 3)} ${y}: ${monthTotal} days` : `no whole months of ${y}`, odd: monthTotal % 7, raw: monthTotal },
      { say: `${d} day${d === 1 ? "" : "s"} of ${MONTHS[m - 1]}`, odd: d % 7, raw: d },
    ];
    const total = rows.reduce((a, r) => a + r.odd, 0);
    return { y, m, d, rows, total, day: total % 7 };
  }
  APT.sim("l02-date", {
    title: "the day of any date: add up the odd days, block by block",
    controls: {
      d: { label: "day", min: 1, max: 31, step: 1, v: 15 },
      m: { label: "month", min: 1, max: 12, step: 1, v: 8 },
      y: { label: "year", min: 1600, max: 2400, step: 1, v: 1947 },
    },
    height: 8,
    draw(v, t, W) {
      const b = blocks(v), right = W - 10;
      let out = "";
      b.rows.forEach((r, i) => {
        const y = 24 + i * 32;
        out += svg.text(10, y, r.say, "t-ink t-small");
        out += svg.text(right, y, r.raw != null && r.raw !== r.odd ? `${r.raw} → ${r.odd}` : String(r.odd), "t-blue t-small", "end");
        out += svg.line(10, y + 9, right, y + 9, "s-grey");
      });
      out += svg.text(10, 186, `total ${b.rows.map((r) => r.odd).join(" + ")} = ${b.total} → ${b.day}`, "t-red t-small");
      // the week strip with the answer ringed
      const cw = Math.min(56, (W - 20) / 7);
      for (let i = 0; i < 7; i++) {
        const x = 10 + i * cw;
        out += svg.rect(x, 202, cw - 4, 40, i === b.day ? "s-red" : "s-grey", i === b.day ? "f-yellow" : null);
        out += svg.text(x + (cw - 4) / 2, 219, String(i), "t-grey t-small", "middle");
        out += svg.text(x + (cw - 4) / 2, 236, SHORT[i], i === b.day ? "t-red t-small" : "t-ink t-small", "middle");
      }
      return out;
    },
    work(v) {
      const b = blocks(v);
      return [
        `odd days from the start of year 1 to ${b.d} ${MONTHS[b.m - 1]} ${b.y}: ${b.rows.map((r) => r.odd).join(" + ")} = ${b.total}, which leaves ${b.day} after whole weeks`,
        `${b.day} days past Sunday: ${b.d} ${MONTHS[b.m - 1]} ${b.y} is a <b>${DAYS[b.day]}</b>`,
      ];
    },
  });

  // ---------- years in a row: 1 January moves on 1 day, or 2 after a leap year
  const SPAN = 30;
  function repeat(y) {
    const day = weekday(y, 1, 1);
    for (let z = y + 1; z < y + 400; z++) if (weekday(z, 1, 1) === day && isLeap(z) === isLeap(y)) return z;
    return y + 400;
  }
  APT.sim("l02-years", {
    title: "years with the same calendar (tap a year to start from it)",
    controls: { y: { label: "year", min: 1801, max: 2370, step: 1, v: 2022 } },
    height: 8,
    init(v) { v.y = Math.round(v.y); },
    draw(v, t, W) {
      v.y = Math.round(v.y);
      const cols = Math.max(6, Math.min(15, Math.floor((W - 8) / 48))), cw = (W - 8) / cols;
      const first = weekday(v.y, 1, 1), leap = isLeap(v.y);
      let out = "";
      for (let i = 0; i < SPAN; i++) {
        const y = v.y + i, day = weekday(y, 1, 1), x = 4 + (i % cols) * cw, top = 4 + Math.floor(i / cols) * 50;
        const same = i > 0 && day === first && isLeap(y) === leap;
        const box = svg.rect(x + 2, top, cw - 6, 44, isLeap(y) ? "s-red" : "s-grey", same ? "f-green" : i === 0 ? "f-blue" : null) +
          svg.text(x + cw / 2 - 1, top + 18, String(y), isLeap(y) ? "t-red t-small" : "t-ink t-small", "middle") +
          svg.text(x + cw / 2 - 1, top + 36, SHORT[day], same || i === 0 ? "t-green t-small" : "t-grey t-small", "middle");
        out += svg.hit(String(y), box);
      }
      return out;
    },
    work(v) {
      v.y = Math.round(v.y);
      const z = repeat(v.y), day = weekday(v.y, 1, 1);
      let odd = 0;
      for (let y = v.y; y < z; y++) odd += isLeap(y) ? 2 : 1;
      return [
        `${v.y} starts on a ${DAYS[day]} and is ${isLeap(v.y) ? "a leap year (red)" : "an ordinary year"}; each year moves 1 January on by 1 day, or 2 after a leap year`,
        `from ${v.y} to ${z - 1} the odd days add up to ${odd} = 7 × ${odd / 7}, so ${z} starts on a ${DAYS[day]} too`,
        `${z} is ${isLeap(z) ? "a leap year" : "an ordinary year"} like ${v.y}, so the calendar repeats in <b>${z}</b> (green)`,
      ];
    },
    click(v, id) {
      v.y = Math.min(2370, Number(id));
    },
  });
})();
