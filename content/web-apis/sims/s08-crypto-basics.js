// Crypto basics: a real SHA-256 to play with, salts in a password table, the cost of a slow hash, and HMAC against tampering.
(() => {
  const { svg, esc, fmt } = APT;

  // ---------- SHA-256 (FIPS 180-4), on the UTF-8 bytes of a string, as 64 hex digits
  const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
    0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
    0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
    0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ];
  function bytesOf(s) {
    const out = [];
    for (const ch of String(s)) {
      const c = ch.codePointAt(0);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63));
      else if (c < 0x10000) out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
      else out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    }
    return out;
  }
  function sha256Bytes(bytes) {
    const m = bytes.slice(), bits = bytes.length * 8;
    m.push(0x80);
    while (m.length % 64 !== 56) m.push(0);
    for (let i = 7; i >= 0; i--) m.push(i >= 4 ? 0 : (bits >>> (i * 8)) & 255);
    const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    const rot = (x, n) => (x >>> n) | (x << (32 - n));
    for (let o = 0; o < m.length; o += 64) {
      const w = [];
      for (let i = 0; i < 16; i++) w[i] = (m[o + 4 * i] << 24) | (m[o + 4 * i + 1] << 16) | (m[o + 4 * i + 2] << 8) | m[o + 4 * i + 3];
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
    return H.flatMap((x) => [(x >>> 24) & 255, (x >>> 16) & 255, (x >>> 8) & 255, x & 255]);
  }
  const hex = (bytes) => bytes.map((b) => b.toString(16).padStart(2, "0")).join("");
  const sha256 = (s) => hex(sha256Bytes(bytesOf(s)));
  function hmac(key, msg) {
    let k = bytesOf(key);
    if (k.length > 64) k = sha256Bytes(k);
    while (k.length < 64) k.push(0);
    const inner = sha256Bytes(k.map((b) => b ^ 0x36).concat(bytesOf(msg)));
    return hex(sha256Bytes(k.map((b) => b ^ 0x5c).concat(inner)));
  }

  // the hash in rows of hex digits, each digit that differs from the other hash in red
  function hexRows(h, other, x, y, W) {
    const per = W < 440 ? 16 : 32;
    let s = "";
    for (let r = 0; r * per < 64; r++) {
      for (let i = 0; i < per; i++) {
        const k = r * per + i, cls = other && h[k] !== other[k] ? "t-red" : "t-ink";
        s += svg.text(x + i * 13 + (i >= per / 2 ? 6 : 0), y + r * 32, h[k], cls, "start");
      }
    }
    return s;
  }
  const bitsDiffer = (a, b) => {
    let n = 0;
    for (let i = 0; i < 64; i++) { let x = parseInt(a[i], 16) ^ parseInt(b[i], 16); while (x) { n += x & 1; x >>= 1; } }
    return n;
  };

  APT.sim("s08-hash", {
    title: "change one character, and the whole hash changes",
    controls: { text: { label: "hash this", pick: ["hello", "hellp", "Hello", "hello!"], v: "hellp" } },
    height: 10,
    draw(v, t, W) {
      const a = sha256("hello"), b = sha256(String(v.text)), rows = W < 440 ? 4 : 2;
      let s = svg.text(4, 20, 'SHA-256("hello")', "t-grey t-small");
      s += hexRows(a, null, 4, 48, W);
      const y2 = 48 + rows * 32 + 8;
      s += svg.text(4, y2 - 4, `SHA-256("${v.text}")`, "t-blue t-small");
      s += hexRows(b, v.text === "hello" ? null : a, 4, y2 + 24, W);
      return s;
    },
    work(v) {
      const a = sha256("hello"), b = sha256(String(v.text)), n = bitsDiffer(a, b);
      if (v.text === "hello") return ["the same input always gives the same 256-bit hash: that is what lets a server check a password without keeping it"];
      const digits = [...a].filter((c, i) => c !== b[i]).length;
      return [
        `<b>${n} of 256 bits</b> changed (${digits} of 64 hex digits, in red), for a one character change. About half is what a good hash gives: the avalanche effect.`,
        `nothing in the output says how close the inputs were, so you cannot creep towards a password by trying similar ones`,
        `a hash of any length of input is always 64 hex digits (32 bytes), and it cannot be turned back into the input`,
      ];
    },
  });

  // ---------- the same passwords stored with and without a salt
  const USERS = [["ana", "123456", "q9Xz"], ["ben", "hunter2", "Lp3a"], ["chen", "123456", "7Kd0"], ["dia", "blue-otter-42-lamp", "mW2s"]];
  const LEAKED = ["123456", "password", "hunter2", "qwerty"];   // a precomputed table of common passwords
  APT.sim("s08-salt", {
    title: "a stolen password table, with and without a salt",
    controls: { salt: { label: "store", pick: ["hash-only", "salt+hash"], v: "hash-only" } },
    height: 7,
    draw(v, t, W) {
      const salted = v.salt !== "hash-only", small = W < 420, hx = small ? 56 : 80;
      let s = svg.text(4, 20, "user", "t-grey t-small") + svg.text(hx, 20, salted ? (small ? "salt:SHA-256(salt+pw)" : "salt : SHA-256(salt + password)") : "SHA-256(password)", "t-grey t-small");
      const digits = Math.max(6, Math.min(40, Math.floor((W - hx - (small ? 50 : 120)) / 7.5) - (salted ? 5 : 0)));
      const table = {};
      for (const p of LEAKED) table[sha256(p)] = p;
      const stored = USERS.map(([u, p, salt]) => (salted ? sha256(salt + p) : sha256(p)));
      USERS.forEach(([u, p, salt], i) => {
        const y = 52 + i * 32, h = stored[i], twin = stored.filter((x) => x === h).length > 1, cracked = table[h];
        s += svg.text(4, y, u, "t-ink t-small");
        s += svg.text(hx, y, (salted ? salt + ":" : "") + h.slice(0, digits) + "…", twin ? "t-orange t-small" : "t-ink t-small");
        if (cracked) s += svg.text(W - 4, y, small ? "found" : "found: " + cracked, "t-red t-small", "end");
      });
      s += svg.text(4, 196, salted ? (small ? "all different now" : "every hash differs, even for the same password") : (small ? "orange: same hash twice" : "orange: the same hash twice means the same password"), "t-grey t-small");
      return s;
    },
    work(v) {
      const salted = v.salt !== "hash-only";
      if (!salted) return [
        "ana and chen both chose <b>123456</b>, so their hashes are identical: crack one, get both",
        "<b>found</b>: the attacker looked each hash up in a table of hashes of common passwords, made once and used against every site",
        "dia's long password is not in any table, but a fast hash lets a GPU try billions of guesses a second against it",
      ];
      return [
        "each user has a random <b>salt</b>, stored next to the hash, and it goes into the hash with the password",
        "the same password now gives different hashes, and no precomputed table can contain them: every guess has to be redone per user",
        "a salt is not secret. It stops reuse of work; only a slow hash (bcrypt, argon2id) makes each guess expensive",
      ];
    },
  });

  // ---------- the cost of a guess: fast hash against bcrypt
  const SPACES = { "6-digits": 1e6, "8-lower": 26 ** 8, "10-mixed": 62 ** 10, "4-words": 7776 ** 4 };
  const FAST = { MD5: 1.6e11, "SHA-256": 2.2e10 };   // guesses a second on one high-end GPU, roughly
  const BCRYPT5 = 1.8e5;   // bcrypt at cost 5 on the same GPU; each +1 halves it
  function crack(v) {
    const space = SPACES[v.pw] || 1e6;
    const rate = v.hash === "bcrypt" ? BCRYPT5 / 2 ** (v.cost - 5) : FAST[v.hash] || FAST["SHA-256"];
    const login = v.hash === "bcrypt" ? 0.07 * 2 ** (v.cost - 10) : 0.000001;   // seconds for one check on one server core
    return { space, rate, secs: space / rate, login };
  }
  const big = (n) => (n >= 1e9 ? `${fmt(n / 1e9, 1)} billion` : n >= 1e6 ? `${fmt(n / 1e6, 1)} million` : fmt(n, 0));
  const human = (s) => {
    if (s < 1) return "under a second";
    const units = [[3.156e7, "year"], [86400, "day"], [3600, "hour"], [60, "minute"], [1, "second"]];
    const [u, name] = units.find(([u]) => s >= u);
    const n = s / u;
    if (name === "year" && n >= 1e6) return `${fmt(n / 1e6, 1)} million years`;
    if (name === "year" && n >= 1000) return `${fmt(Math.round(n)).replace(/,/g, ",")} years`;
    const r = n >= 10 ? Math.round(n) : Math.round(n * 10) / 10;
    return `${fmt(r, 1)} ${name}${r === 1 ? "" : "s"}`;
  };
  APT.sim("s08-cost", {
    title: "how long to try every password: fast hash against bcrypt",
    controls: {
      hash: { label: "hash", pick: ["MD5", "SHA-256", "bcrypt"], v: "bcrypt" },
      cost: { label: "bcrypt cost", min: 4, max: 16, step: 1, v: 12 },
      pw: { label: "password", pick: Object.keys(SPACES), v: "8-lower" },
    },
    height: 7,
    draw(v, t, W) {
      const r = crack(v), L = 8, R = W - 8;
      // a log scale from 1 second to a billion years
      const marks = [[1, "1 s"], [3600, "1 h"], [86400 * 30, "1 mo"], [3.156e9, "100 y"], [3.156e16, "1e9 y"]];
      const lo = 0, hi = Math.log10(3.156e16), X = (s) => L + ((Math.log10(Math.max(1, s)) - lo) / (hi - lo)) * (R - L);
      let s = svg.text(L, 20, "time to try them all, one GPU", "t-grey t-small");
      s += svg.line(L, 70, R, 70, "s-ink");
      marks.forEach(([m, label], i) => {
        s += svg.line(X(m), 64, X(m), 76, "s-grey");
        if (W >= 420 || i % 2 === 0 || i === marks.length - 1) s += svg.text(X(m), 96, label, "t-grey t-small", i === 0 ? "start" : i === marks.length - 1 ? "end" : "middle");
      });
      const end = Math.min(R, X(r.secs)), bad = r.secs < 3.156e7;
      s += svg.rect(L, 40, Math.max(3, end - L), 20, bad ? "s-red" : "s-green", bad ? "f-red" : "f-green");
      s += svg.text(L, 132, human(r.secs), bad ? "t-red" : "t-green");
      s += svg.text(L, 168, `${big(r.rate)} guesses a second`, "t-ink t-small");
      s += svg.text(L, 200, `one login: ${v.hash === "bcrypt" ? fmt(r.login * 1000, 0) + " ms" : "about 1 µs"}`, "t-ink t-small");
      return s;
    },
    work(v) {
      const r = crack(v), lines = [];
      lines.push(`${fmt(r.space, 0)} possible passwords at ${fmt(r.rate, 0)} a second: <b>${human(r.secs)}</b> to try them all (half that on average)`);
      if (v.hash !== "bcrypt") lines.push(`${esc(v.hash)} is built to be fast, which is exactly wrong for passwords: switch to bcrypt and watch the bar shrink back`);
      else {
        lines.push(`each +1 of cost doubles the work, for the attacker <b>and</b> for your login: at cost ${v.cost} one check takes about ${fmt(r.login * 1000, 0)} ms on a server core`);
        if (r.login > 1) lines.push("over a second per login: users wait and a burst of logins can take your server down. Pick the cost that takes about 100 to 300 ms on your hardware");
        else if (r.login < 0.02) lines.push("this cost is too low for today's hardware: use at least 10, ideally 12 or more");
      }
      if (v.pw === "6-digits") lines.push("a 6 digit password falls fast whatever the hash: a slow hash buys time, it cannot fix a tiny password space");
      return lines;
    },
  });

  // ---------- HMAC: a tag only the key holder can make
  const MSG = { none: '{"user":"ana","role":"user"}', role: '{"user":"ana","role":"admin"}', user: '{"user":"bob","role":"user"}' };
  const KEY = "k3y-only-the-server-knows";
  APT.sim("s08-hmac", {
    title: "the attacker edits the message and makes a new tag",
    controls: {
      tamper: { label: "attacker changes", pick: ["none", "role", "user"], v: "role" },
      tag: { label: "server checks", pick: ["plain-hash", "HMAC"], v: "plain-hash" },
    },
    height: 8,
    draw(v, t, W) {
      const small = W < 420, msg = MSG[v.tamper] || MSG.none, mac = v.tag === "HMAC";
      const sign = (m) => (mac ? hmac(KEY, m) : sha256(m));
      const orig = sign(MSG.none), forged = v.tamper === "none" ? orig : sha256(msg), expect = sign(msg), ok = forged === expect;
      const cut = (h) => h.slice(0, small ? 20 : 40) + "…";
      let s = svg.text(4, 20, "1. the server sent:", "t-grey t-small") + svg.text(4, 44, MSG.none, "t-ink t-small");
      s += svg.text(4, 68, "tag " + cut(orig), "t-ink t-small");
      s += svg.text(4, 100, "2. the attacker sends back:", "t-grey t-small") + svg.text(4, 124, msg, v.tamper === "none" ? "t-ink t-small" : "t-red t-small");
      s += svg.text(4, 148, "tag " + cut(forged), "t-red t-small");
      s += svg.text(4, 180, `3. server: ${mac ? "HMAC(key, msg)" : "SHA-256(msg)"}`, "t-grey t-small");
      s += svg.text(4, 204, "tag " + cut(expect), "t-ink t-small");
      s += svg.text(4, 238, ok ? (v.tamper === "none" ? "match: accepted" : "match: forgery accepted!") : "no match: rejected", ok && v.tamper !== "none" ? "t-red" : ok ? "t-green" : "t-green");
      return s;
    },
    work(v) {
      const mac = v.tag === "HMAC";
      if (v.tamper === "none") return ["nothing changed and the attacker sent back the real tag: accepted, as it should be"];
      if (!mac) return [
        "the attacker changed the message and simply hashed it again: anyone can compute SHA-256, so the new tag matches",
        "<b>a plain hash proves nothing about who made it</b>. Switch the server to HMAC.",
      ];
      return [
        "the attacker can still hash the edited message, but the server's tag mixes in a <b>secret key</b> the attacker does not have",
        "every tag the attacker can make is wrong, so the edit is caught. Compare tags with a constant-time check (<code>crypto.timingSafeEqual</code>).",
      ];
    },
  });
})();
