// Reliability: a payment retried after a timeout, with and without an idempotency key, and many clients retrying at once with and without jitter.
(() => {
  const { svg, fmt } = APT;

  // ---------- a payment whose first attempts time out
  function attempts(v) {
    const keyed = v.key === "Idempotency-Key", out = [];
    let charges = 0, done = false, stored = false;
    for (let i = 0; i <= v.retries && !done; i++) {
      const lost = i < v.timeouts;
      const row = { n: i + 1, lost };
      if (lost && v.lost === "request") row.server = "never saw it";
      else if (keyed && stored) row.server = "key seen before: replays the saved answer, no new charge";
      else {
        charges++;
        stored = true;
        row.server = `charges the card (charge ${charges})`;
      }
      if (lost) row.client = "no answer within 10 s: timeout";
      else { row.client = "gets 201 Created"; done = true; }
      out.push(row);
    }
    return { out, charges, done };
  }

  APT.sim("a10-pay", {
    title: "a payment, a timeout and a retry",
    html: true,
    controls: {
      key: { label: "requests carry", pick: ["no key", "Idempotency-Key"], v: "no key" },
      lost: { label: "what gets lost", pick: ["response", "request"], v: "response" },
      timeouts: { label: "timeouts in a row", min: 0, max: 3, step: 1, v: 1 },
      retries: { label: "retries allowed", min: 0, max: 3, step: 1, v: 2 },
    },
    draw(v) {
      const { out, charges, done } = attempts(v), keyed = v.key === "Idempotency-Key";
      const rows = out.map((r) =>
        `<p>try ${r.n}: POST /payments 50.00 EUR${keyed ? ", key 7f3a" : ""}</p>` +
        `<p>&nbsp;&nbsp;server: ${r.server}${r.lost && v.lost === "response" ? ", but the answer is lost" : ""}</p>` +
        `<p>&nbsp;&nbsp;client: <span style="color:${r.lost ? "var(--accent)" : "var(--green)"}">${r.client}</span></p>`);
      const colour = charges === 1 ? "var(--green)" : "var(--accent)";
      const end = done ? "" : `<p style="color:var(--accent)">client gives up: it does not know whether the customer paid</p>`;
      return rows.join("") + end + `<p>cards charged: <span style="color:${colour}">${charges} x 50.00 EUR</span></p>`;
    },
    work(v) {
      const { charges, done } = attempts(v), keyed = v.key === "Idempotency-Key";
      const lines = [];
      if (charges > 1) lines.push(`<b>Charged ${charges} times.</b> The server did the work, only the answer was lost; each retry looked like a brand-new payment.`);
      else if (charges === 1 && done) lines.push(keyed && v.timeouts && v.lost === "response" ? "<b>Charged once.</b> The retry carried the same key, so the server returned the stored result instead of charging again." : "<b>Charged once.</b>");
      if (!done && charges) lines.push("A timeout is an unknown outcome: the payment may or may not have happened. Only a retry with the same key can find out safely.");
      if (!done && !charges) lines.push("Nothing was charged, but the client cannot tell that from a lost answer.");
      if (!keyed && v.lost === "request" && v.timeouts && done) lines.push("Lost requests are harmless to retry. The danger is a lost response: from the client's side the two look exactly the same.");
      return lines;
    },
  });

  // ---------- a crowd of clients retrying after an outage
  const rand = (i, k) => { const x = Math.sin(i * 12.9898 + k * 78.233 + 1) * 43758.5453; return x - Math.floor(x); };
  const SPAN = 40, BASE = 2, CAP = 32;
  function crowd(v) {
    const wait = (i, k) => { const d = Math.min(CAP, BASE * 2 ** k); return v.jitter === "full" ? rand(i, k) * d : d; };
    let events = [];
    for (let i = 0; i < v.clients; i++) events.push({ i, k: 0, at: wait(i, 0) });
    const served = Array(SPAN).fill(0), failed = Array(SPAN).fill(0);
    let wasted = 0, last = 0;
    for (let b = 0; b < SPAN; b++) {
      const now = events.filter((e) => e.at < b + 1).sort((x, y) => x.at - y.at);
      events = events.filter((e) => e.at >= b + 1);
      now.forEach((e, j) => {
        if (j < v.capacity) { served[b]++; last = b + 1; }
        else { failed[b]++; wasted++; events.push({ i: e.i, k: e.k + 1, at: e.at + wait(e.i, e.k + 1) }); }
      });
    }
    return { served, failed, wasted, last, waiting: events.length };
  }

  APT.sim("a10-backoff", {
    title: "a server comes back and every client retries",
    controls: {
      jitter: { label: "jitter", pick: ["none", "full"], v: "none" },
      clients: { label: "clients", min: 20, max: 300, step: 20, v: 120 },
      capacity: { label: "server handles", min: 10, max: 100, step: 10, v: 40, unit: "/s" },
    },
    height: 6,
    draw(v, t, W) {
      const c = crowd(v), L = 8, R = W - 8, base = 160, top = 20;
      const most = Math.max(v.capacity, ...c.served.map((s, b) => s + c.failed[b])) * 1.1, bw = (R - L) / SPAN;
      const Y = (n) => (n / most) * (base - top);
      let s = "";
      for (let b = 0; b < SPAN; b++) {
        const g = Y(c.served[b]), r = Y(c.failed[b]), x = L + b * bw + 1, w = Math.max(1, bw - 2);
        if (g > 0.5) s += svg.rect(x, base - g, w, g, "s-green", "f-green");
        if (r > 0.5) s += svg.rect(x, base - g - r, w, r, "s-red", "f-red");
      }
      s += svg.line(L, base, R, base, "s-ink");
      s += svg.dashed(L, base - Y(v.capacity), R, base - Y(v.capacity), "s-blue");
      s += svg.text(R, base - Y(v.capacity) - 6, `capacity ${v.capacity}/s`, "t-blue t-small", "end");
      s += svg.text(L, 180, "0 s", "t-grey t-small") + svg.text(R, 180, `${SPAN} s`, "t-grey t-small", "end");
      return s;
    },
    work(v) {
      const c = crowd(v), lines = [];
      lines.push(`Green: requests served. Red: requests refused because more arrived in that second than the server handles; each one retries later.`);
      lines.push(c.waiting ? `After ${SPAN} s, <b>${c.waiting} clients</b> are still waiting, with <b>${fmt(c.wasted)}</b> refused attempts so far.` : `All ${v.clients} clients were served by <b>${c.last} s</b>, after <b>${fmt(c.wasted)}</b> refused attempts.`);
      lines.push(v.jitter === "none" ? "Without jitter every client waits exactly 2, 4, 8, 16 s, so they all come back in the same second: a thundering herd." : "Full jitter waits a random time between 0 and 2, 4, 8 ... s, so retries spread out and fit under the capacity line.");
      return lines;
    },
  });
})();
