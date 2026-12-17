// Designing auth for production: a request checked (or not) at each hop of a gateway and two services, and a signing key rotation that keeps old tokens valid until they expire.
(() => {
  const { svg, fmt } = APT;
  const GREEN = "var(--green)", RED = "var(--accent)";

  // ---------- a request through a gateway and two services
  const WHY = {
    valid: "a real, unexpired token for this API",
    expired: "a token whose exp has passed",
    forged: "a token with an edited payload, so its signature does not match",
    "wrong-aud": "a real token, but issued for another API (aud = analytics)",
    none: "no token, just a header X-User-Id: 42 typed by the attacker",
  };
  function hops(v) {
    const every = v.verify === "everyone", straight = v.path === "direct", tok = v.token;
    const sigOk = tok === "valid" || tok === "wrong-aud";
    const out = [];
    // the gateway checks signature and expiry, not each service's audience
    if (!straight) {
      const ok = sigOk;
      out.push({ at: "gateway", ok, say: ok ? "sig + exp ✓" : tok === "none" ? "no token: 401" : tok === "expired" ? "expired: 401" : "bad sig: 401" });
      if (!ok) return { out, result: "blocked", bad: false };
    }
    for (const svc of ["orders", "payments"]) {
      if (!every) { out.push({ at: svc, ok: true, trust: true, say: "trusts caller" }); continue; }
      const ok = tok === "valid";
      const say = ok ? "sig, exp, aud ✓" : tok === "wrong-aud" ? "aud ≠ me: 401" : tok === "none" ? "no token: 401" : tok === "expired" ? "expired: 401" : "bad sig: 401";
      out.push({ at: svc, ok, say });
      if (!ok) return { out, result: "blocked", bad: false };
    }
    return { out, result: "served", bad: tok !== "valid" };
  }

  APT.sim("u13-gateway", {
    title: "who checks the token on the way to the data?",
    controls: {
      token: { label: "the request carries", pick: ["valid", "expired", "forged", "wrong-aud", "none"], v: "valid" },
      verify: { label: "who verifies the token", pick: ["gateway", "everyone"], v: "gateway" },
      path: { label: "path to the services", pick: ["through", "direct"], v: "through" },
    },
    height: 6,
    draw(v, t, W) {
      const names = ["client", "gateway", "orders", "payments"], n = names.length;
      const bw = Math.min(110, (W - (n + 1) * 16) / n), gap = (W - n * bw) / (n + 1), X = (i) => gap + i * (bw + gap);
      const { out } = hops(v), straight = v.path === "direct";
      let s = "";
      names.forEach((name, i) => {
        const h = out.find((o) => o.at === name);
        const fill = !h ? "f-paper" : !h.ok ? "f-red" : h.trust ? "f-yellow" : "f-green";
        const skipped = straight && name === "gateway";
        s += svg.rect(X(i), 30, bw, 40, skipped ? "s-grey" : "s-ink", skipped ? "f-grey" : fill);
        s += svg.text(X(i) + bw / 2, 55, name, skipped ? "t-grey t-small" : "t-small", "middle");
        if (h) {
          const words = h.say.split(" "), half = Math.ceil(words.length / 2), cls = !h.ok ? "t-red t-small" : h.trust ? "t-orange t-small" : "t-green t-small";
          const one = h.say.length * 6.6 < bw + gap - 4;
          s += svg.text(X(i) + bw / 2, 98, one ? h.say : words.slice(0, half).join(" "), cls, "middle");
          if (!one) s += svg.text(X(i) + bw / 2, 118, words.slice(half).join(" "), cls, "middle");
        }
      });
      // arrows along the way the request travels
      const stops = straight ? [0, 2, 3] : [0, 1, 2, 3];
      for (let k = 0; k + 1 < stops.length; k++) {
        const a = stops[k], b = stops[k + 1], reached = k < out.length && (k === 0 || out[k - 1].ok);
        if (!reached) break;
        if (straight && a === 0) s += svg.path([[X(0) + bw / 2, 30], [X(0) + bw / 2, 14], [X(2) + bw / 2, 14], [X(2) + bw / 2, 26]], "s-red");
        else s += svg.arrow(X(a) + bw, 50, X(b) - 2, 50, k === 0 && straight ? "s-red" : "s-blue");
      }
      const { result, bad } = hops(v);
      s += svg.text(W / 2, 170, result === "blocked" ? "stopped with 401" : bad ? "served: the data leaks" : "served: 200 OK", result === "blocked" ? "t-green" : bad ? "t-red" : "t-green", "middle");
      return s;
    },
    work(v) {
      const { result, bad } = hops(v), every = v.verify === "everyone", straight = v.path === "direct";
      const out = [`The request carries ${WHY[v.token]}.`];
      if (bad) out.push(`<b style="color:${RED}">Breach.</b> ${straight ? "The attacker reached a service directly (a leaked internal URL, an SSRF bug, a compromised pod). " : ""}The services trusted whoever called them, because "the gateway already checked". That trust is exactly what the attacker exploited.`);
      else if (result === "blocked") out.push(`<b style="color:${GREEN}">Stopped.</b> ${every && straight ? "The gateway was skipped, but the service verified the token itself." : v.token === "wrong-aud" ? "The token is genuine, but each service checks the audience is itself, so a token for one API cannot be used at another." : "The first check on the way refused it."}`);
      else out.push(`<b style="color:${GREEN}">Served</b> to a real user with a real token. ${every ? "Each service checked it independently: zero trust." : 'It worked, but only because nobody attacked. Try "direct".'}`);
      return out;
    },
  });

  // ---------- rotating a signing key
  const SWITCH = 24, PUBLISH = 12, ISSUED = [14, 17, 20, 23, 26];
  function tokens(v) {
    const removed = SWITCH + v.overlap;
    return ISSUED.map((at) => {
      const key = at < SWITCH ? "K1" : "K2", end = at + v.life;
      const lost = key === "K1" && end > removed ? end - Math.max(removed, at) : 0;
      return { at, key, end, lost };
    });
  }

  APT.sim("u13-rotation", {
    title: "rotate the signing key: do old tokens survive until they expire?",
    controls: {
      life: { label: "token lifetime", min: 1, max: 24, step: 1, v: 8, unit: "h" },
      overlap: { label: "old key kept in the JWKS after the switch", min: 0, max: 24, step: 1, v: 2, unit: "h" },
    },
    height: 9,
    draw(v, t, W) {
      const L = 34, R = W - 16, span = 48, X = (h) => L + (Math.min(h, span) / span) * (R - L);
      let s = svg.line(L, 24, R, 24, "s-ink");
      for (let h = 0; h <= span; h += 12) s += svg.line(X(h), 20, X(h), 28, "s-ink") + svg.text(X(h), 14, `${h}h`, "t-grey t-small", "middle");
      s += svg.dashed(X(SWITCH), 28, X(SWITCH), 280, "s-orange");
      // the keys in the JWKS
      const removed = SWITCH + v.overlap;
      s += svg.text(4, 54, "K1", "t-brown t-small") + svg.rect(X(0), 42, X(removed) - X(0), 16, "s-brown", "f-yellow");
      s += svg.text(4, 86, "K2", "t-blue t-small") + svg.rect(X(PUBLISH), 74, X(span) - X(PUBLISH), 16, "s-blue", "f-blue");
      s += svg.text(X(SWITCH) + 6, 112, W - X(SWITCH) > 170 ? "signer switches to K2" : "sign with K2", "t-orange t-small");
      // tokens
      tokens(v).forEach((tk, i) => {
        const y = 140 + i * 30, x1 = X(tk.at), x2 = X(tk.end), cut = tk.key === "K1" ? X(Math.max(removed, tk.at)) : x2;
        s += svg.text(4, y + 12, tk.key, tk.key === "K1" ? "t-brown t-small" : "t-blue t-small");
        const goodEnd = Math.min(x2, cut);
        if (goodEnd > x1) s += svg.rect(x1, y, goodEnd - x1, 14, "s-green", "f-green");
        if (tk.lost) s += svg.rect(Math.max(x1, cut), y, x2 - Math.max(x1, cut), 14, "s-red", "f-red");
        if (tk.end > span) s += svg.text(R, y + 12, "›", "t-grey t-small", "end");
      });
      return s;
    },
    work(v) {
      const list = tokens(v), broken = list.filter((x) => x.lost);
      const out = [`K2 is published at ${PUBLISH}h, the signer switches at ${SWITCH}h, and K1 leaves the JWKS at ${SWITCH + v.overlap}h. Tokens signed with K1 live up to ${v.life} h after they are issued.`];
      if (broken.length) out.push(`<b style="color:${RED}">${broken.length} token${broken.length > 1 ? "s" : ""}</b> (red) would be rejected while still unexpired: users are signed out at random. Keep K1 for at least the token lifetime (${v.life} h) after the switch.`);
      else out.push(`<b style="color:${GREEN}">No token is cut short.</b> Every K1 token expires before K1 leaves the JWKS. The rule: overlap ≥ the longest token lifetime, plus the verifiers' JWKS cache time.`);
      out.push("Publishing K2 twelve hours early lets every verifier's cached JWKS learn it before the first K2 token arrives.");
      return out;
    },
  });
})();
