// Async APIs and webhooks: a webhook delivered with failures and retries to a receiver that does or
// does not ignore duplicates, and a signed webhook (real HMAC-SHA256) that you can tamper with.
(() => {
  const { svg, esc, fmt } = APT;

  // ---------- retries with exponential backoff
  const wait = (s) => (s < 60 ? `${s}s` : `${fmt(s / 60, 1)}m`);
  function deliver(v) {
    const tries = Math.min(v.tries, v.fails + 1), list = [];
    let done = false, shipped = 0, at = 0;
    for (let i = 0; i < tries; i++) {
      const delay = i ? v.base * 2 ** (i - 1) : 0;
      at += delay;
      const fails = i < v.fails, ran = !fails || v.mode === "slow";
      let effect = "none";
      if (ran) {
        if (done && v.idem === "yes") effect = "skip";
        else { effect = shipped ? "dup" : "ship"; shipped++; done = true; }
      }
      list.push({ i, delay, at, fails, effect });
    }
    return { list, shipped, gaveUp: v.fails >= v.tries, total: at };
  }

  APT.sim("a14-retry", {
    title: "a webhook, its retries, and what the receiver does",
    controls: {
      fails: { label: "attempts that fail", min: 0, max: 8, step: 1, v: 2 },
      mode: { label: "a failed attempt", pick: ["crash", "slow"], v: "slow" },
      idem: { label: "receiver skips seen event ids", pick: ["no", "yes"], v: "no" },
      tries: { label: "sender gives up after", min: 3, max: 8, step: 1, v: 6, unit: "tries" },
      base: { label: "first retry after", min: 15, max: 60, step: 15, v: 30, unit: "s" },
    },
    height: 6,
    draw(v, t, W) {
      const { list, shipped, gaveUp } = deliver(v), n = v.tries, L = 22, R = W - 22, gap = (R - L) / Math.max(1, n - 1);
      const X = (i) => L + i * gap, bw = Math.min(40, gap - 6);
      let s = svg.text(4, 12, W < 340 ? "sender: attempts" : "sender: each attempt, and the wait before it", "t-grey t-small");
      for (let i = 0; i < n; i++) {
        const a = list[i], x = X(i);
        if (!a) { s += svg.circle(x, 50, 10, "s-grey") + svg.text(x, 55, String(i + 1), "t-grey t-small", "middle"); continue; }
        const look = !a.fails ? ["s-green", "f-green", "t-green"] : v.mode === "slow" ? ["s-orange", "f-orange", "t-orange"] : ["s-red", "f-red", "t-red"];
        s += svg.circle(x, 50, 10, look[0], look[1]) + svg.text(x, 55, String(i + 1), "t-ink t-small", "middle");
        s += svg.text(x, 80, i ? "+" + wait(a.delay) : "0s", "t-grey t-small", "middle");
        s += svg.text(x, 32, !a.fails ? "200" : v.mode === "slow" ? "late" : "500", look[2] + " t-small", "middle");
      }
      s += svg.text(4, 104, "receiver: what really ran", "t-grey t-small");
      list.forEach((a) => {
        const x = X(a.i) - bw / 2;
        const look = { none: ["s-grey", "f-paper", "t-grey", "-"], ship: ["s-green", "f-green", "t-green", "ship"], dup: ["s-red", "f-red", "t-red", "ship"], skip: ["s-grey", "f-grey", "t-grey", "skip"] }[a.effect];
        s += svg.rect(x, 114, bw, 26, look[0], look[1]) + svg.text(X(a.i), 132, look[3], look[2] + " t-small", "middle");
      });
      s += svg.text(4, 172, gaveUp ? "gave up: to the dead-letter queue" : `orders shipped: ${shipped}`, gaveUp || shipped > 1 ? "t-red t-small" : "t-green t-small");
      return s;
    },
    work(v) {
      const { list, shipped, gaveUp, total } = deliver(v), lines = [];
      lines.push(`${list.length} ${list.length === 1 ? "attempt" : "attempts"} over <b>${wait(total)}</b>. Each wait doubles: ${list.slice(1).map((a) => wait(a.delay)).join(", ") || "no retries needed"}.`);
      if (v.fails) lines.push(v.mode === "slow" ? "<b>late</b>: the receiver answered after the sender's timeout." : "<b>500</b>: the receiver failed before doing any work.");
      if (v.mode === "slow" && v.fails) lines.push("On a timeout the receiver <b>did</b> the work but answered too late, so the sender could not know and sent it again. That is why webhooks are delivered <b>at least once</b>.");
      if (v.mode === "crash" && v.fails) lines.push("A 500 before any work is harmless to retry: nothing ran, so the retry is the first real delivery.");
      if (shipped > 1) lines.push(`<b>The order shipped ${shipped} times.</b> The receiver must remember event ids and skip ones it has already handled.`);
      else if (v.idem === "yes" && list.some((a) => a.effect === "skip")) lines.push("The receiver saw the event id again, skipped the work and still answered 200, so the sender stopped.");
      if (gaveUp) lines.push(v.mode === "slow" && shipped ? "The sender gave up, yet the work was done: it will report a failed delivery that in fact arrived." : "Every attempt failed. The sender parks the event (dead-letter queue), alerts, and offers a manual resend.");
      return lines;
    },
  });

  // ---------- HMAC-SHA256, small and dependency-free, so the simulation can show real signatures
  const rotr = (x, n) => (x >>> n) | (x << (32 - n));
  const PRIMES = [];
  for (let n = 2; PRIMES.length < 64; n++) if (PRIMES.every((p) => n % p)) PRIMES.push(n);
  const frac = (x) => Math.floor((x - Math.floor(x)) * 2 ** 32) >>> 0;
  const K = PRIMES.map((p) => frac(Math.cbrt(p))), H0 = PRIMES.slice(0, 8).map((p) => frac(Math.sqrt(p)));
  function sha256(bytes) {
    const m = bytes.slice(), bits = bytes.length * 8;
    m.push(0x80);
    while (m.length % 64 !== 56) m.push(0);
    const hi = Math.floor(bits / 2 ** 32), lo = bits >>> 0;
    for (const word of [hi, lo]) m.push((word >>> 24) & 255, (word >>> 16) & 255, (word >>> 8) & 255, word & 255);
    const H = H0.slice(), w = new Array(64);
    for (let off = 0; off < m.length; off += 64) {
      for (let i = 0; i < 16; i++) w[i] = ((m[off + 4 * i] << 24) | (m[off + 4 * i + 1] << 16) | (m[off + 4 * i + 2] << 8) | m[off + 4 * i + 3]) >>> 0;
      for (let i = 16; i < 64; i++) {
        const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
        const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
      }
      let [a, b, c, d, e, f, g, h] = H;
      for (let i = 0; i < 64; i++) {
        const t1 = (h + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) >>> 0;
        const t2 = ((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) >>> 0;
        h = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
      }
      [a, b, c, d, e, f, g, h].forEach((x, i) => { H[i] = (H[i] + x) >>> 0; });
    }
    return H.flatMap((x) => [(x >>> 24) & 255, (x >>> 16) & 255, (x >>> 8) & 255, x & 255]);
  }
  const bytes = (s) => Array.from(s, (c) => c.charCodeAt(0) & 255);
  function hmac(key, msg) {
    let k = bytes(key);
    if (k.length > 64) k = sha256(k);
    while (k.length < 64) k.push(0);
    const inner = sha256(k.map((x) => x ^ 0x36).concat(bytes(msg)));
    return sha256(k.map((x) => x ^ 0x5c).concat(inner)).map((x) => x.toString(16).padStart(2, "0")).join("");
  }

  const SECRET = "whsec_test_8f2a", OLD_SECRET = "whsec_test_old1", T0 = 1797480000;
  const BODY = '{"id":"evt_42","type":"payment.succeeded","amount":500}';
  const short = (hex) => hex.slice(0, 16) + "…";
  function verify(v) {
    const sentSig = hmac(SECRET, `${T0}.${BODY}`), now = T0 + v.age;
    let body = BODY, t = T0, sig = sentSig, secret = SECRET;
    if (v.tamper === "body") body = BODY.replace('"amount":500', '"amount":50000');
    if (v.tamper === "timestamp") t = now === T0 ? T0 + 30 : now;
    if (v.tamper === "signature") sig = (sentSig[0] === "a" ? "b" : "a") + sentSig.slice(1);
    if (v.tamper === "secret") secret = OLD_SECRET;
    const want = hmac(secret, `${t}.${body}`);
    const checks = [
      ["signature matches", want === sig, "someone changed the message, or the secrets differ"],
      ["timestamp within 5 min", Math.abs(now - t) <= 300, `signed ${now - t} s ago: too old, maybe a replay`],
      ["event id not seen before", v.seen === "new", "evt_42 was already handled: answer 200, do nothing"],
    ];
    return { sentSig, want, body, t, sig, now, checks };
  }
  const green = (s) => `<span style="color:var(--green)">${s}</span>`, red = (s) => `<span style="color:var(--accent)">${s}</span>`, grey = (s) => `<span style="color:var(--ink-3)">${s}</span>`;

  APT.sim("a14-sign", {
    title: "a signed webhook: tamper with it and verify",
    html: true,
    controls: {
      tamper: { label: "change", pick: ["none", "body", "timestamp", "signature", "secret"], v: "none" },
      age: { label: "arrives after", min: 0, max: 900, step: 30, v: 30, unit: "s" },
      seen: { label: "event id", pick: ["new", "replayed"], v: "new" },
    },
    draw(v) {
      const r = verify(v), c = (s) => `<code style="font-size:14px">${esc(s)}</code>`;
      let out = `<p>${grey("sender signs")} ${c(`HMAC-SHA256(secret, t + "." + body)`)}</p>`;
      out += `<p>${grey("body")} ${c(r.body.replace(/,"/g, ', "'))}${r.body !== BODY ? " " + red("changed") : ""}</p>`;
      out += `<p>${grey("header")} ${c(`t=${r.t},`)} ${c(`v1=${short(r.sig)}`)}${r.t !== T0 || r.sig !== r.sentSig ? " " + red("changed") : ""}</p>`;
      out += `<p>${grey("receiver computes v1 =")} ${c(short(r.want))}</p>`;
      let failed = false;
      for (const [name, ok, why] of r.checks) {
        if (failed) { out += `<p>${grey("· " + name + ": not reached")}</p>`; continue; }
        out += `<p>${ok ? green("✓") : red("✗")} ${esc(name)}${ok ? "" : ": " + grey(esc(why))}</p>`;
        if (!ok) failed = true;
      }
      const dup = r.checks[0][1] && r.checks[1][1] && !r.checks[2][1];
      out += `<p><b>${!failed ? green("200: accepted and queued") : dup ? grey("200: duplicate, ignored") : red("400: rejected, nothing done")}</b></p>`;
      return out;
    },
    work(v) {
      const r = verify(v), lines = [];
      const say = {
        none: "Nothing was changed on the way.",
        body: "An attacker changed the amount. Without the secret they cannot make a new signature, so the one in the header no longer fits.",
        timestamp: `An attacker caught a real webhook ${v.age} s ago and resent it with a fresh timestamp. The timestamp is inside the signed text, so changing it breaks the signature.`,
        signature: "One character of the signature was changed: the receiver's own computation no longer matches.",
        secret: "The message is genuine, but the receiver still has the old secret after a rotation, so every real webhook fails. Accept both secrets during a rotation.",
      };
      lines.push(say[v.tamper]);
      lines.push("Check the signature first: until it matches, the timestamp in the header is just a number anyone could have typed. Compare with a constant-time function.");
      if (r.checks[0][1] && !r.checks[1][1]) lines.push("A real, unchanged message, but old: refusing stale ones stops an attacker from replaying a captured webhook days later.");
      return lines;
    },
  });
})();
