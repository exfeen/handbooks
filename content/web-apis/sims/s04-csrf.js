// CSRF: an attacker's page sends a request to the bank; SameSite, the kind of request and the bank's defence decide whether money moves.
(() => {
  const { svg } = APT;

  const REQ = {
    "form-POST": { what: "POST /transfer (hidden form)", method: "POST", top: true },
    "img-GET": { what: "GET /transfer?to=eve (img)", method: "GET", top: false },
    "link-GET": { what: "GET /transfer?to=eve (link)", method: "GET", top: true },
    "fetch-JSON": { what: "POST /transfer (fetch, JSON)", method: "POST", top: false, preflight: true },
  };

  // every check the request meets, in order, and the end result
  function attempt(v) {
    const r = REQ[v.request], sameSite = v.attacker === "sub.bank.example";
    const steps = [];
    if (r.preflight) {
      steps.push({ ok: false, text: "preflight fails: no CORS allow", why: "A JSON body or custom header makes the browser ask first. The bank does not allow this origin, so the real POST is never sent." });
      return { steps, sent: false, moved: false, end: "the POST is never sent" };
    }
    let cookie;
    if (sameSite) cookie = { ok: true, text: "cookie sent: same site", why: `${v.attacker} and bank.example are the same site, so SameSite does not apply at all.` };
    else if (v.samesite === "None") cookie = { ok: true, text: "cookie sent: SameSite=None", why: "SameSite=None sends the cookie on every cross-site request." };
    else if (v.samesite === "Lax" && r.top && r.method === "GET") cookie = { ok: true, text: "cookie sent: Lax allows top GET", why: "Lax still sends the cookie when the user is taken to the bank by a top-level GET, such as a link." };
    else cookie = { ok: false, text: `cookie not sent: SameSite=${v.samesite}`, why: v.samesite === "Strict" ? "Strict never sends the cookie on a request that starts on another site." : "Lax does not send the cookie on cross-site POSTs or on images, frames and fetches." };
    steps.push(cookie);
    if (!cookie.ok) return { steps, sent: true, moved: false, end: "no session: 401, nothing moves" };
    if (v.defence === "token") {
      steps.push({ ok: false, text: "CSRF token missing: 403", why: "The token is in the bank's own pages. The attacker's page cannot read them (same-origin policy), so it cannot send it." });
      return { steps, sent: true, moved: false, end: "403: nothing moves" };
    }
    if (v.defence === "double-submit") {
      if (sameSite) {
        steps.push({ ok: true, text: "cookie and field match (planted)", why: "A page on a subdomain can set a cookie for the parent domain, so it sets the csrf cookie to a value it knows and sends the same value. Use a __Host- cookie or sign the token with the session." });
      } else {
        steps.push({ ok: false, text: "csrf field missing: 403", why: "The attacker cannot read the csrf cookie of bank.example, so it cannot copy it into the form." });
        return { steps, sent: true, moved: false, end: "403: nothing moves" };
      }
    }
    if (v.defence === "Origin-check") {
      if (r.method === "POST") {
        steps.push({ ok: false, text: `Origin ${v.attacker}: 403`, why: "Browsers send an Origin header on a POST. The bank allows only https://bank.example, so it refuses." });
        return { steps, sent: true, moved: false, end: "403: nothing moves" };
      }
      steps.push({ ok: true, text: "GET: no Origin to check", why: "Browsers do not send Origin on a plain GET navigation or image, and the bank only checks POSTs." });
    }
    const end = r.method === "GET" ? "200: money moved (on a GET!)" : "200: money moved";
    return { steps, sent: true, moved: true, end };
  }

  APT.sim("s04-forge", {
    title: "an attacker's page asks the bank to send money",
    controls: {
      samesite: { label: "session cookie", pick: ["None", "Lax", "Strict"], v: "Lax" },
      request: { label: "the attack", pick: Object.keys(REQ), v: "form-POST" },
      defence: { label: "bank checks", pick: ["none", "token", "double-submit", "Origin-check"], v: "none" },
      attacker: { label: "attacker's page on", pick: ["evil.example", "sub.bank.example"], v: "evil.example" },
    },
    height: 6,
    draw(v, t, W) {
      const a = attempt(v), r = REQ[v.request], L = 10;
      let s = svg.rect(L, 4, Math.min(170, W / 2 - 14), 26, "s-red", "f-red") + svg.text(L + 8, 22, v.attacker, "t-red t-small");
      s += svg.rect(W - L - Math.min(120, W / 2 - 14), 4, Math.min(120, W / 2 - 14), 26, "s-blue", "f-blue") + svg.text(W - L - 8, 22, "bank.example", "t-blue t-small", "end");
      s += svg.arrow(L + 20, 32, L + 20, 52, "s-ink") + svg.text(L + 34, 50, r.what, "t-small");
      a.steps.forEach((st, i) => {
        const y = 64 + i * 32;
        s += svg.text(L, y + 18, st.ok ? "✓" : "✗", st.ok ? "t-red" : "t-green") + svg.text(L + 22, y + 18, st.text, st.ok ? "t-red t-small" : "t-green t-small");
      });
      const y = 64 + a.steps.length * 32;
      if (a.end) s += svg.rect(L, y + 2, Math.min(W - 2 * L, a.end.length * 7 + 20), 26, a.moved ? "s-red" : "s-green", a.moved ? "f-yellow" : "f-green") + svg.text(L + 10, y + 20, a.end, a.moved ? "t-red t-small" : "t-green t-small");
      return s;
    },
    work(v) {
      const a = attempt(v), lines = a.steps.map((s) => s.why);
      if (a.moved) lines.push(REQ[v.request].method === "GET" ? "<b>The attack worked</b>, and only because the bank changes data on a GET. Make GET safe (read only) and every GET attack does nothing." : "<b>The attack worked</b>: the browser attached the session cookie and the bank could not tell the request was forged.");
      else lines.push("<b>The attack failed.</b> Try SameSite=None, or move the attacker to a subdomain, to see which defence still holds.");
      return lines;
    },
  });
})();
