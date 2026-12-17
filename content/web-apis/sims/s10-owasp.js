// OWASP Top 10: changing the id in a URL with and without an ownership check, and a scorer for common misconfigurations.
(() => {
  const { svg, esc } = APT;

  // ---------- IDOR: you are ana (user 7)
  const ORDERS = [
    { id: 123, owner: 7, who: "ana", total: "₹1,250" },
    { id: 124, owner: 9, who: "ben", total: "₹8,900" },
    { id: 125, owner: 4, who: "chen", total: "₹430" },
  ];
  const REQ = {
    "orders/123": "GET /api/orders/123",
    "orders/124": "GET /api/orders/124",
    "DELETE-125": "DELETE /api/orders/125",
    "admin/users": "GET /api/admin/users",
  };
  function decide(v) {
    const owner = v.check === "owner+role";
    if (v.req === "admin/users") return owner ? { code: 403, why: "ana's role is user, and this route needs admin" } : { code: 200, why: "logged in is all this route asked for", leak: "every user's email and role" };
    const id = v.req === "DELETE-125" ? 125 : Number(v.req.split("/")[1]), o = ORDERS.find((x) => x.id === id);
    if (o.owner === 7) return { code: 200, why: "order 123 belongs to ana", o };
    if (owner) return { code: 404, why: `order ${id} belongs to ${o.who}, not ana: answer as if it did not exist`, o };
    return { code: 200, why: `logged in, and order ${id} exists, so the server ${v.req.startsWith("DELETE") ? "deleted" : "returned"} it`, o, leak: v.req.startsWith("DELETE") ? `${o.who}'s order, deleted` : `${o.who}'s order, address and total` };
  }
  APT.sim("s10-idor", {
    title: "you are ana (user 7): change the id in the URL",
    controls: {
      req: { label: "request", pick: Object.keys(REQ), v: "orders/124" },
      check: { label: "server checks", pick: ["logged-in", "owner+role"], v: "logged-in" },
    },
    height: 8,
    draw(v, t, W) {
      const r = decide(v), small = W < 420;
      let s = svg.text(4, 20, REQ[v.req], "t-blue t-small") + svg.text(4, 44, "Cookie: session=ana's", "t-grey t-small");
      s += svg.text(4, 84, "orders table", "t-grey t-small");
      const cols = small ? [4, 70, 150] : [4, 110, 230];
      ORDERS.forEach((o, i) => {
        const y = 116 + i * 32, here = r.o && r.o.id === o.id;
        if (here) s += svg.rect(0, y - 20, Math.min(W - 2, cols[2] + 90), 28, r.leak ? "s-red" : "s-green", r.leak ? "f-red" : "f-green");
        s += svg.text(cols[0], y, String(o.id), "t-ink t-small") + svg.text(cols[1], y, "owner " + o.who, "t-ink t-small") + svg.text(cols[2], y, o.total, "t-ink t-small");
      });
      const status = { 200: "200 OK", 403: "403 Forbidden", 404: "404 Not Found" }[r.code];
      s += svg.text(4, 240, status + (r.leak ? ": " + (small ? "leaked" : r.leak) : ""), r.leak ? "t-red" : "t-green");
      return s;
    },
    work(v) {
      const r = decide(v), lines = [`${esc(r.why)}`];
      if (r.leak) lines.push(`<b>broken access control</b>: the server checked <i>who you are</i> but not <i>what you may touch</i>. Anyone can count through ids and read every order.`);
      else if (r.code !== 200) lines.push("the check runs on the server, for every request, against the logged-in user: the URL is just a request, never a permission");
      else lines.push("ana's own data: allowed");
      if (v.req === "admin/users" && r.leak) lines.push("a missing <b>function-level</b> check: hiding the admin button in the UI does not protect the route");
      return lines;
    },
  });

  // ---------- a misconfiguration checklist: tap an item to fix it
  const ITEMS = [
    ["Debug mode and stack traces off in production", "an error page shows code, paths and versions to anyone", 3],
    ["Default admin password changed", "the first thing every scanner tries", 3],
    ["Storage buckets private", "a public bucket hands your files to anyone who finds its name", 3],
    ["Admin panel and database not open to the internet", "attackers can reach it directly", 3],
    ["Directory listing off", "every file in a folder can be browsed", 2],
    ["Security headers set (CSP, HSTS, nosniff)", "XSS and downgrade attacks get easier", 2],
    ["CORS allows only your own origins", "other sites can read your API's answers", 2],
    ["Unused features, ports and sample apps removed", "every extra piece is another way in", 1],
    ["Server version headers hidden", "attackers learn exactly which bugs to try", 1],
  ];
  APT.sim("s10-config", {
    title: "tap each item that is fixed on your server",
    html: true,
    init(v) {
      v.on = String(v.fixed || "").split(",").filter((x) => x !== "").map(Number).filter((i) => i >= 0 && i < ITEMS.length);
    },
    draw(v) {
      return ITEMS.map(([what], i) => {
        const on = v.on.includes(i);
        return `<p><span class="tile${on ? " on" : ""}" data-hit="${i}" role="button" tabindex="0">${on ? "✓" : "✗"} ${esc(what)}</span></p>`;
      }).join("");
    },
    work(v) {
      const total = ITEMS.reduce((s, x) => s + x[2], 0), got = v.on.reduce((s, i) => s + ITEMS[i][2], 0);
      const open = ITEMS.map((x, i) => [x, i]).filter(([, i]) => !v.on.includes(i)).sort((a, b) => b[0][2] - a[0][2]);
      const lines = [`score <b>${got} of ${total}</b>${got === total ? ": nothing obvious left open" : ""}`];
      if (open.length) lines.push(`fix next: <b>${esc(open[0][0][0])}</b>, because ${esc(open[0][0][1])}`);
      if (open.length > 1) lines.push(`also open: ${open.slice(1, 3).map(([x]) => esc(x[1])).join("; ")}`);
      if (got === total) lines.push("now automate it: the same checks in CI and on every new server, so the next deploy cannot undo them");
      return lines;
    },
    click(v, id) {
      const i = Number(id);
      v.on = v.on.includes(i) ? v.on.filter((x) => x !== i) : v.on.concat(i);
    },
  });
})();
