// Authentication basics: the two gates every request passes (401 vs 403), and which mixes of factors are really multi-factor.
(() => {
  const { svg, esc } = APT;

  // ---------- who are you, then may you
  const MAY = { viewer: ["read"], editor: ["read", "edit"], admin: ["read", "edit", "delete"] };
  function decide(v) {
    if (v.creds === "none") return { gate: 1, code: 401, why: "no credentials sent", head: 'WWW-Authenticate: Basic realm="docs"' };
    if (v.creds === "wrong") return { gate: 1, code: 401, why: "the password is wrong", head: 'WWW-Authenticate: Basic realm="docs"' };
    if (!MAY[v.role].includes(v.action)) return { gate: 2, code: 403, why: `a ${v.role} may not ${v.action}`, head: "" };
    return { gate: 3, code: 200, why: `a ${v.role} may ${v.action}`, head: "" };
  }

  APT.sim("u01-gate", {
    title: "a request meets two checks: who are you, and may you?",
    controls: {
      creds: { label: "credentials", pick: ["none", "wrong", "valid"], v: "valid" },
      role: { label: "the user is a", pick: ["viewer", "editor", "admin"], v: "viewer" },
      action: { label: "and wants to", pick: ["read", "edit", "delete"], v: "edit" },
    },
    height: 5,
    draw(v, t, W) {
      const d = decide(v), narrow = W < 460;
      const xs = [0.1, 0.37, 0.64, 0.9].map((f) => f * W), y = 52;
      const names = narrow ? ["request", "authn", "authz", "doc"] : ["request", "authentication", "authorization", "the document"];
      const asks = ["", "who are you?", "may you?", ""];
      let s = "";
      for (let i = 0; i < 4; i++) {
        const reached = i === 0 || d.gate >= i, stopped = d.gate === i && i < 3;
        if (i > 0) s += svg.arrow(xs[i - 1] + 24, y, xs[i] - 26, y, d.gate >= i ? "s-ink" : "s-grey");
        const fill = stopped ? "f-red" : reached ? (i === 3 ? "f-green" : "f-yellow") : "f-paper";
        s += i === 0 || i === 3 ? svg.rect(xs[i] - 22, y - 16, 44, 32, reached ? "s-ink" : "s-grey", fill) : svg.circle(xs[i], y, 20, reached ? "s-ink" : "s-grey", fill);
        s += svg.text(xs[i], y + 40, names[i], reached ? "t-blue t-small" : "t-grey t-small", "middle");
        if (asks[i] && !narrow) s += svg.text(xs[i], y - 26, asks[i], "t-grey t-small", "middle");
      }
      s += svg.text(xs[1], y + 5, "1", "t-ink", "middle") + svg.text(xs[2], y + 5, "2", "t-ink", "middle");
      const cls = d.code === 200 ? "t-green" : "t-red";
      const label = { 200: "200 OK", 401: "401 Unauthorized", 403: "403 Forbidden" }[d.code];
      s += svg.text(W / 2, 128, label, cls + " t-big", "middle");
      s += svg.text(W / 2, 150, d.why, "t-grey t-small", "middle");
      return s;
    },
    work(v) {
      const d = decide(v);
      if (d.code === 401) return [`Stopped at check 1, <b>authentication</b>: ${d.why}, so the server does not know who this is. It answers <b>401</b> with <code>${esc(d.head)}</code>, which means "log in (again) and retry".`, "401's name says Unauthorized, but it really means unauthenticated."];
      if (d.code === 403) return [`Check 1 passed: the server knows exactly who this is. Check 2, <b>authorization</b>, failed: ${d.why}. It answers <b>403</b>: logging in again will not help.`, "Some APIs answer 404 instead, so outsiders cannot even learn the document exists."];
      return [`Both checks passed: the user proved who they are, and the rules let ${d.why}. <b>200</b> with the document.`, "Authentication always comes first: you cannot decide what someone may do until you know who they are."];
    },
  });

  // ---------- factors: something you know, have, are
  const FACTORS = [
    ["password", "know", "password"], ["PIN", "know", "pin"], ["security question", "know", "question"],
    ["code by SMS", "have", "sms"], ["authenticator app", "have", "app"], ["security key", "have", "key"],
    ["fingerprint", "are", "fingerprint"], ["face scan", "are", "face"],
  ];
  const KIND = { know: "something you know", have: "something you have", are: "something you are" };

  APT.sim("u01-factors", {
    title: "tap the factors a login asks for",
    html: true,
    init(v) {
      const want = String(v.pick || "password").split(",");
      v.on = FACTORS.map(([, , key]) => want.includes(key));
    },
    draw(v) {
      const tiles = FACTORS.map(([n], i) => `<span class="tile${v.on[i] ? " on" : ""}" style="white-space:nowrap" data-hit="${i}" role="button" tabindex="0">${esc(n)}</span>`).join(" ");
      const chosen = FACTORS.filter((_, i) => v.on[i]);
      const kinds = [...new Set(chosen.map(([, k]) => k))];
      const verdict = !chosen.length ? "nothing chosen yet" : kinds.length >= 2 ? `multi-factor: ${kinds.length} different kinds` : chosen.length > 1 ? "still single-factor: all the same kind" : "single-factor";
      const color = kinds.length >= 2 ? "var(--green)" : chosen.length ? "var(--accent)" : "var(--ink-3)";
      return `<p>${tiles}</p><p>kinds: ${kinds.map((k) => esc(KIND[k])).join(", ") || "none"}</p><p style="color:${color}">${esc(verdict)}</p>`;
    },
    work(v) {
      const chosen = FACTORS.filter((_, i) => v.on[i]), kinds = new Set(chosen.map(([, k]) => k));
      const lines = [];
      if (chosen.length > 1 && kinds.size === 1) lines.push("Two secrets of the same kind fall to the same attack: a phishing page that steals the password asks for the security answer too.");
      else if (kinds.size >= 2) lines.push("An attacker now needs two different things: stealing a password from a breach is not enough without the phone, the key or the finger.");
      else lines.push("Tap more factors: what counts is how many different <b>kinds</b> there are, not how many steps.");
      if (chosen.some(([n]) => n === "code by SMS")) lines.push("SMS codes count as something you have, but SIM swaps and phishing defeat them; prefer an app, a security key or a passkey (see the MFA chapter).");
      return lines;
    },
    click(v, id) {
      v.on[Number(id)] = !v.on[Number(id)];
    },
  });
})();
