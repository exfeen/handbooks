// APIs in production: why percentiles beat the average, and how a canary limits the damage of a bad deploy.
(() => {
  const { svg, fmt } = APT;

  // ---------- latency: 1,000 requests, some of them slow
  const N = 1000;
  function latencies(v) {
    const out = [], k = Math.round((N * v.slow) / 100), every = k ? N / k : Infinity;
    let made = 0;
    for (let i = 0; i < N; i++) {
      const u = (i + 0.5) / N, z = Math.log(u / (1 - u)) / 1.702;
      let ms = v.typical * Math.exp(0.45 * z);
      // spread the slow ones evenly through the list, so they replace ordinary requests
      if (made < k && i >= made * every) { ms = v.slowms * (0.85 + 0.3 * ((made * 7) % 10) / 10); made++; }
      out.push(ms);
    }
    return out.sort((a, b) => a - b);
  }
  function stats(v) {
    const xs = latencies(v), pct = (p) => xs[Math.ceil((p / 100) * N) - 1];
    return { xs, avg: xs.reduce((s, x) => s + x, 0) / N, p50: pct(50), p95: pct(95), p99: pct(99), max: xs[N - 1] };
  }
  const ms = (x) => (x >= 1000 ? `${fmt(x / 1000, 1)} s` : `${fmt(x, 0)} ms`);

  APT.sim("a16-latency", {
    title: "1,000 requests: what the average hides",
    controls: {
      slow: { label: "slow requests", min: 0, max: 10, step: 0.5, v: 2, unit: "%" },
      slowms: { label: "a slow one takes", min: 500, max: 5000, step: 100, v: 2000, unit: "ms" },
      typical: { label: "typical", min: 20, max: 200, step: 10, v: 60, unit: "ms" },
    },
    height: 6,
    draw(v, t, W) {
      const s0 = stats(v), L = 12, R = W - 12, lo = Math.log10(5), hi = Math.log10(10000);
      const X = (x) => L + ((Math.log10(Math.max(5, Math.min(10000, x))) - lo) / (hi - lo)) * (R - L);
      const bins = 36, count = Array(bins).fill(0);
      for (const x of s0.xs) count[Math.min(bins - 1, Math.max(0, Math.floor(((Math.log10(Math.max(5, x)) - lo) / (hi - lo)) * bins)))]++;
      const top = Math.max(...count), base = 160, bw = (R - L) / bins;
      let s = "";
      count.forEach((c, i) => {
        if (!c) return;
        const h = Math.max(3, (c / top) * 74);
        s += svg.rect(L + i * bw + 1, base - h, Math.max(2, bw - 2), h, "s-grey", "f-blue");
      });
      const slow = Math.round((N * v.slow) / 100);
      if (slow) s += svg.text(X(v.slowms * 0.85) - 6, base - 10, `${slow} slow`, "t-red t-small", "end");
      // the four numbers, each on its own row so the labels never meet
      [["p50", s0.p50, "t-green"], ["avg", s0.avg, "t-brown"], ["p95", s0.p95, "t-orange"], ["p99", s0.p99, "t-red"]].forEach(([name, x, cls], row) => {
        const y = 13 + row * 17, px = X(x);
        s += svg.dashed(px, y + 4, px, base, cls.replace("t-", "s-")) + svg.text(Math.max(L + 10, Math.min(R - 10, px)), y, name, cls + " t-small", "middle");
      });
      s += svg.line(L, base, R, base, "s-ink");
      for (const [x, label] of [[10, "10 ms"], [100, "100 ms"], [1000, "1 s"], [10000, "10 s"]]) {
        s += svg.line(X(x), base, X(x), base + 6, "s-ink") + svg.text(X(x), base + 22, label, "t-grey t-small", x === 10000 ? "end" : "middle");
      }
      return s;
    },
    work(v) {
      const s0 = stats(v), clean = stats({ ...v, slow: 0 });
      const lines = [
        `p50 <b>${ms(s0.p50)}</b>, average <b>${ms(s0.avg)}</b>, p95 <b>${ms(s0.p95)}</b>, p99 <b>${ms(s0.p99)}</b>, slowest ${ms(s0.max)}.`,
        `Without the slow ones: p50 ${ms(clean.p50)}, average ${ms(clean.avg)}, p99 ${ms(clean.p99)}.`,
      ];
      if (v.slow === 0) lines.push("Add some slow requests: watch the median stay put while p99 jumps.");
      else if (v.slow <= 1) lines.push(`Only 1 in 100 or fewer are slow, so they all fit above the p99 and even p99 cannot see them: you would need p99.9 or the maximum. The average moved by ${ms(s0.avg - clean.avg)} and hides who suffered.`);
      else lines.push(`${fmt(v.slow, 1)}% of users waited ${ms(v.slowms)} or so. The median did not move at all; p99 shows them at once. The average moved a little and describes nobody: no request took ${ms(s0.avg)}.`);
      return lines;
    },
  });

  // ---------- a canary rollout: 1%, 5%, 25%, 50%, 100% of traffic, checked after each step
  const STAGES = [1, 5, 25, 50, 100], PER = 20000, OLD = 0.5;
  // a bug that only shows under load fails more requests as the new version takes more traffic
  const errAt = (v, i) => (v.bug === "always" ? v.err : v.err * Math.min(1, STAGES[i] / 50));
  function rollout(v) {
    let stop = -1, failed = 0;
    for (let i = 0; i < STAGES.length; i++) {
      failed += (PER * STAGES[i] * errAt(v, i)) / 10000;
      if (errAt(v, i) > v.limit) { stop = i; break; }
    }
    return { stop, failed, bigBang: (PER * v.err) / 100 };
  }

  APT.sim("a16-canary", {
    title: "a canary rollout: grow the traffic, roll back on errors",
    controls: {
      err: { label: "new version's error rate", min: 0, max: 10, step: 0.5, v: 4, unit: "%" },
      limit: { label: "roll back above", min: 1, max: 5, step: 0.5, v: 2, unit: "%" },
      bug: { label: "the bug shows", pick: ["always", "under load"], v: "always" },
    },
    height: 7,
    play: 6,
    draw(v, t, W) {
      const { stop } = rollout(v), L = 34, R = W - 8, sw = (R - L) / STAGES.length, p = t * STAGES.length;
      const TY = (pc) => 96 - (pc / 100) * 70, EY = (e) => 200 - (Math.min(e, 10) / 10) * 64;
      let s = svg.text(4, 18, "traffic on the new version", "t-blue t-small");
      s += svg.line(L, 26, L, 96, "s-grey") + svg.line(L, 96, R, 96, "s-grey") + svg.text(L - 4, 34, "100%", "t-grey t-small", "end");
      s += svg.text(4, 124, "error rate", "t-blue t-small");
      s += svg.line(L, 136, L, 200, "s-grey") + svg.line(L, 200, R, 200, "s-grey") + svg.text(L - 4, 144, "10%", "t-grey t-small", "end");
      // the limit and the old version's error rate
      s += svg.dashed(L, EY(v.limit), R, EY(v.limit), "s-red");
      s += svg.dashed(L, EY(OLD), R, EY(OLD), "s-grey");
      const pts = [[L, 96]];
      for (let i = 0; i < STAGES.length; i++) {
        const x0 = L + i * sw, x1 = x0 + sw;
        s += svg.text(x0 + sw / 2, 218, `${STAGES[i]}%`, "t-grey t-small", "middle");
        if (p <= i || (stop >= 0 && i > stop)) continue;
        const end = Math.min(1, p - i);
        pts.push([x0, TY(STAGES[i])], [x0 + end * sw, TY(STAGES[i])]);
        // the canary's errors in this step, judged when the step ends
        const e = errAt(v, i), bad = e > v.limit, judged = end >= 1;
        s += svg.rect(x0 + sw * 0.2, EY(e), Math.max(2, sw * 0.6 * end), Math.max(2, 200 - EY(e)), judged && bad ? "s-red" : "s-green", judged && bad ? "f-red" : "f-green");
        if (judged && i === stop) {
          pts.push([x1, 96]);
          s += svg.text(Math.min(R - 4, x1), TY(STAGES[i]) - 8, "rolled back", "t-red t-small", "end");
        }
      }
      s += svg.path(pts, "s-blue");
      s += svg.text(R, EY(v.limit) - 4, `limit ${fmt(v.limit, 1)}%`, "t-red t-small", "end");
      if (t === 0) s += svg.text((L + R) / 2, 64, "press play", "t-grey", "middle");
      else if (stop < 0 && p >= STAGES.length) s += svg.text(L + 6, 48, "fully rolled out", "t-green t-small");
      return s;
    },
    work(v, t) {
      const { stop, failed, bigBang } = rollout(v), done = t >= 1;
      if (!done) return [`Each step runs for 10 minutes and serves ${fmt(PER)} requests in all; the canary's error rate is compared with the limit before the next step (the old version fails ${OLD}%).`];
      if (stop < 0) return [`The new version fails ${fmt(v.err, 1)}% of requests, not above the limit of ${fmt(v.limit, 1)}%, so it passed every step and now takes all traffic.`, `${fmt(failed, 0)} requests failed on the way.${v.err > OLD ? " It is still worse than the old version's " + OLD + "%: many teams compare the canary with the old version running at the same time, not with a fixed number." : ""}`];
      const lines = [
        `The canary failed ${fmt(errAt(v, stop), 1)}% of its requests at the ${STAGES[stop]}% step, above the limit of ${fmt(v.limit, 1)}%, so it was rolled back.`,
        `Users hit <b>${fmt(failed, 0)}</b> errors. Deploying to everyone at once and rolling back after the same 10 minutes: <b>${fmt(bigBang, 0)}</b> errors.`,
      ];
      lines.push(v.bug === "always" ? "At 1% the canary saw only 200 requests: real systems wait for enough requests before they trust the number." : "This bug hid at small traffic and showed only as the load grew, so the early steps looked healthy. That is why rollouts grow step by step and keep watching.");
      return lines;
    },
  });
})();
