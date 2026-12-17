// HTTP: a URL taken apart, a request you build and the response a small API sends back, and a status code to pick for each situation.
(() => {
  const { esc } = APT;

  // ---------- every part of a URL, its name, what it does and who reads it
  const PART = {
    scheme: ["scheme", "Which protocol to speak. <b>https</b> is HTTP inside an encrypted TLS connection; <b>http</b> is plain. Others: <b>wss</b> (an encrypted WebSocket), <b>mailto</b>, <b>file</b>, <b>ftp</b>. The scheme also sets the default port.", "the browser"],
    sep: ["separator", "<b>://</b> ends the scheme; the two slashes say a server name (the authority) comes next. A scheme with no server, like <b>mailto:</b>, has only the colon.", "the browser"],
    user: ["userinfo", "A user name and password for the server, ending in <b>@</b>. Deprecated: it puts a password in plain sight (history, logs, screen), and tricks like https://bank.com@evil.net, which really goes to evil.net. Browsers strip it or refuse it.", "the browser, which mostly ignores it now"],
    sub: ["subdomain", "A name the domain's owner made under their domain. <b>www</b>, <b>api</b> and <b>app</b> are just names they chose, and each can point at a different server.", "DNS"],
    domain: ["domain name", "The name registered with a registrar, the part you rent each year. With the TLD it makes the registered domain, like example.com.", "DNS"],
    tld: ["top-level domain (TLD)", "The ending: .com, .org, .in, .dev. A registry runs each one, and DNS lookups walk down from it.", "DNS"],
    host: ["host", "The server's name. <b>localhost</b> means this same machine; an IP address like 127.0.0.1 or [::1] needs no DNS lookup at all.", "the browser, then DNS unless it is an address"],
    port: ["port", "Which port on the server. Left out, it is <b>443</b> for https and <b>80</b> for http, and browsers hide it when it is the default. A non-default port is part of the origin and appears in the Host header.", "the browser, to open the TCP connection"],
    path: ["path", "Which resource on the server, in <b>segments</b> split by <b>/</b>. It always starts with /. The server's router maps it to a handler (/users/:id) or a file. A trailing slash makes it a different path.", "the server"],
    query: ["query string", "Starts at <b>?</b>: <b>key=value</b> pairs joined by <b>&amp;</b>. Sent to the server, which reads them as parameters (req.query in Express). Shows up in logs, history and Referer headers, so never put secrets in it.", "the server (and anyone who sees the URL)"],
    frag: ["fragment", "Starts at <b>#</b> and is <b>never sent to the server</b>. The browser scrolls to the element with that id; single-page apps may use it for routing. JavaScript reads it as location.hash.", "only the browser and the page's JavaScript"],
  };
  const URLS = {
    shop: [["https", "scheme"], ["://", "sep"], ["www.", "sub"], ["example", "domain"], [".com", "tld"], ["/products", "path"], ["/shoes", "path"], ["?color=red", "query"], ["&size=42", "query"], ["#reviews", "frag"]],
    dev: [["http", "scheme"], ["://", "sep"], ["localhost", "host"], [":3000", "port"], ["/api", "path"], ["/users", "path"], ["/7", "path"], ["?fields=name,email", "query"]],
    login: [["https", "scheme"], ["://", "sep"], ["alice:secret@", "user"], ["intranet.", "sub"], ["example", "domain"], [".org", "tld"], [":8443", "port"], ["/reports/", "path"]],
    search: [["https", "scheme"], ["://", "sep"], ["example", "domain"], [".com", "tld"], ["/search", "path"], ["?q=caf%C3%A9+%26+bar", "query"], ["&page=2", "query"]],
    spa: [["https", "scheme"], ["://", "sep"], ["app.", "sub"], ["example", "domain"], [".com", "tld"], ["/", "path"], ["#/settings/profile", "frag"]],
    socket: [["wss", "scheme"], ["://", "sep"], ["chat.", "sub"], ["example", "domain"], [".com", "tld"], ["/socket", "path"], ["?room=general", "query"]],
  };
  const of = (list, kind) => list.filter(([, k]) => k === kind).map(([s]) => s).join("");
  const decode = (s) => { try { return decodeURIComponent(s.replace(/\+/g, " ")); } catch (e) { return s; } };

  APT.sim("f04-url", {
    title: "tap any part of the URL to see its name and who reads it",
    html: true,
    controls: { url: { label: "URL", pick: Object.keys(URLS), v: "shop" } },
    init(v) { v.sel = "scheme"; },
    draw(v) {
      const list = URLS[v.url], sel = list.some(([, k]) => k === v.sel) ? v.sel : "scheme";
      const tiles = list.map(([s, k]) => `<span class="tile${k === sel ? " on" : ""}" data-hit="${k}" role="button" tabindex="0" style="margin-right:2px;padding:3px 4px;white-space:nowrap">${esc(s)}</span>`).join("\u200b");
      const scheme = of(list, "scheme"), host = of(list, "sub") + of(list, "domain") + of(list, "tld") + of(list, "host");
      const port = of(list, "port"), path = of(list, "path") || "/", query = of(list, "query");
      const def = { https: ":443", wss: ":443", http: ":80" }[scheme];
      const out = [`<p>${tiles}</p>`, `<p class="slot">what goes over the wire to ${esc(host)}${esc(port || def)}:</p>`];
      out.push(`<p><code>GET ${esc(path + query)} HTTP/1.1</code></p>`, `<p><code>Host: ${esc(host + port)}</code></p>`);
      if (scheme === "wss") out.push(`<p><code>Upgrade: websocket</code></p>`);
      const frag = of(list, "frag");
      if (frag) out.push(`<p class="slot">not sent: ${esc(frag)}</p>`);
      if (of(list, "user")) out.push(`<p class="slot">not sent as written: ${esc(of(list, "user"))}</p>`);
      return out.join("");
    },
    work(v) {
      const list = URLS[v.url], sel = list.some(([, k]) => k === v.sel) ? v.sel : "scheme", [term, what, who] = PART[sel];
      const lines = [`<b>${esc(of(list, sel))}</b> is the <b>${term}</b>. ${what}`, `Read by: <b>${who}</b>.`];
      if (sel === "query") {
        const pairs = of(list, "query").slice(1).split("&").map((p) => p.split("="));
        lines.push("The server sees " + pairs.map(([k, x]) => `<b>${esc(k)}</b> = "${esc(decode(x || ""))}"`).join(", ") + ".");
        if (v.url === "search") lines.push("%C3%A9 is the two UTF-8 bytes of é, %26 is an encoded &amp; (a bare &amp; would start a new pair), and + is a space in a query string.");
      }
      if (sel === "path") lines.push(`Its segments: ${of(list, "path").split("/").filter(Boolean).map((p) => `<b>${esc(p)}</b>`).join(", ") || "none: this is the root path /"}.`);
      if (["sub", "domain", "tld", "host"].includes(sel)) lines.push(`The whole host is <b>${esc(of(list, "sub") + of(list, "domain") + of(list, "tld") + of(list, "host"))}</b>. The scheme, host and port together make the page's <b>origin</b>.`);
      return lines;
    },
    click(v, id) { if (PART[id]) v.sel = id; },
  });

  // ---------- build a request and see what a small API answers
  const NAMES = { 200: "OK", 201: "Created", 204: "No Content", 401: "Unauthorized", 403: "Forbidden", 404: "Not Found", 405: "Method Not Allowed" };
  function answer(m, p, tok) {
    const r = (code, why, body = "", headers = []) => ({ code, why, body, headers });
    const need = () => r(401, "There is no token, so the server does not know who you are. 401 means \"log in first\"; it comes with a WWW-Authenticate header saying how.", '{"error":"login required"}', ["WWW-Authenticate: Bearer"]);
    if (p === "/admin") {
      if (m !== "GET") return r(405, "/admin only allows GET. 405 says the path exists but not with this method, and the Allow header lists the ones that work.", "", ["Allow: GET"]);
      if (tok === "none") return need();
      if (tok === "user") return r(403, "The server knows who you are (user 7) but user 7 may not see /admin. 403 means \"logging in again will not help\".", '{"error":"admins only"}');
      return r(200, "An admin token, so the server answers. 200 OK with the data in the body.", '{"users":2,"orders":15}', ["Content-Type: application/json"]);
    }
    if (p === "/users") {
      if (m === "DELETE") return r(405, "Deleting the whole collection is not allowed here. The Allow header lists what is.", "", ["Allow: GET, POST"]);
      if (m === "GET") return r(200, "Listing users is public on this API, so no token is needed.", '[{"id":7,"name":"Ravi"},{"id":8,"name":"Asha"}]', ["Content-Type: application/json"]);
      if (tok === "none") return need();
      return r(201, "POST to a collection made a new user. 201 Created, with a Location header saying where the new resource lives.", '{"id":8,"name":"Asha"}', ["Location: /users/8", "Content-Type: application/json"]);
    }
    const exists = p === "/users/7";
    if (m === "POST") return r(405, "You POST to the collection (/users) to make a user, not to one user's URL.", "", ["Allow: GET, DELETE"]);
    if (m === "DELETE" && tok === "none") return need();
    if (!exists) return r(404, "There is no user 99. 404 Not Found: the path looks right but nothing lives there." + (m === "DELETE" ? " The token was checked first, then the user was looked up." : ""), '{"error":"no user 99"}', ["Content-Type: application/json"]);
    if (m === "GET") return r(200, "User 7 exists and reading users is public here.", '{"id":7,"name":"Ravi"}', ["Content-Type: application/json"]);
    return r(204, `Deleted. 204 No Content: it worked and there is nothing to send back, so there is no body. ${tok === "user" ? "User 7 may delete their own account." : "Admins may delete anyone."}`);
  }
  APT.sim("f04-request", {
    title: "build a request, read the raw response",
    html: true,
    controls: {
      method: { label: "method", pick: ["GET", "POST", "DELETE"], v: "GET" },
      path: { label: "path", pick: ["/users", "/users/7", "/users/99", "/admin"], v: "/users/7" },
      token: { label: "token", pick: ["none", "user", "admin"], v: "none" },
    },
    draw(v) {
      const a = answer(v.method, v.path, v.token), c = (s) => `<p><code>${esc(s)}</code></p>`;
      const req = [`${v.method} ${v.path} HTTP/1.1`, "Host: api.example.com", "Accept: application/json"];
      if (v.token !== "none") req.push(`Authorization: Bearer ${v.token === "admin" ? "eyJ...admin" : "eyJ...user7"}`);
      const body = v.method === "POST" ? '{"name":"Asha"}' : "";
      if (body) req.push("Content-Type: application/json", `Content-Length: ${body.length}`);
      const res = [`HTTP/1.1 ${a.code} ${NAMES[a.code]}`, ...a.headers];
      if (a.body) res.push(`Content-Length: ${a.body.length}`);
      return '<p class="slot">request</p>' + req.map(c).join("") + (body ? "<p></p>" + c(body) : "") +
        '<p class="slot">response</p>' + res.map(c).join("") + (a.body ? "<p></p>" + c(a.body) : "");
    },
    work(v) {
      const a = answer(v.method, v.path, v.token);
      return [`<b>${a.code} ${NAMES[a.code]}</b>: ${esc(a.why)}`];
    },
  });

  // ---------- pick the status code for each situation
  const CODES = { 200: "OK", 201: "Created", 204: "No Content", 301: "Moved Permanently", 304: "Not Modified", 400: "Bad Request", 401: "Unauthorized", 403: "Forbidden", 404: "Not Found", 409: "Conflict", 429: "Too Many Requests", 500: "Internal Server Error", 503: "Service Unavailable" };
  const SHORT = { 301: "Moved", 429: "Too Many", 500: "Server Error", 503: "Unavailable" };
  const CASES = {
    created: [201, "POST /orders saved a new order.", "201 Created says something new now exists; add a Location header with its URL."],
    deleted: [204, "DELETE /cart/items/3 worked, and there is nothing to send back.", "204 No Content: success with an empty body."],
    "no-login": [401, "The request has no token, or its token has expired.", "401 means \"we do not know who you are\": authenticate and try again."],
    forbidden: [403, "A logged-in normal user asks for /admin/reports.", "403 means \"we know who you are, and the answer is no\"; logging in again will not help."],
    missing: [404, "GET /users/99, and there is no user 99.", "404 Not Found. Some APIs also send 404 instead of 403 to hide that a private thing exists."],
    "bad-json": [400, "The request body is not valid JSON.", "400 Bad Request: the client sent something the server cannot read. (422 is often used when the JSON is fine but a field fails a rule.)"],
    taken: [409, "Sign-up with an email that already has an account.", "409 Conflict: the request clashes with the current state of the resource."],
    "too-many": [429, "A client sent 500 requests in a minute; the limit is 100.", "429 Too Many Requests, ideally with a Retry-After header."],
    crash: [500, "The handler threw an exception it did not catch.", "500 is the server's fault, never the client's. Log it and fix it."],
    maintenance: [503, "The app is down for maintenance for ten minutes.", "503 Service Unavailable says \"try later\", ideally with Retry-After. Load balancers send 502 or 504 when the app behind them fails."],
    moved: [301, "The page /old-pricing now lives at /pricing for good.", "301 Moved Permanently, with a Location header. Browsers and search engines remember it. (308 is the same but keeps the method.)"],
    cached: [304, "The browser asks with If-None-Match, and its copy is still current.", "304 Not Modified has no body: the browser uses the copy it has."],
  };
  APT.sim("f04-status", {
    title: "pick the status code that fits",
    html: true,
    controls: { case: { label: "situation", pick: Object.keys(CASES), v: "created" } },
    init(v) { v.picked = 0; v.for = ""; },
    draw(v) {
      const [right, text] = CASES[v.case], picked = v.for === v.case ? v.picked : 0;
      const tiles = Object.entries(CODES).map(([code, name]) => {
        const n = Number(code), cls = picked === n ? (n === right ? " on" : " bad") : "";
        return `<span class="tile${cls}" data-hit="${code}" role="button" tabindex="0" style="white-space:nowrap">${code} ${esc(SHORT[code] || name)}</span>`;
      });
      return `<p>${esc(text)}</p><p>${tiles.join(" ")}</p>`;
    },
    work(v) {
      const [right, , why] = CASES[v.case], picked = v.for === v.case ? v.picked : 0;
      if (!picked) return ["Which code would your API send? Tap one."];
      if (picked === right) return [`Right: <b>${right} ${CODES[right]}</b>. ${esc(why)}`];
      const cls = Math.floor(picked / 100);
      if (cls === Math.floor(right / 100)) return [`Close: the right class (${cls}xx), but there is a more exact code than ${picked} ${CODES[picked]}. Try again.`];
      const hint = { 2: "a 2xx says it worked", 3: "a 3xx sends the client somewhere else", 4: "a 4xx says the request was at fault", 5: "a 5xx says the server failed" }[cls];
      return [`Not ${picked}: ${hint}, and that is not what happened here. Ask first: did it work, and if not, whose fault is it?`];
    },
    click(v, id) { v.picked = Number(id); v.for = v.case; },
  });
})();
