// MFA: real TOTP codes (HMAC-SHA1, RFC 6238) on a server and a phone whose clock can drift, and which second factors survive a phishing site that relays everything.
(() => {
  const { svg, fmt } = APT;

  // ---------- SHA-1, HMAC and TOTP, small and exact (checked against the RFC 4226 and RFC 6238 test values)
  function sha1(bytes) {
    const ml = bytes.length * 8, m = [...bytes, 0x80];
    while (m.length % 64 !== 56) m.push(0);
    for (let i = 7; i >= 0; i--) m.push(i >= 4 ? 0 : (ml >>> (i * 8)) & 255);
    let h = [0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476, 0xc3d2e1f0];
    const rol = (x, n) => (x << n) | (x >>> (32 - n));
    for (let o = 0; o < m.length; o += 64) {
      const w = [];
      for (let i = 0; i < 16; i++) w[i] = (m[o + 4 * i] << 24) | (m[o + 4 * i + 1] << 16) | (m[o + 4 * i + 2] << 8) | m[o + 4 * i + 3];
      for (let i = 16; i < 80; i++) w[i] = rol(w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16], 1);
      let [a, b, c, d, e] = h;
      for (let i = 0; i < 80; i++) {
        const f = i < 20 ? (b & c) | (~b & d) : i < 40 ? b ^ c ^ d : i < 60 ? (b & c) | (b & d) | (c & d) : b ^ c ^ d;
        const k = i < 20 ? 0x5a827999 : i < 40 ? 0x6ed9eba1 : i < 60 ? 0x8f1bbcdc : 0xca62c1d6;
        const tmp = (rol(a, 5) + f + e + k + w[i]) | 0;
        e = d; d = c; c = rol(b, 30); b = a; a = tmp;
      }
      h = [h[0] + a, h[1] + b, h[2] + c, h[3] + d, h[4] + e].map((x) => x | 0);
    }
    return h.flatMap((x) => [(x >>> 24) & 255, (x >>> 16) & 255, (x >>> 8) & 255, x & 255]);
  }
  function hmac(key, msg) {
    const k = [...key, ...Array(64 - key.length).fill(0)];
    return sha1([...k.map((b) => b ^ 0x5c), ...sha1([...k.map((b) => b ^ 0x36), ...msg])]);
  }
  function base32(s) {
    const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
    let bits = "";
    for (const c of s) bits += A.indexOf(c).toString(2).padStart(5, "0");
    const out = [];
    for (let i = 0; i + 8 <= bits.length; i += 8) out.push(parseInt(bits.slice(i, i + 8), 2));
    return out;
  }
  const SECRET = "JBSWY3DPEHPK3PXP", KEY = base32(SECRET), BASE = 1765980000;
  function totp(unix) {
    const T = Math.floor(unix / 30), msg = [];
    for (let i = 7; i >= 0; i--) msg.push(Math.floor(T / 256 ** i) & 255);
    const h = hmac(KEY, msg), off = h[19] & 15;
    const bin = ((h[off] & 127) * 2 ** 24) + (h[off + 1] << 16) + (h[off + 2] << 8) + h[off + 3];
    return { T, h, off, bin, code: String(bin % 1e6).padStart(6, "0") };
  }
  const show = (c) => c.slice(0, 3) + " " + c.slice(3);
  const hex = (bytes) => bytes.map((b) => b.toString(16).padStart(2, "0")).join("");

  function clock(cx, cy, r, unix, label, sub, code, cls) {
    const left = 30 - (unix % 30);
    let s = svg.circle(cx, cy, r, "s-grey") + svg.sector(cx, cy, r - 3, 0, (left / 30) * 359, left <= 5 ? "f-red" : "f-yellow");
    s += svg.text(cx, cy + 5, `${left}s`, "t-small", "middle");
    s += svg.text(cx + r + 12, cy - 10, label, cls + " t-small");
    s += svg.text(cx + r + 12, cy + 14, sub, "t-grey t-small");
    return s + svg.text(cx + r + 12, cy + 38, code, "t-big", "start");
  }

  APT.sim("u11-totp", {
    title: "a phone and a server make the same code, if their clocks agree",
    controls: {
      at: { label: "server time: seconds after 14:00:00 UTC", min: 0, max: 89, step: 1, v: 10, unit: "s" },
      drift: { label: "phone clock off by", min: -90, max: 90, step: 5, v: 0, unit: "s" },
      window: { label: "extra steps the server accepts", pick: ["none", "±1"], v: "±1" },
    },
    height: 8,
    draw(v, t, W) {
      const server = BASE + v.at, phone = server + v.drift, win = v.window === "±1" ? 1 : 0;
      const P = totp(phone), S = totp(server);
      const half = W >= 560;
      let s = clock(30, 38, 24, phone, `phone${v.drift ? ` (${v.drift > 0 ? "+" : ""}${v.drift} s)` : ""}`, `T = ${P.T}`, show(P.code), "t-blue");
      s += half ? clock(W / 2 + 30, 38, 24, server, "server", `T = ${S.T}`, show(S.code), "t-brown")
        : clock(30, 126, 24, server, "server", `T = ${S.T}`, show(S.code), "t-brown");
      const y = half ? 136 : 206;
      s += svg.text(8, y, "the server accepts:", "t-grey t-small");
      const cand = [];
      for (let d = -win; d <= win; d++) cand.push({ d, code: totp(server + d * 30).code });
      const cw = Math.min(150, (W - 16) / cand.length), small = cw < 120, cw2 = small ? 56 : 72;
      cand.forEach((c, i) => {
        const x = 8 + i * cw, hit = c.code === P.code;
        s += svg.text(x, y + 22, c.d ? `T${c.d > 0 ? "+" : "−"}1` : "T", "t-grey t-small");
        s += svg.text(x + 28, y + 22, show(c.code), (hit ? "t-green" : "t-ink") + (small ? " t-small" : ""));
        if (hit) s += svg.rect(x + 23, y + 5, cw2, 24, "s-green");
      });
      return s;
    },
    work(v) {
      const server = BASE + v.at, phone = server + v.drift, win = v.window === "±1" ? 1 : 0, P = totp(phone);
      const steps = Math.floor(phone / 30) - Math.floor(server / 30), ok = Math.abs(steps) <= win;
      const out = [
        `phone: T = floor(${phone} / 30) = ${P.T}. HMAC-SHA1(secret, T) = ${hex(P.h.slice(0, 4))}…${hex(P.h.slice(-1))}. Its last 4 bits give offset ${P.off}; the 4 bytes there, top bit dropped, are ${fmt(P.bin, 0)}; mod 1,000,000 = <b>${show(P.code)}</b>.`,
      ];
      if (!steps) out.push(`<b style="color:var(--green)">accepted</b>: same 30 second step on both sides.`);
      else if (ok) out.push(`<b style="color:var(--green)">accepted</b>, thanks to the slack: the phone is ${Math.abs(steps)} step ${steps < 0 ? "behind" : "ahead"}, and the server also tries its neighbouring step.`);
      else out.push(`<b style="color:var(--accent)">rejected</b>: the phone is ${Math.abs(steps)} step${Math.abs(steps) > 1 ? "s" : ""} ${steps < 0 ? "behind" : "ahead"}, outside the window of ±${win}. A clock that drifts this far needs fixing (phones sync their time automatically).`);
      out.push("More slack forgives slow typing and drift, but lets each code live longer for a phisher. Most servers allow ±1 step, and refuse a step that was already used.");
      return out;
    },
  });

  // ---------- phishing: which factor survives a site that relays everything to the real one?
  function seq(who, steps, W) {
    const n = who.length, pad = Math.min(64, W / (n * 2)), gap = (W - 2 * pad) / Math.max(1, n - 1);
    const X = (p) => pad + who.indexOf(p) * gap, top = 40, bottom = top + steps.length * 32;
    const centre = (x, w) => Math.max(w / 2 + 2, Math.min(W - w / 2 - 2, x));
    let out = "";
    who.forEach((p, i) => {
      const x = pad + i * gap;
      out += svg.text(centre(x, p.length * 7), 22, p, "t-blue t-small", "middle") + svg.dashed(x, 30, x, bottom + 4, "s-grey");
    });
    steps.forEach((s, i) => {
      const y = top + i * 32, cls = s.cls || "s-blue", tcls = (s.tcls || "t-ink") + " t-small", w = s.text.length * 7 + 10;
      if (s.from === s.to) {
        const x = centre(X(s.from), w);
        out += svg.rect(x - w / 2, y + 4, w, 24, cls, s.fill || "f-paper") + svg.text(x, y + 21, s.text, tcls, "middle");
        return;
      }
      const x1 = X(s.from), x2 = X(s.to), mid = centre((x1 + x2) / 2, w);
      out += s.reply ? `<g class="dash">${svg.arrow(x1, y + 26, x2, y + 26, cls)}</g>` : svg.arrow(x1, y + 26, x2, y + 26, cls);
      out += `<rect class="f-paper" x="${Math.round(mid - w / 2)}" y="${y + 6}" width="${w}" height="15"/>` + svg.text(mid, y + 18, s.text, tcls, "middle");
    });
    return out;
  }
  const RED = { cls: "s-red", tcls: "t-red" }, GREEN = { cls: "s-green", tcls: "t-green" };
  function attack(v) {
    const m = v.method, fake = v.site === "phishing", via = fake ? "fake" : "bank", s = [];
    if (m === "passkey") {
      s.push({ from: "you", to: via, text: "opens the sign-in page" });
      if (fake) {
        s.push({ from: "fake", to: "bank", text: "asks bank for a challenge" }, { from: "bank", to: "fake", reply: true, text: "challenge 9f2c…" });
        s.push({ from: "you", to: "you", ...GREEN, fill: "f-green", text: "browser: no passkey here" });
        s.push({ from: "fake", to: "fake", ...GREEN, fill: "f-green", text: "nothing to relay" });
        return { s, lost: false };
      }
      s.push({ from: "bank", to: "you", reply: true, text: "challenge 9f2c…, rpId bank.com" });
      s.push({ from: "you", to: "you", text: "Face ID, key signs it" });
      s.push({ from: "you", to: "bank", ...GREEN, text: "signature + origin" }, { from: "bank", to: "you", reply: true, ...GREEN, text: "session cookie" });
      return { s, lost: false };
    }
    s.push({ from: "you", to: via, text: "types password" });
    if (fake) s.push({ from: "fake", to: "bank", ...RED, text: "relays password" });
    if (m === "SMS" || m === "TOTP") {
      s.push({ from: "bank", to: fake ? "fake" : "you", reply: true, text: "asks for the 6 digit code" });
      s.push({ from: "you", to: "you", text: m === "SMS" ? "reads SMS: 492 031" : "reads app: 492 031" });
      s.push({ from: "you", to: via, text: "types 492031" });
      if (fake) s.push({ from: "fake", to: "bank", ...RED, text: "relays it within 30 s" });
    } else if (m === "push") {
      s.push({ from: "bank", to: "you", text: "push: is this you? Approve" });
      s.push({ from: "you", to: "you", text: "taps Approve" });
    }
    s.push({ from: "bank", to: fake ? "fake" : "you", reply: true, ...(fake ? RED : GREEN), text: "session cookie" });
    if (fake) s.push({ from: "fake", to: "fake", ...RED, fill: "f-red", text: "attacker is signed in" });
    return { s, lost: fake };
  }
  const SAY = {
    password: "A password is a secret you type. Whoever you type it to has it, so it is phished as easily as it is used.",
    SMS: "An SMS code is also a secret you type. The fake site passes it on before it expires. SMS adds SIM swap risk on top.",
    TOTP: "A TOTP code stops someone who has only your password, but a live relay (tools like Evilginx do this automatically) uses it within its 30 seconds.",
    push: "You approved a real login, because it was one: the attacker's. Number matching helps against random spam, but a relaying site can show you the number too.",
    passkey: "The browser only offers a passkey to the site it was made for (its rpId), and signs the real origin into every answer. On the fake domain there is nothing to use and nothing to relay.",
  };

  APT.sim("u11-phish", {
    title: "you sign in through a phishing site that relays everything: what does the attacker get?",
    controls: {
      method: { label: "sign in with", pick: ["password", "SMS", "TOTP", "push", "passkey"], v: "TOTP" },
      site: { label: "you are on", pick: ["real", "phishing"], v: "phishing" },
    },
    height: 10,
    draw(v, t, W) {
      return seq(v.site === "phishing" ? ["you", "fake", "bank"] : ["you", "bank"], attack(v).s, W);
    },
    work(v) {
      const { lost } = attack(v), fake = v.site === "phishing";
      const head = !fake ? `On the real bank.com every method works. The question is what happens on <b>bank-secure-login.com</b>.`
        : lost ? `<b style="color:var(--accent)">Account taken.</b> The attacker holds a live session cookie, MFA or not.`
          : `<b style="color:var(--green)">Phishing failed.</b> There was no secret to type, and the signature is bound to the real domain.`;
      return [head, SAY[v.method === "password" ? "password" : v.method]];
    },
  });
})();
