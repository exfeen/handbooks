// Status codes: pick the right code for a scenario, and build an error response three ways.
(() => {
  const { esc } = APT;
  const C = { green: "var(--green)", red: "var(--accent)", grey: "var(--ink-3)", blue: "var(--topic)" };
  const sp = (n) => "&nbsp;".repeat(n);
  const code = (s, colour, indent = 0) => `<p>${sp(indent)}<code${colour ? ` style="color:${colour}"` : ""}>${esc(s)}</code></p>`;

  const NAME = {
    200: "OK", 201: "Created", 202: "Accepted", 204: "No Content", 304: "Not Modified", 400: "Bad Request", 401: "Unauthorized",
    403: "Forbidden", 404: "Not Found", 405: "Method Not Allowed", 409: "Conflict", 412: "Precondition Failed", 406: "Not Acceptable", 415: "Unsupported Media Type",
    422: "Unprocessable Content", 428: "Precondition Required", 429: "Too Many Requests", 500: "Internal Server Error", 502: "Bad Gateway",
    503: "Service Unavailable", 504: "Gateway Timeout",
  };
  // [the situation, the choices, the right one, why it is right, why the tempting wrong one is wrong]
  const CASES = [
    ["POST /users with a valid body. The user is created.", [200, 201, 202, 204], 201, "201 Created, with a Location header pointing at /users/{id}.", "200 works but says less: the client cannot tell something new now exists."],
    ["GET /orders/42 with no Authorization header at all.", [400, 401, 403, 404], 401, "401 means \"I do not know who you are\": log in or send credentials. Add a WWW-Authenticate header.", "403 is for a caller the server knows but will not allow."],
    ["A logged-in customer calls DELETE /users/9, which only admins may do.", [401, 403, 404, 405], 403, "403: the server knows who you are, and the answer is still no. Logging in again will not help.", "401 would tell the client to send credentials, which it already did."],
    ["POST /users. The JSON is fine, but the email is \"not-an-email\".", [400, 409, 415, 422], 422, "422: the request was read fine, but the values break the rules. Say which field and why.", "400 is also common for validation; many APIs use it. 422 is more precise."],
    ["POST /users with a body of {name: \"Asha\" (broken JSON).", [400, 415, 422, 500], 400, "400: the server cannot even parse the request.", "500 would blame the server for the client's mistake."],
    ["POST /users with an email that already belongs to another user.", [400, 403, 409, 422], 409, "409 Conflict: the request clashes with the current state of the data.", "422 is for values that are wrong on their own; this email is valid, just taken."],
    ["This client sent 300 requests this minute. The limit is 100.", [400, 403, 429, 503], 429, "429 Too Many Requests, with Retry-After saying when to try again.", "503 would blame the server; the server is fine, this client is too fast."],
    ["The database is down for a planned 10 minute upgrade.", [500, 502, 503, 504], 503, "503 Service Unavailable, ideally with Retry-After: 600. It says: temporary, come back.", "500 says something broke unexpectedly, and gives no hint to retry later."],
    ["The gateway waited 30 s for the orders service, which never answered.", [500, 502, 503, 504], 504, "504 Gateway Timeout: a server in the middle gave up waiting for the one behind it.", "502 is for a bad or broken answer from upstream, not no answer."],
    ["DELETE /orders/42 worked, and there is nothing to send back.", [201, 202, 204, 304], 204, "204 No Content: success, and the body is empty on purpose.", "202 would mean the delete is only queued, not done."],
    ["PUT /docs/7 with If-Match: \"v3\", but the document is now at v4.", [304, 409, 412, 428], 412, "412 Precondition Failed: the condition the client set (still v3) is false, so nothing was written.", "409 is close, but 412 says exactly that a precondition header failed."],
    ["POST /exports. The export is queued and will be ready in a few minutes.", [200, 201, 202, 204], 202, "202 Accepted, with a Location to poll for the job's status.", "201 would claim the export already exists."],
    ["GET /products/9 with If-None-Match matching the current ETag.", [200, 204, 304, 412], 304, "304 Not Modified: your cached copy is still good, so no body is sent.", "200 would send the same bytes again for nothing."],
    ["POST /users with Content-Type: text/xml. The API only reads JSON.", [400, 406, 415, 422], 415, "415 Unsupported Media Type: the server cannot read that format.", "406 is the other direction: it cannot produce a format the client asked for in Accept."],
  ];

  APT.sim("a04-pick", {
    title: "pick the status code the server should send",
    html: true,
    controls: { n: { label: "case", min: 1, max: CASES.length, step: 1, v: 1 } },
    init(v) { v.picked = {}; },
    draw(v, t, W) {
      const k = Math.round(v.n) - 1, [what, opts, right] = CASES[k] || CASES[0], got = v.picked[k];
      const gap = W >= 440 ? "&nbsp;" : " ";   // on a phone a long name may wrap at a space
      const tiles = opts.map((c) => {
        const cls = got == null ? "tile" : c === right ? "tile on" : c === got ? "tile bad" : "tile";
        return `<span class="${cls}" data-hit="${c}" role="button" tabindex="0">${c}${gap}${esc(NAME[c]).replace(/ /g, gap)}</span>`;
      });
      // two codes a line when there is room, one a line on a phone
      const rows = W >= 440 ? [tiles.slice(0, 2), tiles.slice(2)] : tiles.map((x) => [x]);
      return `<p>${esc(what)}</p>` + rows.map((r) => `<p>${r.join("")}</p>`).join("");
    },
    work(v) {
      const k = Math.round(v.n) - 1, [, , right, yes, no] = CASES[k] || CASES[0], got = v.picked[k];
      const done = Object.keys(v.picked).length, score = Object.entries(v.picked).filter(([i, c]) => CASES[i][2] === c).length;
      if (got == null) return ["Tap the code you would send. Then move the slider to the next case."];
      const lines = [got === right ? `<b>Right.</b> ${esc(yes)}` : `<b>Not quite.</b> ${esc(yes)}`];
      if (got !== right) lines.push(esc(no));
      lines.push(`${score} right out of ${done} tried, of ${CASES.length} cases.`);
      return lines;
    },
    click(v, id) {
      const k = Math.round(v.n) - 1;
      v.picked = { ...v.picked, [k]: Number(id) };
    },
  });

  // ---------- one failure, three ways to report it
  const PROBLEMS = {
    validation: { status: 422, type: "validation", title: "Your request has invalid fields", detail: "email must be a valid email address", extra: ['"errors": [{ "field": "email", "message": "must be a valid email" }]'], leak: "ER_CHECK_CONSTRAINT users.email at /app/src/users.js:88" },
    missing: { status: 404, type: "not-found", title: "Order not found", detail: "There is no order 99 in your account", extra: [], leak: "TypeError: order.total is not a function at /app/src/orders.js:31" },
    "rate-limit": { status: 429, type: "rate-limited", title: "Too many requests", detail: "You may send 100 requests a minute", extra: [], leak: "redis INCR rl:203.0.113.9 = 301" },
    crash: { status: 500, type: "internal", title: "Something went wrong on our side", detail: "Please try again. Quote this id if it keeps happening.", extra: [], leak: "SELECT * FROM users WHERE id = 7 timed out at pg://db-prod-2:5432" },
  };
  function response(v) {
    const p = PROBLEMS[v.problem] || PROBLEMS.validation, s = p.status;
    if (v.style === "leaky") {
      const st = s === 500 ? 500 : 200;
      return { status: `${st} ${NAME[st]}`, ok: st === 200, ct: "application/json", head: [], body: ['"success": false,', `"error": "${p.leak}"`] };
    }
    const head = s === 429 ? ["Retry-After: 30"] : [];
    if (v.style === "plain") return { status: `${s} ${NAME[s]}`, ct: "application/json", head, body: [`"error": "${p.title}"`] };
    const body = [`"type": "https://api.shop.example/errors/${p.type}",`, `"title": "${p.title}",`, `"status": ${s},`, `"detail": "${p.detail}",`,
      `"instance": "/requests/req_8f2c41"${p.extra.length ? "," : ""}`, ...p.extra];
    return { status: `${s} ${NAME[s]}`, ct: "application/problem+json", head, body };
  }

  APT.sim("a04-error", {
    title: "the same failure, reported three ways",
    html: true,
    controls: {
      problem: { label: "what went wrong", pick: Object.keys(PROBLEMS), v: "validation" },
      style: { label: "style", pick: ["leaky", "plain", "problem"], v: "leaky" },
    },
    draw(v) {
      const r = response(v);
      let out = code(`HTTP/1.1 ${r.status}`, r.ok ? C.green : C.red) + code(`Content-Type: ${r.ct}`) + r.head.map((h) => code(h)).join("");
      out += code("{") + r.body.map((l) => code(l, v.style === "leaky" && l.startsWith('"error"') ? C.red : "", 4)).join("") + code("}");
      return out;
    },
    work(v) {
      if (v.style === "leaky") return [
        v.problem === "crash" ? "<b>Leaky</b>: the status is right, but the body tells an attacker your SQL, a table name and the database host." : "<b>Leaky</b>: a failure dressed as <b>200 OK</b>, so monitoring, caches and clients that check the status think it worked.",
        "And the message is an internal error string: useless to the user, useful to an attacker. Log details on the server; send a request id instead.",
      ];
      if (v.style === "plain") return ["<b>Plain</b>: the status code is right, and nothing leaks. Good enough for a small API.", "But every team invents its own shape (error, message, msg, errors...), so clients need special code per endpoint, and there is no room for field-level detail."];
      return ["<b>Problem Details</b> (RFC 9457): one standard shape for every error. <code>type</code> is a stable id clients can switch on, <code>title</code> is for humans, <code>detail</code> explains this case, <code>instance</code> ties it to your logs.",
        v.problem === "rate-limit" ? "The <b>Retry-After</b> header tells the client exactly how long to wait." : v.problem === "validation" ? "Extra members, like <code>errors</code> with one entry per field, are allowed and let a form show each message next to its field." : "Same shape for every failure: a client handles all errors with one piece of code."];
    },
  });
})();
