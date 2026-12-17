// OpenID Connect and SSO: checking an ID token claim by claim, and two apps sharing one identity provider session.
(() => {
  const { svg, esc } = APT;
  const OK = "var(--green)", BAD = "var(--accent)", DIM = "var(--ink-3)";

  // ---------- an ID token, checked the way the app must check it
  const CLIENT = "printme-123.apps.example";
  function claims(v) {
    const now = 1765980000;
    return [
      ["iss", v.iss === "google" ? "https://accounts.google.com" : "https://evil.example", v.iss === "google"],
      ["sub", "110169484474386276334", true],
      ["aud", v.aud === "mine" ? CLIENT : "quizapp-999.apps.example", v.aud === "mine"],
      ["email", "asha@example.com", true],
      ["email_verified", "true", true],
      ["iat", String(now - (v.exp === "future" ? 60 : 7260)), true],
      ["exp", String(now + (v.exp === "future" ? 3540 : -3660)), v.exp === "future"],
      ["nonce", v.nonce === "matches" ? "n-0S6_WzA2Mj" : "n-old-91aXbq", v.nonce === "matches"],
    ];
  }
  function checks(v) {
    const sig = v.sig === "valid";
    return [
      ["signature, with the key from the JWKS that matches kid", sig, sig ? "made by the issuer's private key, nothing changed" : "someone edited the payload; the signature no longer matches"],
      ["iss is https://accounts.google.com", v.iss === "google", v.iss === "google" ? "from the provider you trust" : "a different issuer: its keys mean nothing to you"],
      ["aud contains my client_id", v.aud === "mine", v.aud === "mine" ? "issued to this app" : "issued to another app: that app (or its attacker) is replaying it at you"],
      ["exp is in the future", v.exp === "future", v.exp === "future" ? "still fresh" : "expired an hour ago: an old token being replayed"],
      ["nonce equals the one in my session", v.nonce === "matches", v.nonce === "matches" ? "answers the request this browser made" : "not from this login: a stolen or replayed token"],
    ];
  }

  APT.sim("u10-idtoken", {
    title: "change a claim and watch the ID token check fail",
    html: true,
    controls: {
      sig: { label: "signature", pick: ["valid", "tampered"], v: "valid" },
      iss: { label: "iss", pick: ["google", "other"], v: "google" },
      aud: { label: "aud", pick: ["mine", "other"], v: "mine" },
      exp: { label: "exp", pick: ["future", "past"], v: "future" },
      nonce: { label: "nonce", pick: ["matches", "different"], v: "matches" },
    },
    draw(v) {
      const rows = claims(v).map(([k, val, good]) => `<p style="font-family:var(--code);font-size:14px;word-break:break-all">&nbsp;&nbsp;"${k}": <span style="color:${good ? "var(--topic)" : BAD}">${esc(val)}</span>,</p>`).join("");
      const list = checks(v).map(([what, ok]) => `<p><span style="color:${ok ? OK : BAD}">${ok ? "✓" : "✗"}</span> ${esc(what)}</p>`).join("");
      return `<p style="color:${DIM}">the decoded payload:</p>${rows}<p style="color:${DIM}">the checks, in order:</p>${list}`;
    },
    work(v) {
      const c = checks(v), bad = c.filter((x) => !x[1]);
      if (!bad.length) return [`<b style="color:${OK}">Accepted.</b> The user is (iss, sub) = (accounts.google.com, 110169484474386276334). Look them up by that pair, never by email alone, then start your own session.`];
      return [`<b style="color:${BAD}">Rejected</b>: ${bad.length} check${bad.length > 1 ? "s" : ""} failed. One failure is enough to refuse the login.`, ...bad.map(([what, , why]) => `${esc(what)}: ${esc(why)}.`)];
    },
  });

  // ---------- single sign-on: two apps, one identity provider
  function act(v, id) {
    const app = id === "mail" ? "Mail" : "Docs";
    if (id === "mail" || id === "docs") {
      if (v[id]) { v.last = [`${app}: has its own session cookie`, `${app}: page opens, IdP not asked`]; return; }
      v.last = [`${app}: no session, 302 to IdP /authorize`];
      if (v.idp) v.last.push("IdP: session cookie found, no password");
      else { v.last.push("IdP: asks password + MFA"); v.typed++; }
      v.last.push(`IdP: 302 back with a code`, `${app}: gets ID token, makes a session`);
      v.idp = true; v[id] = true;
    } else if (id === "out") {
      v.mail = false;
      v.last = ["Mail: deletes its own cookie", "IdP: session still alive", "open Mail again: no password!"];
    } else if (id === "slo") {
      v.last = ["Mail: 302 to IdP end_session", "IdP: ends its session", "IdP: logout token to Docs", "Docs: ends its session"];
      v.idp = false; v.mail = false; v.docs = false;
    }
    v.lastId = id;
  }

  APT.sim("u10-sso", {
    title: "tap to open each app: who asks for a password?",
    height: 9,
    init(v) {
      v.idp = v.start === "signed-in"; v.mail = false; v.docs = false; v.typed = 0; v.last = []; v.lastId = "";
    },
    draw(v, t, W) {
      const bw = Math.min(150, (W - 24) / 3), gap = (W - 3 * bw) / 4;
      const boxes = [["Mail", "mail", v.mail], ["IdP", "idp", v.idp], ["Docs", "docs", v.docs]];
      let out = "";
      boxes.forEach(([name, , on], i) => {
        const x = gap + i * (bw + gap);
        out += svg.rect(x, 6, bw, 52, i === 1 ? "s-brown" : "s-blue", on ? "f-green" : "f-paper");
        out += svg.text(x + bw / 2, 28, name, i === 1 ? "t-brown" : "t-blue", "middle");
        out += svg.text(x + bw / 2, 48, on ? "session ✓" : "no session", on ? "t-green t-small" : "t-grey t-small", "middle");
      });
      const ax = gap + bw, bx = gap * 2 + bw;
      out += svg.dashed(ax + 4, 32, bx - 4, 32, "s-grey") + svg.dashed(bx + bw + 4, 32, bx + bw + gap - 4, 32, "s-grey");
      // the buttons
      const btn = (id, label, x, y, anchor) => svg.hit(id, svg.text(x, y, label, "t-blue", anchor));
      out += btn("mail", "open Mail", 8, 88, "start") + btn("docs", "open Docs", W - 8, 88, "end");
      out += btn("out", "local logout", 8, 120, "start") + btn("slo", "single logout", W - 8, 120, "end");
      // what just happened
      if (!v.last.length) out += svg.text(8, 168, "nothing yet: start by opening Mail", "t-grey t-small");
      v.last.forEach((s, i) => {
        out += svg.text(8, 166 + i * 32, `${i + 1}. ${s}`, s.includes("password") && !s.includes("no password") ? "t-red t-small" : s.includes("no password") ? "t-green t-small" : "t-small");
      });
      return out;
    },
    work(v) {
      const out = [`passwords typed so far: <b>${v.typed}</b>`];
      if (v.lastId === "docs" && v.last.length > 2 && v.last[1].includes("found")) out.push("That is single sign-on: Docs sent you to the IdP, the IdP already knew you from its own cookie, and sent you straight back. Two apps, one login.");
      else if (v.lastId === "out") out.push("A local logout only ends the app's own session. The IdP still remembers you, so the next visit signs you in silently. On a shared computer, that surprises people.");
      else if (v.lastId === "slo") out.push("Single logout ends the IdP session and tells every app that used it (here with an OpenID Connect back-channel logout token).");
      else out.push("Each app keeps its <b>own</b> session. The IdP keeps one more, and that shared one is what makes SSO work.");
      return out;
    },
    click(v, id) {
      act(v, id);
    },
  });
})();
