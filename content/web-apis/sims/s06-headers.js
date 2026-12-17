// Security headers: a clickjacking page that hides the bank inside a see-through frame, and a checker that scores a response's headers.
(() => {
  const { svg, esc } = APT;

  // ---------- clickjacking: the victim sees the prize button, but clicks whatever is in the frame on top of it
  APT.sim("s06-clickjack", {
    title: "tap the prize button on the attacker's page",
    controls: {
      opacity: { label: "frame opacity", min: 0, max: 100, step: 10, v: 30, unit: "%" },
      header: { label: "bank sends", pick: ["none", "X-Frame-Options:DENY", "frame-ancestors:'self'"], v: "none" },
    },
    height: 7,
    init(v) { v.clicked = ""; },
    draw(v, t, W) {
      const framed = v.header === "none", cx = W / 2, bw = Math.min(150, W - 60);
      let s = svg.rect(6, 4, W - 12, 212, "s-red") + svg.text(16, 26, "evil.example", "t-red t-small");
      s += svg.text(cx, 58, "You won a prize!", "t-big", "middle");
      // the decoy: what the victim thinks they are clicking
      s += svg.rect(cx - bw / 2, 132, bw, 36, "s-green", "f-green") + svg.text(cx, 156, "Claim prize", "t-green", "middle");
      // the bank, framed on top: its button sits exactly over the decoy
      const fx = Math.max(12, cx - 130), fw = Math.min(W - 24, 260), o = (v.opacity / 100).toFixed(2);
      let bank = svg.rect(fx, 76, fw, 128, "s-blue", "f-paper") + svg.text(fx + 10, 96, "bank.example/settings", "t-blue t-small");
      if (framed) {
        bank += svg.text(fx + 10, 120, "Your account", "t-small");
        bank += svg.rect(cx - bw / 2, 132, bw, 36, "s-red", "f-red") + svg.text(cx, 156, "Delete account", "t-red", "middle");
        s += svg.g(bank, 0, 0, `opacity="${o}"`);
      } else {
        s += svg.g(svg.rect(fx, 76, fw, 128, "s-grey") + svg.text(cx, 116, "refused to be framed", "t-grey t-small", "middle"), 0, 0, `opacity="${Math.max(0.35, o)}"`);
      }
      s += svg.hit("click", svg.rect(cx - bw / 2 - 2, 130, bw + 4, 40, "s-grey"));
      return s;
    },
    work(v) {
      const framed = v.header === "none";
      const lines = [];
      if (v.clicked !== v.header) lines.push(framed ? `The bank's settings page is loaded in a frame at ${v.opacity}% opacity, placed so that its <b>Delete account</b> button sits on top of <b>Claim prize</b>. Tap the button.` : "The bank's response says it may not be framed by this site, so the browser shows an empty frame. Tap the button.");
      else if (framed) lines.push("<b>You deleted your bank account.</b> Your tap went to the top layer, the bank's frame, and the bank saw a real click from a logged-in user. At 0% opacity you would never know.");
      else lines.push("Your tap reached only the attacker's harmless button: the bank's page never loaded in the frame.");
      lines.push(framed ? "Fix: the bank sends <code>Content-Security-Policy: frame-ancestors 'self'</code> (and <code>X-Frame-Options: DENY</code> for old browsers)." : "frame-ancestors (or the older X-Frame-Options) is checked by the browser before it shows the page in a frame.");
      return lines;
    },
    click(v, id) { if (id === "click") v.clicked = v.header; },
  });

  // ---------- a header checker: tap a header to add or remove it, and see the score
  const HEADERS = [
    { k: "hsts", label: "Strict-Transport-Security", pts: 20, value: "max-age=63072000; includeSubDomains; preload", lose: "A first visit over http:// can be intercepted and kept on HTTP (SSL stripping)." },
    { k: "csp", label: "Content-Security-Policy", pts: 25, value: "script-src 'nonce-...' 'strict-dynamic'; frame-ancestors 'self'", lose: "Any injected script runs: no second wall against XSS." },
    { k: "xfo", label: "X-Frame-Options", pts: 5, value: "DENY", lose: "Older browsers without frame-ancestors can be clickjacked." },
    { k: "xcto", label: "X-Content-Type-Options", pts: 10, value: "nosniff", lose: "Browsers may guess a file's type and run an uploaded text file as script." },
    { k: "ref", label: "Referrer-Policy", pts: 10, value: "strict-origin-when-cross-origin", lose: "Full URLs, with any tokens or ids in them, can leak to other sites." },
    { k: "perm", label: "Permissions-Policy", pts: 5, value: "camera=(), microphone=(), geolocation=()", lose: "Any script or frame may ask for the camera, microphone or location." },
    { k: "coop", label: "Cross-Origin-Opener-Policy", pts: 10, value: "same-origin", lose: "A page you open, or that opens you, keeps a handle on your window." },
    { k: "cookie", label: "Set-Cookie flags", pts: 15, value: "Secure; HttpOnly; SameSite=Lax", lose: "The session cookie can travel over HTTP, be read by scripts, or ride on cross-site requests." },
    { k: "xpb", label: "X-Powered-By: Express", pts: -5, value: "", lose: "" },
  ];
  // what helmet() sends with its defaults (it does not touch cookies or Permissions-Policy)
  const HELMET = ["hsts", "csp", "xfo", "xcto", "ref", "coop"];
  const score = (on) => Math.max(0, HEADERS.reduce((sum, h) => sum + (on[h.k] ? h.pts : 0), 0));
  const grade = (n) => (n >= 95 ? "A+" : n >= 85 ? "A" : n >= 70 ? "B" : n >= 50 ? "C" : n >= 30 ? "D" : "F");

  APT.sim("s06-headers", {
    title: "tap a header to add or remove it",
    height: 10,
    init(v) {
      v.on = { xpb: true };
      if (v.start === "helmet") { v.on = {}; for (const k of HELMET) v.on[k] = true; }
      if (v.start === "all") { v.on = {}; for (const h of HEADERS) if (h.pts > 0) v.on[h.k] = true; }
    },
    draw(v, t, W) {
      const n = score(v.on);
      let s = svg.hit("bare", svg.text(8, 22, "bare Express", "t-blue t-small")) +
        svg.hit("helmet", svg.text(W / 2, 22, "app.use(helmet())", "t-blue t-small", "middle")) +
        svg.text(W - 8, 22, `${grade(n)} (${n})`, n >= 85 ? "t-green" : n >= 50 ? "t-orange" : "t-red", "end");
      HEADERS.forEach((h, i) => {
        const y = 32 + i * 32, on = !!v.on[h.k], bad = h.pts < 0;
        const box = svg.rect(10, y + 8, 16, 16, bad && on ? "s-red" : on ? "s-green" : "s-grey", on ? (bad ? "f-red" : "f-green") : "f-paper") +
          (on ? svg.text(18, y + 22, bad ? "✗" : "✓", bad ? "t-red t-small" : "t-green t-small", "middle") : "");
        const label = svg.text(36, y + 21, h.label, on ? (bad ? "t-red t-small" : "t-ink t-small") : "t-grey t-small");
        const pts = svg.text(W - 8, y + 21, bad ? "remove" : `+${h.pts}`, on ? (bad ? "t-red t-small" : "t-green t-small") : "t-grey t-small", "end");
        s += svg.hit("h:" + h.k, box + label) + pts;
      });
      return s;
    },
    work(v) {
      const missing = HEADERS.filter((h) => h.pts > 0 && !v.on[h.k]);
      const lines = [];
      if (v.on.xpb) lines.push("<b>X-Powered-By: Express</b> tells attackers what to try. Remove it: <code>app.disable(\"x-powered-by\")</code> (helmet does this).");
      if (!missing.length) lines.push("Every header is set. This is a good baseline for an HTML app.");
      else lines.push(`Missing: ${missing.map((h) => `<b>${esc(h.label)}</b>: ${esc(h.lose)}`).join(" ")}`);
      const helmetOnly = HELMET.every((k) => v.on[k]) && (!v.on.perm || !v.on.cookie);
      if (helmetOnly) lines.push("helmet() covers most headers, but not your cookie flags (set them where you set the cookie) or Permissions-Policy.");
      return lines;
    },
    click(v, id) {
      if (id === "bare") v.on = { xpb: true };
      else if (id === "helmet") { const keep = { perm: v.on.perm, cookie: v.on.cookie }; v.on = { ...keep }; for (const k of HELMET) v.on[k] = true; }
      else if (id.startsWith("h:")) v.on[id.slice(2)] = !v.on[id.slice(2)];
    },
  });
})();
