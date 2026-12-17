// HTTP methods: send the same request several times and watch the server's state, and PUT against PATCH on one user.
(() => {
  const { esc } = APT;
  const C = { green: "var(--green)", red: "var(--accent)", grey: "var(--ink-3)", blue: "var(--topic)", orange: "var(--pencil)" };
  const sp = (n) => "&nbsp;".repeat(n);
  const code = (s, colour, indent = 0) => `<p>${sp(indent)}<code${colour ? ` style="color:${colour}"` : ""}>${esc(s)}</code></p>`;
  const note = (s, colour = C.grey) => `<p style="color:${colour}">${s}</p>`;

  // ---------- the same request, n times
  const REQ = {
    GET: ["GET /orders/42"],
    POST: ["POST /orders", '{"item": "pen", "qty": 1}'],
    PUT: ["PUT /orders/42", '{"item": "pen", "qty": 3}'],
    PATCH: ["PATCH /orders/42", '{"qty": 3}'],
    "PATCH+1": ["PATCH /orders/42", '{"addQty": 1}'],
    DELETE: ["DELETE /orders/42"],
  };
  const PROPS = { GET: [true, true], POST: [false, false], PUT: [false, true], PATCH: [false, true], "PATCH+1": [false, false], DELETE: [false, true] };
  function run(v) {
    const orders = [{ id: 42, item: "pen", qty: 1 }], replies = [];
    let next = 43;
    for (let i = 0; i < v.times; i++) {
      const o = orders.find((x) => x.id === 42);
      if (v.method === "GET") replies.push(o ? ["200 OK", `qty ${o.qty}`] : ["404 Not Found", ""]);
      else if (v.method === "POST") { orders.push({ id: next, item: "pen", qty: 1 }); replies.push(["201 Created", `Location: /orders/${next++}`]); }
      else if (v.method === "PUT") { if (o) o.qty = 3; else orders.push({ id: 42, item: "pen", qty: 3 }); replies.push(["200 OK", "qty set to 3"]); }
      else if (v.method === "PATCH") { if (o) { o.qty = 3; replies.push(["200 OK", "qty set to 3"]); } else replies.push(["404 Not Found", ""]); }
      else if (v.method === "PATCH+1") { if (o) { o.qty += 1; replies.push(["200 OK", `qty now ${o.qty}`]); } else replies.push(["404 Not Found", ""]); }
      else if (o) { orders.splice(orders.indexOf(o), 1); replies.push(["204 No Content", "deleted"]); }
      else replies.push(["404 Not Found", "already gone"]);
    }
    return { orders, replies };
  }

  APT.sim("a03-repeat", {
    title: "send the same request again and again",
    html: true,
    controls: {
      method: { label: "request", pick: Object.keys(REQ), v: "POST" },
      times: { label: "times sent", min: 1, max: 5, step: 1, v: 1 },
    },
    draw(v) {
      const req = REQ[v.method] || REQ.GET, { orders, replies } = run(v);
      let out = req.map((l, i) => code(l, "", i ? 4 : 0)).join("");
      replies.forEach(([status, what], i) => {
        const ok = status.startsWith("2");
        out += `<p>${i + 1}. <code style="color:${ok ? C.green : C.orange}">${esc(status)}</code> <span style="color:${C.grey}">${esc(what)}</span></p>`;
      });
      out += note("what the server holds now", C.blue);
      out += orders.length ? orders.map((o) => code(`order ${o.id}: ${o.qty} × ${o.item}`, o.id === 42 ? "" : C.red)).join("") : note("no orders");
      return out;
    },
    work(v) {
      const [safe, idem] = PROPS[v.method] || PROPS.GET, { orders } = run(v);
      const lines = [`${esc(v.method === "PATCH+1" ? "This PATCH" : v.method)} is <b>${safe ? "safe" : "not safe"}</b> (${safe ? "it changes nothing" : "it changes data"}) and <b>${idem ? "idempotent" : "not idempotent"}</b>.`];
      if (v.times === 1) lines.push("Now send it more times. Does the server end up in a different state?");
      else if (v.method === "POST") lines.push(`Sent ${v.times} times, it made <b>${orders.length - 1} orders</b>. A retry after a timeout would do the same: this is how people get charged twice.`);
      else if (v.method === "PATCH+1") lines.push(`Each call adds one, so ${v.times} calls give qty ${orders[0] ? orders[0].qty : 0}. A PATCH that says "add" is not idempotent; one that says "set to" is.`);
      else if (v.method === "DELETE") lines.push("The first call deleted it and the rest got 404, but the <b>state</b> is the same after 1 call or 5: the order is gone. Idempotency is about state, not the status code.");
      else lines.push(`After 1 call or ${v.times}, the server holds exactly the same data. That is idempotent: safe to retry.`);
      return lines;
    },
  });

  // ---------- PUT replaces, PATCH changes part
  const USER = [["name", "Asha"], ["email", "asha@old.example"], ["city", "Pune"], ["plan", "pro"]];
  function apply(v) {
    const body = v.body === "email" ? [["email", "asha@new.example"]] : USER.map(([k, x]) => [k, k === "email" ? "asha@new.example" : x]);
    let after;
    if (v.method === "PUT") after = body.slice();
    else after = USER.map(([k, x]) => [k, (body.find((b) => b[0] === k) || [k, x])[1]]);
    return { body, after };
  }
  const line = (pairs) => pairs.map(([k, x]) => `"${k}": "${x}"`);

  APT.sim("a03-putpatch", {
    title: "change one user's email with PUT or PATCH",
    html: true,
    controls: {
      method: { label: "method", pick: ["PUT", "PATCH"], v: "PUT" },
      body: { label: "body sends", pick: ["email", "everything"], v: "email" },
    },
    draw(v) {
      const { body, after } = apply(v);
      let out = code(`${v.method} /users/7`) + code(`Content-Type: application/${v.method === "PATCH" ? "merge-patch+json" : "json"}`);
      out += code(`{ ${line(body).join(", ")} }`);
      out += note("user 7 afterwards", C.blue);
      for (const [k] of USER) {
        const now = after.find((a) => a[0] === k), was = USER.find((u) => u[0] === k)[1];
        if (!now) out += `<p><code style="color:${C.red};text-decoration:line-through">"${esc(k)}": "${esc(was)}"</code> <span style="color:${C.red}">gone</span></p>`;
        else out += code(`"${k}": "${now[1]}"`, now[1] !== was ? C.green : "");
      }
      return out;
    },
    work(v) {
      const { after } = apply(v), lost = USER.length - after.length;
      if (v.method === "PUT" && lost) return [`<b>PUT replaces the whole resource</b> with the body. The body only had an email, so name, city and plan were wiped (a strict server would refuse with 400 or 422 instead).`, "To change one field, send PATCH, or GET the user first and PUT the whole thing back."];
      if (v.method === "PUT") return ["<b>PUT with every field</b>: the user is replaced by exactly what you sent. Correct, but you had to send fields you did not change, and you may overwrite someone else's change made in between (use ETags to guard it).", "Sending it twice gives the same result: PUT is idempotent."];
      return [`<b>PATCH changes only the fields in the body</b> (JSON Merge Patch, RFC 7396). ${v.body === "email" ? "Only the email changed; everything else is untouched." : "Every field was sent, so it behaves like a PUT here."}`, "This kind of PATCH, which sets values, is idempotent too. A PATCH that adds or appends would not be."];
    },
  });
})();
