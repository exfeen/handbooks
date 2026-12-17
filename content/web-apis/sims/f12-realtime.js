// The real-time web: short polling, long polling, SSE and WebSockets on one timeline, and why many
// servers need a pub/sub channel before a message can reach every connected user.
(() => {
  const { svg, fmt } = APT;
  const SPAN = 60, TRIP = 0.2, HOLD = 25;   // a minute of time, a round trip, and how long a long poll is held
  const MESSAGES = { few: [8, 21, 22, 40, 53], many: [3, 6, 11, 14, 15, 22, 27, 33, 34, 41, 47, 52, 58] };

  function techniques(v) {
    const msgs = MESSAGES[v.msgs] || MESSAGES.few;
    // short polling: ask every v.every seconds; a message waits for the next ask
    const polls = [];
    for (let at = 0; at < SPAN; at += v.every) polls.push(at);
    const pollGot = msgs.map((m) => { const p = polls.find((x) => x >= m); return (p ?? Math.ceil(m / v.every) * v.every) + TRIP; });
    const empty = polls.filter((p, i) => !msgs.some((m) => m <= p && m > (i ? polls[i - 1] : -1))).length;
    // long polling: the server holds each request until a message comes or HOLD runs out, then the client asks again
    const holds = [], longGot = [];
    let s = TRIP / 2, k = 0;
    while (s < SPAN) {
      let answer;
      if (k < msgs.length && msgs[k] <= s) answer = s;
      else if (k < msgs.length && msgs[k] < s + HOLD) answer = msgs[k];
      else answer = s + HOLD;
      holds.push([s - TRIP / 2, answer + TRIP / 2]);
      while (k < msgs.length && msgs[k] <= answer) { longGot.push(answer + TRIP / 2); k++; }
      s = answer + TRIP;
    }
    while (longGot.length < msgs.length) longGot.push(s + TRIP / 2);
    const stream = msgs.map((m) => m + TRIP / 2);
    const avg = (got) => got.reduce((a, g, i) => a + g - msgs[i], 0) / msgs.length;
    const max = (got) => Math.max(...got.map((g, i) => g - msgs[i]));
    return {
      msgs, polls, holds,
      rows: [
        { name: "polling", got: pollGot, requests: polls.length, empty, avg: avg(pollGot), max: max(pollGot) },
        { name: "long poll", got: longGot, requests: holds.length, empty: holds.length - new Set(longGot).size, avg: avg(longGot), max: max(longGot) },
        { name: "SSE", got: stream, requests: 1, avg: avg(stream), max: max(stream) },
        { name: "WebSocket", got: stream, requests: 1, avg: avg(stream), max: max(stream) },
      ],
    };
  }

  APT.sim("f12-timeline", {
    title: "one minute of messages, four ways to get them",
    controls: {
      every: { label: "poll every", min: 1, max: 30, step: 1, v: 10, unit: "s" },
      msgs: { label: "messages", pick: ["few", "many"], v: "few" },
    },
    height: 6,
    draw(v, t, W) {
      const T = techniques(v), L = W < 400 ? 64 : 84, R = W - 8, X = (s) => L + (Math.min(s, SPAN) / SPAN) * (R - L);
      let s = svg.text(4, 22, "new msg", "t-red t-small");
      for (const m of T.msgs) s += svg.dashed(X(m), 30, X(m), 166, "s-grey") + svg.poly([[X(m) - 5, 12], [X(m) + 5, 12], [X(m), 22]], "s-red", "f-red");
      T.rows.forEach((r, i) => {
        const y = 32 + i * 32, mid = y + 18;
        s += svg.text(4, mid + 5, W < 400 && r.name === "WebSocket" ? "WS" : r.name, "t-blue t-small");
        if (i === 0) for (const p of T.polls) s += svg.line(X(p), mid - 8, X(p), mid + 8, "s-blue");
        else if (i === 1) for (const [a, b] of T.holds) s += svg.line(X(a) + 1, mid, Math.max(X(a) + 2, X(b) - 1), mid, "s-blue") + svg.line(X(a), mid - 6, X(a), mid + 6, "s-blue");
        else s += svg.line(X(0), mid, X(SPAN), mid, "s-grey") + svg.line(X(0), mid - 6, X(0), mid + 6, "s-blue");
        for (const g of r.got) if (g <= SPAN) s += svg.circle(X(g), mid, 4, "s-green", "f-green");
      });
      s += svg.text(L, 184, "0 s", "t-grey t-small") + svg.text(R, 184, "60 s", "t-grey t-small", "end");
      return s;
    },
    work(v) {
      const T = techniques(v), one = (r) => `${fmt(r.avg, 1)} s on average (worst ${fmt(r.max, 1)} s)`;
      const [p, l, e] = T.rows;
      return [
        `<b>polling</b> every ${v.every} s: ${p.requests} requests, ${p.empty} came back empty; a message waits ${one(p)}.`,
        `<b>long polling</b>: ${l.requests} requests, each held open until news or ${HOLD} s; delay ${one(l)}.`,
        `<b>SSE and WebSocket</b>: 1 request, then one open connection the server writes to; delay ${fmt(e.avg, 1)} s, about half a round trip.`,
        "Faster polling cuts the delay only by sending more requests, most of them empty.",
      ];
    },
  });

  // ---------- many servers: a message only reaches the users on the server it arrived at, unless the servers share it
  const USERS = 8;
  APT.sim("f12-fanout", {
    title: "a chat message on many servers: tap a user to send from them",
    controls: {
      servers: { label: "servers", min: 1, max: 4, step: 1, v: 2 },
      pubsub: { label: "pub/sub (Redis)", pick: ["off", "on"], v: "off" },
    },
    height: 5,
    init(v) { v.from = 0; },
    draw(v, t, W) {
      const n = v.servers, cw = (W - 8) / n, on = v.pubsub === "on", home = (u) => u % n, src = home(v.from);
      let s = "";
      if (on) {
        s += svg.rect(W / 2 - 60, 4, 120, 26, "s-red", "f-red") + svg.text(W / 2, 22, "Redis channel", "t-red t-small", "middle");
      } else s += svg.text(W / 2, 22, "no shared channel", "t-grey t-small", "middle");
      for (let k = 0; k < n; k++) {
        const cx = 4 + cw * (k + 0.5), lit = on || k === src;
        if (on) s += k === src ? svg.arrow(cx, 50, W / 2 + (cx < W / 2 ? -20 : cx > W / 2 ? 20 : 0), 32, "s-red") : svg.arrow(W / 2 + (cx < W / 2 ? -20 : cx > W / 2 ? 20 : 0), 32, cx, 50, "s-red");
        s += svg.rect(cx - Math.min(44, cw / 2 - 4), 52, Math.min(88, cw - 8), 28, lit ? "s-ink" : "s-grey", lit ? "f-yellow" : "f-paper");
        s += svg.text(cx, 71, cw < 90 ? `S${k + 1}` : `server ${k + 1}`, lit ? "t-ink t-small" : "t-grey t-small", "middle");
        const mine = [...Array(USERS).keys()].filter((u) => home(u) === k), per = Math.max(1, Math.floor((cw - 8) / 26));
        mine.forEach((u, j) => {
          const x = cx + ((j % per) - (Math.min(per, mine.length) - 1) / 2) * 26, y = 112 + Math.floor(j / per) * 30;
          const got = u === v.from ? "from" : lit ? "yes" : "no";
          s += svg.line(cx, 80, x, y - 10, "s-grey");
          s += svg.hit("u" + u, svg.circle(x, y, 10, got === "from" ? "s-blue" : got === "yes" ? "s-green" : "s-grey", got === "from" ? "f-blue" : got === "yes" ? "f-green" : "f-paper") +
            svg.text(x, y + 5, String(u + 1), got === "no" ? "t-grey t-small" : "t-ink t-small", "middle"));
        });
      }
      return s;
    },
    work(v) {
      const n = v.servers, on = v.pubsub === "on", src = v.from % n;
      const reached = [...Array(USERS).keys()].filter((u) => u !== v.from && (on || u % n === src)).length;
      const lines = [`user ${v.from + 1} is connected to server ${src + 1} and sends a message: <b>${reached} of ${USERS - 1}</b> other users get it.`];
      if (n === 1) lines.push("With one server every connection is in the same process, so it can loop over them all. That stops working the day you add a second server.");
      else if (!on) lines.push("Each server only knows its own open connections. The others never hear about the message, so their users miss it.");
      else lines.push(`Server ${src + 1} publishes to the channel; every server is subscribed and writes the message to its own connections.`);
      return lines;
    },
    click(v, id) { v.from = Number(id.slice(1)); },
  });
})();
