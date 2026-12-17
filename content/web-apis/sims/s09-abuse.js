// Abuse: a login form under three kinds of password attack, a flood against a server's capacity, and slowloris filling the connection slots.
(() => {
  const { svg, fmt } = APT;

  // ---------- a login form under attack
  // The attacker has some IPs, each able to send 10 tries a second. Limits are per 15 minutes.
  const ATTACKS = {
    "one-user": { what: "guess one account's password from a list of common ones", rank: 5000 },
    spraying: { what: "try one common password on every account", rate: 0.005 },
    stuffing: { what: "try leaked email and password pairs from another site", rate: 0.01 },
  };
  function login(v) {
    const ips = v.ips, raw = ips * 10 * 3600;   // tries an hour with no defence
    const perWindow = 4;   // 15 minute windows in an hour
    let hour, locks = false, note = "";
    const one = v.attack === "one-user";
    if (v.defence === "none") hour = raw;
    else if (v.defence === "per-IP") hour = Math.min(raw, ips * v.limit * perWindow);
    else if (v.defence === "per-account") {
      hour = one ? Math.min(raw, v.limit * perWindow) : raw;
      if (!one) note = "each account sees only one try, so a per-account limit never trips";
    } else {   // lockout: after `limit` failures the account is locked for an hour
      hour = one ? Math.min(raw, v.limit) : raw;
      locks = one;
      if (!one) note = "one try per account never reaches the lockout";
    }
    if (one) {
      const hours = ATTACKS["one-user"].rank / hour;
      return { hour, hours, locks, note, one };
    }
    const taken = Math.min(100000, hour * 24 * ATTACKS[v.attack].rate);
    return { hour, taken, locks, note, one };
  }
  const span = (h) => (h < 1 / 60 ? `${fmt(h * 3600, 0)} seconds` : h < 1 ? `${fmt(h * 60, 0)} minutes` : h < 48 ? `${fmt(h, 1)} hours` : h < 24 * 365 ? `${fmt(h / 24, 0)} days` : `${fmt(h / 24 / 365, 1)} years`);

  APT.sim("s09-brute", {
    title: "a login form under attack",
    controls: {
      attack: { label: "attack", pick: Object.keys(ATTACKS), v: "one-user" },
      defence: { label: "defence", pick: ["none", "per-IP", "per-account", "lockout"], v: "none" },
      limit: { label: "tries allowed", min: 3, max: 50, step: 1, v: 10 },
      ips: { label: "attacker IPs", min: 1, max: 5000, step: 1, v: 1 },
    },
    height: 6,
    draw(v, t, W) {
      const r = login(v), L = 8, R = W - 8, hi = 8, X = (n) => L + (Math.log10(Math.max(1, n)) / hi) * (R - L);
      let s = svg.text(L, 20, "tries an hour that get through", "t-grey t-small");
      s += svg.line(L, 70, R, 70, "s-ink");
      for (let p = 0; p <= hi; p += 2) s += svg.line(X(10 ** p), 64, X(10 ** p), 76, "s-grey") + svg.text(X(10 ** p), 94, p ? "1e" + p : "1", "t-grey t-small", p === 0 ? "start" : p === hi ? "end" : "middle");
      const end = Math.min(R, X(r.hour)), bad = r.one ? r.hours < 24 * 30 : r.taken >= 1;
      s += svg.rect(L, 40, Math.max(3, end - L), 20, bad ? "s-red" : "s-green", bad ? "f-red" : "f-green");
      const out = r.one ? (r.hours < 24 * 365 * 100 ? `cracked in ${span(r.hours)}` : "safe for 100+ years") : `${fmt(Math.floor(r.taken), 0)} accounts a day`;
      s += svg.text(L, 140, out, bad ? "t-red" : "t-green");
      if (r.locks) s += svg.text(L, 172, "the real user is locked out too", "t-orange t-small");
      return s;
    },
    work(v) {
      const r = login(v), lines = [`the attacker's plan: ${ATTACKS[v.attack].what}`];
      lines.push(`<b>${fmt(r.hour, 0)}</b> tries an hour get through ${v.defence === "none" ? "(no defence: only the attacker's own speed limits it)" : `the ${v.defence.replace("-", " ")} limit`}`);
      if (r.note) lines.push(r.note);
      if (v.defence === "per-IP" && v.ips > 100) lines.push(`with ${fmt(v.ips, 0)} IPs (a botnet or rented proxies) a per-IP limit is multiplied away`);
      if (r.locks) lines.push("lockout stops the guessing, but anyone can lock any user out on purpose: throttling with growing delays does the same job without that");
      if (!r.one && v.defence !== "per-IP" && v.defence !== "none") lines.push("against spraying and stuffing, watch failures <b>across</b> accounts: by IP, device and pattern, plus breached-password checks and MFA");
      return lines;
    },
  });

  // ---------- a flood against capacity
  const LEGIT = 500, CAP = 2000;
  function flood(v, sec) {
    const attack = sec < 10 ? 0 : v.attack;
    let toOrigin = LEGIT + attack, cap = CAP;
    if (v.guard === "CDN+WAF") toOrigin = LEGIT + attack * 0.03;
    if (v.guard === "autoscale") cap = Math.min(CAP * 10, CAP + Math.max(0, Math.floor((sec - 20) / 15)) * 1500 * (attack > 0 ? 1 : 0));
    const served = Math.min(1, cap / toOrigin);
    return { toOrigin, cap, legit: LEGIT * served };
  }
  APT.sim("s09-flood", {
    title: "a flood of requests against what the server can handle",
    controls: {
      attack: { label: "attack", min: 0, max: 40000, step: 500, v: 8000, unit: "req/s" },
      guard: { label: "protection", pick: ["none", "CDN+WAF", "autoscale"], v: "none" },
    },
    height: 9,
    draw(v, t, W) {
      const L = 34, R = W - 8, top = 20, bot = 180, T = 120;
      let max = 0;
      for (let sec = 0; sec <= T; sec += 2) { const f = flood(v, sec); max = Math.max(max, f.toOrigin, f.cap); }
      max *= 1.1;
      const X = (s) => L + (s / T) * (R - L), Y = (n) => bot - (Math.min(n, max) / max) * (bot - top);
      let s = svg.line(L, bot, R, bot, "s-ink") + svg.line(L, top, L, bot, "s-ink");
      s += svg.text(L - 4, top + 10, fmt(max / 1000, 0) + "k", "t-grey t-small", "end") + svg.text(L - 4, bot, "0", "t-grey t-small", "end");
      s += svg.text(L, bot + 20, "0 s", "t-grey t-small") + svg.text(R, bot + 20, T + " s", "t-grey t-small", "end");
      const pts = (k) => { const out = []; for (let sec = 0; sec <= T; sec += 2) out.push([X(sec), Y(flood(v, sec)[k])]); return out; };
      s += svg.path(pts("toOrigin"), "s-red") + `<g class="dash">${svg.path(pts("cap"), "s-ink")}</g>` + svg.path(pts("legit"), "s-green");
      const end = flood(v, T), pct = Math.round((end.legit / LEGIT) * 100);
      s += svg.text(R, Y(end.legit) + (Y(end.legit) > bot - 20 ? -8 : 16), `${pct}% of real users`, "t-green t-small", "end");
      s += svg.text(L, 226, "red: reaching the server", "t-red t-small");
      s += svg.text(L, 248, "dashes: capacity", "t-ink t-small");
      s += svg.text(L, 270, "green: real users served", "t-green t-small");
      return s;
    },
    work(v) {
      const end = flood(v, 110), pct = Math.round((end.legit / LEGIT) * 100), lines = [];
      lines.push(`${fmt(LEGIT, 0)} real users a second, and from 10 s an attack of ${fmt(v.attack, 0)} more. At the end, <b>${pct}%</b> of real users get an answer (green line).`);
      if (v.guard === "none" && pct < 100) lines.push("the server cannot tell the flood from real users, so it drops both alike once it is full");
      if (v.guard === "CDN+WAF") lines.push("a CDN or WAF in front absorbs most of the flood at the edge (bot signatures, per-IP limits, challenges), far from your server");
      if (v.guard === "autoscale") lines.push("autoscaling adds servers, but only after a delay, only up to a limit, and you pay for every one: it buys time, it does not filter");
      return lines;
    },
  });

  // ---------- slowloris: connections held open by sending a header line every few seconds
  const SLOTS = 48;
  function loris(v) {
    const timeout = v.timeout === "none" ? Infinity : parseInt(v.timeout, 10);
    const held = v.proxy === "event-proxy" ? Math.min(v.rate * timeout, 100000) : Math.min(SLOTS, v.rate * timeout);
    const free = v.proxy === "event-proxy" ? SLOTS : Math.max(0, SLOTS - held);
    return { timeout, held, free };
  }
  APT.sim("s09-loris", {
    title: "slowloris: each attacker connection sends a byte every few seconds",
    controls: {
      rate: { label: "new slow connections", min: 0, max: 10, step: 1, v: 2, unit: "a second" },
      timeout: { label: "header timeout", pick: ["none", "60s", "10s"], v: "none" },
      proxy: { label: "server", pick: ["thread-per-conn", "event-proxy"], v: "thread-per-conn" },
    },
    height: 6,
    draw(v, t, W) {
      const r = loris(v), cols = W < 420 ? 12 : 24, size = Math.min(26, (W - 16) / cols - 4), shown = v.proxy === "event-proxy" ? 0 : Math.round(r.held);
      let s = svg.text(4, 20, v.proxy === "event-proxy" ? "proxy holds slow connections" : `the server's ${SLOTS} workers`, "t-grey t-small");
      for (let i = 0; i < SLOTS; i++) {
        const x = 6 + (i % cols) * (size + 4), y = 34 + Math.floor(i / cols) * (size + 4);
        const cls = i < shown ? ["s-red", "f-red"] : i < shown + 8 && i < SLOTS ? ["s-green", "f-green"] : ["s-grey", "f-paper"];
        s += svg.rect(x, y, size, size, ...cls);
      }
      const ly = 34 + Math.ceil(SLOTS / cols) * (size + 4) + 22;
      s += svg.text(6, ly, "red: attacker", "t-red t-small") + svg.text(W / 2, ly, "green: real users", "t-green t-small");
      return s;
    },
    work(v) {
      const r = loris(v);
      if (v.rate === 0) return ["no attack: real users (green) find free workers"];
      const lines = [];
      if (v.proxy === "event-proxy") lines.push(`an event-driven proxy (nginx, a load balancer) can hold thousands of idle connections for almost nothing, and passes only complete requests to your ${SLOTS} workers: <b>all free</b>`);
      else if (r.held >= SLOTS) lines.push(`<b>all ${SLOTS} workers are held</b> by connections that never finish their headers: real users cannot get in, and the attacker uses almost no bandwidth`);
      else lines.push(`with a ${r.timeout} s timeout each slow connection is dropped, so at most ${fmt(r.held, 0)} are held at once: <b>${fmt(r.free, 0)}</b> workers stay free`);
      if (v.timeout === "none" && v.proxy !== "event-proxy") lines.push("with no timeout every slow connection is held for ever, so any rate at all fills the server in the end");
      return lines;
    },
  });
})();
