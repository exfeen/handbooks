// JWT: a real HS256 token you can tamper with (the signature is really computed, so the token works in
// any JWT decoder), and the exp and nbf checks against a clock that may be wrong, with leeway.
(() => {
  const { svg, esc, fmt } = APT;

  // ---------- SHA-256, HMAC-SHA256 and base64url, for ASCII text, in plain JavaScript
  let K = null, H0 = null;
  function constants() {
    K = []; H0 = [];
    for (let n = 2; K.length < 64; n++) {
      let prime = true;
      for (let d = 2; d * d <= n; d++) if (n % d === 0) { prime = false; break; }
      if (!prime) continue;
      if (H0.length < 8) H0.push((Math.pow(n, 1 / 2) * 4294967296) | 0);
      K.push((Math.pow(n, 1 / 3) * 4294967296) | 0);
    }
  }
  function sha256(bytes) {
    if (!K) constants();
    const H = H0.slice(), msg = bytes.slice(), bits = bytes.length * 8, rot = (x, r) => (x >>> r) | (x << (32 - r));
    msg.push(0x80);
    while (msg.length % 64 !== 56) msg.push(0);
    for (let i = 7; i >= 0; i--) msg.push(i > 3 ? 0 : (bits >>> (i * 8)) & 255);
    for (let off = 0; off < msg.length; off += 64) {
      const w = [];
      for (let i = 0; i < 16; i++) w[i] = (msg[off + i * 4] << 24) | (msg[off + i * 4 + 1] << 16) | (msg[off + i * 4 + 2] << 8) | msg[off + i * 4 + 3];
      for (let i = 16; i < 64; i++) {
        const s0 = rot(w[i - 15], 7) ^ rot(w[i - 15], 18) ^ (w[i - 15] >>> 3), s1 = rot(w[i - 2], 17) ^ rot(w[i - 2], 19) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
      }
      let [a, b, c, d, e, f, g, h] = H;
      for (let i = 0; i < 64; i++) {
        const t1 = (h + (rot(e, 6) ^ rot(e, 11) ^ rot(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
        const t2 = ((rot(a, 2) ^ rot(a, 13) ^ rot(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      [a, b, c, d, e, f, g, h].forEach((x, i) => { H[i] = (H[i] + x) | 0; });
    }
    const out = [];
    for (const x of H) out.push((x >>> 24) & 255, (x >>> 16) & 255, (x >>> 8) & 255, x & 255);
    return out;
  }
  const bytes = (s) => Array.from(String(s), (c) => c.charCodeAt(0) & 255);
  function hmac(key, text) {
    let k = bytes(key);
    if (k.length > 64) k = sha256(k);
    while (k.length < 64) k.push(0);
    return sha256(k.map((x) => x ^ 0x5c).concat(sha256(k.map((x) => x ^ 0x36).concat(bytes(text)))));
  }
  const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
  function b64url(arr) {
    let out = "";
    for (let i = 0; i < arr.length; i += 3) {
      const n = (arr[i] << 16) | ((arr[i + 1] ?? 0) << 8) | (arr[i + 2] ?? 0), left = arr.length - i;
      out += B64[(n >> 18) & 63] + B64[(n >> 12) & 63] + (left > 1 ? B64[(n >> 6) & 63] : "") + (left > 2 ? B64[n & 63] : "");
    }
    return out;
  }
  const enc = (obj) => b64url(bytes(JSON.stringify(obj)));

  // ---------- the token: issued for role "user", then tampered with as the controls say
  const SECRETS = { strong: "q7Vt2Lr9Xw4Np8Kz1Bc6Hm3Sd5Fg0Jy!", weak: "secret" };
  const GUESS = "secret";   // the first word in every attacker's list
  const IAT = 1797494400;
  const payload = (role) => ({ sub: "42", name: "Asha", role, iss: "https://auth.shop.example", aud: "shop-api", iat: IAT, exp: IAT + 900 });
  function build(v) {
    const none = v.sig === "alg-none";
    const header = none ? { alg: "none", typ: "JWT" } : { alg: "HS256", typ: "JWT" };
    const h = enc(header), p = enc(payload(v.role)), secret = SECRETS[v.secret];
    const original = b64url(hmac(secret, enc({ alg: "HS256", typ: "JWT" }) + "." + enc(payload("user"))));
    const sig = none ? "" : v.sig === "kept" ? original : b64url(hmac(GUESS, h + "." + p));
    const expected = b64url(hmac(secret, h + "." + p));
    const naive = v.verifier === "naive";
    let ok, why;
    if (none && !naive) { ok = false; why = "alg none is not on the allow list"; }
    else if (none) { ok = true; why = "the verifier believed the header and skipped the signature"; }
    else if (sig === expected) { ok = true; why = "the signature matches"; }
    else { ok = false; why = "the signature does not match"; }
    return { header, h, p, sig, expected, ok, why, none };
  }

  APT.sim("u06-jwt", {
    title: "a real HS256 token: change it and watch the check",
    html: true,
    controls: {
      role: { label: "payload role", pick: ["user", "admin"], v: "user" },
      sig: { label: "signature", pick: ["kept", "re-signed", "alg-none"], v: "kept" },
      secret: { label: "server secret", pick: ["strong", "weak"], v: "strong" },
      verifier: { label: "verifier", pick: ["strict", "naive"], v: "strict" },
    },
    draw(v) {
      const k = build(v), mono = "font-family:var(--code);font-size:14px;word-break:break-all", json = "font-family:var(--code);font-size:14px;overflow-wrap:anywhere";
      const show = (o) => esc(JSON.stringify(o).replace(/,"/g, ', "'));
      const col = (s, c) => `<span style="color:${c}">${esc(s)}</span>`;
      const dot = col(".", "var(--ink)");
      const token = col(k.h, "var(--accent)") + dot + col(k.p, "var(--plum)") + dot + col(k.sig, "var(--green)");
      const pl = payload(v.role);
      return `<p style="${mono}">${token}</p>` +
        `<p>${col("header ", "var(--accent)")}<span style="${json}">${show(k.header)}</span></p>` +
        `<p>${col("payload ", "var(--plum)")}<span style="${json}">${show(pl).replace(esc(`"role":"${v.role}"`), `<b style="color:${v.role === "admin" ? "var(--accent)" : "var(--ink)"}">${esc(`"role":"${v.role}"`)}</b>`)}</span></p>` +
        `<p>${col("signature in token ", "var(--green)")}<span style="${mono}">${esc(k.sig || "(empty)")}</span></p>` +
        `<p>${col("server computes ", "var(--topic)")}<span style="${mono}">${k.none && v.verifier === "naive" ? "(skipped)" : esc(k.expected)}</span></p>` +
        `<p style="color:${k.ok ? (v.role === "admin" ? "var(--accent)" : "var(--green)") : "var(--green)"}">${k.ok ? (v.role === "admin" ? "✓ accepted: the attacker is now admin" : "✓ accepted: user 42, role user") : "✗ rejected with 401: " + esc(k.why)}</p>`;
    },
    work(v) {
      const k = build(v), lines = [];
      if (v.sig === "kept") lines.push(v.role === "user"
        ? "This is the token exactly as the server issued it. The server recomputes HMAC-SHA256(secret, header.payload) and gets the same signature."
        : "The payload now says admin, but the signature was made for the old payload. The server's recomputed signature is completely different, so the token is refused. Changing one character changes the whole signature.");
      if (v.sig === "re-signed") lines.push(k.ok
        ? "The attacker guessed the secret: <b>\"secret\"</b> is the first word in every wordlist, and tools like hashcat try billions of guesses offline against one captured token. With the right secret anyone can mint any token."
        : "The attacker re-signed the token with a guessed secret (\"secret\"). Without the real secret the signature cannot match. A 32-byte random secret cannot be guessed.");
      if (v.sig === "alg-none") lines.push(k.ok
        ? "The header says <b>alg: none</b> and the signature is empty. A naive verifier that reads the algorithm from the token itself accepts it. Old libraries did exactly this."
        : "The header says alg: none, but a strict verifier only accepts the algorithms you list (here HS256), so the token is refused before anything else.");
      lines.push("Paste the token into any JWT decoder: the header and payload are readable by anyone. Only the signature protects them, and only if the server checks it.");
      return lines;
    },
  });

  // ---------- exp, nbf, clock skew and leeway
  APT.sim("u06-exp", {
    title: "exp, nbf and a clock that is off",
    controls: {
      now: { label: "real time since iat", min: -120, max: 900, step: 10, v: 300, unit: "s" },
      skew: { label: "API clock off by", min: -300, max: 300, step: 10, v: 0, unit: "s" },
      leeway: { label: "leeway", min: 0, max: 120, step: 10, v: 30, unit: "s" },
    },
    height: 5,
    draw(v, t, W) {
      const lo = -420, hi = 1200, L = 10, R = W - 10, X = (s) => L + ((APT.clamp(s, lo, hi) - lo) / (hi - lo)) * (R - L);
      const api = v.now + v.skew, r = this.judge(v);
      let s = svg.line(L, 70, R, 70, "s-ink");
      s += svg.rect(X(0), 76, X(600) - X(0), 10, "s-green", "f-green");
      if (v.leeway) s += svg.rect(X(-v.leeway), 76, X(0) - X(-v.leeway), 10, "s-orange", "f-yellow") + svg.rect(X(600), 76, X(600 + v.leeway) - X(600), 10, "s-orange", "f-yellow");
      s += svg.dashed(X(0), 32, X(0), 92, "s-grey") + svg.dashed(X(600), 32, X(600), 92, "s-grey");
      s += svg.text(X(0), 22, "iat, nbf", "t-grey t-small", "middle") + svg.text(X(600), 22, "exp", "t-grey t-small", "middle");
      s += svg.line(X(v.now), 50, X(v.now), 70, "s-blue") + svg.dot(X(v.now), 50, 4, "f-blue");
      const label = (x, y, text, cls) => `<rect class="f-paper" x="${x - text.length * 3.6 - 3}" y="${y - 12}" width="${text.length * 7.2 + 6}" height="16"/>` + svg.text(x, y, text, cls, "middle");
      s += label(APT.clamp(X(v.now), L + 20, R - 20), 40, "real time", "t-blue t-small");
      s += svg.line(X(api), 92, X(api), 108, r.ok ? "s-green" : "s-red") + svg.dot(X(api), 108, 4, r.ok ? "f-green" : "f-red");
      s += label(APT.clamp(X(api), L + 32, R - 32), 128, "API clock", r.ok ? "t-green t-small" : "t-red t-small");
      s += svg.text(W / 2, 150, r.ok ? "accepted" : r.msg, r.ok ? "t-green" : "t-red", "middle");
      return s;
    },
    judge(v) {
      const api = v.now + v.skew;
      if (api < 0 - v.leeway) return { ok: false, msg: "401: not valid yet (nbf)", api };
      if (api >= 600 + v.leeway) return { ok: false, msg: "401: token expired", api };
      return { ok: true, api };
    },
    work(v) {
      const r = this.judge(v), when = (s) => (s < 0 ? `${fmt(-s)} s before iat` : `iat + ${fmt(s)} s`);
      const lines = [`The token was issued at iat and expires at exp = iat + 600 s. The real time is ${when(v.now)}, but the API's clock reads <b>${when(r.api)}</b>.`];
      if (r.ok && v.now >= 600) lines.push(r.api >= 600 ? "The token has really expired, but the leeway still accepts it. Leeway is extra life for every token, stolen ones included, so keep it small." : "The token has really expired, but the API's clock runs slow, so it still thinks the token is fresh.");
      else if (r.ok && v.now < 0) lines.push(r.api < 0 ? "The token is not valid yet, but the leeway lets it in early." : "The token is not valid yet, but the API's clock runs fast, so it already accepts it.");
      else if (r.ok) lines.push("Inside the green window: accepted.");
      else if (v.now >= 0 && v.now < 600) lines.push("The token is fine in real time, but the API's clock is wrong by more than the leeway, so a good token is refused. This is clock skew: keep servers on NTP and allow a small leeway, 30 to 60 s.");
      else lines.push("Rejected, as it should be.");
      return lines;
    },
  });
})();
