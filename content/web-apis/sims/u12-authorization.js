// Authorization: one request judged by roles (RBAC) and by attributes (ABAC), and a multi-tenant table with and without the tenant filter.
(() => {
  const { svg, esc } = APT;
  const GREEN = "var(--green)", RED = "var(--accent)", DIM = "var(--ink-3)";
  const word = (ok) => `<b style="color:${ok ? GREEN : RED}">${ok ? "ALLOW" : "DENY"}</b>`;

  // ---------- RBAC and ABAC side by side
  const ROLES = { viewer: ["read"], editor: ["read", "edit"], admin: ["read", "edit", "delete"] };
  const RULES = [
    ["admins may do anything", (r) => r.role === "admin"],
    ["anyone in the document's department may read", (r) => r.action === "read" && r.dept === "same"],
    ["the owner may read and edit", (r) => r.owner === "yes" && r.action !== "delete"],
    ["editors may edit in their own department", (r) => r.role === "editor" && r.action === "edit" && r.dept === "same"],
    ["the owner may delete, in work hours only", (r) => r.owner === "yes" && r.action === "delete" && r.time === "work"],
  ];
  function judge(v) {
    const rbac = ROLES[v.role].includes(v.action);
    const hit = RULES.findIndex(([, f]) => f(v));
    return { rbac, abac: hit >= 0, hit };
  }

  APT.sim("u12-policy", {
    title: "one request, two models: roles alone, or attributes too",
    html: true,
    controls: {
      role: { label: "user's role", pick: ["viewer", "editor", "admin"], v: "editor" },
      action: { label: "wants to", pick: ["read", "edit", "delete"], v: "edit" },
      owner: { label: "owns the doc", pick: ["no", "yes"], v: "no" },
      dept: { label: "doc's department", pick: ["same", "other"], v: "other" },
      time: { label: "time", pick: ["work", "night"], v: "work" },
    },
    draw(v) {
      const { rbac, abac, hit } = judge(v);
      const rules = RULES.map(([say], i) => `<p style="color:${i === hit ? GREEN : DIM}">${i === hit ? "✓" : "·"} ${i + 1}. ${esc(say)}</p>`).join("");
      return `<p><b>RBAC</b>: a ${esc(v.role)} may ${esc(ROLES[v.role].join(", "))} → ${word(rbac)}</p>` +
        `<p><b>ABAC</b>: allowed if any rule matches, else denied:</p>${rules}<p style="padding-left:16px">→ ${word(abac)}${hit < 0 ? " (no rule matched: deny by default)" : ""}</p>`;
    },
    work(v) {
      const { rbac, abac } = judge(v);
      if (rbac === abac) return [`Both models agree. Now change the department, the owner or the time: RBAC cannot see any of them.`];
      if (rbac) return [`RBAC says yes because the role has the permission, but it cannot tell <b>which</b> document: ${v.dept === "other" ? "an editor could edit every department's documents" : "a role is the same at noon and at midnight"}. ABAC looks at the document and the context, and says no.`];
      return [`RBAC says no because the role lacks the permission, yet ABAC allows it: ${v.owner === "yes" ? "owning a document is a fact about this user and this document, which no role can express without making one role per document" : "the attributes match a rule"}.`];
    },
  });

  // ---------- multi-tenant isolation
  const ROWS = [
    [1001, "acme", "4,200"], [1002, "globex", "9,900"], [1003, "acme", "650"],
    [1004, "initech", "1,250"], [1005, "globex", "300"], [1006, "acme", "7,000"],
  ];
  function query(v) {
    const appFilter = v.guard !== "none" && v.bug === "no", rls = v.guard === "app+RLS", byId = v.request === "1002";
    const filtered = appFilter || rls;
    const rows = ROWS.filter(([id, tenant]) => (!byId || id === 1002) && (!filtered || tenant === "acme"));
    const sql = `SELECT * FROM invoices${appFilter ? " WHERE tenant_id = 'acme'" : ""}${byId ? (appFilter ? " AND" : " WHERE") + " id = 1002" : ""}`;
    return { rows, sql, rls, appFilter, byId, leak: rows.some((r) => r[1] !== "acme") };
  }

  APT.sim("u12-tenant", {
    title: "Asha from acme asks for invoices: whose rows come back?",
    controls: {
      request: { label: "request", pick: ["list", "1002"], v: "list" },
      guard: { label: "protection", pick: ["none", "app filter", "app+RLS"], v: "app filter" },
      bug: { label: "filter forgotten in this query", pick: ["no", "yes"], v: "no" },
    },
    height: 10,
    draw(v, t, W) {
      const { rows, sql, rls } = query(v);
      let s = "";
      // the SQL, wrapped to the width
      const per = Math.max(20, Math.floor((W - 16) / 7.4)), lines = [];
      let line = "";
      for (const w of sql.split(" ")) { if ((line + " " + w).trim().length > per) { lines.push(line.trim()); line = w; } else line += " " + w; }
      lines.push(line.trim());
      lines.slice(0, 2).forEach((l, i) => { s += svg.text(8, 20 + i * 22, l, "t-blue t-small"); });
      s += svg.text(8, 74, rls ? (W > 420 ? "+ RLS policy: tenant_id = current_setting('app.tenant')" : "+ RLS: tenant_id = app.tenant") : "no database policy", rls ? "t-green t-small" : "t-grey t-small");
      const cols = [8, Math.min(90, W * 0.25), Math.min(200, W * 0.55)], top = 112;
      ["id", "tenant_id", "amount"].forEach((h, i) => { s += svg.text(cols[i], top, h, "t-grey t-small"); });
      s += svg.line(4, top + 8, W - 4, top + 8, "s-grey");
      ROWS.forEach(([id, tenant, amount], i) => {
        const y = top + 30 + i * 28, back = rows.some((r) => r[0] === id), mine = tenant === "acme";
        if (back) s += svg.rect(3, y - 19, W - 6, 26, mine ? "s-green" : "s-red", mine ? "f-green" : "f-red");
        const cls = back ? (mine ? "t-green" : "t-red") : "t-grey";
        s += svg.text(cols[0], y, String(id), cls) + svg.text(cols[1], y, tenant, cls) + svg.text(cols[2], y, amount, cls);
        if (back && !mine && W > 380) s += svg.text(W - 10, y, "leaked!", "t-red t-small", "end");
      });
      return s;
    },
    work(v) {
      const { rows, leak, rls, appFilter, byId } = query(v);
      const out = [`${rows.length} row${rows.length === 1 ? "" : "s"} came back.`];
      if (leak) out.push(`<b style="color:${RED}">Data from other tenants leaked.</b> ${byId ? "Asking for another tenant's invoice by its id is an IDOR: the id was trusted without checking who owns it." : "One missing WHERE clause shows every customer's invoices to every other customer."}`);
      else if (rls && !appFilter) out.push(`<b style="color:${GREEN}">Saved by the database.</b> The query forgot the filter, but row-level security adds it inside PostgreSQL, so the mistake cannot leak data.`);
      else if (byId && !rows.length) out.push(`<b style="color:${GREEN}">Safe.</b> Invoice 1002 belongs to globex, so the filtered query finds nothing and the API answers 404, without even saying the invoice exists.`);
      else out.push(`<b style="color:${GREEN}">Safe.</b> Only acme's rows. Now set "forgot the filter" to yes, with and without RLS.`);
      return out;
    },
  });
})();
