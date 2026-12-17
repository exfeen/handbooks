// Building a REST API: one POST /books request travelling down an Express middleware chain.
// Switch middleware on and off and pick what is wrong with the request, and see where it stops.
(() => {
  const { svg, esc } = APT;

  const ROWS = [
    ["logger", "logger"],
    ["json", "express.json()"],
    ["auth", "requireAuth"],
    ["valid", "validate(body)"],
    ["handler", "createBook"],
    ["db", "service, then db"],
    ["notfound", "404 handler"],
    ["errors", "error handler"],
  ];
  const REQ = {
    good: "POST /books with a token and a good body",
    "no-token": "POST /books with no Authorization header",
    "bad-json": "POST /books whose body is broken JSON: {\"title\": ",
    "bad-body": "POST /books with valid JSON but no title",
    "bad-route": "POST /bookz, a path no route matches",
    "db-down": "POST /books while the database is down",
  };

  function trace(v) {
    const S = {};
    for (const [k] of ROWS) S[k] = ["skip", "skipped"];
    if (v.auth === "off") S.auth = ["off", "off"];
    if (v.valid === "off") S.valid = ["off", "off"];
    if (v.errors === "off") S.errors = ["off", "off"];
    let res = "", say = "", err = null;
    S.logger = ["pass", "next()"];
    if (v.req === "bad-json") { S.json = ["throw", "next(err)"]; err = { code: 400, async: false, what: "a parse error" }; }
    else S.json = ["pass", "next()"];
    if (!err && v.req === "bad-route") {
      for (const k of ["auth", "valid", "handler", "db"]) if (S[k][0] !== "off") S[k] = ["skip", "no match"];
      S.notfound = ["stop", "404 sent"];
      res = "404 Not Found";
      say = "No route matched, so Express fell through to the 404 handler, which must come after every route.";
    } else if (!err) {
      let done = false;
      if (v.auth === "on") {
        if (v.req === "no-token") { S.auth = ["stop", "401 sent"]; res = "401 Unauthorized"; say = "requireAuth sent the response and did not call next(), so nothing after it ran."; done = true; }
        else S.auth = ["pass", "next()"];
      }
      if (!done && v.valid === "on") {
        if (v.req === "bad-body") { S.valid = ["stop", "400 sent"]; res = "400, with the field errors"; say = "Validation stopped a bad body before any business code or SQL ran, and told the client exactly which field is wrong."; done = true; }
        else S.valid = ["pass", "next()"];
      }
      if (!done) {
        S.handler = ["pass", "await service"];
        if (v.req === "db-down") { S.db = ["throw", "rejects"]; err = { code: 500, async: true, what: "a rejected promise (ECONNREFUSED)" }; }
        else if (v.req === "bad-body") { S.db = ["throw", "NOT NULL"]; err = { code: 500, async: true, what: "a database error: title cannot be empty" }; }
        else {
          S.db = ["pass", "insert ok"];
          S.handler = ["stop", "201 sent"];
          res = "201 Created";
          say = v.req === "no-token" ? "It worked, and that is the problem: with requireAuth off, anyone on the internet can create books." : "Every middleware called next(), the handler awaited the service, and sent 201 with the new book and a Location header.";
        }
      }
    }
    if (err) {
      if (S.notfound[0] === "skip") S.notfound = ["skip", "skipped"];
      if (err.async && v.express === "4.x") {
        S.errors = ["crash", "never called"];
        res = "no response at all";
        say = `Express 4 does not catch ${err.what} from an async handler. The rejection is unhandled, Node (15 and later) crashes the process, and every request in flight is lost. Wrap async handlers, or use Express 5.`;
      } else if (v.errors === "on") {
        S.errors = ["stop", `${err.code} sent`];
        res = `${err.code}, a JSON error`;
        say = err.code === 400 ? "express.json() passed the parse error to next(err). Express skipped every normal middleware and went straight to the error handler, which answered in JSON."
          : `${err.what[0].toUpperCase() + err.what.slice(1)} went to the error handler${v.express === "5.x" ? " (Express 5 forwards rejected promises by itself)" : ""}. It logged the details and sent a short JSON error.`;
        if (v.req === "bad-body") say += " But the client sent bad data, so this should have been a 400: that is the job of validation.";
      } else {
        S.errors = ["off", "off"];
        res = `${err.code}, an HTML error page`;
        say = `With no error handler of your own, Express's built-in one answers with ${err.code} and an HTML page, with the stack trace when NODE_ENV is not production. A JSON client cannot read it.`;
      }
    }
    return { S, res, say };
  }

  const LOOK = {
    pass: ["s-green", "f-paper", "t-green t-small"],
    stop: ["s-red", "f-yellow", "t-red t-small"],
    throw: ["s-orange", "f-orange", "t-orange t-small"],
    crash: ["s-red", "f-red", "t-red t-small"],
    skip: ["s-grey", "f-paper", "t-grey t-small"],
    off: ["s-grey", "f-grey", "t-grey t-small"],
  };

  APT.sim("a12-pipeline", {
    title: "one request through the middleware chain",
    controls: {
      req: { label: "the request", pick: Object.keys(REQ), v: "good" },
      auth: { label: "requireAuth", pick: ["on", "off"], v: "on" },
      valid: { label: "validation", pick: ["on", "off"], v: "on" },
      errors: { label: "error handler", pick: ["on", "off"], v: "on" },
      express: { label: "Express", pick: ["5.x", "4.x"], v: "5.x" },
    },
    height: 9,
    draw(v, t, W) {
      const { S, res } = trace(v), L = 30, R = W - 6;
      let s = "", lastY = null;
      ROWS.forEach(([k, name], i) => {
        const y = i * 32 + 4, [kind, text] = S[k], [sc, fc, tc] = LOOK[kind];
        s += svg.rect(L, y, R - L, 26, sc, fc);
        s += svg.text(L + 8, y + 18, name, kind === "skip" || kind === "off" ? "t-grey t-small" : "t-ink t-small");
        s += svg.text(R - 6, y + 18, text, tc, "end");
        if (kind !== "skip" && kind !== "off" && kind !== "crash") {
          if (lastY != null) s += svg.arrow(14, lastY + 13, 14, y + 11, "s-blue");
          s += svg.dot(14, y + 13, 3.5, "f-ink");
          lastY = y;
        }
      });
      const ry = 8 * 32 + 4;
      s += svg.text(L, ry + 18, "response: " + res, res.startsWith("201") ? "t-green t-small" : "t-red t-small");
      return s;
    },
    work(v) {
      const { say } = trace(v);
      return [esc(REQ[v.req]) + ".", say, "Order matters: app.use() and routes run top to bottom, the 404 handler after the routes, and the error handler (four arguments) last."];
    },
  });
})();
