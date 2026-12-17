// REST: the same order API at each Richardson maturity level, and why a stateless server survives a load balancer.
(() => {
  const { svg, esc } = APT;
  const C = { green: "var(--green)", red: "var(--accent)", grey: "var(--ink-3)", blue: "var(--topic)" };
  const sp = (n) => "&nbsp;".repeat(n);
  const code = (s, colour, indent = 0) => `<p>${sp(indent)}<code${colour ? ` style="color:${colour}"` : ""}>${esc(s)}</code></p>`;
  const note = (s, colour = C.grey) => `<p style="color:${colour}">${s}</p>`;

  // ---------- one order API, four levels
  // each answer: request lines, status, body lines (already JSON text, one per line)
  function exchange(level, action) {
    const L = Number(level);
    if (L <= 1) {
      const url = L === 0 ? "/api" : action === "create" ? "/orders" : `/orders/${action === "missing" ? 99 : 42}`;
      const body = L === 0
        ? { read: '{"action": "getOrder", "id": 42}', create: '{"action": "createOrder", "item": "pen"}', cancel: '{"action": "cancelOrder", "id": 42}', missing: '{"action": "getOrder", "id": 99}' }[action]
        : { read: '{"action": "get"}', create: '{"action": "create", "item": "pen"}', cancel: '{"action": "cancel"}', missing: '{"action": "get"}' }[action];
      const reply = { read: ['"id": 42,', '"status": "paid"'], create: ['"id": 43,', '"status": "new"'], cancel: ['"id": 42,', '"status": "cancelled"'], missing: ['"error": "order not found"'] }[action];
      return { req: [`POST ${url}`, body], status: "200 OK", ok: true, body: reply };
    }
    const links = (status) => (L === 3
      ? ['"_links": {', `\t"self": "/orders/42",`, ...(status === "paid" ? [`\t"cancel": "/orders/42/cancel",`] : []), `\t"items": "/orders/42/items"`, "}"]
      : []);
    const comma = L === 3 ? "," : "";
    if (action === "read") return { req: ["GET /orders/42"], status: "200 OK", ok: true, body: ['"id": 42,', `"status": "paid"${comma}`, ...links("paid")] };
    if (action === "create") return { req: ["POST /orders", '{"item": "pen"}'], status: "201 Created", ok: true, head: "Location: /orders/43", body: ['"id": 43,', `"status": "new"${comma}`, ...(L === 3 ? ['"_links": {', `\t"self": "/orders/43",`, `\t"pay": "/orders/43/payment"`, "}"] : [])] };
    if (action === "cancel") return { req: ["POST /orders/42/cancel"], status: "200 OK", ok: true, body: ['"id": 42,', `"status": "cancelled"${comma}`, ...links("cancelled")] };
    return { req: ["GET /orders/99"], status: "404 Not Found", ok: false, body: ['"title": "order 99 not found"'] };
  }
  const SAYS = [
    "<b>Level 0</b>: one URL, one method. HTTP is only a pipe for function calls, like SOAP or JSON-RPC. Every reply is 200, even a failure, so caches, proxies and tools learn nothing.",
    "<b>Level 1</b>: each order has its own URL, so the API is about <b>resources</b>. But the action still hides in the body and everything is POST, so nothing can be cached and a retry may repeat a change.",
    "<b>Level 2</b>: resources <b>and</b> HTTP methods and status codes. GET is safe and cacheable, POST creates with 201 and a Location, a missing order is a real 404. This is what most people mean by a REST API.",
    "<b>Level 3</b>: level 2 plus <b>links</b> (hypermedia, HATEOAS). The response tells the client what it can do next: a paid order offers <code>cancel</code>; a cancelled one does not. Clients follow links instead of building URLs.",
  ];

  APT.sim("a02-maturity", {
    title: "the same order API at each maturity level",
    html: true,
    controls: {
      level: { label: "level", pick: [0, 1, 2, 3], v: 0 },
      action: { label: "do", pick: ["read", "create", "cancel", "missing"], v: "read" },
    },
    draw(v) {
      const x = exchange(v.level, v.action);
      let out = note("request", C.blue) + code(x.req[0]) + (x.req[1] ? code(x.req[1]) : "");
      out += note("response", C.blue) + code(`HTTP/1.1 ${x.status}`, x.ok ? C.green : C.red) + (x.head ? code(x.head) : "");
      out += code("{") + x.body.map((l) => (l.startsWith("\t") ? code(l.slice(1), "", 8) : code(l, "", 4))).join("") + code("}");
      return out;
    },
    work(v) {
      const L = Number(v.level), x = exchange(v.level, v.action), lines = [SAYS[L]];
      if (v.action === "missing" && L < 2) lines.push("Look: the order does not exist, yet the status says <b>200 OK</b>. A client must dig into every body to find out it failed.");
      if (v.action === "cancel" && L === 3) lines.push("After cancelling, the <code>cancel</code> link is gone: the server, not the client, decides which actions are allowed now.");
      if (v.action === "cancel" && L === 2) lines.push("Cancelling is an action, not a plain update, so it gets its own sub-resource with POST. <code>PATCH /orders/42</code> with a new status also works.");
      if (!x.ok && L >= 2) lines.push("A real 404: every client, cache and monitoring tool understands it without reading the body.");
      return lines;
    },
  });

  // ---------- stateful or stateless servers behind a load balancer
  const REQS = ["log in", "GET /cart", "POST /cart", "GET /cart", "GET /orders", "POST /orders"];
  const MODES = {
    memory: "session kept in the memory of the server that logged you in",
    token: "a signed token sent with every request",
    store: "session id sent with every request, session kept in a shared store",
  };
  function play(v) {
    const n = v.servers, mem = Array.from({ length: n }, () => false), rows = [];
    let store = false;
    for (let i = 0; i < v.sent; i++) {
      if (v.crash === "yes" && i === 3) mem[0] = false;   // server A restarts before request 4
      const s = i % n;   // round robin
      let ok;
      if (i === 0) { ok = true; if (v.mode === "memory") mem[s] = true; else if (v.mode === "store") store = true; }
      else ok = v.mode === "token" ? true : v.mode === "store" ? store : mem[s];
      rows.push({ s, ok });
    }
    return { rows, mem, store };
  }
  const NAMES = "ABCD";

  APT.sim("a02-stateless", {
    title: "a load balancer spreads the requests",
    controls: {
      mode: { label: "who remembers you", pick: Object.keys(MODES), v: "memory" },
      servers: { label: "servers", min: 1, max: 4, step: 1, v: 3 },
      sent: { label: "requests sent", min: 1, max: 6, step: 1, v: 6 },
      crash: { label: "server A restarts after 3", pick: ["no", "yes"], v: "no" },
    },
    height: 10,
    draw(v, t, W) {
      const { rows, mem, store } = play(v), left = Math.min(140, Math.max(114, W * 0.3)), n = v.servers;
      const col = (W - left - 8) / n, X = (s) => left + col * (s + 0.5);
      let s = svg.text(4, 22, "request", "t-grey t-small");
      for (let k = 0; k < n; k++) {
        const bw = Math.min(64, col - 8);
        s += svg.rect(X(k) - bw / 2, 4, bw, 26, "s-blue", "f-blue") + svg.text(X(k), 22, (col > 60 ? "server " : "") + NAMES[k], "t-blue t-small", "middle");
        s += svg.dashed(X(k), 52, X(k), 40 + 6 * 32, "s-grey");
        if (v.mode === "memory" && mem[k]) s += svg.text(X(k), 46, "has you", "t-green t-small", "middle");
      }
      rows.forEach((r, i) => {
        const y = 64 + i * 32;
        s += svg.text(4, y + 16, `${i + 1} ${REQS[i]}`, "t-small");
        s += svg.arrow(left - 6, y + 11, X(r.s) - 17, y + 11, r.ok ? "s-green" : "s-red");
        s += svg.rect(X(r.s) - 15, y + 1, 30, 20, r.ok ? "s-green" : "s-red", "f-paper") + svg.text(X(r.s), y + 16, r.ok ? "✓" : "401", r.ok ? "t-green" : "t-red t-small", "middle");
      });
      const y = 64 + 6 * 32 + 8;
      if (v.mode === "store") {
        s += svg.rect(left, y, W - left - 8, 24, "s-orange", store ? "f-yellow" : "f-paper") + svg.text(left + (W - left - 8) / 2, y + 17, store ? "shared store: has you" : "shared store (Redis)", "t-small", "middle");
      } else {
        s += svg.text(4, y + 17, v.mode === "token" ? "every request sends: Bearer eyJ..." : "every request sends: sid=7f3a", "t-grey t-small");
      }
      return s;
    },
    work(v) {
      const { rows } = play(v), bad = rows.filter((r) => !r.ok).length;
      const lines = [`Who remembers you: <b>${esc(MODES[v.mode])}</b>.`];
      if (v.mode === "memory") {
        lines.push(bad ? `<b>${bad} of ${rows.length}</b> requests failed: they landed on a server that never saw you log in, so it answers 401.` : "Every request worked, but only because they all reached the server that remembers you.");
        lines.push("This server is <b>stateful</b>. Fixes: sticky sessions (fragile) or make the servers stateless.");
      } else if (v.mode === "token") {
        lines.push(bad ? `${bad} failed.` : "Every request worked on every server: each one carries everything needed to check who you are. Add servers or restart them freely.");
        lines.push("The servers are <b>stateless</b>: REST's statelessness constraint. The cost: a token is harder to revoke before it expires.");
      } else {
        lines.push("Every request worked: the servers keep nothing between requests, and each request names its session.");
        lines.push("The app servers are stateless; the state moved to one shared store, which must now be fast and always up.");
      }
      if (v.crash === "yes" && v.sent > 3) lines.push(v.mode === "memory" ? "Server A restarted after request 3 and forgot everyone it held in memory." : "Server A restarted after request 3, and nobody noticed: it held nothing.");
      return lines;
    },
  });
})();
