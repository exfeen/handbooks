// OAuth 2.0: what a stolen authorization code is worth with and without PKCE, and what each scope lets a token do.
(() => {
  const { svg, esc } = APT;

  // a small sequence drawing: the parties across the top, one message per ruled line
  function seq(who, steps, W) {
    const n = who.length, pad = Math.min(64, W / (n * 2)), gap = (W - 2 * pad) / Math.max(1, n - 1);
    const X = (p) => pad + who.indexOf(p) * gap, top = 40, bottom = top + steps.length * 32;
    const centre = (x, w) => Math.max(w / 2 + 2, Math.min(W - w / 2 - 2, x));
    let out = "";
    who.forEach((p, i) => {
      const x = pad + i * gap;
      out += svg.text(centre(x, p.length * 7), 22, p, "t-blue t-small", "middle") + svg.dashed(x, 30, x, bottom + 4, "s-grey");
    });
    steps.forEach((s, i) => {
      const y = top + i * 32, cls = s.cls || "s-blue", tcls = (s.tcls || "t-ink") + " t-small", w = s.text.length * 7 + 10;
      if (s.from === s.to) {
        const x = centre(X(s.from), w);
        out += svg.rect(x - w / 2, y + 4, w, 24, cls, s.fill || "f-paper") + svg.text(x, y + 21, s.text, tcls, "middle");
        return;
      }
      const x1 = X(s.from), x2 = X(s.to), mid = centre((x1 + x2) / 2, w);
      out += s.reply ? `<g class="dash">${svg.arrow(x1, y + 26, x2, y + 26, cls)}</g>` : svg.arrow(x1, y + 26, x2, y + 26, cls);
      out += `<rect class="f-paper" x="${Math.round(mid - w / 2)}" y="${y + 6}" width="${w}" height="15"/>` + svg.text(mid, y + 18, s.text, tcls, "middle");
    });
    return out;
  }

  // ---------- a stolen code, with and without PKCE
  const VERIFIER = "dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk", CHALLENGE = "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM";
  function story(v) {
    const pkce = v.pkce === "on", secret = v.client === "confidential", inject = v.attack === "inject";
    const s = [
      { from: "victim", to: "auth", text: pkce ? "/authorize challenge=E9Me…" : "/authorize client_id=app" },
      { from: "auth", to: "victim", reply: true, cls: "s-green", text: "302 callback?code=Splx…" },
      { from: "attacker", to: "attacker", cls: "s-red", tcls: "t-red", fill: "f-red", text: "copies the code" },
    ];
    let ok;
    if (!inject) {
      s.push({ from: "attacker", to: "auth", cls: "s-red", text: "POST /token code=Splx…" });
      ok = !secret && !pkce;
      const why = secret ? "401 invalid_client" : "400 invalid_grant";
      s.push({ from: "auth", to: "attacker", reply: true, cls: ok ? "s-red" : "s-green", tcls: ok ? "t-red" : "t-green", text: ok ? "200 access_token: yours!" : why });
    } else {
      s.push({ from: "attacker", to: "app", cls: "s-red", text: "/callback?code=Splx…" });
      s.push({ from: "app", to: "auth", text: pkce ? "/token code + wrong verifier" : "/token code" + (secret ? " + secret" : "") });
      ok = !pkce;
      s.push({ from: "auth", to: "app", reply: true, cls: ok ? "s-red" : "s-green", tcls: ok ? "t-red" : "t-green", text: ok ? "200 victim's tokens" : "400 invalid_grant" });
      s.push({ from: "app", to: "attacker", reply: true, cls: ok ? "s-red" : "s-green", tcls: ok ? "t-red" : "t-green", text: ok ? "signed in as the victim" : "login failed" });
    }
    return { s, ok, pkce, secret, inject };
  }

  APT.sim("u09-pkce", {
    title: "an attacker copies the authorization code: is it worth anything?",
    controls: {
      pkce: { label: "PKCE", pick: ["off", "on"], v: "off" },
      client: { label: "the app is", pick: ["public", "confidential"], v: "public" },
      attack: { label: "the attacker", pick: ["redeem", "inject"], v: "redeem" },
    },
    height: 9,
    draw(v, t, W) {
      const { s } = story(v);
      return seq(["victim", "attacker", "app", "auth"], s, W);
    },
    work(v) {
      const { ok, pkce, secret, inject } = story(v), out = [];
      out.push(ok ? `<b style="color:var(--accent)">The attack works.</b>` : `<b style="color:var(--green)">The stolen code is worthless.</b>`);
      if (!inject) {
        if (secret) out.push("A confidential app proves who it is at the token endpoint with its client secret (or a signed key). The attacker does not have it, so the server refuses with invalid_client.");
        else if (!pkce) out.push("A public app (a mobile app or a single-page app) has no secret, so anyone holding the code and the public client_id can swap it for tokens. This is the hole PKCE was made to close.");
        if (pkce) out.push(`With PKCE the server stored the challenge <b>E9Melhoa2Owv…</b> at /authorize and now wants the verifier whose SHA-256 hash matches it. Only the app that started the flow knows <b>dBjftJeZ4CVP…</b>, and a hash cannot be run backwards.`);
      } else {
        out.push("Code injection: the attacker starts a login at the real app in their own browser, then puts the victim's code into their own callback URL. The state check passes, because the state is the attacker's own.");
        out.push(pkce
          ? "The app sends the verifier from the attacker's session. Its hash does not match the challenge the victim's flow sent, so the server refuses. PKCE ties each code to the browser session that asked for it."
          : `The app redeems the code with its own ${secret ? "secret" : "client_id"}, and the server has no way to tell the code came from another person's flow. ${secret ? "A client secret does not stop this one: PKCE does." : ""}`);
      }
      out.push(`verifier ${VERIFIER.slice(0, 12)}… → SHA-256 → base64url → challenge ${CHALLENGE.slice(0, 12)}… (the example in RFC 7636)`);
      return out;
    },
  });

  // ---------- scopes: what the app asks for, what the user sees, what the token can do
  const SCOPES = [
    ["profile", "see your name and picture"],
    ["email", "see your email address"],
    ["photos.read", "see all your photos"],
    ["photos.write", "add, change and delete your photos"],
    ["contacts.read", "see everyone in your contacts"],
  ];
  const CALLS = [
    ["GET /me", "profile"],
    ["GET /photos", "photos.read"],
    ["POST /photos", "photos.write"],
    ["GET /contacts", "contacts.read"],
    ["DELETE /account", ""],
  ];
  const NEEDS = ["profile", "photos.read"];

  APT.sim("u09-scopes", {
    title: "tap the scopes PrintMe asks for, and see what its token can do",
    html: true,
    init(v) {
      v.on = String(v.scopes || "profile,photos.read").split(",").filter((s) => SCOPES.some((x) => x[0] === s));
    },
    draw(v) {
      const on = (s) => v.on.includes(s);
      const tiles = SCOPES.map(([s]) => `<span class="tile${on(s) ? " on" : ""}" data-hit="${s}" role="button" tabindex="0">${on(s) ? "✓&nbsp;" : ""}${esc(s)}</span>`).join("");
      const asked = SCOPES.filter(([s]) => on(s));
      const url = `scope=${asked.map(([s]) => s).join("%20") || "(nothing)"}`;
      const consent = asked.length ? asked.map(([s, say]) => `<p>· ${esc(say)}${NEEDS.includes(s) ? "" : ` <span style="color:var(--pencil)">(not needed to print)</span>`}</p>`).join("") : `<p style="color:var(--ink-3)">· nothing at all</p>`;
      const calls = CALLS.map(([c, s]) => {
        const yes = s && on(s);
        return `<p>${esc(c)} → <span style="color:${yes ? "var(--green)" : "var(--accent)"}">${yes ? "200 OK" : "403 insufficient_scope"}</span></p>`;
      }).join("");
      return `<p>${tiles}</p><p style="color:var(--ink-3)">in the /authorize URL: <span style="color:var(--topic);word-break:break-all">${esc(url)}</span></p>` +
        `<p><b>the consent screen:</b> PrintMe wants to:</p>${consent}<p><b>the token's calls:</b></p>${calls}`;
    },
    work(v) {
      const extra = v.on.filter((s) => !NEEDS.includes(s)), missing = NEEDS.filter((s) => !v.on.includes(s));
      const out = [];
      if (missing.length) out.push(`PrintMe cannot do its job: it is missing <b>${missing.join(", ")}</b>, so those calls fail with 403.`);
      if (extra.length) out.push(`<b>${extra.length}</b> extra scope${extra.length > 1 ? "s" : ""} (${extra.join(", ")}): more power for anyone who steals this token, and a scarier consent screen that makes users click Deny.`);
      if (!missing.length && !extra.length) out.push("<b>Least privilege</b>: exactly what printing needs. A leaked token can read photos, and nothing else.");
      out.push("DELETE /account fails whatever you pick: no scope gives an app that power. Scopes can only narrow what the user could do, never widen it.");
      return out;
    },
    click(v, id) {
      v.on = v.on.includes(id) ? v.on.filter((s) => s !== id) : [...v.on, id];
    },
  });
})();
