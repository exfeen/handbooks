// Pipes and Cisterns: a tank with pipes filling and emptying it, and pipes switched on and off.
(() => {
  const { svg, fmt, mixed, gcd } = APT;
  const lcm = (a, b) => (a / gcd(a, b)) * b;
  const frac = (s) => { if (s === "empty") return 0; if (s === "full") return 1; const [p, q] = String(s).split("/").map(Number); return p / q; };
  const timeText = (x) => (Number.isInteger(Math.round(x * 1e6) / 1e6) ? fmt(x) : mixed(x));
  const unit = (v) => (v.per === "minutes" ? "min" : "h");
  const each = (v) => (v.per === "minutes" ? "a minute" : "an hour");

  // ---------- one tank, up to three pipes open all the time
  function tank(v) {
    const pipes = [["A", v.a, 1], ["B", v.b, 1], ["C", v.c, -1]].filter(([, d]) => d > 0);
    const L = pipes.reduce((m, [, d]) => lcm(m, d), 1);
    const list = pipes.map(([n, d, s]) => ({ n, d, r: (s * L) / d }));
    const net = list.reduce((s, p) => s + p.r, 0), start = frac(v.start) * L;
    let end = start, T = 0, how = "still";
    if (net > 1e-9 && start < L - 1e-9) { end = L; T = (L - start) / net; how = "fills"; }
    else if (net < -1e-9 && start > 1e-9) { end = 0; T = start / -net; how = "empties"; }
    else how = net > 1e-9 ? "full" : net < -1e-9 ? "empty" : "still";
    return { L, list, net, start, end, T, how };
  }

  APT.sim("q05-tank", {
    title: "a tank: inlets add, outlets take away, the net rate decides",
    controls: {
      a: { label: "A fills it in", min: 1, max: 30, step: 1, v: 12 },
      b: { label: "B fills it in (0: no B)", min: 0, max: 30, step: 1, v: 0 },
      c: { label: "C empties it in (0: no C)", min: 0, max: 30, step: 1, v: 20 },
      start: { label: "starts", pick: ["empty", "1/4", "1/3", "1/2", "2/3", "3/4", "full"], v: "empty" },
      per: { label: "time in", pick: ["hours", "minutes"], v: "hours" },
    },
    height: 6,
    play: 5,
    draw(v, t, W) {
      const s = tank(v), u = unit(v), tw = Math.min(200, W - 170), x = 20, top = 44, bot = 172, h = bot - top;
      const level = s.start + (s.end - s.start) * t, y = bot - (level / s.L) * h;
      let out = "";
      if (level > 1e-9) out += svg.rect(x, y, tw, bot - y, "s-blue", "f-blue");
      out += svg.path([[x, top], [x, bot], [x + tw, bot], [x + tw, top]], "s-ink");
      out += svg.dashed(x, bot - (s.start / s.L) * h, x + tw, bot - (s.start / s.L) * h, "s-grey");
      out += svg.text(x + tw + 6, top + 5, "full", "t-grey t-small");
      // inlets come in at the top, the outlet leaves at the bottom
      const ins = s.list.filter((p) => p.r > 0), outs = s.list.filter((p) => p.r < 0);
      ins.forEach((p, i) => {
        const px = x + tw * (0.22 + 0.45 * i);
        out += svg.arrow(px, 8, px, top + 6, "s-green") + svg.text(px + 8, 22, `${p.n} +${fmt(p.r)}`, "t-green t-small");
      });
      outs.forEach((p) => {
        out += svg.arrow(x + tw - 12, bot - 8, x + tw + 34, bot - 8, "s-red") + svg.text(x + tw + 6, bot + 14, `${p.n} ${fmt(p.r)}`, "t-red t-small");
      });
      const rx = x + tw + 44;
      out += svg.text(rx, 70, `${fmt(level, 1)} of ${fmt(s.L)}`, "t-blue t-small") + svg.text(rx, 90, "units in", "t-grey t-small");
      out += svg.text(rx, 122, `after ${t >= 1 ? timeText(s.T) : fmt(s.T * t, 1)} ${u}`, "t-ink t-small");
      return out;
    },
    work(v) {
      const s = tank(v), u = unit(v);
      const one = `call the tank LCM of ${s.list.map((p) => p.d).join(", ")} = ${fmt(s.L)} units. ${v.per === "minutes" ? "Each minute" : "Each hour"}, ` +
        s.list.map((p) => `${p.n} ${p.r > 0 ? "puts in" : "takes out"} ${fmt(s.L)} ÷ ${p.d} = ${fmt(Math.abs(p.r))}`).join(", ");
      const two = `net rate = ${s.list.map((p, i) => (i ? (p.r > 0 ? " + " : " - ") : p.r > 0 ? "" : "-") + fmt(Math.abs(p.r))).join("")} = ${fmt(s.net)} unit${Math.abs(s.net) === 1 ? "" : "s"} ${each(v)}` +
        (s.net > 1e-9 ? ": the tank fills" : s.net < -1e-9 ? ": the tank empties" : ": the level never moves");
      let three;
      if (s.how === "fills") three = `it starts with ${fmt(s.start)} units and needs ${fmt(s.L - s.start)} more: ${fmt(s.L - s.start)} ÷ ${fmt(s.net)} = <b>${timeText(s.T)} ${u}</b>`;
      else if (s.how === "empties") three = `it starts with ${fmt(s.start)} units and loses ${fmt(-s.net)} ${each(v)}: ${fmt(s.start)} ÷ ${fmt(-s.net)} = <b>${timeText(s.T)} ${u}</b> to empty`;
      else if (s.how === "full") three = `the tank starts full, and with more coming in than going out it stays full`;
      else if (s.how === "empty") three = `the tank starts empty, and the outlet takes out more than comes in: <b>it never fills</b>`;
      else three = `in and out are equal, so the tank stays at ${fmt(s.start)} units for ever`;
      return [one, two, three];
    },
  });

  // ---------- pipes switched on and off: the level over time
  function run(v) {
    const L = lcm(v.a, v.b), ra = L / v.a, rb = ((v.bkind === "empties" ? -1 : 1) * L) / v.b;
    const phases = [];
    if (v.mode === "alternate") for (let i = 0; i < 2000; i++) phases.push({ A: i % 2 === 0, B: i % 2 === 1, dur: 1 });
    else if (v.mode === "open-B-late") phases.push({ A: true, B: false, dur: v.k }, { A: true, B: true, dur: Infinity });
    else phases.push({ A: true, B: true, dur: v.k }, { A: true, B: false, dur: Infinity });
    // follow the level: it cannot go below empty, and it stops when the tank is full
    const pts = [[0, 0]], spans = [];
    let time = 0, level = 0, T = null;
    for (const p of phases) {
      const rate = (p.A ? ra : 0) + (p.B ? rb : 0);
      let dur = p.dur;
      if (rate > 0 && level + rate * dur >= L - 1e-9) { dur = (L - level) / rate; T = time + dur; }
      if (!isFinite(dur)) break;
      spans.push({ ...p, t0: time, t1: time + dur });
      if (rate < 0 && level + rate * dur < 0) { pts.push([time + level / -rate, 0]); level = 0; }
      else level += rate * dur;
      time += dur;
      pts.push([time, level]);
      if (T != null) break;
    }
    return { L, ra, rb, pts, spans, T, end: time };
  }
  const levelAt = (pts, tau) => {
    for (let i = 1; i < pts.length; i++) if (tau <= pts[i][0] + 1e-12) {
      const [t0, l0] = pts[i - 1], [t1, l1] = pts[i];
      return t1 > t0 ? l0 + ((l1 - l0) * (tau - t0)) / (t1 - t0) : l1;
    }
    return pts[pts.length - 1][1];
  };

  APT.sim("q05-switch", {
    title: "pipes switched on and off: watch the water level climb",
    controls: {
      a: { label: "A fills it in", min: 1, max: 30, step: 1, v: 10 },
      b: { label: "B on its own", min: 1, max: 30, step: 1, v: 15 },
      bkind: { label: "B", pick: ["fills", "empties"], v: "fills" },
      k: { label: "k", min: 1, max: 12, step: 1, v: 3 },
      mode: { label: "story", pick: ["close-B", "open-B-late", "alternate"], v: "close-B" },
      per: { label: "time in", pick: ["hours", "minutes"], v: "hours" },
    },
    height: 6,
    play: 6,
    draw(v, t, W) {
      const s = run(v), x0 = 56, x1 = W - 16, top = 20, bot = 110, span = s.T ?? s.end, kx = (x1 - x0) / Math.max(1, Math.ceil(span - 1e-9));
      const now = t * span, ky = (bot - top) / s.L, P = (tt, l) => [x0 + tt * kx, bot - l * ky];
      let out = svg.line(x0, top, x1, top, "s-grey") + svg.text(x0 - 6, top + 5, "full", "t-grey t-small", "end");
      out += svg.line(x0, bot, x1, bot, "s-ink") + svg.text(x0 - 6, bot + 5, "0", "t-grey t-small", "end");
      const seen = s.pts.filter(([tt]) => tt <= now + 1e-9).concat([[now, levelAt(s.pts, now)]]);
      if (seen.length > 1) out += svg.path(seen.map(([tt, l]) => P(tt, l)), "s-blue");
      out += svg.dot(...P(now, levelAt(s.pts, now)), 4, "f-ink");
      const days = Math.ceil(span - 1e-9), wide = 10 + 8 * String(days).length;
      const every = [1, 2, 3, 5, 10, 20, 50, 100, 200, 500, 1000].find((e) => e * kx >= wide) || 2000;
      for (let d = 0; d <= days; d += every) out += svg.line(x0 + d * kx, bot, x0 + d * kx, bot + 6, "s-grey") + svg.text(x0 + d * kx, bot + 20, String(d), "t-grey t-small", "middle");
      [["A", "s-green", "f-green"], ["B", v.bkind === "empties" ? "s-red" : "s-green", v.bkind === "empties" ? "f-red" : "f-green"]].forEach(([n, cls, fill], i) => {
        const y = 140 + i * 22;
        const r = n === "A" ? s.ra : s.rb;
        out += svg.text(x0 - 6, y + 11, `${n} ${r > 0 ? "+" : ""}${fmt(r)}`, "t-small " + (r > 0 ? "t-green" : "t-red"), "end");
        for (const p of s.spans.filter((p) => p[n] && p.t1 > p.t0)) {
          out += svg.rect(x0 + p.t0 * kx, y, (p.t1 - p.t0) * kx, 12, "s-grey");
          const e = Math.min(p.t1, now);
          if (e > p.t0) out += svg.rect(x0 + p.t0 * kx, y, (e - p.t0) * kx, 12, cls, fill);
        }
      });
      return out;
    },
    work(v) {
      const s = run(v), u = unit(v), b = v.bkind === "empties" ? "takes out" : "puts in", both = s.ra + s.rb, k = v.k;
      const one = `call the tank LCM of ${v.a} and ${v.b} = ${fmt(s.L)} units: A puts in ${fmt(s.ra)} ${each(v)}, B ${b} ${fmt(Math.abs(s.rb))}`;
      if (v.mode === "alternate") {
        if (s.T == null) return [one, `one round (A, then B) changes the level by ${fmt(s.ra)} - ${fmt(-s.rb)} = ${fmt(both)} unit${Math.abs(both) === 1 ? "" : "s"}`, `B takes out at least as much as A puts in: <b>the tank never fills</b>`];
        const whole = Math.ceil(s.T - 1e-9) - 1, held = levelAt(s.pts, whole), who = whole % 2 === 0 ? "A" : "B", r = who === "A" ? s.ra : s.rb;
        return [one, `one round of 2 ${v.per} (A, then B) changes the level by ${fmt(s.ra)} ${s.rb < 0 ? "-" : "+"} ${fmt(Math.abs(s.rb))} = ${fmt(both)} unit${both === 1 ? "" : "s"}`,
          `after ${whole} whole ${whole === 1 ? v.per.slice(0, -1) : v.per} the tank holds ${fmt(held)}; ${who} adds the last ${fmt(s.L - held)} in ${mixed((s.L - held) / r)} ${u}: full after <b>${timeText(s.T)} ${u}</b>`];
      }
      const rest = v.mode === "open-B-late" ? both : s.ra;
      const two = v.mode === "open-B-late" ? `first ${k} ${u}, A alone: ${k} × ${fmt(s.ra)} = ${fmt(k * s.ra)} units`
        : both > 0 ? `first ${k} ${u}, both open: ${k} × ${fmt(both)} = ${fmt(k * both)} units`
        : `first ${k} ${u}, both open: B takes out at least as fast as A puts in, so the tank stays empty`;
      if (s.T == null) return [one, two, `after that the level only falls or stays: <b>the tank never fills</b>`];
      if (s.T <= k + 1e-9) return [one, two, `the tank is already full after ${timeText(s.T)} ${u}, before the switch: <b>${timeText(s.T)} ${u}</b>`];
      const held = levelAt(s.pts, k);
      return [one, two, `then ${v.mode === "open-B-late" ? "both together" : "A alone"} add ${fmt(rest)} ${each(v)}: ${fmt(s.L - held)} ÷ ${fmt(rest)} = ${mixed((s.L - held) / rest)} ${u}, so full after <b>${timeText(s.T)} ${u}</b>`];
    },
  });
})();
