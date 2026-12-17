// Injection: a login query built by gluing strings together versus with parameters, and a MongoDB filter that takes objects from the request body.
(() => {
  const { esc } = APT;
  const red = (s) => `<span style="color:var(--accent)">${s}</span>`;
  const green = (s) => `<span style="color:var(--green)">${s}</span>`;
  const grey = (s) => `<span style="color:var(--ink-3)">${s}</span>`;
  const USERS = [[1, "admin", "admin"], [2, "alice", "user"], [3, "bob", "user"]];
  const row = (r) => `<code>${esc(r.join(" | "))}</code>`;

  // ---------- SQL: what the user types as their name, the password is always "guess" (wrong)
  const NAMES = {
    alice: "alice",
    comment: "alice'--",
    "always-true": "' OR 1=1--",
    union: "' UNION SELECT 1,'x','admin'--",
    apostrophe: "O'Brien",
  };
  // the concatenated query, split into what the developer wrote, what the user typed (red), and what became a comment (grey)
  function concat(name) {
    const typed = NAMES[name];
    const before = "SELECT id, name, role FROM users WHERE name = '", after = "' AND password = 'guess'";
    const cut = typed.indexOf("--");
    if (cut < 0) return { html: esc(before) + red(esc(typed)) + esc(after), text: before + typed + after };
    return { html: esc(before) + red(esc(typed)) + grey(esc(after)), text: before + typed + after };
  }
  function sqlResult(v) {
    if (v.build === "parameterised") {
      const rows = [];
      return { rows, note: v.name === "alice" ? "No row has name alice and password guess: the wrong password fails, as it should." : `No user is called <code>${esc(NAMES[v.name])}</code>. The quote and the dashes are just characters in a name, so nothing changes the query.`, bad: false };
    }
    switch (v.name) {
      case "alice": return { rows: [], note: "No row has name alice and password guess: login fails, as it should.", bad: false };
      case "comment": return { rows: [USERS[1]], note: "The quote closed the name, and <code>--</code> turned the password check into a comment. Logged in as alice with no password.", bad: true };
      case "always-true": return { rows: USERS, note: "<code>OR 1=1</code> is true for every row, so every user comes back. Most login code takes the first row: you are now admin.", bad: true };
      case "union": return { rows: [[1, "x", "admin"]], note: "UNION added a row the attacker wrote, with the role admin. The same trick reads any other table, such as password hashes.", bad: true };
      default: return { rows: null, note: "A real customer's name breaks the query: the quote in O'Brien ends the string early. Gluing strings is not just unsafe, it is wrong.", bad: true };
    }
  }

  APT.sim("s05-query", {
    title: "a login query: glued together or parameterised",
    html: true,
    controls: {
      name: { label: "name typed", pick: Object.keys(NAMES), v: "always-true" },
      build: { label: "query built", pick: ["concatenated", "parameterised"], v: "concatenated" },
    },
    draw(v) {
      const r = sqlResult(v);
      let out = `<p>${grey("typed:")} <code>${esc(NAMES[v.name])}</code> ${grey("password:")} <code>guess</code></p>`;
      if (v.build === "parameterised") {
        out += `<p>${grey("SQL:")} <code>SELECT id, name, role FROM users WHERE name = $1 AND password = $2</code></p>`;
        out += `<p>${grey("values, sent apart:")} <code>${esc(JSON.stringify([NAMES[v.name], "guess"]))}</code></p>`;
      } else {
        out += `<p>${grey("SQL:")} <code>${concat(v.name).html}</code></p>`;
      }
      if (r.rows === null) out += `<p>${red("✗ syntax error at or near \"Brien\"")}</p>`;
      else if (!r.rows.length) out += `<p>${green("✓ 0 rows: login fails")}</p>`;
      else out += `<p>${red(`✗ ${r.rows.length} ${r.rows.length === 1 ? "row" : "rows"}: logged in as ${esc(r.rows[0][1])} (${esc(r.rows[0][2])})`)}</p>` + r.rows.map((x) => `<p>${row(x)}</p>`).join("");
      return out;
    },
    work(v) {
      const r = sqlResult(v), lines = [r.note];
      if (v.build === "concatenated") lines.push("Red is what the user typed. It became part of the SQL itself, so the user wrote some of your query.");
      else lines.push("With parameters the SQL is fixed before any value arrives. The database is told: this is code, and these are values. A value can never become code.");
      return lines;
    },
  });

  // ---------- NoSQL: a JSON body goes straight into a MongoDB filter
  const BODIES = {
    normal: { user: "alice", pass: "guess" },
    "ne-empty": { user: "alice", pass: { $ne: "" } },
    "gt-empty": { user: { $gt: "" }, pass: { $gt: "" } },
    regex: { user: "admin", pass: { $regex: "^a" } },
  };
  const PASS = { admin: "apple-pie", alice: "s3cret", bob: "hunter2" };
  // does one stored value match one filter value?
  function match(stored, f) {
    if (f && typeof f === "object") {
      if ("$ne" in f) return stored !== f.$ne;
      if ("$gt" in f) return stored > f.$gt;
      if ("$regex" in f) return new RegExp(f.$regex).test(stored);
      return false;
    }
    return stored === f;
  }
  function nosql(v) {
    const body = BODIES[v.body];
    if (v.guard === "validate" && (typeof body.user !== "string" || typeof body.pass !== "string")) return { refused: true, filter: null, found: [] };
    const filter = v.guard === "cast" ? { user: String(body.user), pass: String(body.pass) } : body;
    const found = USERS.filter(([, name]) => match(name, filter.user) && match(PASS[name], filter.pass)).map((u) => u[1]);
    return { refused: false, filter, found };
  }

  APT.sim("s05-nosql", {
    title: "a JSON body becomes a MongoDB filter",
    html: true,
    controls: {
      body: { label: "request body", pick: Object.keys(BODIES), v: "ne-empty" },
      guard: { label: "server", pick: ["none", "cast", "validate"], v: "none" },
    },
    draw(v) {
      const r = nosql(v);
      let out = `<p>${grey("body:")} <code>${esc(JSON.stringify(BODIES[v.body]))}</code></p>`;
      const code = { none: "users.findOne(req.body)", cast: "users.findOne({ user: String(b.user), pass: String(b.pass) })", validate: "schema: user and pass must be strings" }[v.guard];
      out += `<p>${grey("code:")} <code>${esc(code)}</code></p>`;
      if (r.refused) return out + `<p>${green("✓ 400 Bad Request: pass is not a string")}</p>`;
      out += `<p>${grey("filter:")} <code>${esc(JSON.stringify(r.filter)).replace(/\[object/g, "&#91;object")}</code></p>`;
      out += r.found.length ? `<p>${red(`✗ matches ${r.found.join(", ")}: logged in as ${r.found[0]}`)}</p>` : `<p>${green("✓ no user matches: login fails")}</p>`;
      return out;
    },
    work(v) {
      const r = nosql(v), lines = [];
      if (r.refused) lines.push("A schema said what the body must look like, so an object where a string belongs is refused before it reaches the database.");
      else if (r.found.length && v.body === "ne-empty") lines.push("<code>{\"$ne\": \"\"}</code> means \"any password that is not empty\", which every real password is. The password check is gone.");
      else if (r.found.length && v.body === "gt-empty") lines.push("<code>{\"$gt\": \"\"}</code> matches any non-empty text, so every user matches and the first one (often admin) is logged in.");
      else if (r.found.length && v.body === "regex") lines.push("A regex lets the attacker guess the password one letter at a time: ^a matches, then try ^ap, ^app... This is blind injection.");
      else if (v.guard === "cast" && v.body !== "normal") lines.push("Casting to a string turned the operator object into the text \"&#91;object Object]\", which is no one's password.");
      else lines.push("A normal body: a name and a wrong password match nobody.");
      lines.push("No SQL, but the same mistake: the request decided the shape of the query. Never pass request objects straight into a query.");
      return lines;
    },
  });
})();
