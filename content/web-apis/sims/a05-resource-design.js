// Resource design: a reviewer that checks an endpoint against the usual URL rules, and a query string builder for filtering, sorting and fields.
(() => {
  const { esc } = APT;
  const C = { green: "var(--green)", red: "var(--accent)", grey: "var(--ink-3)", blue: "var(--topic)" };
  const code = (s, colour) => `<p><code${colour ? ` style="color:${colour}"` : ""}>${esc(s)}</code></p>`;
  const note = (s, colour = C.grey) => `<p style="color:${colour}">${s}</p>`;

  // ---------- an endpoint reviewer
  const ENDPOINTS = [
    ["GET /getAllUsers", "GET /users"],
    ["POST /createOrder", "POST /orders"],
    ["GET /user/42", "GET /users/42"],
    ["POST /users/42/delete", "DELETE /users/42"],
    ["GET /Users_List.json", "GET /users (ask for JSON with Accept)"],
    ["GET /customers/7/orders/42/items/3/reviews", "GET /order-items/3/reviews"],
    ["GET /orders?id=42", "GET /orders/42"],
    ["GET /orders/42/cancel", "POST /orders/42/cancel"],
    ["PUT /updateUserEmail?userId=42", "PATCH /users/42 with {\"email\": ...}"],
    ["GET /shipping_addresses/", "GET /shipping-addresses"],
    ["POST /orders/42/cancel", ""],
    ["GET /users/42/orders?status=paid&sort=-created_at", ""],
  ];
  const VERB = /^(get|create|update|delete|add|remove|fetch|list|make|set|do)([A-Z_-]|$)/;
  const ACTIONS = ["cancel", "refund", "publish", "archive", "restore", "approve", "ship"];
  const isId = (s) => /^\d+$|^[0-9a-f-]{8,}$/i.test(s);
  function review(endpoint) {
    const [method, url] = endpoint.split(" "), [path, query = ""] = url.split("?");
    const segs = path.split("/").filter(Boolean), last = segs[segs.length - 1] || "";
    const action = segs.length >= 3 && isId(segs[segs.length - 2]) && ACTIONS.includes(last);
    const checks = [];
    const verb = segs.find((s, i) => VERB.test(s) && !(action && i === segs.length - 1));
    const delSeg = segs.length >= 2 && ["delete", "remove", "update", "edit"].includes(last);
    checks.push([!verb && !delSeg, verb || delSeg ? `"${verb || last}" is a verb: let the method say what to do` : "nouns, not verbs"]);
    const collection = (segs[0] || "").toLowerCase().replace(/\..*$/, "");
    const plural = /s$/.test(collection) || collection.endsWith("_list") || VERB.test(segs[0] || "");   // a verb is already flagged
    checks.push([plural, plural ? "plural collection name" : `"${collection}" should be plural`]);
    const badCase = segs.find((s) => /[A-Z_]/.test(s)) || /[A-Z]/.test(query.replace(/=.*?(&|$)/g, ""));
    checks.push([!badCase, badCase ? "use lowercase words joined by hyphens in paths" : "lowercase, hyphenated path"]);
    checks.push([!/\.\w+$/.test(path) && !/\/$/.test(path), /\.\w+$/.test(path) ? "no file extension: use the Accept header" : /\/$/.test(path) ? "no trailing slash" : "no extension, no trailing slash"]);
    checks.push([segs.length <= 4 || action && segs.length <= 5, segs.length > (action ? 5 : 4) ? `${segs.length} path segments: nest at most one level under a parent` : "shallow nesting"]);
    const idInQuery = /(^|&)(id|\w+Id)=/.test(query);
    checks.push([!idInQuery, idInQuery ? "the id of the resource belongs in the path" : "ids in the path, filters in the query"]);
    const unsafe = method === "GET" && (ACTIONS.includes(last) || delSeg);
    checks.push([!unsafe, unsafe ? "GET must not change anything: use POST for an action" : "method matches the effect"]);
    return { checks, bad: checks.filter((c) => !c[0]).length };
  }

  APT.sim("a05-lint", {
    title: "review an endpoint: what is wrong with it?",
    html: true,
    controls: { n: { label: "endpoint", min: 1, max: ENDPOINTS.length, step: 1, v: 1 } },
    draw(v) {
      const [ep, fix] = ENDPOINTS[Math.round(v.n) - 1] || ENDPOINTS[0], { checks, bad } = review(ep);
      let out = code(ep, bad ? C.red : C.green);
      for (const [ok, text] of checks) if (!ok) out += `<p><span style="color:${C.red}">✗</span> ${esc(text)}</p>`;
      if (!bad) out += `<p><span style="color:${C.green}">✓</span> passes every check</p>`;
      out += note(bad ? "better" : "", C.blue) + (bad ? code(fix, C.green) : "");
      return out;
    },
    work(v) {
      const [ep] = ENDPOINTS[Math.round(v.n) - 1] || ENDPOINTS[0], { checks, bad } = review(ep);
      const passed = checks.filter((c) => c[0]).map((c) => c[1]);
      if (!bad) return [`A good endpoint: ${esc(passed.slice(0, 3).join(", "))}.`, ep.includes("cancel") ? "An action that is not plain CRUD can be a POST to a sub-resource of the thing it acts on." : "The query string holds the filters and sort order; the path only names the resource."];
      return [`<b>${bad} problem${bad > 1 ? "s" : ""}</b>. It still passes: ${esc(passed.join(", ")) || "nothing"}.`, "Move the slider through all twelve: the last two are fine on purpose."];
    },
  });

  // ---------- filter, sort, choose fields, limit
  const PRODUCTS = [
    { id: 1, name: "gel pen", category: "pens", price: 40 }, { id: 2, name: "fountain pen", category: "pens", price: 950 },
    { id: 3, name: "marker", category: "pens", price: 90 }, { id: 4, name: "atlas", category: "books", price: 700 },
    { id: 5, name: "notebook", category: "books", price: 120 }, { id: 6, name: "novel", category: "books", price: 350 },
    { id: 7, name: "backpack", category: "bags", price: 1800 }, { id: 8, name: "pencil case", category: "bags", price: 250 },
  ];
  function query(v) {
    const parts = [];
    if (v.category !== "any") parts.push(`category=${v.category}`);
    if (v.max < 2000) parts.push(`price_lte=${v.max}`);
    if (v.sort !== "none") parts.push(`sort=${v.sort}`);
    if (v.fields !== "all") parts.push(`fields=${v.fields}`);
    parts.push(`limit=${v.limit}`);
    let rows = PRODUCTS.filter((p) => (v.category === "any" || p.category === v.category) && p.price <= v.max);
    const total = rows.length;
    const key = String(v.sort).replace("-", ""), dir = String(v.sort).startsWith("-") ? -1 : 1;
    if (v.sort !== "none") rows = rows.slice().sort((a, b) => (a[key] > b[key] ? dir : a[key] < b[key] ? -dir : 0));
    return { url: `/products?${parts.join("&")}`, rows: rows.slice(0, v.limit), total };
  }

  APT.sim("a05-query", {
    title: "build the query string, see what comes back",
    html: true,
    controls: {
      category: { label: "category", pick: ["any", "pens", "books", "bags"], v: "any" },
      max: { label: "price up to", min: 100, max: 2000, step: 100, v: 2000, unit: "₹" },
      sort: { label: "sort", pick: ["none", "price", "-price", "name"], v: "none" },
      fields: { label: "fields", pick: ["all", "id,name"], v: "all" },
      limit: { label: "limit", min: 1, max: 8, step: 1, v: 8 },
    },
    draw(v, t, W) {
      const { url, rows } = query(v), narrow = W < 440;
      // on a phone: one query parameter a line, and each item as short text instead of a JSON line
      let out = narrow ? url.split(/(?=[?&])/).map((part, i) => code(i ? part : `GET ${part}`)).join("") : code(`GET ${url}`);
      out += note(rows.length ? (narrow ? "the items in data" : "response body: data") : "data is empty", C.blue);
      for (const p of rows) {
        const all = v.fields === "all";
        out += code(narrow ? `${p.id}: ${p.name}${all ? `, ${p.category}, ${p.price}` : ""}`
          : all ? `{"id": ${p.id}, "name": "${p.name}", "category": "${p.category}", "price": ${p.price}}` : `{"id": ${p.id}, "name": "${p.name}"}`);
      }
      return out;
    },
    work(v) {
      const { rows, total } = query(v), lines = [];
      lines.push(`<b>${total}</b> product${total === 1 ? "" : "s"} match the filters; <code>limit=${v.limit}</code> sends ${rows.length}.${total > rows.length ? " The rest would come on the next page." : ""}`);
      if (v.sort === "none") lines.push("No sort given, so the order is whatever the database returns. Real APIs always apply a default sort, so pages stay stable.");
      else lines.push(`<code>sort=${esc(v.sort)}</code>: a leading minus means descending, a common convention (JSON:API uses it).`);
      if (v.fields !== "all") lines.push("<code>fields=id,name</code> trims every item to two fields: a smaller response for a list screen.");
      else lines.push("Everything in the path names the resource; everything after ? only narrows, orders or shapes what comes back.");
      return lines;
    },
  });
})();
