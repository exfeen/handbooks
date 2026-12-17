// Refresh tokens: access tokens expiring and being refreshed over two hours, a stolen refresh token with
// and without rotation and reuse detection, and how fast each revocation strategy stops a banned user.
(() => {
  const { svg, fmt } = APT;

  // ---------- two hours of API calls with short access tokens
  function run(v) {
    const life = v.access, gap = v.every, early = v.refresh === "early", margin = Math.min(1, life * 0.2);
    let exp = life, start = 0;
    const tokens = [], calls = [], refreshes = [];
    for (let m = gap; m <= 120; m += gap) {
      if (early && m >= exp - margin) { tokens.push([start, exp]); refreshes.push(m); start = m; exp = m + life; calls.push({ m, ok: true }); continue; }
      if (m >= exp) { calls.push({ m, ok: false }); tokens.push([start, exp]); refreshes.push(m); start = m; exp = m + life; continue; }
      calls.push({ m, ok: true });
    }
    tokens.push([start, Math.min(exp, 120)]);
    return { tokens, calls, refreshes, failed: calls.filter((c) => !c.ok).length };
  }

  APT.sim("u07-timeline", {
    title: "two hours with short access tokens",
    controls: {
      access: { label: "access token lifetime", min: 1, max: 60, step: 1, v: 15, unit: "min" },
      every: { label: "a call every", min: 1, max: 30, step: 1, v: 4, unit: "min" },
      refresh: { label: "refresh", pick: ["on-401", "early"], v: "on-401" },
    },
    height: 5,
    draw(v, t, W) {
      const r = run(v), L = 12, R = W - 12, X = (m) => L + (Math.min(m, 120) / 120) * (R - L);
      let s = svg.text(L, 22, "• call", "t-ink t-small") + svg.text(W / 2, 22, "x 401", "t-red t-small", "middle") + svg.text(R, 22, "o refresh", "t-orange t-small", "end");
      s += svg.line(L, 56, R, 56, "s-ink");
      r.tokens.forEach(([a, b], i) => { s += svg.rect(X(a), 70, Math.max(2, X(b) - X(a)), 10, i % 2 ? "s-blue" : "s-green", i % 2 ? "f-blue" : "f-green"); });
      for (const c of r.calls) s += c.ok ? svg.dot(X(c.m), 56, 2.5, "f-ink") : svg.text(X(c.m), 61, "x", "t-red", "middle");
      for (const m of r.refreshes) s += svg.circle(X(m), 100, 4, "s-orange", "f-yellow");
      s += svg.text(L, 150, "0", "t-grey t-small") + svg.text(X(60), 150, "1 h", "t-grey t-small", "middle") + svg.text(R, 150, "2 h", "t-grey t-small", "end");
      return s;
    },
    work(v) {
      const r = run(v), n = r.refreshes.length;
      const lines = [`In 2 hours: <b>${n} refresh${n === 1 ? "" : "es"}</b>, each one a call to the auth server, and <b>${r.failed}</b> call${r.failed === 1 ? "" : "s"} that failed with 401 first and had to be retried.`];
      lines.push(v.refresh === "early"
        ? "The client refreshes just before exp, so no call ever fails. It needs to know expires_in and watch the clock."
        : "The client waits for a 401, refreshes, and retries the call. Simple, but each expiry costs one wasted round trip.");
      lines.push(`A stolen access token works for at most <b>${fmt(v.access)} min</b>, and a ban or role change takes up to that long to reach the APIs. Shorter means safer, and more refreshes.`);
      return lines;
    },
  });

  // ---------- a stolen refresh token, with and without rotation and reuse detection
  const stepOf = (v) => APT.clamp(Math.round(v.step), 1, 4);
  function story(v) {
    const rot = v.rotation === "on", det = rot && v.detect === "on", first = v.first, second = first === "user" ? "attacker" : "user";
    const step = stepOf(v), hold = { user: "RT1", attacker: "-" }, rows = [["RT1", "active"]];
    let note = "";
    if (step >= 1) { hold.attacker = "RT1"; note = "attacker copies RT1"; }
    if (step >= 2) {
      note = `${first} refreshes with RT1`;
      if (rot) { rows[0][1] = "used"; rows.push(["RT2", "active"]); hold[first] = "RT2"; }
    }
    if (step >= 3) {
      note = `${second} refreshes with RT1`;
      if (!rot) { /* both keep using RT1 */ }
      else if (det) { rows[0][1] = "reused!"; rows[1][1] = "revoked"; hold[first] = "out"; hold[second] = "out"; }
      else hold[second] = "out";
    }
    let end = "";
    if (step >= 4) {
      if (!rot) end = "attacker keeps access for 30 days";
      else if (det) end = "family revoked: attacker out";
      else end = first === "attacker" ? "attacker keeps the session" : "attacker locked out (luck)";
      note = end;
    }
    return { hold, rows, note, rot, det, first, second, step, bad: step >= 4 && (!rot || (!det && first === "attacker")) };
  }

  APT.sim("u07-reuse", {
    title: "a stolen refresh token",
    controls: {
      rotation: { label: "rotation", pick: ["off", "on"], v: "off" },
      detect: { label: "reuse detection", pick: ["off", "on"], v: "off" },
      first: { label: "first to refresh", pick: ["user", "attacker"], v: "attacker" },
      step: { label: "step", min: 1, max: 4, step: 1, v: 1 },
    },
    height: 6,
    draw(v, t, W) {
      const st = story(v), mid = W * 0.42, bx = mid + 24, bw = W - bx - 4;
      let s = "";
      [["user", 22], ["attacker", 118]].forEach(([who, y]) => {
        s += svg.text(8, y, who, who === "user" ? "t-blue" : "t-red");
        const h = st.hold[who], cls = h === "out" ? "t-grey t-small" : who === "user" ? "t-ink t-small" : "t-red t-small";
        s += svg.text(8, y + 32, h === "out" ? "logged out" : h === "-" ? "nothing yet" : `holds ${h}`, cls);
      });
      s += svg.text(bx + bw / 2, 22, "auth server", "t-blue", "middle");
      s += svg.rect(bx, 32, bw, 96, "s-ink", "f-paper");
      st.rows.forEach(([id, state], i) => {
        const y = 54 + i * 32, cls = state === "active" ? "t-green t-small" : state === "used" ? "t-grey t-small" : "t-red t-small";
        s += svg.text(bx + 8, y, `${id}: ${state}`, cls);
      });
      // who acts in this step
      const rowY = { user: 50, attacker: 146 };
      if (st.step === 1) s += `<g class="dash">${svg.arrow(W * 0.3, 62, W * 0.3, 126, "s-red")}</g>`;
      else if (st.step < 4) {
        const who = st.step === 2 ? st.first : st.second;
        s += svg.arrow(mid - 6, rowY[who] - 4, bx - 4, 80, who === "user" ? "s-blue" : "s-red");
      }
      s += svg.text(W / 2, 182, `${st.step}. ${st.note}`, st.bad ? "t-red t-small" : "t-ink t-small", "middle");
      return s;
    },
    work(v) {
      const st = story(v), lines = [];
      if (v.rotation === "off" && v.detect === "on") lines.push("Reuse detection needs rotation: if the same refresh token is used again and again by design, a second user of it looks normal.");
      const say = [
        "The user's app holds refresh token RT1. Malware, a leaked log or a stolen backup gives the attacker a copy. Nothing on the server has noticed.",
        st.rot
          ? `The ${st.first} uses RT1 first. With rotation, the server answers with a new access token <b>and a new refresh token RT2</b>, and marks RT1 as used.`
          : `The ${st.first} uses RT1 and gets a new access token. Without rotation RT1 stays valid, so it can be used again.`,
        !st.rot
          ? `The ${st.second} uses RT1 too, and it works. The server cannot tell two holders apart: both now have access.`
          : st.det
            ? `The ${st.second} presents RT1, which was already used. That can only mean a copy exists, so the server <b>revokes the whole family</b>: RT1, RT2 and every access token from them.`
            : `The ${st.second} presents RT1, which was already used, so it is refused. Rotation alone protects whoever came first.`,
        !st.rot
          ? "Without rotation the attacker can refresh every 15 minutes until RT1's absolute expiry, perhaps 30 days, and nothing on the server looks unusual."
          : st.det
            ? "Both are logged out. The real user simply logs in again and gets a new family; the attacker has nothing left. The server can also alert the user."
            : st.first === "attacker"
              ? "The attacker holds the live chain. The real user just sees a strange logout, logs in again with a new family, and the attacker's chain carries on. Rotation without reuse detection lost."
              : "The attacker's copy is useless, but only because the real user happened to refresh first.",
      ];
      lines.push(say[st.step - 1]);
      return lines;
    },
  });

  // ---------- how long a banned user keeps access, by revocation strategy
  APT.sim("u07-revoke", {
    title: "a user is banned: when do their tokens stop working?",
    controls: {
      strategy: { label: "strategy", pick: ["wait-for-exp", "deny-list", "token-version"], v: "wait-for-exp" },
      access: { label: "access token lifetime", min: 1, max: 60, step: 1, v: 15, unit: "min" },
    },
    height: 4,
    draw(v, t, W) {
      const L = 12, R = W - 12, X = (m) => L + (m / 60) * (R - L), cut = v.strategy === "wait-for-exp" ? v.access : 0;
      let s = svg.line(L, 56, R, 56, "s-ink") + svg.dashed(X(0), 30, X(0), 70, "s-red") + svg.text(X(0), 22, "ban", "t-red t-small");
      for (let m = 1; m <= 60; m += 2) s += m < cut ? svg.circle(X(m), 56, 3.5, "s-red", "f-red") : svg.circle(X(m), 56, 3, "s-green", "f-green");
      s += svg.text(R, 22, cut ? `works ${fmt(cut)} more min` : "refused at once", cut ? "t-red t-small" : "t-green t-small", "end");
      if (cut) s += svg.rect(X(0), 70, X(Math.min(cut, 60)) - X(0), 10, "s-red", "f-red");
      s += svg.text(L, 112, "0", "t-grey t-small") + svg.text(R, 112, "60 min after the ban", "t-grey t-small", "end");
      return s;
    },
    work(v) {
      const st = v.strategy;
      const how = {
        "wait-for-exp": `Nothing is checked, so the banned user's last token keeps working until its exp: up to <b>${fmt(v.access)} min</b> (red dots). The refresh step can refuse them, but not before then.`,
        "deny-list": "On ban, the server writes the jti of every live token (or the user ID with a timestamp) to Redis with a TTL equal to the access token lifetime. Every API checks it: refused at once.",
        "token-version": "Each token carries the user's token_version; the ban bumps it in the database. Every API compares the two (cached for a few seconds): refused at once, and it also gives \"log out everywhere\".",
      }[st];
      const cost = {
        "wait-for-exp": "Cost per request: nothing. Cost of the ban: a delay.",
        "deny-list": "Cost per request: one Redis lookup. The list stays small, because entries expire with the tokens.",
        "token-version": "Cost per request: one lookup of the user's version, usually from a cache.",
      }[st];
      return [how, cost];
    },
  });
})();
