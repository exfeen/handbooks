// Tokens: an opaque token looked up in a store against a self-contained JWT checked by its signature,
// when the store is slow or down or the user was just banned; and sessions against JWTs, row by row.
(() => {
  const { svg, esc, fmt } = APT;

  // what happens to one API request, for each kind of token and each situation
  function outcome(v) {
    const jwt = v.kind === "JWT", s = v.situation;
    if (jwt) {
      if (s === "banned") return { code: 200, ms: 2, bad: true, store: "idle", text: "200 OK: banned user still in" };
      return { code: 200, ms: 2, bad: false, store: s === "db-down" ? "down" : s === "slow-db" ? "slow" : "idle", text: "200 OK in 2 ms" };
    }
    if (s === "slow-db") return { code: 200, ms: 802, bad: true, store: "slow", text: "200 OK, but 802 ms" };
    if (s === "db-down") return { code: 503, ms: 2002, bad: true, store: "down", text: "503 after a 2 s timeout" };
    if (s === "banned") return { code: 401, ms: 3, bad: false, store: "ok", text: "401: token revoked" };
    return { code: 200, ms: 3, bad: false, store: "ok", text: "200 OK in 3 ms" };
  }

  APT.sim("u05-check", {
    title: "one API request: look the token up, or check its signature",
    controls: {
      kind: { label: "the token is", pick: ["opaque", "JWT"], v: "opaque" },
      situation: { label: "today", pick: ["normal", "slow-db", "db-down", "banned"], v: "normal" },
      life: { label: "JWT lifetime", min: 1, max: 60, step: 1, v: 15, unit: "min" },
    },
    height: 5,
    draw(v, t, W) {
      const o = outcome(v), jwt = v.kind === "JWT", bw = Math.min(110, W * 0.24), cx = [W * 0.14, W * 0.5, W * 0.86];
      const storeCls = o.store === "down" ? "s-red" : o.store === "slow" ? "s-orange" : jwt ? "s-grey" : "s-ink";
      const names = ["app", "API", "token store"], inner = ["Bearer", jwt ? "verify sig" : "look up", o.store === "down" ? "down" : o.store === "slow" ? "slow" : jwt ? "not asked" : "found"];
      let s = "";
      names.forEach((n, i) => {
        s += svg.text(cx[i], 22, W < 360 && i === 2 ? "store" : n, i === 2 && jwt ? "t-grey" : "t-blue", "middle");
        s += svg.rect(cx[i] - bw / 2, 32, bw, 56, i === 2 ? storeCls : "s-ink", i === 1 && jwt ? "f-green" : "f-paper");
        s += svg.text(cx[i], 66, inner[i], i === 2 && (o.store === "down" || o.store === "slow") ? "t-red t-small" : i === 2 && jwt ? "t-grey t-small" : "t-ink t-small", "middle");
      });
      const a = cx[0] + bw / 2 + 2, b = cx[1] - bw / 2 - 2, c = cx[1] + bw / 2 + 2, d = cx[2] - bw / 2 - 2;
      s += svg.arrow(a, 48, b, 48, "s-blue");
      s += `<g class="dash">${svg.arrow(b, 76, a, 76, o.code === 200 ? (o.bad ? "s-red" : "s-green") : o.code === 401 ? "s-green" : "s-red")}</g>`;
      if (!jwt) {
        s += svg.arrow(c, 48, d, 48, "s-blue");
        if (o.store !== "down") s += `<g class="dash">${svg.arrow(d, 76, c, 76, "s-green")}</g>`;
      }
      s += svg.text(W / 2, 118, o.text, o.bad ? "t-red" : "t-green", "middle");
      const note = jwt ? (v.situation === "banned" ? `until the token expires: up to ${fmt(v.life)} min` : "the store is never asked")
        : v.situation === "db-down" ? "every logged-in request fails" : "one store query per request";
      s += svg.text(W / 2, 150, note, "t-grey t-small", "middle");
      return s;
    },
    work(v) {
      const jwt = v.kind === "JWT", s = v.situation, o = outcome(v);
      const how = jwt
        ? "The API checks the JWT's signature with a key it already has, then reads the user, role and expiry straight from the token. No network call."
        : "The API sends the random token to the token store (Redis, a database, or the auth server's introspection endpoint) and gets back who it belongs to.";
      const say = {
        normal: jwt ? "Both work well. The JWT saves about a millisecond and a store query per request." : "Both work well. A Redis lookup costs about a millisecond.",
        "slow-db": jwt ? "The slow store does not matter: checking a signature never touches it." : "Every request now waits for the slow store. Auth is on the hot path of every call.",
        "db-down": jwt ? "Token checks still pass because nothing is looked up. (The API may still need the database for its own data.)" : "No store, no answer: the API must fail closed with 503, or every user is logged out at once. The store must be highly available.",
        banned: jwt ? `The ban is in the database, but the token does not know. It stays valid until its exp, up to <b>${fmt(v.life)} min</b>, unless the API also checks a deny list.` : "The ban deleted the token from the store, so the very next request gets 401. Revocation is instant.",
      }[s];
      return [how, say, `Result: <b>${esc(o.text)}</b>. Opaque tokens trade a lookup for instant revocation; JWTs trade revocation for no lookup.`];
    },
  });

  // sessions (or opaque tokens) against JWTs, one concern per row
  const ROWS = [
    ["ban now", "instant", "at exp", 0, "Deleting a session or an opaque token takes effect on the next request. A JWT stays valid until it expires unless every API checks a deny list, which brings the lookup back."],
    ["lookups", "1 per call", "none", 1, "A session needs a store lookup on every request, about 1 ms with Redis. A JWT is checked with a key held in memory."],
    ["other APIs", "ask auth", "verify", 1, "Any service holding the public key can verify a JWT without calling the auth server. With sessions, every service must reach the same store or call an auth service."],
    ["size", "~40 B", "~800 B", 0, "A session ID is a few dozen bytes. A JWT with a few claims and a signature is often 500 to 1000 bytes, sent on every request."],
    ["XSS theft", "HttpOnly", "if in JS", 0, "A session cookie can be HttpOnly, out of reach of scripts. A JWT the frontend code reads (localStorage, a variable) can be stolen by XSS. Put a JWT in an HttpOnly cookie and this row is a draw."],
    ["CSRF", "SameSite", "no risk", 1, "Cookies are sent by the browser on its own, so a cookie session needs SameSite and CSRF tokens. A token in an Authorization header is only sent when your code adds it."],
    ["non-browser", "awkward", "easy", 1, "Mobile apps, CLIs and other servers handle a header more naturally than a cookie jar. Opaque tokens work just as well here; this is about the header, not the JWT."],
  ];
  const IMPORTANT = {
    "web-app": [0, 4, 3],
    "mobile-app": [6, 0, 5],
    microservices: [2, 1, 6],
    "public-API": [0, 6, 5],
  };
  const ADVICE = {
    "web-app": "A server-rendered or same-site app: use <b>sessions</b> in an HttpOnly, Secure, SameSite cookie. Revocation and XSS safety matter more than saving a 1 ms lookup.",
    "mobile-app": "A mobile app: send a <b>token in the Authorization header</b>, keep it in the Keychain or Keystore, keep access tokens short and use a refresh token. Opaque or JWT both work.",
    microservices: "Many services: verify <b>short-lived JWTs</b> locally in each service, often minted by a gateway from the user's session or opaque token (the phantom token pattern).",
    "public-API": "A public API for other developers: <b>opaque tokens or API keys</b> you can revoke instantly, checked at the gateway with a cache, or short-lived JWTs with introspection for revocation.",
  };
  APT.sim("u05-compare", {
    title: "sessions or JWTs? It depends on the app",
    html: true,
    controls: { app: { label: "you are building a", pick: ["web-app", "mobile-app", "microservices", "public-API"], v: "web-app" } },
    init(v) { v.row = -1; },
    draw(v, t, W) {
      const small = W < 420 ? "font-size:15px;" : "";
      const cell = (w, s, style = "") => `<span style="display:inline-block;width:${w}%;padding-right:6px;box-sizing:border-box;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;vertical-align:top;${small}${style}">${s}</span>`;
      const key = IMPORTANT[v.app];
      let out = `<p>${cell(38, "", "")}${cell(31, "session", "color:var(--topic)")}${cell(31, "JWT", "color:var(--topic)")}</p>`;
      ROWS.forEach(([name, a, b, win], i) => {
        const star = key.includes(i), pick = v.row === i;
        const c = (txt, me) => cell(31, esc(txt), `color:${me === win ? "var(--green)" : "var(--ink-3)"}`);
        out += `<p data-hit="${i}" role="button" tabindex="0" style="cursor:pointer;${pick ? "background:var(--marker)" : ""}">${cell(38, (star ? "★ " : "") + esc(name), star ? "color:var(--accent)" : "")}${c(a, 0)}${c(b, 1)}</p>`;
      });
      return out;
    },
    work(v) {
      const lines = [ADVICE[v.app]];
      lines.push(v.row >= 0 ? `<b>${esc(ROWS[v.row][0])}</b>: ${esc(ROWS[v.row][4])}` : "Green is the better side of each row; ★ marks the rows that matter most for this app. Tap a row to see why.");
      return lines;
    },
    click(v, id) { v.row = Number(id); },
  });
})();
