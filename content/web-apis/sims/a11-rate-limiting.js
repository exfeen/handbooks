// Rate limiting: a token bucket (or a leaky bucket) under steady and bursty traffic, and fixed against
// sliding windows when a client sends a burst on both sides of a window boundary.
(() => {
  const { svg, fmt } = APT;

  // ---------- token bucket and leaky bucket over 10 seconds
  const SPAN = 10, BIN = 0.5;
  function traffic(v) {
    const out = [];
    if (v.load === "bursts") {
      // the same average rate, sent in clumps: every 2 s, 2 seconds' worth of requests within 0.2 s
      const per = Math.max(1, Math.round(v.rps * 2));
      for (let b = 0; b < SPAN; b += 2) for (let i = 0; i < per; i++) out.push(b + 0.1 + (0.2 * i) / per);
    } else {
      const gap = 1 / v.rps;
      for (let t = 0.05; t < SPAN; t += gap) out.push(t);
    }
    return out;
  }
  function bucket(v) {
    const reqs = traffic(v), res = [];
    if (v.algo === "leaky") {
      // a queue of up to cap requests, drained at rate per second
      const leave = [];
      let last = -Infinity;
      for (const at of reqs) {
        const waiting = leave.filter((x) => x > at).length;
        if (waiting < v.cap) {
          last = Math.max(at, last + 1 / v.rate);
          leave.push(last);
          res.push({ at, ok: true, out: last });
        } else res.push({ at, ok: false });
      }
      const queued = res.filter((r) => r.ok);
      const level = (s) => queued.filter((r) => r.at <= s && r.out > s).length;
      return { res, level };
    }
    let tokens = v.cap, last = 0;
    const marks = [[0, v.cap]];
    for (const at of reqs) {
      const before = Math.min(v.cap, tokens + (at - last) * v.rate);
      if (tokens < v.cap && before >= v.cap) marks.push([last + (v.cap - tokens) / v.rate, v.cap]);
      tokens = before;
      marks.push([at, tokens]);
      const ok = tokens >= 1;
      if (ok) tokens -= 1;
      marks.push([at, tokens]);
      res.push({ at, ok });
      last = at;
    }
    const level = (s) => {
      let k = 0;
      while (k + 1 < marks.length && marks[k + 1][0] <= s) k++;
      return Math.min(v.cap, marks[k][1] + (s - marks[k][0]) * v.rate);
    };
    return { res, level };
  }

  APT.sim("a11-bucket", {
    title: "a token bucket: tokens drip in, each request takes one",
    controls: {
      algo: { label: "algorithm", pick: ["token", "leaky"], v: "token" },
      cap: { label: "bucket size", min: 1, max: 20, step: 1, v: 5 },
      rate: { label: "refill", min: 0.5, max: 10, step: 0.5, v: 2, unit: "per s" },
      rps: { label: "clients send", min: 1, max: 10, step: 1, v: 3, unit: "req/s" },
      load: { label: "traffic", pick: ["steady", "bursts"], v: "steady" },
    },
    height: 7,
    draw(v, t, W) {
      const { res, level } = bucket(v), now = SPAN * t, L = 18, R = W - 10;
      const X = (s) => L + (s / SPAN) * (R - L);
      const leaky = v.algo === "leaky";
      let s = svg.text(L, 14, leaky ? "requests waiting in the queue" : "tokens in the bucket", "t-grey t-small");
      // the level: 0 at y 96, full at y 28
      const Y = (k) => 96 - (k / v.cap) * 68;
      s += svg.dashed(L, Y(v.cap), R, Y(v.cap), "s-grey") + svg.text(R, Y(v.cap) - 4, `${v.cap} (full)`, "t-grey t-small", "end");
      s += svg.line(L, 96, R, 96, "s-ink");
      const pts = [];
      for (let k = 0; k <= 200; k++) { const at = (k / 200) * now; pts.push([X(at), Y(level(at))]); }
      if (now > 0) s += svg.path(pts, leaky ? "s-orange" : "s-blue");
      // requests per half second: green served (or queued), red refused with 429
      const bins = SPAN / BIN, bw = (R - L) / bins;
      const counts = Array.from({ length: bins }, () => [0, 0]);
      for (const r of res) if (r.at <= now) counts[Math.min(bins - 1, Math.floor(r.at / BIN))][r.ok ? 0 : 1]++;
      const most = Math.max(1, ...Array.from({ length: bins }, (_, i) => res.filter((r) => Math.min(bins - 1, Math.floor(r.at / BIN)) === i).length));
      s += svg.text(L, 120, W < 340 ? (leaky ? "green queued, red 429" : "green served, red 429") : (leaky ? "each half second: green queued, red 429" : "each half second: green served, red 429"), "t-grey t-small");
      const base = 196, tall = 64;
      counts.forEach(([ok, no], i) => {
        const x = L + i * bw + 1, w = Math.max(2, bw - 3), hOk = (ok / most) * tall, hNo = (no / most) * tall;
        if (ok) s += svg.rect(x, base - hOk, w, hOk, "s-green", "f-green");
        if (no) s += svg.rect(x, base - hOk - hNo, w, hNo, "s-red", "f-red");
      });
      s += svg.line(L, base, R, base, "s-ink");
      s += svg.text(L, 216, "0 s", "t-grey t-small") + svg.text(X(5), 216, "5 s", "t-grey t-small", "middle") + svg.text(R, 216, "10 s", "t-grey t-small", "end");
      if (t < 1) s += svg.line(X(now), 24, X(now), base, "s-red");
      return s;
    },
    work(v, t) {
      const { res } = bucket(v), seen = res.filter((r) => r.at <= SPAN * t), ok = seen.filter((r) => r.ok).length;
      const lines = [`<b>${ok}</b> of ${seen.length} requests ${v.algo === "leaky" ? "were queued" : "were served"}, <b>${seen.length - ok}</b> got <b>429 Too Many Requests</b>.`];
      if (v.algo === "leaky") {
        const waits = res.filter((r) => r.ok && r.at <= SPAN * t).map((r) => r.out - r.at);
        const most = waits.length ? Math.max(...waits) : 0;
        lines.push(`The queue lets requests out at a steady ${fmt(v.rate)} per second, never faster. The longest wait in the queue was <b>${fmt(most, 2)} s</b>: smooth output, paid for with delay.`);
      } else {
        lines.push(`Long run: at most <b>${fmt(v.rate)} per second</b>. A full bucket also allows a burst of <b>${v.cap}</b> at once, so in any T seconds at most ${v.cap} + ${fmt(v.rate)} × T get through.`);
        lines.push(`From empty, the bucket takes ${fmt(v.cap / v.rate, 2)} s to fill again.`);
      }
      if (v.rps <= v.rate && v.load === "steady") lines.push("The clients send no faster than the refill, so nothing is refused.");
      return lines;
    },
  });

  // ---------- fixed window, sliding log and sliding window counter at a window boundary
  const WIN = 60, END = 120;
  function requests(v) {
    const out = [];
    if (v.traffic === "edge") {
      for (let i = 0; i < v.limit; i++) out.push(45 + (i * 14) / v.limit);
      for (let i = 0; i < v.limit; i++) out.push(60.5 + (i * 14) / v.limit);
      out.push(95, 106, 116);
    } else {
      const gap = 40 / v.limit;
      for (let at = 2; at < END; at += gap) out.push(at);
    }
    return out;
  }
  function decide(v) {
    const kept = [], count = {};
    return requests(v).map((at) => {
      const w = Math.floor(at / WIN);
      let ok, note = "";
      if (v.algo === "fixed") ok = (count[w] || 0) < v.limit;
      else if (v.algo === "log") ok = kept.filter((x) => x > at - WIN).length < v.limit;
      else {
        const into = (at - w * WIN) / WIN, est = (count[w - 1] || 0) * (1 - into) + (count[w] || 0);
        ok = est < v.limit;
        note = fmt(est, 1);
      }
      if (ok) { count[w] = (count[w] || 0) + 1; kept.push(at); }
      return { at, ok, note };
    });
  }
  // the most requests let through in any 60 s
  function worst(list) {
    const ok = list.filter((r) => r.ok).map((r) => r.at);
    let best = { n: 0, from: 0 };
    for (const a of ok) { const n = ok.filter((b) => b >= a && b < a + WIN).length; if (n > best.n) best = { n, from: a, to: Math.max(...ok.filter((b) => b >= a && b < a + WIN)) }; }
    return best;
  }
  const NAME = { fixed: "fixed window", log: "sliding log", counter: "sliding window counter" };

  APT.sim("a11-window", {
    title: "fixed against sliding windows: a burst on both sides of the boundary",
    controls: {
      algo: { label: "algorithm", pick: ["fixed", "log", "counter"], v: "fixed" },
      limit: { label: "limit per minute", min: 2, max: 8, step: 1, v: 4 },
      traffic: { label: "traffic", pick: ["edge", "steady"], v: "edge" },
    },
    height: 5,
    draw(v, t, W) {
      const list = decide(v), L = 14, R = W - 14, X = (s) => L + (s / END) * (R - L);
      let s = "";
      for (const b of [0, 60, 120]) s += svg.dashed(X(b), 26, X(b), 112, "s-grey");
      s += svg.text(X(30), 20, "minute 1", "t-grey t-small", "middle") + svg.text(X(90), 20, "minute 2", "t-grey t-small", "middle");
      s += svg.line(L, 104, R, 104, "s-ink");
      list.forEach((r, i) => {
        const y = i % 2 ? 90 : 78;
        s += svg.circle(X(r.at), y, 4, r.ok ? "s-green" : "s-red", r.ok ? "f-green" : "f-red");
      });
      const w = worst(list);
      if (w.n) {
        const x1 = X(w.from) - 4, x2 = Math.max(X(w.to) + 4, x1 + 8);
        s += svg.span(x1, x2, 56, "", w.n > v.limit ? "s-red" : "s-blue");
        const label = `${w.n} in 60 s`, mid = Math.max(L + 30, Math.min(R - 30, (x1 + x2) / 2));
        s += svg.text(mid, 46, label, w.n > v.limit ? "t-red t-small" : "t-blue t-small", "middle");
      }
      s += svg.text(L, 128, "0 s", "t-grey t-small") + svg.text(X(60), 128, "60 s", "t-grey t-small", "middle") + svg.text(R, 128, "120 s", "t-grey t-small", "end");
      s += svg.text(L, 152, "green: allowed, red: 429", "t-grey t-small");
      return s;
    },
    work(v) {
      const list = decide(v), ok = list.filter((r) => r.ok).length, w = worst(list);
      const lines = [`<b>${NAME[v.algo]}</b>, limit ${v.limit} per minute: ${ok} allowed, ${list.length - ok} refused.`,
        `The most let through in any 60 seconds: <b>${w.n}</b>${w.n > v.limit ? `, that is <b>${fmt(w.n / v.limit, 2)} times</b> the limit` : ", within the limit"}.`];
      if (v.algo === "fixed") lines.push("One counter per minute, reset to 0 at each boundary. Cheap, but a client can spend a full minute's limit just before the boundary and another just after.");
      else if (v.algo === "log") lines.push("It keeps the time of every allowed request and counts those in the last 60 s. Exact, but it stores one entry per request.");
      else lines.push("It keeps two counters and weighs last minute's by how much of it is still inside the 60 s window: estimate = previous × (part still inside) + current. Close to exact, and cheap.");
      return lines;
    },
  });
})();
